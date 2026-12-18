import express from 'express';
import db from '../db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { generateOrderNo } from '../utils/orderNo.js';
import { buildPagination, parsePagination } from '../utils/pagination.js';
import { fail, ok } from '../utils/response.js';

const router = express.Router();

const ORDER_STATUSES = ['pending', 'in_progress', 'completed', 'cancelled'];
const STATUS_LABELS = {
  pending: '待接单',
  in_progress: '进行中',
  completed: '已完成',
  cancelled: '已取消',
};
// 管理员可执行的相邻状态流转
const ADMIN_TRANSITIONS = {
  pending: 'in_progress',
  in_progress: 'completed',
};

const ORDER_SELECT = `
  SELECT
    o.id,
    o.order_no,
    o.user_id,
    u.username,
    o.service_id,
    s.title AS service_title,
    o.server_name,
    o.quantity,
    o.remark,
    o.total_price,
    o.status,
    o.created_at,
    o.updated_at
  FROM orders o
  JOIN users u ON u.id = o.user_id
  JOIN services s ON s.id = o.service_id
`;

const selectOrderById = db.prepare(`${ORDER_SELECT} WHERE o.id = ?`);
const selectServiceById = db.prepare('SELECT * FROM services WHERE id = ?');

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function createUniqueOrderNo() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const orderNo = generateOrderNo();
    if (!db.prepare('SELECT 1 FROM orders WHERE order_no = ?').get(orderNo)) {
      return orderNo;
    }
  }
  throw new Error('无法生成唯一订单号');
}

// 所有订单接口都需要登录
router.use(requireAuth);

// GET /api/orders?status=&page=1&pageSize=10
// 普通用户只返回自己的订单，管理员返回全部订单
router.get('/', (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  if (status && !ORDER_STATUSES.includes(status)) {
    return fail(res, 400, '无效的订单状态');
  }

  const { page, pageSize, offset } = parsePagination(req.query, 10);
  const conditions = [];
  const params = [];

  if (req.user.role !== 'admin') {
    conditions.push('o.user_id = ?');
    params.push(req.user.id);
  }
  if (status) {
    conditions.push('o.status = ?');
    params.push(status);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const countSql = `
    SELECT COUNT(*) AS count
    FROM orders o
    JOIN users u ON u.id = o.user_id
    JOIN services s ON s.id = o.service_id
    ${where}
  `;
  const total = db.prepare(countSql).get(...params).count;
  const items = db
    .prepare(`${ORDER_SELECT} ${where} ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`)
    .all(...params, pageSize, offset);

  return ok(
    res,
    { items, pagination: buildPagination(page, pageSize, total) },
    '获取订单列表成功'
  );
});

// POST /api/orders 下单（登录用户，下单后状态固定为 pending）
router.post('/', (req, res) => {
  const body = req.body || {};
  const serviceId = parseId(body.service_id);
  if (!serviceId) return fail(res, 400, '请选择要下单的服务');

  const service = selectServiceById.get(serviceId);
  if (!service) return fail(res, 404, '服务不存在');
  if (service.status !== 'on') return fail(res, 400, '该服务已下架，暂不可下单');

  let quantityRaw = body.quantity;
  if (quantityRaw === undefined || quantityRaw === null || quantityRaw === '') {
    quantityRaw = 1;
  }
  if (typeof quantityRaw !== 'number' && typeof quantityRaw !== 'string') {
    return fail(res, 400, '数量需为 1-99 的整数');
  }
  const quantity = Number(quantityRaw);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return fail(res, 400, '数量需为 1-99 的整数');
  }

  if (body.server_name !== undefined && body.server_name !== null && typeof body.server_name !== 'string') {
    return fail(res, 400, '区服格式不正确');
  }
  const serverName = typeof body.server_name === 'string' ? body.server_name.trim() : '';
  if (serverName.length > 50) return fail(res, 400, '区服不能超过 50 个字符');

  if (body.remark !== undefined && body.remark !== null && typeof body.remark !== 'string') {
    return fail(res, 400, '备注格式不正确');
  }
  const remark = typeof body.remark === 'string' ? body.remark.trim() : '';
  if (remark.length > 200) return fail(res, 400, '备注不能超过 200 个字符');

  const totalPrice = Math.round(service.price * quantity * 100) / 100;
  const orderNo = createUniqueOrderNo();

  const result = db
    .prepare(
      `INSERT INTO orders
        (order_no, user_id, service_id, server_name, quantity, remark, total_price, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`
    )
    .run(orderNo, req.user.id, serviceId, serverName, quantity, remark, totalPrice);

  return ok(res, selectOrderById.get(result.lastInsertRowid), '下单成功', 201);
});

// PATCH /api/orders/:id/cancel 取消订单（用户只能取消自己的 pending 订单）
router.patch('/:id/cancel', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return fail(res, 400, '无效的订单 ID');

  const order = db.prepare('SELECT id, user_id, status FROM orders WHERE id = ?').get(id);
  if (!order) return fail(res, 404, '订单不存在');
  if (order.user_id !== req.user.id) {
    return fail(res, 403, '只能取消自己的订单');
  }
  if (order.status !== 'pending') {
    return fail(res, 400, '只有待接单的订单可以取消');
  }

  db.prepare(
    "UPDATE orders SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'pending'"
  ).run(id);

  return ok(res, selectOrderById.get(id), '订单已取消');
});

// PATCH /api/orders/:id/status 修改订单状态（管理员）
// 只允许 pending -> in_progress -> completed，保证状态流转顺序
router.patch('/:id/status', requireAdmin, (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return fail(res, 400, '无效的订单 ID');

  const nextStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
  if (!['in_progress', 'completed'].includes(nextStatus)) {
    return fail(res, 400, '管理员只能将订单改为 in_progress 或 completed');
  }

  const order = db.prepare('SELECT id, status FROM orders WHERE id = ?').get(id);
  if (!order) return fail(res, 404, '订单不存在');

  if (ADMIN_TRANSITIONS[order.status] !== nextStatus) {
    return fail(
      res,
      400,
      `订单状态不能从“${STATUS_LABELS[order.status] || order.status}”变更为“${STATUS_LABELS[nextStatus]}”`
    );
  }

  db.prepare('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
    nextStatus,
    id
  );

  return ok(res, selectOrderById.get(id), '订单状态已更新');
});

export default router;

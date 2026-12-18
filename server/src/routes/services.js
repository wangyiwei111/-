import express from 'express';
import db from '../db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { buildPagination, parsePagination } from '../utils/pagination.js';
import { fail, ok } from '../utils/response.js';

const router = express.Router();

const SERVICE_CATEGORIES = ['护航', '带出', '摸金', '保单'];
const SERVICE_STATUSES = ['on', 'off'];

const selectServiceById = db.prepare('SELECT * FROM services WHERE id = ?');

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// 校验并整理服务字段；PUT 时未传入的字段沿用原值
function validateServicePayload(body, existing = null) {
  const source = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const pick = (key, fallback) => (source[key] !== undefined ? source[key] : fallback);

  const titleRaw = pick('title', existing ? existing.title : '');
  const categoryRaw = pick('category', existing ? existing.category : '');
  const priceRaw = pick('price', existing ? existing.price : '');
  const descriptionRaw = pick('description', existing ? existing.description ?? '' : '');
  const statusRaw = pick('status', existing ? existing.status ?? 'on' : 'on');

  const title = typeof titleRaw === 'string' ? titleRaw.trim() : '';
  const category = typeof categoryRaw === 'string' ? categoryRaw.trim() : '';
  const description = typeof descriptionRaw === 'string' ? descriptionRaw.trim() : '';
  const status = typeof statusRaw === 'string' ? statusRaw.trim() : '';

  if (!title) return { error: '服务标题不能为空' };
  if (title.length > 80) return { error: '服务标题不能超过 80 个字符' };
  if (!SERVICE_CATEGORIES.includes(category)) {
    return { error: `服务分类只能是：${SERVICE_CATEGORIES.join('、')}` };
  }
  if (
    (typeof priceRaw !== 'number' && typeof priceRaw !== 'string') ||
    priceRaw === '' ||
    !Number.isFinite(Number(priceRaw)) ||
    Number(priceRaw) <= 0
  ) {
    return { error: '价格必须是大于 0 的数字' };
  }

  const price = Math.round(Number(priceRaw) * 100) / 100;
  if (price > 1000000) return { error: '价格不能超过 1000000' };
  if (description.length > 500) return { error: '服务描述不能超过 500 个字符' };
  if (!SERVICE_STATUSES.includes(status)) return { error: '服务状态只能是 on 或 off' };

  return {
    data: { title, category, price, description, status },
  };
}

// GET /api/services?keyword=&category=&page=1&pageSize=6（公开）
router.get('/', (req, res) => {
  const keyword = typeof req.query.keyword === 'string' ? req.query.keyword.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const { page, pageSize, offset } = parsePagination(req.query, 6);

  const conditions = [];
  const params = [];

  if (keyword) {
    conditions.push('(title LIKE ? OR description LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`);
  }
  if (category) {
    conditions.push('category = ?');
    params.push(category);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(*) AS count FROM services ${where}`).get(...params).count;
  const items = db
    .prepare(`SELECT * FROM services ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`)
    .all(...params, pageSize, offset);

  return ok(
    res,
    { items, pagination: buildPagination(page, pageSize, total) },
    '获取服务列表成功'
  );
});

// POST /api/services 新增服务（管理员）
router.post('/', requireAuth, requireAdmin, (req, res) => {
  const { error, data } = validateServicePayload(req.body);
  if (error) return fail(res, 400, error);

  const result = db
    .prepare(
      'INSERT INTO services (title, category, price, description, status) VALUES (?, ?, ?, ?, ?)'
    )
    .run(data.title, data.category, data.price, data.description, data.status);

  return ok(res, selectServiceById.get(result.lastInsertRowid), '新增服务成功', 201);
});

// PUT /api/services/:id 编辑服务（管理员）
router.put('/:id', requireAuth, requireAdmin, (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return fail(res, 400, '无效的服务 ID');

  const existing = selectServiceById.get(id);
  if (!existing) return fail(res, 404, '服务不存在');

  const { error, data } = validateServicePayload(req.body, existing);
  if (error) return fail(res, 400, error);

  db.prepare(
    'UPDATE services SET title = ?, category = ?, price = ?, description = ?, status = ? WHERE id = ?'
  ).run(data.title, data.category, data.price, data.description, data.status, id);

  return ok(res, selectServiceById.get(id), '更新服务成功');
});

// DELETE /api/services/:id 删除服务（管理员，有订单引用的服务不允许删除）
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return fail(res, 400, '无效的服务 ID');

  const existing = selectServiceById.get(id);
  if (!existing) return fail(res, 404, '服务不存在');

  const orderCount = db.prepare('SELECT COUNT(*) AS count FROM orders WHERE service_id = ?').get(id).count;
  if (orderCount > 0) {
    return fail(res, 409, '该服务已有订单，不能删除；可以编辑服务并将其下架');
  }

  db.prepare('DELETE FROM services WHERE id = ?').run(id);
  return ok(res, { id }, '删除服务成功');
});

export default router;

import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import db from '../db.js';
import { fail } from '../utils/response.js';

const findUserStatement = db.prepare(
  'SELECT id, username, role, balance, created_at FROM users WHERE id = ?'
);

// 必须登录：校验 Authorization: Bearer <token>，并从数据库读取最新用户信息
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return fail(res, 401, '请先登录');
  }

  let payload;
  try {
    payload = jwt.verify(match[1].trim(), config.jwtSecret);
  } catch {
    return fail(res, 401, '登录已过期，请重新登录');
  }

  const user = payload && Number.isInteger(payload.id) ? findUserStatement.get(payload.id) : null;
  if (!user) {
    return fail(res, 401, '用户不存在或登录已过期');
  }

  req.user = user;
  return next();
}

// 管理员权限：必须放在 requireAuth 之后
export function requireAdmin(req, res, next) {
  if (!req.user) {
    return fail(res, 401, '请先登录');
  }
  if (req.user.role !== 'admin') {
    return fail(res, 403, '无权限访问，仅管理员可操作');
  }
  return next();
}

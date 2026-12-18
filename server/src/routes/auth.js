import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { fail, ok } from '../utils/response.js';
import { signToken } from '../utils/token.js';

const router = express.Router();

const findUserByUsername = db.prepare('SELECT * FROM users WHERE username = ?');
const findUserById = db.prepare(
  'SELECT id, username, role, balance, created_at FROM users WHERE id = ?'
);
const insertUser = db.prepare(
  'INSERT INTO users (username, password_hash, role, balance) VALUES (?, ?, ?, 100)'
);

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    balance: user.balance,
    created_at: user.created_at,
  };
}

// POST /api/auth/register 注册（默认普通用户，注册成功后直接返回登录令牌）
router.post('/register', (req, res) => {
  const body = req.body || {};
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username || !password) {
    return fail(res, 400, '用户名和密码不能为空');
  }
  if (username.length < 2 || username.length > 30) {
    return fail(res, 400, '用户名长度需为 2-30 个字符');
  }
  if (/\s/.test(username)) {
    return fail(res, 400, '用户名不能包含空格');
  }
  if (password.length < 6 || password.length > 50) {
    return fail(res, 400, '密码长度需为 6-50 个字符');
  }

  if (findUserByUsername.get(username)) {
    return fail(res, 409, '用户名已被注册');
  }

  // 密码只保存 bcrypt 哈希，role 强制为 user，忽略客户端传入的 role
  const passwordHash = bcrypt.hashSync(password, 10);
  const result = insertUser.run(username, passwordHash, 'user');
  const user = findUserById.get(result.lastInsertRowid);

  return ok(res, { token: signToken(user), user: publicUser(user) }, '注册成功', 201);
});

// POST /api/auth/login 登录
router.post('/login', (req, res) => {
  const body = req.body || {};
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username || !password) {
    return fail(res, 400, '请输入用户名和密码');
  }

  const user = findUserByUsername.get(username);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return fail(res, 401, '用户名或密码错误');
  }

  return ok(res, { token: signToken(user), user: publicUser(user) }, '登录成功');
});

// GET /api/auth/me 获取当前登录用户
router.get('/me', requireAuth, (req, res) => {
  return ok(res, publicUser(req.user), '获取当前用户成功');
});

export default router;

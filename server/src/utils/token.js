import jwt from 'jsonwebtoken';
import { config } from '../config.js';

// 登录令牌有效期 7 天
export function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    config.jwtSecret,
    { expiresIn: '7d' }
  );
}

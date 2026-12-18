import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

// server/src -> server -> 项目根目录
export const SERVER_ROOT = path.resolve(currentDir, '..');
export const PROJECT_ROOT = path.resolve(SERVER_ROOT, '..');

// 环境变量统一从项目根目录的 .env 读取
dotenv.config({ path: path.join(PROJECT_ROOT, '.env') });

function resolveFromRoot(target, fallback) {
  const value = typeof target === 'string' && target.trim() ? target.trim() : fallback;
  return path.isAbsolute(value) ? value : path.resolve(PROJECT_ROOT, value);
}

const parsedPort = Number(process.env.PORT);
const port = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort < 65536 ? parsedPort : 3000;

if (!process.env.JWT_SECRET) {
  console.warn('[config] 未设置 JWT_SECRET，当前使用开发默认密钥；部署前请在 .env 中配置随机密钥。');
}

export const config = Object.freeze({
  port,
  jwtSecret: process.env.JWT_SECRET || 'delta-escort-dev-secret-change-me',
  dbPath: resolveFromRoot(process.env.DB_PATH, 'server/data/app.db'),
  clientDist: path.join(PROJECT_ROOT, 'client', 'dist'),
  envFile: path.join(PROJECT_ROOT, '.env'),
});

export function ensureParentDir(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

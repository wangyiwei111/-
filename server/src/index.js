import fs from 'node:fs';
import path from 'node:path';
import app from './app.js';
import { config } from './config.js';
import db from './db.js';

// 显式监听 0.0.0.0，便于 Render / Railway / Zeabur 等平台把公网流量转发到容器
const HOST = '0.0.0.0';

const server = app.listen(config.port, HOST, () => {
  const hasFrontend = fs.existsSync(path.join(config.clientDist, 'index.html'));
  console.log('[server] 三角洲护航点单系统后端已启动');
  console.log(`[server] 监听地址: ${HOST}:${config.port}`);
  console.log(`[server] 访问地址: http://localhost:${config.port}`);
  console.log(`[server] 数据库文件: ${config.dbPath}`);
  if (hasFrontend) {
    console.log(`[server] 前端静态资源: ${config.clientDist}`);
  } else {
    console.log('[server] 未检测到 client/dist，请执行 npm run build；开发模式请访问 Vite 地址（默认 5173 端口）。');
  }
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`[server] 端口 ${config.port} 已被占用，请关闭占用进程或修改 .env 中的 PORT。`);
  } else {
    console.error('[server] 启动失败:', error);
  }
  process.exit(1);
});

let shuttingDown = false;

// 优雅退出：先停止接收请求，再关闭数据库
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[server] 收到 ${signal}，正在关闭服务...`);

  const forceExitTimer = setTimeout(() => {
    console.error('[server] 关闭超时，强制退出');
    process.exit(1);
  }, 5000);
  forceExitTimer.unref();

  server.close(() => {
    clearTimeout(forceExitTimer);
    try {
      db.close();
    } catch (error) {
      console.error('[server] 关闭数据库失败:', error);
    }
    console.log('[server] 服务已安全退出');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

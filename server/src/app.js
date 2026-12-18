import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import authRoutes from './routes/auth.js';
import servicesRoutes from './routes/services.js';
import ordersRoutes from './routes/orders.js';
import { fail, ok } from './utils/response.js';

const app = express();

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '100kb' }));

// 简单请求日志：时间、方法、路径、状态码、耗时
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    console.log(
      `[http] ${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - startedAt}ms`
    );
  });
  next();
});

// 健康检查（便于部署平台探活）
app.get('/api/health', (req, res) => {
  return ok(res, { status: 'ok', time: new Date().toISOString() }, '服务正常');
});

// 业务接口
app.use('/api/auth', authRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/orders', ordersRoutes);

// 未匹配到的 /api 路径统一返回 JSON
app.use('/api', (req, res) => fail(res, 404, '接口不存在'));

const indexFile = path.join(config.clientDist, 'index.html');

if (fs.existsSync(indexFile)) {
  // 生产模式：单端口托管前端构建产物，并为 history 路由回退到 index.html
  app.use(express.static(config.clientDist, { index: false }));
  app.get('*', (req, res, next) => {
    if (path.extname(req.path)) return next();
    return res.sendFile(indexFile);
  });
} else {
  // 前端还没构建时给出明确提示（开发模式请访问 Vite 地址）
  app.get('*', (req, res) => {
    return res
      .status(503)
      .type('text/plain; charset=utf-8')
      .send('前端尚未构建。请先在项目根目录执行 npm run build，再重新启动服务；开发模式请访问 Vite 地址（默认 http://localhost:5173）。');
  });
}

// 其余未匹配路径
app.use((req, res) => {
  if (req.path.startsWith('/api')) return fail(res, 404, '接口不存在');
  return res.status(404).type('text/plain; charset=utf-8').send('Not Found');
});

// 统一错误处理：JSON 解析错误、请求体过大、未捕获异常
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.type === 'entity.parse.failed') {
    return fail(res, 400, '请求体不是合法的 JSON');
  }
  if (err.type === 'entity.too.large') {
    return fail(res, 413, '请求体过大');
  }

  console.error(`[error] ${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  console.error(err);
  return fail(res, 500, '服务器内部错误');
});

export default app;

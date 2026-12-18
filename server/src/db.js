import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { config, ensureParentDir } from './config.js';

// 确保 server/data 目录存在
ensureParentDir(config.dbPath);

const db = new Database(config.dbPath);
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

// 启动时自动建表（3 张表 + 4 个索引）
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    balance REAL DEFAULT 100,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'on',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_no TEXT UNIQUE NOT NULL,
    user_id INTEGER NOT NULL,
    service_id INTEGER NOT NULL,
    server_name TEXT,
    quantity INTEGER DEFAULT 1,
    remark TEXT,
    total_price REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(service_id) REFERENCES services(id)
  );

  CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
  CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
  CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
  CREATE INDEX IF NOT EXISTS idx_services_title ON services(title);
`);

const seedServices = [
  {
    title: '烽火地带 · 绝密护航',
    category: '护航',
    price: 588,
    description: '熟悉地图资源点与撤离路线，全程护航高价值物资局，优先保证安全撤离。',
  },
  {
    title: '零号大坝 · 快速带出',
    category: '带出',
    price: 188,
    description: '适合想快速完成带出目标的玩家，路线简洁，沟通轻松，新手也能跟上。',
  },
  {
    title: '航天基地 · 摸金专线',
    category: '摸金',
    price: 388,
    description: '按约定路线搜索高价值物资，兼顾效率与撤离成功率，具体收益以对局为准。',
  },
  {
    title: '绝密行动 · 保单服务',
    category: '保单',
    price: 758,
    description: '针对高价值物资提供保单方案，未达成约定目标时按说明补单，降低翻车成本。',
  },
  {
    title: '全图尊享 · 双人护航',
    category: '护航',
    price: 1088,
    description: '双人配合全程护航，覆盖更多资源点，适合长时间、高强度的高价值对局。',
  },
  {
    title: '长弓溪谷 · 物资带出',
    category: '带出',
    price: 288,
    description: '长弓溪谷常规带出服务，协助规划背包与撤离时间，稳定完成带出目标。',
  },
];

// 仅在 users 为空时写入种子数据
function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount > 0) {
    return;
  }

  const insertUser = db.prepare(
    'INSERT INTO users (username, password_hash, role, balance) VALUES (?, ?, ?, 100)'
  );
  const insertService = db.prepare(
    'INSERT INTO services (title, category, price, description, status) VALUES (?, ?, ?, ?, ?)'
  );
  const insertOrder = db.prepare(
    `INSERT INTO orders
      (order_no, user_id, service_id, server_name, quantity, remark, total_price, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const seed = db.transaction(() => {
    // 测试账号：admin / 123456（管理员）、player / 123456（普通用户）
    insertUser.run('admin', bcrypt.hashSync('123456', 10), 'admin');
    const playerId = insertUser.run('player', bcrypt.hashSync('123456', 10), 'user').lastInsertRowid;

    const insertedServices = seedServices.map((service) => {
      const id = insertService.run(
        service.title,
        service.category,
        service.price,
        service.description,
        'on'
      ).lastInsertRowid;
      return { ...service, id };
    });

    // 两条演示订单：一条待接单，一条已完成
    insertOrder.run(
      'DEMO202601010001',
      playerId,
      insertedServices[0].id,
      '国服',
      1,
      '晚上八点后开始，优先做主线任务。',
      insertedServices[0].price,
      'pending'
    );
    insertOrder.run(
      'DEMO202601010002',
      playerId,
      insertedServices[2].id,
      '亚服',
      1,
      '想顺便学习一下摸金路线。',
      insertedServices[2].price,
      'completed'
    );
  });

  seed();
  console.log(`[db] 已写入种子数据：2 个账号、${seedServices.length} 条服务、2 条演示订单`);
}

seedDatabase();

export default db;

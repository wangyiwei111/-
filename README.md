# 三角洲护航点单系统

## 项目简介

一个用于课内考核的极简全栈项目：普通用户可以浏览护航服务、提交订单、取消待接单订单；管理员可以维护服务、接单并把订单标记为已完成。

项目刻意保持简单：只有 3 张表、单端口部署、手写 CSS、不依赖外部图片和重型 UI 库。

## 技术栈

| 部分 | 技术 |
| --- | --- |
| 前端 | Vue 3 + Vite + vue-router + Pinia + axios |
| 后端 | Node.js + Express + better-sqlite3 + bcryptjs + jsonwebtoken + cors |
| 数据库 | SQLite（默认文件 `server/data/app.db`） |
| 部署 | Express 托管 `client/dist` 静态文件，同时提供 `/api`，单端口访问 |

要求 Node.js 20 或更高版本（推荐 Node.js 20 / 22 / 24 LTS），npm 使用工作区（workspaces）一次安装前后端依赖。

## 目录结构

```text
.
├─ client/                     # Vue 3 前端
│  ├─ public/favicon.svg
│  ├─ src/
│  │  ├─ api/                  # axios 封装与接口模块
│  │  │  ├─ request.js         # 自动带 token、统一错误处理、401 跳登录
│  │  │  ├─ auth.js
│  │  │  ├─ services.js
│  │  │  └─ orders.js
│  │  ├─ components/
│  │  │  ├─ AppLayout.vue      # 顶部导航 + 移动端底部导航
│  │  │  ├─ BaseModal.vue
│  │  │  ├─ OrderModal.vue
│  │  │  ├─ ServiceFormModal.vue
│  │  │  └─ PaginationBar.vue
│  │  ├─ router/index.js       # 路由与守卫
│  │  ├─ stores/user.js        # Pinia 登录状态
│  │  ├─ styles/main.css       # 深墨绿战术风样式与响应式适配
│  │  ├─ utils/                # 本地存储、时间与金额格式化
│  │  ├─ views/                # 登录、服务大厅、订单、个人中心、服务管理
│  │  ├─ App.vue
│  │  ├─ constants.js
│  │  └─ main.js
│  ├─ index.html
│  ├─ vite.config.js
│  └─ package.json
├─ server/                     # Express 后端
│  ├─ data/.gitkeep            # SQLite 文件目录（.db 已被 git 忽略）
│  ├─ src/
│  │  ├─ middleware/auth.js    # 登录鉴权、管理员鉴权
│  │  ├─ routes/auth.js        # 注册、登录、当前用户
│  │  ├─ routes/services.js    # 服务查询与管理员 CRUD
│  │  ├─ routes/orders.js      # 下单、订单查询、取消、状态流转
│  │  ├─ utils/                # 响应格式、JWT、订单号、分页
│  │  ├─ app.js                # Express 应用、静态资源、错误处理
│  │  ├─ config.js             # 读取根目录 .env
│  │  ├─ db.js                 # 建表、索引、种子数据
│  │  └─ index.js              # 启动与优雅退出
│  └─ package.json
├─ .env.example
├─ .gitignore
├─ .npmrc                      # 公开的 better-sqlite3 二进制镜像（无凭据）
├─ package-lock.json
├─ package.json                # 根目录脚本：dev / build / start
└─ README.md
```

## 本地启动步骤

1. 确认环境：`node -v` 应为 20 或更高版本，`npm -v` 可用。
2. 在项目根目录安装所有依赖（根 `package.json` 配置了 workspaces）：

   ```bash
   npm install
   ```

   > `better-sqlite3` 安装时需要下载预编译二进制包。GitHub Releases 在部分网络环境下无法直连，因此项目自带 `.npmrc`，把二进制下载地址指向 npmmirror 公开镜像。该文件只包含公开镜像地址，不含任何 token、密码或私有密钥；如果部署平台能直连 GitHub Releases，删除 `.npmrc` 即可改用官方源。npm 11 会提示 `Unknown project config "better_sqlite3_binary_host_mirror"`，这是自定义镜像键名的正常提示，不影响安装；如果 npm 的未来版本不再支持该配置，可在安装前手动设置环境变量 `npm_config_better_sqlite3_binary_host_mirror=https://registry.npmmirror.com/-/binary/better-sqlite3`，或删除 `.npmrc` 并确保网络能访问 GitHub Releases。npm 提示 `install-scripts ... not yet covered by allowScripts` 也不影响本项目，安装后可用 `node -e "require('better-sqlite3')"` 检查原生模块是否可用。

3. 复制环境变量文件（不复制也能用默认值启动，但建议复制后修改）：

   ```bash
   # Windows
   copy .env.example .env
   # macOS / Linux
   cp .env.example .env
   ```

4. 开发模式，一条命令同时启动前后端：

   ```bash
   npm run dev
   ```

   - 前端：http://localhost:5173
   - 后端：http://localhost:3000（接口前缀 `/api`）
   - Vite 会把 `/api` 请求代理到后端，浏览器里只需访问 5173 端口。

5. 生产模式（单端口）：

   ```bash
   npm run build
   npm start
   ```

   - 浏览器访问 http://localhost:3000 ，前端页面与 `/api` 接口都由 Express 提供。
   - `npm run build` 会先安装依赖（包含 Vite 等 devDependencies），再构建前端；`npm start` 只负责启动生产服务，不会自动构建，修改前端代码后需要重新执行构建。
   - 后端监听 `0.0.0.0`，端口读取 `process.env.PORT`（未设置时为 3000）。

根目录脚本：

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 用 concurrently 同时启动后端 `node --watch` 与前端 Vite |
| `npm run build` | 安装依赖（含 devDependencies）并构建前端到 `client/dist`，可单独作为平台 Build Command |
| `npm start` | 启动 Express 生产服务，监听 `0.0.0.0:$PORT`，托管 `client/dist` 和 `/api` |
| `npm run dev:server` | 只启动后端开发服务 |
| `npm run dev:client` | 只启动前端 Vite |

> 说明：开发模式的前端代理目标固定为 `http://127.0.0.1:3000`。如果修改了 `.env` 里的 `PORT`，请同步修改 `client/vite.config.js` 的 `proxy`，或者直接用 `npm run build && npm start` 走单端口模式。

## 环境变量说明

环境变量文件放在项目根目录 `.env`，`.env.example` 是可提交的示例。后端通过 `dotenv` 显式读取根目录 `.env`，不依赖启动时所在目录。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 后端监听端口；生产模式由 Express 同时提供前端和 `/api`。Render 等平台会自动注入该变量，无需手动设置 |
| `JWT_SECRET` | 开发默认值 | JWT 签名密钥。未配置时会打印警告并使用默认值，公网部署前必须修改为随机长字符串 |
| `DB_PATH` | `server/data/app.db` | SQLite 文件路径；优先读取进程环境变量，其次读取 `.env`；相对路径以项目根目录为基准，也可以写绝对路径。数据库所在目录不存在时会自动创建 |

生成随机密钥的示例（在项目根目录执行）：

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

将输出结果填入 `.env` 的 `JWT_SECRET`。`.env` 与数据库文件已在 `.gitignore` 中忽略。

## 数据库建表和种子说明

### 自动建表

后端启动时通过 `better-sqlite3` 打开数据库（目录不存在会自动创建），并执行 `CREATE TABLE IF NOT EXISTS`，自动创建 3 张表和 4 个索引：

- `users`：`id`、`username`（唯一）、`password_hash`、`role`（默认 `user`）、`balance`（默认 100）、`created_at`
- `services`：`id`、`title`、`category`、`price`、`description`、`status`（默认 `on`）、`created_at`
- `orders`：`id`、`order_no`（唯一）、`user_id`、`service_id`、`server_name`、`quantity`、`remark`、`total_price`、`status`（默认 `pending`）、`created_at`、`updated_at`
- 索引：`orders.user_id`、`orders.status`、`services.category`、`services.title`
- 外键：`orders.user_id -> users.id`、`orders.service_id -> services.id`，并启用 `foreign_keys = ON`

### 种子数据

仅当 `users` 表为空时，启动会自动写入：

- 测试账号：`admin / 123456`（管理员）、`player / 123456`（普通用户）
- 6 条服务数据，分类覆盖护航、带出、摸金、保单，价格包含 188、388、588、758、1088 等
- 2 条属于 `player` 的演示订单：1 条 `pending`、1 条 `completed`

密码使用 `bcryptjs` 哈希后存入 `password_hash`，数据库不保存明文密码。注册用户默认 `role=user`、`balance=100`。

### 重置数据库

停止后端后删除数据库文件，再重新启动即可重新建表和写入种子数据：

```bash
# 先停止 npm run dev 或 npm start
rm server/data/app.db
npm start
```

Windows 可手动删除 `server/data/app.db`（如果存在 `app.db-wal`、`app.db-shm`、`app.db-journal` 等附属文件也一并删除）。如果修改过 `DB_PATH`，删除对应路径的文件即可。

### 种子服务列表

| 标题 | 分类 | 价格 |
| --- | --- | --- |
| 烽火地带 · 绝密护航 | 护航 | 588 |
| 零号大坝 · 快速带出 | 带出 | 188 |
| 航天基地 · 摸金专线 | 摸金 | 388 |
| 绝密行动 · 保单服务 | 保单 | 758 |
| 全图尊享 · 双人护航 | 护航 | 1088 |
| 长弓溪谷 · 物资带出 | 带出 | 288 |

## 测试账号

| 用户名 | 密码 | 角色 | 说明 |
| --- | --- | --- | --- |
| `admin` | `123456` | `admin` | 可查看全部订单、接单、标记完成，可进入服务管理 |
| `player` | `123456` | `user` | 只能查看和操作自己的订单 |

登录页也直接展示了这两个测试账号，方便课程演示。登录成功后返回 JWT，前端保存在 `localStorage`。

## 权限与业务规则

- `user` / `admin` 两种角色；注册只能创建普通用户。
- 除服务列表、登录、注册、健康检查外，订单接口都必须登录。
- 普通用户只能查看自己的订单；管理员查询订单时返回全部用户订单。
- 订单状态：`pending` 待接单、`in_progress` 进行中、`completed` 已完成、`cancelled` 已取消。
- 状态流转：新订单固定为 `pending`；管理员只能按 `pending -> in_progress -> completed` 推进；用户只能取消自己的 `pending` 订单；已完成或已取消订单不能取消。
- 下单金额 = 服务单价 × 数量，下单时写入 `total_price`，后续服务改价不影响历史订单。
- 服务状态：`on` 上架、`off` 下架。服务大厅仍会展示下架服务但禁止下单，接口也会拒绝为下架服务下单。
- 管理员可以新增、编辑、上下架和删除服务；已有关联订单的服务不能直接删除（返回 409），建议改为“已下架”。这样可以避免破坏订单的历史数据。
- `balance` 目前仅用于个人中心展示，下单不扣款、取消不退款，不是真实支付功能。

## 接口列表

统一响应格式：

```json
// 成功
{ "success": true, "message": "操作成功", "data": {} }

// 失败（HTTP 状态码同时表示错误类型）
{ "success": false, "message": "错误说明" }
```

需要登录的接口在请求头携带：

```text
Authorization: Bearer <登录返回的 token>
```

分页接口返回 `data: { items, pagination: { page, pageSize, total, totalPages } }`。`page` 默认 1，`pageSize` 默认值见各接口，最大 50。订单和服务的金额字段为数字。

| 方法 | 路径 | 权限 | 说明 |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | 公开 | 注册，body：`username`、`password`；成功返回 201 及 `token`、`user`，等价于自动登录 |
| `POST` | `/api/auth/login` | 公开 | 登录，body：`username`、`password`；返回 `token` 与用户信息，JWT 有效期 7 天 |
| `GET` | `/api/auth/me` | 登录 | 获取当前用户信息（不含密码哈希） |
| `GET` | `/api/services` | 公开 | 查询服务。参数：`keyword`（匹配标题或描述）、`category`、`page=1`、`pageSize=6` |
| `POST` | `/api/services` | 管理员 | 新增服务。body：`title`、`category`、`price`、`description`、`status`（默认 `on`） |
| `PUT` | `/api/services/:id` | 管理员 | 编辑服务，可只传要修改的字段；未传字段沿用原值 |
| `DELETE` | `/api/services/:id` | 管理员 | 删除服务；如果存在关联订单返回 409 |
| `POST` | `/api/orders` | 登录 | 下单。body：`service_id`、`server_name`（选填）、`quantity`（1-99，默认 1）、`remark`（选填） |
| `GET` | `/api/orders` | 登录 | 查询订单。参数：`status`、`page=1`、`pageSize=10`；普通用户只返回自己的订单，管理员返回全部 |
| `PATCH` | `/api/orders/:id/cancel` | 登录 | 取消自己的 `pending` 订单；非本人返回 403，非 `pending` 返回 400 |
| `PATCH` | `/api/orders/:id/status` | 管理员 | 修改订单状态，body：`{ "status": "in_progress" }` 或 `{ "status": "completed" }`，必须按顺序流转 |
| `GET` | `/api/health` | 公开 | 额外提供的健康检查接口，返回服务状态与时间，便于部署探活 |

常见状态码：

- `400` 参数错误或状态流转不合法
- `401` 未登录、token 无效或过期
- `403` 已登录但没有权限（普通用户访问管理员接口、取消他人订单等）
- `404` 资源或接口不存在
- `409` 用户名重复、删除有订单关联的服务
- `500` 未预期的服务端错误（错误详情只写入服务端日志）

补充说明：

- 服务分类只允许 `护航`、`带出`、`摸金`、`保单`。
- 服务标题最长 80 字符、描述最长 500 字符；用户名 2-30 字符且不能含空格；密码 6-50 字符；区服最长 50 字符；备注最长 200 字符；数量 1-99。
- 搜索关键词使用 SQLite 参数绑定，接口不会拼接用户输入到 SQL 中。
- 管理员修改状态接口不接受 `cancelled`，取消订单请使用用户侧的取消接口（管理员只能取消自己的待接单订单）。

## 前端页面

| 路由 | 页面 | 说明 |
| --- | --- | --- |
| `/login` | 登录 / 注册 | 登录、注册切换；展示测试账号 |
| `/` | 首页 / 服务大厅 | 搜索、分类筛选、服务卡片、分页、下单弹窗（区服/数量/备注） |
| `/orders` | 我的订单 | 状态筛选、订单卡片、分页；用户取消待接单订单；管理员查看全部订单并接单/标记完成 |
| `/profile` | 个人中心 | 用户名、角色、余额、我的订单入口、管理员后台入口、退出登录 |
| `/admin/services` | 服务管理 | 仅管理员可访问；服务列表、搜索、分页、新增/编辑/删除 |

路由守卫规则：未登录访问业务页面会跳转到 `/login`（并带上 `redirect` 参数）；普通用户访问 `/admin/services` 会回到首页；已登录用户访问 `/login` 会回到首页。界面在窄屏（≤760px）显示底部导航“首页 / 订单 / 我的”，在桌面端显示顶部导航。

## 部署方式

项目是单服务结构：Express 同时托管 `client/dist` 静态页面和 `/api` 接口，只需要部署一个 Web Service，不需要单独部署前端或数据库。

### 方式一：Render 免费平台单服务部署

以下步骤使用 Render 的免费 Web Service；Railway、Zeabur 的流程相同：连接 Git 仓库，填写 Build Command、Start Command 和环境变量即可。

#### 1. 把代码推送到 GitHub

在 GitHub 新建一个空仓库（不要勾选自动生成 README），然后在本地项目根目录执行：

```bash
git init -b main
git add .
git commit -m "init: 三角洲护航点单系统"
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

`.gitignore` 已经排除了 `.env`、`node_modules`、数据库文件和 `client/dist`，推送到 GitHub 的只有源码和配置，不要把 `.env` 或数据库文件上传到仓库。

#### 2. 新建 Web Service 并连接仓库

1. 登录 [Render](https://render.com/)，进入 Dashboard；
2. 点击 **New +** → **Web Service**；
3. 选择 **Git Provider**（GitHub）并授权，选择刚才创建的仓库；
4. Root Directory 留空（使用仓库根目录），Runtime 选择 **Node**，Instance Type 选择 **Free**。

#### 3. 填写 Build Command 和 Start Command

| 配置项 | 填写内容 |
| --- | --- |
| Build Command | `npm run build` |
| Start Command | `npm start` |
| Health Check Path（可选） | `/api/health` |

根目录 `npm run build` 会先安装依赖（包含 Vite 等构建依赖），再把前端构建到 `client/dist`；`npm start` 启动 Express，监听平台注入的 `PORT`（绑定 `0.0.0.0`），同时提供前端页面和 `/api`。如果 Render 在构建前已经自动执行过一次 `npm install`，构建脚本里的安装步骤只会做一次增量检查，不影响结果。

#### 4. 配置环境变量

在 Web Service 的 **Environment Variables** 中添加：

| 变量 | 是否手动添加 | 值 / 说明 |
| --- | --- | --- |
| `JWT_SECRET` | 必须 | 随机长字符串，可在本地执行 `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` 生成 |
| `DB_PATH` | 可选 | 不填则使用默认的 `server/data/app.db`。如果挂载了持久化磁盘，填写磁盘中的绝对路径，例如 `/var/data/app.db` |
| `PORT` | 不需要 | Render 会自动注入，不要手动改成 3000 等固定端口；后端优先读取 `process.env.PORT` |

> `DB_PATH` 指向的目录不存在时，后端会自动创建。Render 免费实例没有持久化磁盘，重启或重新部署后 SQLite 文件可能被重置，详见下一节。需要长期保留数据时，请使用支持持久化磁盘的付费实例并把 `DB_PATH` 指向挂载目录中的文件，或只把本项目用于课程演示。

#### 5. 部署并访问

保存环境变量后点击 **Deploy Web Service**（或等待自动部署完成）。构建日志出现 `[server] ... 已启动` 后，在服务页面顶部获取公网地址，例如：

```text
https://<你的服务名>.onrender.com
```

自测顺序：

1. 打开公网地址，应进入登录页；
2. 访问 `https://<你的服务名>.onrender.com/api/health`，应返回 `success: true`；
3. 用测试账号 `admin / 123456` 或 `player / 123456` 登录，检查服务大厅和订单页；
4. 修改代码后 push 到 GitHub，Render 会自动重新构建部署。

#### 6. SQLite 在免费平台的重置说明

Render 免费 Web Service 的文件系统是临时的，**服务重启、平台休眠唤醒、重新部署或实例迁移后，本地文件（包括 SQLite 数据库）可能丢失**。本项目每次启动都会：

- 检查并自动创建 `users`、`services`、`orders` 表以及索引；
- 如果 `users` 表为空，自动写入种子数据：`admin / 123456`、`player / 123456`、6 条服务和 2 条演示订单。

因此即使数据库被重置，服务也能重新启动并回到初始演示数据。这适合课内考核演示，不适合存放需要长期保留的真实业务数据。

### 方式二：直接启动（自有服务器 / 本地生产验证）

在服务器上安装 Node.js 20+ 后：

```bash
npm install
cp .env.example .env
# 编辑 .env：至少修改 JWT_SECRET；按需修改 PORT
npm run build
npm start
```

浏览器访问 `http://服务器IP:PORT`。前端路由回退由 Express 处理，刷新 `/orders` 等页面不会 404。

> `npm start` 不会自动执行构建，部署或更新前端后请记得重新执行 `npm run build`。反向代理或防火墙放行 `PORT` 端口即可。

### 方式三：使用 PM2 守护进程

```bash
npm install -g pm2
npm install
cp .env.example .env
npm run build
pm2 start server/src/index.js --name delta-escort --cwd /path/to/project
pm2 save
pm2 startup
```

之后使用 `pm2 logs delta-escort` 查看日志，`pm2 restart delta-escort --update-env` 重启。更新代码后执行 `npm install && npm run build && pm2 restart delta-escort --update-env`。

### 方式四：Nginx 反向代理（自有服务器公网使用）

可以让 Node 监听 `PORT=3000`，由 Nginx 对外提供 80/443 并负责 HTTPS；防火墙只需放行 80/443，不需要把 3000 端口暴露到公网。示意配置：

```nginx
server {
    listen 80;
    server_name example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

配置 HTTPS 后建议把 80 端口重定向到 443。数据库是本地 SQLite 文件，不需要额外安装数据库服务。

## 日志说明

后端没有引入额外日志库，使用 `console.log` / `console.error` 输出到标准输出和标准错误：

- `[server]`：监听地址、访问地址、数据库路径、是否检测到 `client/dist`、关闭服务时的提示。
- `[db]`：首次写入种子数据时的提示。
- `[http]`：每条 HTTP 请求的时间（ISO 格式）、方法、路径、状态码、耗时（毫秒）。
- `[error]`：未捕获错误的时间、请求信息与错误堆栈。

不会记录密码、请求体内容或 token。

### 查看日志

- **本地开发**：直接在运行 `npm run dev` 的终端查看。
- **本地生产 / 自有服务器**：在终端直接查看，或用下面的方式写入文件（Linux 示例）：

  ```bash
  mkdir -p logs
  npm start > logs/app.log 2>&1
  ```

  这种方式不会自动轮转日志，适合课内演示。长期运行建议使用 PM2，并配合 `pm2-logrotate`，或使用系统 `logrotate` 切割文件，避免磁盘被日志占满：

  ```bash
  pm2 logs delta-escort
  pm2 install pm2-logrotate
  ```

- **Render**：进入对应的 Web Service → **Logs**，可查看构建日志和运行日志；`[server]`、`[db]`、`[http]`、`[error]` 输出都会出现在运行日志中。平台日志有保留时间限制，重要日志请及时复制或转存。

日志文件不应提交到 Git（`logs/`、`*.log`、`*.tmp` 等已在 `.gitignore` 中忽略）。

## 数据库备份说明

默认数据库文件：`server/data/app.db`。所有业务数据都在这一个文件里；如果设置了 `DB_PATH`，以下命令里的路径要换成实际数据库路径。

### 本地 / 自有服务器备份与导出

1. 推荐先停止服务（`npm start` 直接按 Ctrl+C，或 `pm2 stop delta-escort`），再复制文件。

   Linux / macOS：

   ```bash
   mkdir -p backups
   cp server/data/app.db "backups/app-$(date +%Y%m%d-%H%M%S).db"
   ```

   Windows PowerShell：

   ```powershell
   New-Item -ItemType Directory -Force backups | Out-Null
   Copy-Item server\data\app.db "backups\app-$(Get-Date -Format yyyyMMdd-HHmmss).db"
   ```

2. 如果已安装 `sqlite3` 命令行工具，也可以在服务运行时在线备份：

   ```bash
   mkdir -p backups
   sqlite3 server/data/app.db ".backup 'backups/app-$(date +%Y%m%d-%H%M%S).db'"
   ```

3. 导出的 `.db` 文件就是完整数据库，可以复制到其他机器保存，也可以按下一节恢复。备份文件不要放进 Git 仓库，也不要通过 Web 服务器公开访问。

### Render 平台的备份与导出

- **免费实例**：磁盘是临时的，重启、休眠唤醒或重新部署后 SQLite 数据可能被重置，因此不能把免费实例里的数据库当作长期备份。课程演示可以不备份；重置后首次启动会自动重新建表并写入种子数据。
- **需要保留数据**：使用支持持久化磁盘的套餐，把磁盘挂载到某个目录（例如 `/var/data`），设置 `DB_PATH=/var/data/app.db`，再按上面的 `sqlite3 .backup` 或复制文件方式将该目录中的数据库备份到外部存储。Render 是否提供 Shell、磁盘快照或导出入口取决于当前套餐和控制台功能，以平台实际提供的为准。
- 本项目的管理员接口没有额外的“导出 JSON”功能；如需带走数据，直接备份 SQLite 文件即可。

### 恢复

1. 停止后端服务；
2. 将备份文件复制回 `server/data/app.db`（或 `DB_PATH` 指向的位置），确认运行用户有读写权限；
3. 重新启动服务。

课内演示建议定期把备份文件复制到项目目录之外，避免误删项目文件夹时丢失数据。

## 公网访问注意事项

这是一个课程考核项目，默认配置优先保证“能跑起来”。放到公网前请至少注意：

1. **修改 `JWT_SECRET`**：不要使用 `.env.example` 的示例值；使用随机长字符串，修改后旧 token 会全部失效。Render 中把它配置在环境变量里，不要写进代码或提交到 Git。
2. **处理测试账号**：`admin/123456`、`player/123456` 是为了考核提供的默认账号。公网部署前应修改密码或删除这两个账号，并对注册功能做访问控制（当前注册接口公开）。数据库重置后种子账号会重新出现，这是演示行为。
3. **使用 HTTPS**：JWT 存在浏览器 `localStorage`，应通过 HTTPS 访问，避免 token 在明文网络中泄露。Render 会自动提供 HTTPS 域名；自有服务器建议用 Nginx 配置证书并开启 HSTS。
4. **限制 CORS 与访问来源**：当前 `cors()` 为方便开发允许跨域来源。若只从自己的域名访问，建议在反向代理层限制来源，或在 `server/src/app.js` 中把 `cors()` 改为只允许指定域名。
5. **只暴露必要端口**：Render 由平台负责公网入口；自有服务器让 Nginx 接管 80/443，不要直接暴露数据库文件、`.env`、备份文件或管理端口。防火墙只开放必要端口。
6. **防止暴力尝试**：项目未内置登录限流。公网可考虑在代理层使用限流、增加验证码或接入云 WAF。
7. **余额与订单是演示数据**：没有真实支付、退款和资金结算，不要把它当作真实交易系统使用。
8. **免费平台的休眠与数据重置**：Render 免费服务长时间无人访问会休眠，首次访问可能较慢；本地 SQLite 文件可能随实例重建而重置。需要持久化时使用持久化磁盘并设置 `DB_PATH`，同时配置备份。
9. **依赖与系统更新**：定期更新 Node.js 和 npm 依赖，关注 `npm audit` 提示；不要把开发服务器（Vite 5173）直接暴露到公网。
10. **管理员权限**：当前只有 `admin` 角色能访问服务管理和订单状态接口；不要把管理员 token 发给无关人员，也不要在浏览器以外的地方明文保存管理员密码。

## 常见问题

- **端口被占用**：修改 `.env` 的 `PORT`，并同步修改开发代理目标，或直接重新启动生产模式。
- **安装 `better-sqlite3` 失败**：优先使用 Node.js 20 / 22 / 24 LTS，并确认网络可下载预编译包。项目 `.npmrc` 已配置 npmmirror 二进制镜像；若镜像不可用，可删除 `.npmrc` 后重试，或安装 Python 和 C++ 构建工具从源码编译。安装完成后可执行 `node -e "require('better-sqlite3')"` 或 `npm run dev:server` 检查。
- **前端刷新后接口 404**：请通过 `npm start`（Express）访问生产页面；开发时通过 Vite 的 5173 端口访问，不要直接打开 `client/dist/index.html` 文件。
- **忘记密码 / 想重置数据**：这是课程演示项目，没有找回密码功能；可停止服务后删除数据库文件，再重新启动以恢复种子数据。
- **数据文件在哪里**：默认 `server/data/app.db`；可以通过环境变量或 `.env` 的 `DB_PATH` 修改，数据库所在目录会自动创建。
- **Render 免费实例重启后数据没了**：这是免费平台临时文件系统的正常现象。项目启动时会自动建表并写入种子数据；要保留数据请挂载持久化磁盘并设置 `DB_PATH`，同时做好备份。

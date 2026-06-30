# BabyCity 项目 Code Wiki 文档

## 目录

1. [项目概述](#项目概述)
2. [整体架构](#整体架构)
3. [技术栈](#技术栈)
4. [目录结构](#目录结构)
5. [核心模块详解](#核心模块详解)
6. [数据模型与数据库设计](#数据模型与数据库设计)
7. [API接口文档](#api接口文档)
8. [关键类与函数说明](#关键类与函数说明)
9. [依赖关系图](#依赖关系图)
10. [项目运行方式](#项目运行方式)
11. [开发指南](#开发指南)

---

## 项目概述

**BabyCity** 是一个全栈母婴电商系统，采用前后端分离架构，包含三个主要子系统：

- **NodeAPI**：后端API服务（Express + MySQL）
- **backend**：管理后台前端（Vue 3 + Element Plus + Vite）
- **test**：移动端应用（uni-app 跨平台）

### 项目定位

- **业务场景**：母婴商品电商平台
- **用户角色**：普通用户（消费者）、管理员（运营人员）
- **核心功能**：商品管理、订单管理、会员体系、营销活动、客服系统、AI助手

---

## 整体架构

### 系统架构图

```
┌─────────────────────────────────────────────────────────────┐
│                      BabyCity 系统架构                        │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐         ┌──────────────┐                  │
│  │   移动端      │         │  管理后台    │                  │
│  │  (uni-app)   │         │  (Vue 3)     │                  │
│  │              │         │              │                  │
│  │  - 商品浏览   │         │  - 商品管理   │                  │
│  │  - 购物车     │         │  - 订单管理   │                  │
│  │  - 订单下单   │         │  - 用户管理   │                  │
│  │  - 会员中心   │         │  - 数据统计   │                  │
│  └──────┬───────┘         └──────┬───────┘                  │
│         │                        │                           │
│         │    HTTP/WebSocket      │                           │
│         └────────────────────────┘                           │
│                    │                                          │
│         ┌──────────▼──────────┐                              │
│         │   NodeAPI 后端服务   │                              │
│         │   (Express.js)      │                              │
│         │                     │                              │
│         │  - RESTful API      │                              │
│         │  - WebSocket        │                              │
│         │  - JWT认证          │                              │
│         │  - RBAC权限         │                              │
│         └──────────┬──────────┘                              │
│                    │                                          │
│    ┌───────────────┼───────────────┐                         │
│    │               │               │                         │
│    ▼               ▼               ▼                         │
│ ┌────────┐   ┌──────────┐   ┌──────────┐                    │
│ │ MySQL  │   │ Redis    │   │ 小米MiMo │                    │
│ │ 数据库  │   │ (可选)   │   │ AI模型   │                    │
│ └────────┘   └──────────┘   └──────────┘                    │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### 架构特点

1. **前后端分离**：三个独立子系统，通过API通信
2. **RESTful API**：标准化的接口设计
3. **JWT认证**：无状态的身份验证机制
4. **RBAC权限**：基于角色的访问控制
5. **WebSocket**：实时通信（客服系统）
6. **ORM框架**：Sequelize操作数据库
7. **缓存策略**：Redis缓存商品/订单数据

---

## 技术栈

### 后端技术栈（NodeAPI）

| 技术 | 版本 | 用途 |
|------|------|------|
| Express.js | 4.16.1 | Web框架 |
| Sequelize | 6.37.8 | ORM数据库操作 |
| MySQL2 | 3.20.0 | 数据库驱动 |
| JWT | 9.0.3 | 身份认证 |
| bcrypt | 6.0.0 | 密码加密 |
| WebSocket (ws) | 8.20.0 | 实时通信 |
| Axios | 1.14.1 | HTTP客户端（调用AI） |
| Multer | 2.1.1 | 文件上传 |
| dotenv | 17.4.2 | 环境变量管理 |
| cors | 2.8.5 | 跨域处理 |
| compression | 1.7.4 | 响应压缩 |

### 管理后台技术栈（backend）

| 技术 | 版本 | 用途 |
|------|------|------|
| Vue 3 | 3.5.29 | 前端框架 |
| Vite | 7.3.1 | 构建工具 |
| Element Plus | 2.13.3 | UI组件库 |
| Pinia | 3.0.4 | 状态管理 |
| Vue Router | 5.0.3 | 路由管理 |
| Axios | 1.13.6 | HTTP请求 |
| ECharts | 6.0.0 | 数据可视化 |
| TailwindCSS | 3.4.19 | CSS框架 |

### 移动端技术栈（test）

| 技术 | 版本 | 用途 |
|------|------|------|
| uni-app | - | 跨平台框架 |
| Vue 3 | - | 前端框架 |
| uni-ui | - | UI组件库 |

---

## 目录结构

### 项目根目录

```
d:\babycity/
├── NodeAPI/              # 后端API服务
│   ├── bin/              # 启动脚本
│   │   └── www           # 服务入口文件
│   ├── config/           # 配置文件
│   │   └── refundConfig.js
│   ├── middlewares/      # 中间件
│   │   ├── auth.js       # JWT认证中间件
│   │   └── rate-limit.js # 请求限流
│   ├── models/           # 数据模型（Sequelize）
│   │   ├── index.js      # 模型入口与关联关系
│   │   ├── user.model.js
│   │   ├── product.model.js
│   │   ├── order.model.js
│   │   └── ...           # 其他30+模型
│   ├── modules/          # 功能模块（模块化架构）
│   │   ├── ai-assistant/ # AI助手模块
│   │   └── customer-service/ # 客服中心v2模块
│   ├── repositories/     # 数据访问层（DAL）
│   │   ├── base.repository.js
│   │   ├── product.repository.js
│   │   ├── order.repository.js
│   │   └── ...
│   ├── routes/           # 路由控制器
│   │   ├── index.js
│   │   ├── products.js
│   │   ├── orders.js
│   │   ├── users.js
│   │   └── ...
│   ├── services/         # 业务服务层
│   │   ├── aiService.js
│   │   ├── elasticsearchService.js
│   │   ├── logisticsService.js
│   │   ├── marketingService.js
│   │   ├── orderTimeoutService.js
│   │   ├── redisService.js
│   │   ├── statisticsService.js
│   │   └── webSocketService.js
│   ├── utils/            # 工具类
│   │   ├── CrudHelper.js
│   │   ├── responseHelper.js
│   │   ├── constants.js
│   │   ├── rbacInitializer.js
│   │   └── ...
│   ├── public/           # 静态资源
│   │   ├── uploads/      # 上传文件
│   │   └── image/        # 商品图片
│   ├── app.js            # Express应用配置
│   ├── package.json      # 依赖配置
│   └── .env.example      # 环境变量示例
│
├── backend/              # 管理后台前端
│   ├── src/
│   │   ├── api/          # API封装
│   │   │   ├── product.js
│   │   │   ├── order.js
│   │   │   ├── user.js
│   │   │   └── ...
│   │   ├── components/   # 公共组件
│   │   ├── layouts/      # 布局组件
│   │   ├── router/       # 路由配置
│   │   ├── stores/       # Pinia状态管理
│   │   ├── utils/        # 工具函数
│   │   │   ├── request.js    # Axios封装
│   │   │   ├── auth.js       # 认证工具
│   │   │   ├── permission.js # 权限检查
│   │   │   └── webSocket.js  # WebSocket
│   │   ├── views/        # 页面组件
│   │   │   ├── product/      # 商品管理
│   │   │   ├── order/        # 订单管理
│   │   │   ├── user/         # 用户管理
│   │   │   ├── statistics/   # 数据统计
│   │   │   ├── cms/          # 内容管理
│   │   │   ├── service/      # 客服中心
│   │   │   └── ai-assistant/ # AI助手
│   │   ├── App.vue       # 根组件
│   │   ├── main.js       # 应用入口
│   │   └── style.css     # 全局样式
│   ├── vite.config.js    # Vite配置
│   ├── package.json
│   └── index.html
│
├── test/                 # 移动端应用
│   ├── pages/            # 页面组件
│   │   ├── index/        # 首页
│   │   ├── cate/         # 分类页
│   │   ├── cart/         # 购物车
│   │   ├── my/           # 个人中心
│   │   ├── product/      # 商品详情
│   │   ├── order/        # 订单相关
│   │   ├── address/      # 地址管理
│   │   └── ...
│   ├── utils/            # 工具函数
│   │   ├── request.js    # uni.request封装
│   │   ├── config.js     # 配置管理
│   │   └── imageUrl.js   # 图片处理
│   ├── static/           # 静态资源
│   ├── App.vue           # 根组件
│   ├── main.js           # 应用入口
│   ├── pages.json        # 页面路由配置
│   └── manifest.json     # 应用配置
│
├── package.json          # 根目录依赖
└── .gitignore
```

---

## 核心模块详解

### 1. 后端核心模块（NodeAPI）

#### 1.1 认证与权限模块

**文件位置**：`NodeAPI/middlewares/auth.js`

**核心功能**：
- JWT Token验证
- Token黑名单管理（注销功能）
- 权限检查（RBAC）
- 角色验证
- 数据范围过滤

**关键函数**：

```javascript
// JWT认证中间件
authenticateToken(req, res, next)
  - 验证Bearer Token
  - 检查Token黑名单
  - 解析用户信息
  - 验证用户存在性

// 权限验证中间件
requirePermission(permissionName)
  - 检查用户是否拥有指定权限
  - 超级管理员拥有所有权限

// 角色验证中间件
requireRole(roleName)
  - 检查用户是否拥有指定角色

// 数据范围中间件
dataScopeFilter(req, res, next)
  - 为商家用户添加数据过滤条件
  - 支持self/custom/all三种范围
```

#### 1.2 商品管理模块

**路由文件**：`NodeAPI/routes/products.js`

**核心功能**：
- 商品CRUD操作
- 商品图片管理
- 商品搜索与分页
- 库存管理与预警
- Redis缓存优化
- 限时特惠价格处理

**关键接口**：

| 接口 | 方法 | 功能 |
|------|------|------|
| `/products` | POST | 新增商品（需权限） |
| `/products/list` | GET | 商品分页列表（支持缓存） |
| `/products/search` | GET | 商品搜索 |
| `/products/:id` | GET | 商品详情（支持浏览历史） |
| `/products/:id` | PUT | 编辑商品（需权限） |
| `/products/:id` | DELETE | 删除商品（需权限） |
| `/products/batch-update` | PUT | 批量更新商品 |
| `/products/batch` | DELETE | 批量删除商品 |
| `/products/stock-alerts` | GET | 库存预警信息 |

**缓存策略**：
- 商品列表缓存（按页码+分类）
- 商品详情缓存（单个商品）
- 状态变更时自动清除缓存

#### 1.3 订单管理模块

**路由文件**：`NodeAPI/routes/orders.js`

**核心功能**：
- 订单创建（含价格验证、防篡改）
- 订单状态流转
- 支付处理（模拟）
- 确认收货
- 取消订单
- 退款申请与审核
- 订单批量操作

**安全机制**：
- **P2价格防篡改**：后端重新验证商品价格
- **M1订单号防预测**：使用UUID生成订单号
- **M3地址验证**：验证地址归属权
- **M4幂等性检查**：防止重复支付回调

**退款流程**：
```
用户申请退款 → 订单状态变为refunding → 
管理员审核（approve/reject/cancel） → 
审核通过：订单状态变为refunded，库存恢复
审核拒绝：订单状态回退到原始状态
用户撤销：订单状态回退，退款记录取消
```

**关键函数**：

```javascript
// 创建订单（含安全验证）
router.post('/', authenticateToken, async (req, res) => {
  // 1. 价格防篡改验证
  // 2. 优惠券验证与折扣计算
  // 3. 会员等级折扣计算
  // 4. 地址归属验证
  // 5. UUID订单号生成
  // 6. 事务性创建订单
  // 7. 优惠券核销
  // 8. 购物车清理（非立即购买）
})

// 退款申请（事务处理）
router.post('/:id/refund/request', authenticateToken, async (req, res) => {
  // 1. 验证订单状态
  // 2. 创建退款记录（tb_refund）
  // 3. 更新订单状态为refunding
  // 4. 记录操作日志
  // 5. 事务提交
})

// 确认收货（状态流转）
router.post('/:id/confirm', authenticateToken, async (req, res) => {
  // shipped → delivered → completed
})
```

#### 1.4 用户管理模块

**路由文件**：`NodeAPI/routes/users.js`

**核心功能**：
- 用户/管理员登录（支持双表）
- 用户注册
- 密码修改
- Token注销（黑名单）
- 用户信息管理
- 会员等级自动升级
- 用户资产查询（积分、优惠券）

**登录流程**：
```javascript
router.post('/login', loginRateLimit, async (req, res) => {
  // 1. 先尝试管理员表登录
  // 2. 如果失败，尝试用户表登录
  // 3. 生成JWT Token（7天有效期）
  // 4. 登录成功后自动检查会员等级升级
  // 5. 返回用户信息+Token
})
```

**会员等级升级**：
```javascript
// 自动升级逻辑
userDal.autoUpgradeLevel(userId)
  - 根据积分计算应达等级
  - 查询tb_member_level配置
  - 更新用户等级
  - 记录升级日志
```

#### 1.5 客服中心模块（v2架构）

**模块位置**：`NodeAPI/modules/customer-service/`

**架构特点**：
- 模块化设计（独立目录）
- 分层架构（Controller/Service/Repository/Model）
- WebSocket实时通信
- 工单系统
- AI自动回复
- 快捷回复模板

**目录结构**：
```
customer-service/
├── controller/      # 控制器
│   ├── chat.controller.js
│   ├── ticket.controller.js
│   ├── knowledge.controller.js
│   └── rating.controller.js
├── service/         # 业务逻辑
│   ├── chat.service.js
│   ├── ticket.service.js
│   ├── ai-reply.service.js
│   └── assignment.service.js
├── repository/      # 数据访问
│   ├── session.repo.js
│   ├── ticket.repo.js
│   ├── chat-message.repo.js
├── model/           # 数据模型
│   ├── session.model.js
│   ├── ticket.model.js
│   ├── agent.model.js
│   ├── knowledge.model.js
├── router/          # 路由
│   ├── admin.router.js
│   ├── user.router.js
│   └ public.router.js
└── index.js         # 模块入口
```

**路由注册**：
```javascript
// 在app.js中注册（必须在v1之前）
registerCsRoutes(app, '/customer-service/v2')
```

#### 1.6 AI助手模块

**模块位置**：`NodeAPI/modules/ai-assistant/`

**核心功能**：
- AI对话（小米MiMo模型）
- 会话管理
- 用户偏好设置
- 对话历史记录

**配置**（`.env.example`）：
```bash
MIMO_API_KEY=sk-your-mimo-api-key
MIMO_MODEL=mimo-v2-pro
MIMO_BASE_URL=https://token-plan-cn.xiaomimimo.com/v1
MIMO_TIMEOUT=15000
```

**关键文件**：
- `ai-assistant.router.js`：路由定义
- `ai-assistant.service.js`：AI调用逻辑
- `chat-history.model.js`：对话记录模型
- `session.model.js`：会话模型

---

### 2. 前端核心模块（backend）

#### 2.1 路由配置

**文件位置**：`backend/src/router/index.js`

**路由结构**：
```javascript
const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', component: LoginView, meta: { requiresAuth: false } },
  { path: '/register', component: RegisterView, meta: { requiresAuth: false } },
  {
    path: '/main',
    component: MainLayout,
    redirect: '/main/data-screen',
    children: [
      { path: 'data-screen', component: DataScreenView },
      { path: 'product/list', component: ProductListView },
      { path: 'product/category', component: ProductCategoryView },
      { path: 'order', children: [
        { path: '', component: OrderListView },
        { path: 'refund', component: RefundManagementView }
      ]},
      { path: 'user/index', component: UserListView },
      { path: 'marketing/coupon', component: CouponView },
      { path: 'service', component: CustomerServiceView },
      { path: 'ai-assistant', component: AIAssistantView },
      { path: 'homepage', children: [
        { path: 'banner', component: BannerView },
        { path: 'quick-entry', component: QuickEntryView },
        { path: 'notice', component: NoticeView },
        { path: 'flash-sale', component: FlashSaleView },
        { path: 'recommend', component: RecommendView }
      ]}
    ]
  }
]
```

**路由守卫**：
```javascript
router.beforeEach((to, from) => {
  // 1. 检查页面是否需要认证
  // 2. 验证用户信息和Token
  // 3. 未登录重定向到登录页
  // 4. 记录原始目标路径（用于登录后跳回）
})
```

#### 2.2 状态管理（Pinia）

**文件位置**：`backend/src/stores/`

**主要Store**：
- `settings.js`：系统设置状态
- `tabs.js`：标签页管理
- `order.js`：订单状态管理

**持久化配置**：
```javascript
// main.js
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)  // 状态持久化到localStorage
```

#### 2.3 HTTP请求封装

**文件位置**：`backend/src/utils/request.js`

**核心功能**：
- Axios实例配置
- 请求拦截（添加Token、防重复）
- 响应拦截（错误处理、401跳转）
- 本地认证预检（第二道防线）
- 请求队列管理

**认证预检**：
```javascript
const preCheckAuth = (url) => {
  // 需要认证的接口路径白名单
  const AUTH_REQUIRED_PATHS = ['/api/orders', '/api/user', '/api/cart', '/api/address']
  
  // 检查本地是否有Token
  if (isAuthRequired(url)) {
    const token = localStorage.getItem('token')
    if (!token) {
      return false  // 拒绝请求发出
    }
  }
  return true
}
```

**错误处理**：
```javascript
// 401未授权处理
const handleUnauthorized = () => {
  localStorage.removeItem('token')
  sessionStorage.removeItem('token')
  localStorage.removeItem('user')
  router.push('/login')
}
```

---

### 3. 移动端核心模块（test）

#### 3.1 页面配置

**文件位置**：`test/pages.json`

**页面列表**：
```json
{
  "pages": [
    { "path": "pages/index/index" },
    { "path": "pages/cate/cate" },
    { "path": "pages/cart/cart" },
    { "path": "pages/my/my" },
    { "path": "pages/auth/login", "style": { "navigationBarTitleText": "用户登录" } },
    { "path": "pages/product/detail" },
    { "path": "pages/order/list", "meta": { "requiresAuth": true } },
    { "path": "pages/order/confirm", "meta": { "requiresAuth": true } },
    { "path": "pages/order/payment", "meta": { "requiresAuth": true } },
    { "path": "pages/refund/list", "meta": { "requiresAuth": true } },
    { "path": "pages/address/list" },
    { "path": "pages/ai-assistant/index", "meta": { "requiresAuth": true } },
    { "path": "pages/coupon/list", "meta": { "requiresAuth": true } },
    { "path": "pages/baby/list", "meta": { "requiresAuth": true } }
  ],
  "tabBar": {
    "list": [
      { "pagePath": "pages/index/index", "text": "首页" },
      { "pagePath": "pages/cate/cate", "text": "分类" },
      { "pagePath": "pages/cart/cart", "text": "购物车" },
      { "pagePath": "pages/my/my", "text": "我的" }
    ]
  }
}
```

#### 3.2 配置管理

**文件位置**：`test/utils/config.js`

**核心功能**：
- 远程配置加载（`/cms/config/bootstrap`）
- 本地缓存策略（5分钟有效期）
- 订单状态配置动态获取
- UI文案动态配置
- 系统配置读取

**配置管理器**：
```javascript
const configManager = {
  async init() {
    // 从后端加载配置
    // 失败时使用本地缓存
  },
  
  getOrderStatus(code) {
    // 获取订单状态显示文本和颜色
  },
  
  getOrderTabs() {
    // 获取订单Tab配置
  },
  
  getMyMenus() {
    // 获取"我的"页面菜单配置
  },
  
  getUiCopy(page, element) {
    // 获取UI文案
  }
}
```

#### 3.3 HTTP请求封装

**文件位置**：`test/utils/request.js`

**核心功能**：
- uni.request封装
- Token自动添加
- 加载提示
- 错误处理

```javascript
const request = (options) => {
  const token = uni.getStorageSync('token')
  
  return new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + options.url,
      method: options.method || 'GET',
      data: options.params || options.data,
      header: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : undefined
      },
      success: (res) => resolve(res.data),
      fail: (err) => reject(err)
    })
  })
}
```

---

## 数据模型与数据库设计

### 数据库配置

**数据库**：MySQL 5.7+
**库名**：`dbbabycity`
**ORM**：Sequelize 6.37.8

### 核心数据模型

#### 1. 用户模型（tb_user）

**文件**：`NodeAPI/models/user.model.js`

**字段**：
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键（自增） |
| username | VARCHAR(50) | 用户名（唯一） |
| password | VARCHAR(255) | 密码（bcrypt加密） |
| phone | VARCHAR(20) | 手机号 |
| email | VARCHAR(100) | 邮箱 |
| avatar | VARCHAR(255) | 头像URL |
| level | INT | 会员等级 |
| points | INT | 积分 |
| walletBalance | DECIMAL(10,2) | 钱包余额 |
| isactive | BOOLEAN | 是否激活 |
| role | VARCHAR(20) | 角色 |

**索引**：
- `username`（唯一索引）
- `phone`（普通索引）
- `email`（普通索引）

#### 2. 商品模型（tb_product）

**文件**：`NodeAPI/models/product.model.js`

**字段**：
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键 |
| name | VARCHAR(100) | 商品名称 |
| description | TEXT | 商品描述 |
| price | DECIMAL(10,2) | 价格 |
| stock | INT | 库存 |
| isup | BOOLEAN | 是否上架 |
| protype_id | INT | 分类ID（外键） |
| shelfLife | VARCHAR(50) | 保质期 |
| stockAlertThreshold | INT | 库存预警阈值 |

**关联关系**：
- `belongsTo(Protype)`：属于某个分类
- `hasMany(Image)`：有多张图片
- `hasMany(Comment)`：有多条评论
- `hasMany(BrowsingHistory)`：有多条浏览记录

#### 3. 订单模型（tb_order）

**文件**：`NodeAPI/models/order.model.js`

**字段**：
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键 |
| orderNo | VARCHAR(50) | 订单号（唯一） |
| user_id | INT | 用户ID（外键） |
| status | VARCHAR(30) | 订单状态 |
| totalAmount | DECIMAL(10,2) | 订单总额 |
| userName | VARCHAR(50) | 收货人姓名 |
| userPhone | VARCHAR(20) | 收货人电话 |
| shippingAddress | VARCHAR(255) | 收货地址 |
| paymentMethod | VARCHAR(20) | 支付方式 |
| transactionId | VARCHAR(50) | 交易流水号 |
| trackingNo | VARCHAR(50) | 物流单号 |
| carrier | VARCHAR(50) | 物流公司 |
| memberDiscount | DECIMAL(10,2) | 会员折扣 |
| memberDiscountRate | INT | 会员折扣率 |
| discountBreakdown | JSON | 折扣明细 |

**订单状态枚举**：
- `pending_payment`：待付款
- `payment_confirmed`：已付款
- `pending_shipment`：待发货
- `shipped`：已发货
- `delivered`：已收货
- `completed`：已完成
- `cancelled`：已取消
- `refunding`：退款中
- `refunded`：已退款

**关联关系**：
- `belongsTo(User)`：属于某个用户
- `hasMany(OrderItem)`：有多个订单项
- `hasMany(Comment)`：有多条评论
- `hasMany(Refund)`：有退款记录

#### 4. 退款模型（tb_refund）

**文件**：`NodeAPI/models/refund.model.js`

**字段**：
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键 |
| refundNo | VARCHAR(50) | 退款单号 |
| orderId | INT | 订单ID（外键） |
| userId | INT | 用户ID |
| refundType | VARCHAR(20) | 退款类型 |
| refundAmount | DECIMAL(10,2) | 退款金额 |
| reason | TEXT | 退款原因 |
| reasonCategory | VARCHAR(50) | 原因分类 |
| images | JSON | 证据图片 |
| status | VARCHAR(20) | 退款状态 |
| reviewerId | INT | 审核人ID |
| reviewRemark | TEXT | 审核备注 |
| reviewedAt | DATETIME | 审核时间 |
| refundedAt | DATETIME | 退款完成时间 |

**退款状态**：
- `pending`：待审核
- `approved`：已通过
- `rejected`：已拒绝
- `cancelled`：已撤销

#### 5. 客服中心模型（v2）

**Session模型**（`tb_cs_session`）：
- 会话管理
- 用户关联
- 状态跟踪

**Ticket模型**（`tb_cs_ticket`）：
- 工单管理
- 分配记录
- 优先级设置

**Message模型**（`tb_cs_message`）：
- 聊天消息
- 消息类型
- 发送者信息

**Agent模型**（`tb_cs_agent`）：
- 客服代理
- 状态管理
- 统计信息

#### 6. CMS内容管理模型

**Banner模型**（`tb_banner`）：
- 轮播图管理
- 排序控制
- 链接配置

**QuickEntry模型**（`tb_quick_entry`）：
- 快捷入口
- 图标配置
- 跳转链接

**FlashSale模型**（`tb_flash_sale`）：
- 限时特惠
- 时间控制
- 库存管理

**RecommendConfig模型**（`tb_recommend_config`）：
- 推荐位配置
- 商品关联

### 模型关联关系图

```
User (用户)
  ├── hasMany → Address (地址)
  ├── hasMany → Order (订单)
  ├── hasMany → Cart (购物车)
  ├── hasMany → Comment (评论)
  ├── hasMany → Baby (宝宝信息)
  ├── hasMany → BrowsingHistory (浏览历史)
  ├── hasMany → CsSession (客服会话)
  └── hasMany → Refund (退款)

Product (商品)
  ├── belongsTo → Protype (分类)
  ├── hasMany → Image (图片)
  ├── hasMany → Comment (评论)
  ├── hasMany → BrowsingHistory (浏览历史)
  └── hasMany → RecommendItem (推荐商品)

Order (订单)
  ├── belongsTo → User (用户)
  ├── hasMany → OrderItem (订单项)
  ├── hasMany → Comment (评论)
  ├── hasMany → Refund (退款)
  └── hasMany → OrderLog (操作日志)

Admin (管理员)
  ├── belongsToMany → Role (角色) [through: AdminRole]
  └── hasOne → CsAgent (客服代理)

Role (角色)
  ├── belongsToMany → Admin (管理员) [through: AdminRole]
  └── belongsToMany → Permission (权限) [through: RolePermission]

CsTicket (工单)
  ├── belongsTo → CsSession (会话)
  ├── belongsTo → User (用户)
  ├── belongsTo → CsAgent (客服代理)
  ├── hasMany → CsMessage (消息)
  ├── hasMany → CsRating (评价)
  └── hasMany → CsAssignment (分配记录)
```

---

## API接口文档

### 接口规范

**基础URL**：`http://localhost:3000`

**响应格式**：
```json
{
  "code": 200,
  "message": "成功",
  "data": {}
}
```

**分页响应格式**：
```json
{
  "code": 200,
  "message": "成功",
  "data": {
    "list": [],
    "pagination": {
      "total": 100,
      "page": 1,
      "limit": 10,
      "pages": 10
    }
  }
}
```

### 认证接口

#### 登录

**接口**：`POST /users/login`

**请求参数**：
```json
{
  "username": "admin",
  "password": "123456"
}
```

**响应**：
```json
{
  "code": 200,
  "message": "管理员登录成功",
  "data": {
    "id": 1,
    "username": "admin",
    "role": "superadmin",
    "type": "admin",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### 注册

**接口**：`POST /users/register`

**请求参数**：
```json
{
  "username": "user1",
  "password": "123456",
  "phone": "13800138000",
  "email": "user@example.com",
  "role": "user"
}
```

#### 退出登录

**接口**：`POST /users/logout`

**请求头**：
```
Authorization: Bearer <token>
```

**功能**：将Token加入黑名单

### 商品接口

#### 商品列表

**接口**：`GET /products/list`

**请求参数**：
- `currentPage`：页码（默认1）
- `pageSize`：每页数量（默认10）
- `protype_id`：分类ID（可选）

**响应**：
```json
{
  "code": 200,
  "message": "获取列表成功",
  "data": {
    "list": [
      {
        "id": 1,
        "name": "婴儿奶粉",
        "price": 199.00,
        "stock": 100,
        "isup": true,
        "images": ["url1", "url2"],
        "protype": { "id": 1, "name": "奶粉" }
      }
    ],
    "pagination": { "total": 50, "page": 1, "limit": 10 }
  }
}
```

#### 商品详情

**接口**：`GET /products/:id`

**响应**：
```json
{
  "code": 200,
  "message": "获取详情成功",
  "data": {
    "id": 1,
    "name": "婴儿奶粉",
    "description": "产品描述...",
    "price": 199.00,
    "stock": 100,
    "images": ["url1", "url2"],
    "protype": { "id": 1, "name": "奶粉" },
    "flashSalePrice": 159.00,  // 限时特惠价格（如果有）
    "originalPrice": 199.00,
    "comments": []
  }
}
```

#### 新增商品

**接口**：`POST /products`

**权限**：`product:create`

**请求头**：
```
Authorization: Bearer <token>
```

**请求参数**：
```json
{
  "name": "婴儿奶粉",
  "description": "产品描述",
  "price": 199.00,
  "stock": 100,
  "isup": true,
  "protype_id": 1,
  "shelfLife": "18个月",
  "stockAlertThreshold": 10
}
```

**文件上传**：支持多图片上传（`multipart/form-data`）

### 订单接口

#### 创建订单

**接口**：`POST /orders`

**认证**：需要Token

**请求参数**：
```json
{
  "orderData": {
    "addressId": 1,
    "totalAmount": 599.00,
    "freightAmount": 10.00,
    "discountAmount": 50.00,
    "orderSource": "cart"
  },
  "items": [
    { "id": 1, "name": "商品1", "price": 199.00, "quantity": 2 },
    { "id": 2, "name": "商品2", "price": 200.00, "quantity": 1 }
  ],
  "couponData": { "couponId": 5 },
  "timestamp": 1234567890
}
```

**安全验证**：
- 后端重新验证商品价格
- 优惠券有效性验证
- 地址归属验证
- UUID订单号生成

#### 订单列表

**接口**：`GET /orders`

**认证**：需要Token

**请求参数**：
- `currentPage`：页码
- `pageSize`：每页数量
- `status`：订单状态（可选）
- `statuses`：多状态筛选（逗号分隔）
- `keyword`：搜索关键词
- `startDate`：开始日期
- `endDate`：结束日期

**权限**：
- 普通用户：仅查看自己的订单
- 管理员：查看所有订单

#### 订单详情

**接口**：`GET /orders/:id`

**认证**：需要Token

**权限验证**：
- 普通用户：仅查看自己的订单
- 管理员：可查看所有订单

#### 取消订单

**接口**：`POST /orders/:id/cancel`

**认证**：需要Token

**权限**：仅订单所有者可取消

**允许状态**：`pending_payment`、`payment_confirmed`、`pending_shipment`

**功能**：
- 更新订单状态为`cancelled`
- 恢复商品库存
- 记录操作日志

#### 确认收货

**接口**：`POST /orders/:id/confirm`

**认证**：需要Token

**权限**：仅订单所有者可确认

**状态流转**：`shipped` → `delivered` → `completed`

#### 申请退款

**接口**：`POST /orders/:id/refund/request`

**认证**：需要Token

**请求参数**：
```json
{
  "reason": "商品质量问题",
  "reasonCategory": "quality",
  "refundType": "full",
  "images": ["url1", "url2"]
}
```

**流程**：
1. 创建退款记录（`tb_refund`）
2. 更新订单状态为`refunding`
3. 记录操作日志
4. 事务提交

#### 审核退款

**接口**：`POST /orders/:id/refund/approve`

**认证**：需要Token（管理员）

**功能**：
- 更新退款状态为`approved`
- 更新订单状态为`refunded`
- 恢复商品库存

#### 拒绝退款

**接口**：`POST /orders/:id/refund/reject`

**认证**：需要Token（管理员）

**请求参数**：
```json
{
  "remark": "拒绝原因"
}
```

**功能**：
- 更新退款状态为`rejected`
- 订单状态回退到原始状态

#### 撤销退款

**接口**：`POST /orders/:id/refund/cancel`

**认证**：需要Token（用户或管理员）

**功能**：
- 更新退款状态为`cancelled`
- 订单状态回退到原始状态

### 用户接口

#### 用户资产

**接口**：`GET /users/:id/assets`

**响应**：
```json
{
  "code": 200,
  "data": {
    "walletBalance": 100.00,
    "points": 500,
    "couponCount": 3,
    "availableCoupons": 10
  }
}
```

#### 会员等级同步

**接口**：`GET /users/me/level-sync`

**响应**：
```json
{
  "code": 200,
  "data": {
    "userId": 1,
    "level": 2,
    "points": 500,
    "currentLevelInfo": {
      "name": "银卡会员",
      "discountRate": 95,
      "benefits": "..."
    },
    "nextLevelInfo": {
      "level": 3,
      "name": "金卡会员",
      "minPoints": 1000,
      "pointsNeeded": 500
    }
  }
}
```

### 客服接口（v2）

#### 创建会话

**接口**：`POST /customer-service/v2/sessions`

**认证**：需要Token

#### 发送消息

**接口**：`POST /customer-service/v2/sessions/:sessionId/messages`

**认证**：需要Token

**请求参数**：
```json
{
  "content": "您好，我想咨询...",
  "type": "text"
}
```

#### 创建工单

**接口**：`POST /customer-service/v2/tickets`

**认证**：需要Token

#### AI自动回复

**接口**：`POST /customer-service/v2/sessions/:sessionId/ai-reply`

**认证**：需要Token

---

## 关键类与函数说明

### 后端工具类

#### CrudHelper

**文件**：`NodeAPI/utils/CrudHelper.js`

**功能**：通用CRUD操作封装

**方法**：
```javascript
CrudHelper.create(Model, data, uniqueField)
  // 创建记录，处理唯一约束冲突

CrudHelper.updateById(Model, id, data)
  // 根据ID更新记录

CrudHelper.deleteById(Model, id)
  // 根据ID删除记录

CrudHelper.filterUpdateData(data, allowedFields)
  // 过滤允许更新的字段
```

#### responseHelper

**文件**：`NodeAPI/utils/responseHelper.js`

**功能**：统一响应格式

**方法**：
```javascript
responseHelper.success(res, data, message, code)
  // 成功响应

responseHelper.error(res, message, code, data)
  // 错误响应

responseHelper.paginate(res, data, total, page, limit, message)
  // 分页响应
```

#### base.repository

**文件**：`NodeAPI/repositories/base.repository.js`

**功能**：通用数据访问层工厂

**方法**：
```javascript
createPaginatedFinder(Model, defaultOrder)
  // 创建分页查询函数

createByIdFinder(Model, entityName)
  // 创建ID查询函数

createCreator(Model, allowedFields, uniqueFieldName)
  // 创建新增函数

createUpdater(Model, allowedFields)
  // 创建更新函数

createDeleter(Model)
  // 创建删除函数
```

### 后端服务类

#### redisService

**文件**：`NodeAPI/services/redisService.js`

**功能**：Redis缓存服务

**方法**：
```javascript
getCachedProduct(productId)
  // 获取缓存的商品详情

cacheProduct(product)
  // 缓存商品详情

getCachedProductList(listKey)
  // 获取缓存的商品列表

cacheProductList(listKey, result)
  // 缓存商品列表

clearProductCache(productId)
  // 清除单个商品缓存

clearAllProductCaches()
  // 清除所有商品缓存
```

#### orderTimeoutService

**文件**：`NodeAPI/services/orderTimeoutService.js`

**功能**：订单超时自动取消

**方法**：
```javascript
startOrderTimeoutTask()
  // 启动定时任务（每60秒）

checkAndCancelTimeoutOrders()
  // 检查并取消超时订单
```

#### statisticsService

**文件**：`NodeAPI/services/statisticsService.js`

**功能**：统计数据生成

**方法**：
```javascript
getUserOrderStatusCounts(userId)
  // 获取用户订单状态数量统计

getSalesStatistics(startDate, endDate)
  // 获取销售统计

getUserBehaviorAnalysis(userId)
  // 用户行为分析
```

#### webSocketService

**文件**：`NodeAPI/services/webSocketService.js`

**功能**：WebSocket服务管理

**方法**：
```javascript
initialize(server)
  // 初始化WebSocket服务

broadcast(message)
  // 广播消息

sendToUser(userId, message)
  // 发送消息给指定用户
```

### 前端工具类

#### request.js（backend）

**文件**：`backend/src/utils/request.js`

**功能**：Axios请求封装

**特性**：
- 请求拦截（Token添加）
- 响应拦截（错误处理）
- 本地认证预检
- 请求队列管理
- 重复请求取消

#### auth.js（backend）

**文件**：`backend/src/utils/auth.js`

**功能**：认证工具

**方法**：
```javascript
getToken()
  // 获取Token

setToken(token)
  // 设置Token

removeToken()
  // 移除Token

getUserInfo()
  // 获取用户信息
```

#### permission.js（backend）

**文件**：`backend/src/utils/permission.js`

**功能**：权限检查

**方法**：
```javascript
hasPermission(permission)
  // 检查是否拥有权限

hasRole(role)
  // 检查是否拥有角色
```

#### config.js（test）

**文件**：`test/utils/config.js`

**功能**：配置管理器

**特性**：
- 远程配置加载
- 本地缓存策略
- 订单状态配置
- UI文案配置

---

## 依赖关系图

### 后端模块依赖关系

```
app.js
  ├── routes/
  │   ├── products.js
  │   │   ├── repositories/product.repository.js
  │   │   ├── repositories/image.repository.js
  │   │   ├── services/redisService.js
  │   │   ├── utils/responseHelper.js
  │   │   └── middlewares/auth.js
  │   ├── orders.js
  │   │   ├── repositories/order.repository.js
  │   │   ├── repositories/user.repository.js
  │   │   ├── repositories/address.repository.js
  │   │   ├── repositories/coupon.repository.js
  │   │   ├── services/marketingService.js
  │   │   ├── services/statisticsService.js
  │   │   ├── utils/constants.js
  │   │   └── config/refundConfig.js
  │   └── users.js
  │   │   ├── repositories/user.repository.js
  │   │   ├── repositories/admin.repository.js
  │   │   ├── services/tokenBlacklistService.js
  │   │   └── middlewares/rate-limit.js
  │   └── customerService.js
  │   │   └── modules/customer-service/
  │   └── ai.js
  │   │   └ modules/ai-assistant/
  │   └── ...
  ├── models/index.js
  │   ├── user.model.js
  │   ├── product.model.js
  │   ├── order.model.js
  │   ├── ... (30+ models)
  │   └ modules/customer-service/model/
  │   └ modules/ai-assistant/model/
  ├── services/
  │   ├── orderTimeoutService.js
  │   ├── autoCancelService.js
  │   ├── elasticsearchService.js
  │   └── webSocketService.js
  └── utils/
      ├── CrudHelper.js
      ├── responseHelper.js
      ├── constants.js
      └ rbacInitializer.js
```

### 前端模块依赖关系

```
main.js
  ├── App.vue
  ├── router/index.js
  │   └ views/
  │       ├── product/
  │       ├── order/
  │       ├── user/
  │       ├── statistics/
  │       └── ...
  ├── stores/
  │   ├── settings.js
  │   ├── tabs.js
  │   └ order.js
  └── utils/
      ├── request.js
      │   └ axios
      │   └ router
      ├── auth.js
      ├── permission.js
      ├── webSocket.js
      └ emitter.js
```

### 数据模型依赖关系

```
models/index.js
  ├── Sequelize实例
  ├── 模型定义（30+）
  ├── 关联关系建立
  │   ├── User ↔ Address (1:N)
  │   ├── User ↔ Order (1:N)
  │   ├── User ↔ Cart (1:N)
  │   ├── Product ↔ Protype (N:1)
  │   ├── Product ↔ Image (1:N)
  │   ├── Order ↔ OrderItem (1:N)
  │   ├── Admin ↔ Role (N:M)
  │   ├── Role ↔ Permission (N:M)
  │   └── ... (更多关联)
  └── 模型导出
```

---

## 项目运行方式

### 环境要求

- **Node.js**：20.19.0+ 或 22.12.0+
- **MySQL**：5.7+
- **Redis**：可选（用于缓存）
- **操作系统**：Windows/Linux/Mac

### 后端启动

#### 1. 配置环境变量

复制`.env.example`为`.env`并配置：

```bash
# JWT配置
JWT_SECRET=your-secret-key-change-this-in-production
JWT_EXPIRES_IN=24h

# 数据库配置
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your-password
DB_NAME=dbbabycity
DB_PORT=3306

# AI配置
MIMO_API_KEY=sk-your-mimo-api-key
MIMO_MODEL=mimo-v2-pro
MIMO_BASE_URL=https://token-plan-cn.xiaomimimo.com/v1
MIMO_TIMEOUT=15000
```

#### 2. 创建数据库

```sql
CREATE DATABASE dbbabycity CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

#### 3. 安装依赖

```bash
cd NodeAPI
npm install
```

#### 4. 启动服务

**开发模式**（自动重启）：
```bash
npm run dev
```

**生产模式**：
```bash
npm start
```

**测试模式**：
```bash
npm test
npm run test:coverage
```

#### 5. 初始化数据

服务启动时自动执行：
- 数据库表结构同步
- 超级管理员初始化
- Elasticsearch索引初始化
- 订单超时任务启动

### 管理后台启动

#### 1. 安装依赖

```bash
cd backend
npm install
```

#### 2. 启动开发服务器

```bash
npm run dev
```

访问：`http://localhost:8080`

#### 3. 生产构建

```bash
npm run build
npm run preview
```

### 移动端启动

#### 1. 安装HBuilderX

下载地址：https://www.dcloud.io/hbuilderx.html

#### 2. 导入项目

使用HBuilderX导入`test`目录

#### 3. 运行到模拟器

- 点击"运行" → "运行到小程序模拟器"
- 选择平台：微信小程序、支付宝小程序等

#### 4. 运行到手机

- 点击"运行" → "运行到手机或模拟器"
- 选择Android/iOS设备

#### 5. 配置API地址

修改`test/utils/config.js`和`test/utils/request.js`：

```javascript
const BASE_URL = 'http://your-server-ip:3000';
```

### 开发调试

#### 后端调试

**日志输出**：
```javascript
console.log('[Products] 获取商品详情, id:', id);
console.log('[Orders] 订单创建成功:', orderNo);
console.log('[Auth] Token验证失败:', error);
```

**数据库调试**：
```javascript
// .env
NODE_ENV=development  // 开启SQL日志
```

#### 前端调试

**Vue DevTools**：
- 安装浏览器扩展
- 开启自定义对象格式化

**Vite DevTools**：
```bash
npm run dev
# 访问 http://localhost:8080/__devtools__
```

#### 移动端调试

**uni-app调试**：
- HBuilderX内置调试工具
- 控制台日志查看
- 网络请求监控

---

## 开发指南

### 代码规范

#### 后端代码规范

1. **路由命名**：使用RESTful风格
   - GET：查询
   - POST：创建
   - PUT：更新
   - DELETE：删除

2. **响应格式**：统一使用`responseHelper`
   ```javascript
   responseHelper.success(res, data, message)
   responseHelper.error(res, message, code)
   responseHelper.paginate(res, list, total, page, limit)
   ```

3. **错误处理**：使用try-catch包裹异步操作
   ```javascript
   try {
     const result = await dal.getData()
     responseHelper.success(res, result)
   } catch (error) {
     console.error('[Module] 操作失败:', error)
     responseHelper.error(res, error.message)
   }
   ```

4. **认证中间件**：敏感接口添加`authenticateToken`
   ```javascript
   router.post('/create', authenticateToken, async (req, res) => {
     // 业务逻辑
   })
   ```

5. **权限中间件**：管理接口添加`requirePermission`
   ```javascript
   router.post('/admin/create', authenticateToken, requirePermission('product:create'), async (req, res) => {
     // 管理员操作
   })
   ```

#### 前端代码规范

1. **组件命名**：使用PascalCase
   ```vue
   <ProductList />
   <OrderDetail />
   ```

2. **API调用**：使用封装的`request`
   ```javascript
   import request from '@/utils/request'
   
   request({ url: '/products/list', method: 'GET' })
     .then(res => { /* 处理响应 */ })
     .catch(err => { /* 处理错误 */ })
   ```

3. **状态管理**：使用Pinia
   ```javascript
   import { useSettingsStore } from '@/stores/settings'
   
   const settingsStore = useSettingsStore()
   settingsStore.updateSettings(data)
   ```

4. **路由跳转**：使用Vue Router
   ```javascript
   import router from '@/router'
   
   router.push('/main/product/list')
   ```

### 新功能开发流程

#### 1. 后端开发

**步骤**：
1. 创建数据模型（`models/xxx.model.js`）
2. 创建数据访问层（`repositories/xxx.repository.js`）
3. 创建路由控制器（`routes/xxx.js`）
4. 在`app.js`中注册路由
5. 在`models/index.js`中建立关联关系

**示例**：添加"品牌管理"功能

```javascript
// 1. 创建模型
// models/brand.model.js
module.exports = (sequelize, Sequelize) => {
  const Brand = sequelize.define('tb_brand', {
    id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: Sequelize.STRING(50), allowNull: false },
    logo: { type: Sequelize.STRING(255) },
    description: { type: Sequelize.TEXT }
  })
  return Brand
}

// 2. 创建Repository
// repositories/brand.repository.js
const db = require('../models')
const Brand = db.Brand

module.exports = {
  getBrandList: async (params) => { /* ... */ },
  getBrandById: async (id) => { /* ... */ },
  addBrand: async (data) => { /* ... */ },
  updateBrand: async (id, data) => { /* ... */ },
  deleteBrand: async (id) => { /* ... */ }
}

// 3. 创建路由
// routes/brands.js
var express = require('express')
var router = express.Router()
var brandDal = require('../repositories/brand.repository')
var responseHelper = require('../utils/responseHelper')
const { authenticateToken, requirePermission } = require('../middlewares/auth')

router.get('/list', async (req, res) => {
  try {
    const result = await brandDal.getBrandList(req.query)
    responseHelper.paginate(res, result.list, result.total, result.page, result.limit)
  } catch (error) {
    responseHelper.error(res, error.message)
  }
})

router.post('/', authenticateToken, requirePermission('brand:create'), async (req, res) => {
  try {
    const brand = await brandDal.addBrand(req.body)
    responseHelper.success(res, brand, '创建成功')
  } catch (error) {
    responseHelper.error(res, error.message)
  }
})

module.exports = router

// 4. 注册路由
// app.js
var brandsRouter = require('./routes/brands')
app.use('/brands', authenticateToken, brandsRouter)

// 5. 建立关联关系
// models/index.js
const model_brand = require('./brand.model')
let brand = model_brand(sequelize, Sequelize)
product.belongsTo(brand, { foreignKey: 'brandId', as: 'brand' })
brand.hasMany(product, { foreignKey: 'brandId', as: 'products' })
module.exports.brand = brand
```

#### 2. 前端开发

**步骤**：
1. 创建API封装（`api/xxx.js`）
2. 创建页面组件（`views/xxx/index.vue`）
3. 配置路由（`router/index.js`）
4. 添加菜单项（`layouts/MainLayout.vue`）

**示例**：添加"品牌管理"页面

```javascript
// 1. API封装
// src/api/brand.js
import request from '@/utils/request'

export function getBrandList(params) {
  return request({
    url: '/brands/list',
    method: 'GET',
    params
  })
}

export function createBrand(data) {
  return request({
    url: '/brands',
    method: 'POST',
    data
  })
}

// 2. 页面组件
// src/views/brand/index.vue
<template>
  <div class="brand-management">
    <el-table :data="brandList">
      <el-table-column prop="name" label="品牌名称" />
      <el-table-column prop="logo" label="品牌Logo" />
      <el-table-column prop="description" label="描述" />
    </el-table>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getBrandList } from '@/api/brand'

const brandList = ref([])

onMounted(async () => {
  const res = await getBrandList({ page: 1, pageSize: 20 })
  brandList.value = res.data.list
})
</script>

// 3. 路由配置
// src/router/index.js
{
  path: 'brand',
  name: 'BrandManagement',
  component: () => import('@/views/brand/index.vue'),
  meta: { title: '品牌管理', icon: 'Shop', requiresAuth: true }
}

// 4. 菜单项
// src/layouts/MainLayout.vue
<el-menu-item index="/main/brand">
  <el-icon><Shop /></el-icon>
  <span>品牌管理</span>
</el-menu-item>
```

### 安全注意事项

1. **密码加密**：使用bcrypt
   ```javascript
   const hashedPassword = await bcrypt.hash(password, 10)
   ```

2. **JWT密钥**：生产环境必须修改默认密钥
   ```bash
   JWT_SECRET=your-very-strong-secret-key-min-32-characters
   ```

3. **SQL注入防护**：使用Sequelize参数化查询
   ```javascript
   // ❌ 错误
   const sql = `SELECT * FROM users WHERE id = ${userId}`
   
   // ✅ 正确
   User.findByPk(userId)
   ```

4. **XSS防护**：前端输出转义
   ```vue
   <!-- ❌ 错误 -->
   <div>{{ rawHtml }}</div>
   
   <!-- ✅ 正确 -->
   <div v-html="escapedHtml"></div>
   ```

5. **CSRF防护**：使用Token认证
   ```javascript
   // 每次请求携带Token
   headers: { 'Authorization': `Bearer ${token}` }
   ```

6. **价格防篡改**：后端重新验证
   ```javascript
   // 订单创建时验证价格
   const officialPrice = await productDal.getProductById(item.id).price
   if (Math.abs(officialPrice - clientPrice) > 0.01) {
     return responseHelper.error(res, '商品价格已变更')
   }
   ```

### 性能优化建议

1. **数据库索引**：为常用查询字段添加索引
   ```sql
   CREATE INDEX idx_user_phone ON tb_user(phone);
   CREATE INDEX idx_order_status ON tb_order(status);
   ```

2. **Redis缓存**：缓存热点数据
   ```javascript
   // 商品详情缓存
   await redisService.cacheProduct(product)
   
   // 商品列表缓存
   await redisService.cacheProductList(listKey, result)
   ```

3. **分页查询**：避免全表查询
   ```javascript
   const result = await Model.findAndCountAll({
     offset: (page - 1) * pageSize,
     limit: pageSize
   })
   ```

4. **异步处理**：耗时操作异步执行
   ```javascript
   // 浏览历史异步记录（不影响响应速度）
   browsingHistoryDal.addRecord(userId, productId).catch(err => console.warn(err))
   ```

5. **响应压缩**：启用gzip压缩
   ```javascript
   app.use(compression({ threshold: 1024, level: 6 }))
   ```

---

## 附录

### 常见问题

#### Q1: 数据库连接失败？

**解决方案**：
1. 检查MySQL服务是否启动
2. 验证`.env`中的数据库配置
3. 确认数据库`dbbabycity`已创建
4. 检查防火墙是否阻止3306端口

#### Q2: Token验证失败？

**解决方案**：
1. 检查Token是否过期（7天有效期）
2. 验证JWT_SECRET配置是否一致
3. 检查Token是否在黑名单中（已注销）
4. 确认请求头格式：`Authorization: Bearer <token>`

#### Q3: 商品图片上传失败？

**解决方案**：
1. 检查`public/uploads`目录权限
2. 验证文件大小限制（5MB）
3. 确认文件类型（仅允许图片）
4. 检查磁盘空间是否充足

#### Q4: 订单创建失败？

**解决方案**：
1. 验证商品价格是否与数据库一致
2. 检查商品库存是否充足
3. 验证收货地址归属权
4. 检查优惠券有效性

#### Q5: WebSocket连接失败？

**解决方案**：
1. 检查WebSocket服务是否启动
2. 验证WebSocket路径：`ws://localhost:3000/ws`
3. 检查浏览器WebSocket支持
4. 确认防火墙未阻止WebSocket连接

### 更新日志

**v1.0.0**（初始版本）
- 基础电商功能
- 用户认证系统
- 商品管理
- 订单管理

**v1.1.0**
- 客服中心v2架构
- AI助手模块
- 会员等级体系
- 退款流程优化

**v1.2.0**
- Redis缓存优化
- Elasticsearch搜索
- 安全加固（价格防篡改）
- 性能优化

---

**文档版本**：v1.0
**生成时间**：2026-06-16
**维护团队**：BabyCity开发团队
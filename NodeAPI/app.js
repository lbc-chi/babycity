require('dotenv').config();
var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var compression = require('compression');
var cors = require('cors');

// =============================================
// 路由模块导入
// =============================================
var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');
var productsRouter = require('./routes/products');
var categoriesRouter = require('./routes/categories');
var ordersRouter = require('./routes/orders');
var addressesRouter = require('./routes/addresses');

var adminUsersRouter = require('./routes/adminUsers');
var adminsRouter = require('./routes/admins');
var rolesRouter = require('./routes/roles');
var commentsRouter = require('./routes/comments');
var cartsRouter = require('./routes/carts');
var aiRouter = require('./routes/ai');
var marketingRouter = require('./routes/marketing');
var logisticsRouter = require('./routes/logistics');
var searchRouter = require('./routes/search');
var statisticsRouter = require('./routes/statistics');
var cmsRouter = require('./routes/cms');
var babyRouter = require('./routes/baby');
var customerServiceRouter = require('./routes/customerService');
var browsingHistoryRouter = require('./routes/browsingHistory');
var memberLevelsRouter = require('./routes/memberLevels');

// 客服中心v2模块
const { registerCsRoutes } = require('./modules/customer-service');

// AI助手模块
const { registerAiAssistantRoutes } = require('./modules/ai-assistant');

// 认证中间件
const { authenticateToken } = require('./middlewares/auth');

// 订单超时服务
const orderTimeoutService = require('./services/orderTimeoutService');

var app = express();

// =============================================
// 全局中间件
// =============================================
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(logger('dev'));
app.use(compression({ threshold: 1024, level: 6 }));
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// =============================================
// 公开路由（无需认证）
// =============================================
app.use('/', indexRouter);

// 健康检查端点
app.get('/health', (req, res) => {
  res.json({ code: 200, message: 'ok', data: { uptime: process.uptime() } });
});

app.use('/users', usersRouter);             // 登录/注册为公开，认证在路由内部
app.use('/products', productsRouter);
app.use('/categories', categoriesRouter);
app.use('/cms', cmsRouter);                 // 公开配置读取，管理接口内部认证
app.use('/search', searchRouter);

// =============================================
// 用户路由（需认证）
// =============================================
app.use('/orders', authenticateToken, ordersRouter);
app.use('/addresses', authenticateToken, addressesRouter);
app.use('/carts', authenticateToken, cartsRouter);
app.use('/comments', authenticateToken, commentsRouter);
app.use('/baby', authenticateToken, babyRouter);

// =============================================
// 客服中心 v2 模块（新架构）- 必须在 v1 之前注册！
// v2 在 /customer-service/v2 路径下，v1 在 /customer-service 路径下
// Express 的 app.use('/customer-service', ...) 会匹配所有以 /customer-service 开头的路径
// 所以 v2 必须先注册，否则会被 v1 的 authenticateToken 中间件拦截
// =============================================
registerCsRoutes(app);

app.use('/customer-service', authenticateToken, customerServiceRouter);
app.use('/browsing-history', authenticateToken, browsingHistoryRouter);

// =============================================
// 管理后台路由（需认证 + 管理员权限）
// =============================================
app.use('/admins', adminsRouter);
app.use('/admin/users', authenticateToken, adminUsersRouter);
app.use('/roles', authenticateToken, rolesRouter);
app.use('/permissions', authenticateToken, rolesRouter);
app.use('/statistics', authenticateToken, statisticsRouter);
app.use('/marketing', authenticateToken, marketingRouter);
app.use('/logistics', authenticateToken, logisticsRouter);
app.use('/ai', authenticateToken, aiRouter);
app.use('/member-levels', authenticateToken, memberLevelsRouter);

// AI助手模块路由（用户端，需认证）
registerAiAssistantRoutes(app);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  const status = err.status || 500;

  // API 请求返回 JSON，浏览器请求返回 HTML
  if (req.xhr || req.path.startsWith('/api') || req.accepts('json')) {
    return res.status(status).json({
      code: status,
      message: status === 404 ? '接口不存在' : (req.app.get('env') === 'development' ? err.message : '服务器内部错误'),
      data: {}
    });
  }

  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};
  res.status(status);
  res.render('error');
});

// 启动订单超时检查任务
orderTimeoutService.startOrderTimeoutTask();

// 初始化Elasticsearch索引
const elasticsearchService = require('./services/elasticsearchService');
elasticsearchService.initIndex();

// =============================================
// P0/P1 数据库自动初始化
// =============================================
const sequelize = require('./models').sequelize;
const db = require('./models');
const { OrderStatusConfig, MemberLevel, SystemConfig, MyMenu } = db;

async function initializeDatabase() {
  try {
    console.log('[Init] 检查数据库表结构...');

    // 修复 tb_baby 外键约束问题（如果存在则删除）
    try {
      const [fks] = await sequelize.query(
        `SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS
         WHERE TABLE_SCHEMA = 'dbbabycity' AND TABLE_NAME = 'tb_baby'
         AND CONSTRAINT_TYPE = 'FOREIGN KEY'`
      );
      if (fks.length > 0) {
        for (const fk of fks) {
          await sequelize.query(`ALTER TABLE tb_baby DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``);
          console.log('[Init] 删除 tb_baby 外键约束:', fk.CONSTRAINT_NAME);
        }
      }
    } catch (fkErr) {
      console.log('[Init] 检查tb_baby外键约束时跳过:', fkErr.message);
    }

    // 检查P0/P1表是否存在，不存在则创建
    const [tables] = await sequelize.query(
      `SELECT TABLE_NAME FROM information_schema.tables
       WHERE TABLE_SCHEMA = 'dbbabycity'
       AND TABLE_NAME IN ('tb_order_status_config', 'tb_member_level', 'tb_system_config', 'tb_my_menu')`
    );

    const existingTables = tables.map(t => t.TABLE_NAME);
    const requiredTables = ['tb_order_status_config', 'tb_member_level', 'tb_system_config', 'tb_my_menu'];
    
    const missingTables = requiredTables.filter(table => !existingTables.includes(table));
    
    if (missingTables.length > 0) {
      console.log(`[Init] 发现 ${missingTables.length} 个缺失表: ${missingTables.join(', ')}`);

      if (process.env.NODE_ENV === 'production') {
        console.error('[Init] ❌ 生产环境缺少表，请通过 migration 创建：');
        console.error(`   缺失表: ${missingTables.join(', ')}`);
      } else {
        // 开发环境自动创建
        await sequelize.sync();
        console.log('[Init] ✅ 表结构创建成功');
        console.log('[Init] ⚠️  请执行以下SQL脚本初始化基础数据：');
        console.log('   1. NodeAPI/sql/p0_p1_dynamic_tables.sql');
        console.log('   2. NodeAPI/sql/p0_p1_init_data.sql');
        console.log('   或运行: mysql -u root -p dbbabycity < NodeAPI/sql/p0_p1_init_data.sql');
      }
    } else {
      console.log('[Init] ✅ 所有P0/P1表已存在');
    }
    
    // 测试数据库连接
    await sequelize.authenticate();
    console.log('[Init] ✅ 数据库连接正常');
    
  } catch (error) {
    console.error('[Init] ❌ 数据库初始化失败:', error.message);
    console.error('[Init] 提示：请确保MySQL服务已启动，且数据库dbbabycity已创建');
  }
}

// 启动时执行初始化
initializeDatabase();

// 启动过期订单自动取消扫描（每60秒）
const autoCancelService = require('./services/autoCancelService');
autoCancelService.startAutoCancelTask(60000);

module.exports = app;

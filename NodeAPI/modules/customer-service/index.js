const express = require('express');
const adminRouter = require('./router/admin.router');
const userRouter = require('./router/user.router');
const publicRouter = require('./router/public.router');

function registerCsRoutes(app, basePath = '/customer-service/v2') {
  // 公开接口（无需认证）
  app.use(basePath, publicRouter);

  // 后台管理接口（先注册，确保静态路由优先匹配）
  app.use(basePath, adminRouter);

  // 用户端接口
  app.use(basePath, userRouter);

  console.log(`[CustomerService v2] Routes registered at ${basePath}`);
}

module.exports = { registerCsRoutes };

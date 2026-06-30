var express = require('express');
var router = express.Router();
var userDal=require('../repositories/user.repository');
var adminDal=require('../repositories/admin.repository');
var responseHelper=require('../utils/responseHelper');
var jwt = require('jsonwebtoken');
var tokenBlacklist = require('../services/tokenBlacklistService');
var { user: User, coupon: Coupon, couponUsage: CouponUsage, sequelize } = require('../models');
const { Op } = require('sequelize');
const { rateLimit } = require('../middlewares/rate-limit');

// 登录限流：每IP每分钟最多10次
const loginRateLimit = rateLimit({ windowMs: 60 * 1000, max: 10, keyPrefix: 'login' });

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// 生成JWT token
const generateToken = (user) => {
  const payload = {
    id: user.id,
    username: user.username,
    role: user.role || 'user',
    type: user.type || 'user'
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
};

// POST方式登录（支持用户和管理员）
router.post('/login', loginRateLimit, async function(req,res,next){
  const { username, password } = req.body;
  if (!username || !password) {
    return responseHelper.error(res, "用户名或密码不能为空");
  }

  try {
    // 先尝试从管理员表登录
    let result = await adminDal.login(username, password);

    if(result) {
      const token = generateToken({ ...result, type: 'admin' });
      responseHelper.success(res, { ...result, token }, "管理员登录成功");
      return;
    }

    // 如果不是管理员，尝试从用户表登录
    result = await userDal.login({ username, password });

    if(result) {
      const token = generateToken({ ...result, type: 'user' });
      
      // 登录成功后自动检查会员等级升级
      try {
        const newLevel = await userDal.autoUpgradeLevel(result.id);
        if (newLevel !== null && newLevel !== result.level) {
          console.log(`[Login] ✅ 用户${username}登录时自动升级等级: ${result.level} → ${newLevel}`);
          result.level = newLevel;  // 返回最新的等级信息
        }
      } catch (levelError) {
        console.error(`[Login] ⚠️ 检查用户等级失败（不影响登录）:`, levelError.message);
      }
      
      responseHelper.success(res, { ...result, token }, "用户登录成功");
    } else {
      responseHelper.error(res, "用户名或密码错误", 401);
    }
  } catch (error) {
    console.error('登录错误:', error);
    responseHelper.error(res, "登录失败: " + error.message);
  }
})

// 注册（支持普通用户和管理员）
router.post('/register', loginRateLimit, async function(req, res, next) {
  const { username, password, phone, email, role = 'user' } = req.body;

  if (!username || !password) {
    return responseHelper.error(res, "用户名和密码不能为空");
  }

  try {
    if (role === 'admin') {
      let result = await adminDal.addAdmin({
        username,
        password,
        phone,
        email,
        role
      });

      const adminData = result.toJSON ? result.toJSON() : result;
      delete adminData.password;
      const token = generateToken({ ...adminData, type: 'admin' });

      responseHelper.success(res, { ...adminData, token }, "管理员注册成功");
    } else {
      let result = await userDal.addUser({
        username,
        password,
        phone,
        email,
        role,
        isactive: true
      });

      const userData = result.toJSON ? result.toJSON() : result;
      delete userData.password;
      const token = generateToken({ ...userData, type: 'user' });

      responseHelper.success(res, { ...userData, token }, "用户注册成功");
    }
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return responseHelper.error(res, "该用户名已存在");
    }
    responseHelper.error(res, "注册失败: " + error.message);
  }
});

// 修改密码
router.post('/changepwd', async function(req, res, next) {
  let { id, oldpwd, newpwd } = req.body;
  try {
    let result = await adminDal.updatePassword(id, oldpwd, newpwd);
    if (result.success) {
      responseHelper.success(res, {}, result.message);
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "修改密码失败: " + error.message);
  }
});

// 退出登录
router.post('/logout', async function(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const expiresIn = decoded.exp ? decoded.exp - Math.floor(Date.now() / 1000) : 7 * 24 * 60 * 60;
        if (expiresIn > 0) {
          tokenBlacklist.add(token, expiresIn);
        }
        console.log(`[Logout] 用户 ${decoded.id} (${decoded.type || 'user'}) 已退出登录`);
      } catch (tokenError) {
        if (tokenError.name !== 'TokenExpiredError') {
          console.warn('[Logout] Token解析失败，仍执行本地清除:', tokenError.message);
        }
      }
    }

    responseHelper.success(res, { message: '已成功退出登录' }, '退出成功');
  } catch (error) {
    console.error('[Logout] 退出登录异常:', error);
    responseHelper.success(res, { message: '已退出登录（部分清理异常）' }, '退出成功');
  }
})

// 获取当前用户信息
router.get('/info', async function(req, res, next) {
  try {
    const userId = req.query.userId || req.body.userId || req.query.id;
    if (!userId) {
      return responseHelper.error(res, "用户ID不能为空");
    }

    // 先尝试从管理员表获取
    let result = await adminDal.getAdminById(userId);
    if (result) {
      responseHelper.success(res, result, "获取用户信息成功");
      return;
    }

    // 如果不是管理员，尝试从用户表获取
    result = await userDal.getUserById(userId);
    if (result) {
      responseHelper.success(res, result, "获取用户信息成功");
    } else {
      responseHelper.error(res, "用户不存在");
    }
  } catch (error) {
    responseHelper.error(res, "获取用户信息失败: " + error.message);
  }
})

// 更新用户信息
router.put('/info', async function(req, res, next) {
  try {
    const { id, username, phone, email, avatar } = req.body;
    if (!id) {
      return responseHelper.error(res, "用户ID不能为空");
    }

    // 先尝试更新管理员
    const adminUpdates = {};
    if (username) adminUpdates.username = username;
    if (phone) adminUpdates.phone = phone;
    if (email) adminUpdates.email = email;
    if (avatar) adminUpdates.avatar = avatar;

    if (Object.keys(adminUpdates).length > 0) {
      try {
        await adminDal.updateAdmin(id, adminUpdates);
        const result = await adminDal.getAdminById(id);
        responseHelper.success(res, result, "更新用户信息成功");
        return;
      } catch (adminError) {
        // 管理员更新失败，尝试用户更新
      }
    }

    // 尝试更新普通用户
    const userUpdates = {};
    if (username) userUpdates.username = username;
    if (phone) userUpdates.phone = phone;
    if (email) userUpdates.email = email;
    if (avatar) userUpdates.avatar = avatar;

    await userDal.updateUser(id, userUpdates);
    const result = await userDal.getUserById(id);
    responseHelper.success(res, result, "更新用户信息成功");
  } catch (error) {
    responseHelper.error(res, "更新用户信息失败: " + error.message);
  }
})

// 修改密码
router.put('/password', async function(req, res, next) {
  try {
    const { id, oldPassword, newPassword } = req.body;
    if (!id || !oldPassword || !newPassword) {
      return responseHelper.error(res, "用户ID、旧密码和新密码不能为空");
    }

    // 先尝试从管理员表修改
    let result = await adminDal.updatePassword(id, oldPassword, newPassword);
    if (result.success) {
      responseHelper.success(res, {}, result.message);
      return;
    }

    // 如果不是管理员，尝试从用户表修改
    result = await userDal.updatePassword(id, oldPassword, newPassword);
    if (result.success) {
      responseHelper.success(res, {}, result.message);
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "修改密码失败: " + error.message);
  }
})

// 重置密码
router.post('/reset-password', async function(req, res, next) {
  try {
    const { username, phone, email } = req.body;
    if (!username) {
      return responseHelper.error(res, "用户名不能为空");
    }

    // 模拟重置密码逻辑
    // 在实际生产环境中，需要通过短信或邮件发送验证码
    responseHelper.success(res, { message: "密码重置链接已发送到注册邮箱或手机" }, "密码重置成功");
  } catch (error) {
    responseHelper.error(res, "重置密码失败: " + error.message);
  }
})

// 发送短信验证码
router.post('/sms/send', async function(req, res, next) {
  try {
    const { phone } = req.body;
    if (!phone) {
      return responseHelper.error(res, "手机号不能为空");
    }

    // 模拟发送短信验证码
    // 在实际生产环境中，需要调用第三方短信服务
    const code = Math.floor(100000 + Math.random() * 900000);
    console.log(`短信验证码: ${code}`);

    responseHelper.success(res, { message: "短信验证码已发送" }, "发送成功");
  } catch (error) {
    responseHelper.error(res, "发送短信验证码失败: " + error.message);
  }
})

// 验证短信验证码
router.post('/sms/verify', async function(req, res, next) {
  try {
    const { phone, code } = req.body;
    if (!phone || !code) {
      return responseHelper.error(res, "手机号和验证码不能为空");
    }

    // 模拟验证逻辑
    // 在实际生产环境中，需要验证验证码是否正确且未过期
    if (code === '123456') {
      responseHelper.success(res, { valid: true }, "验证成功");
    } else {
      responseHelper.error(res, "验证码错误或已过期");
    }
  } catch (error) {
    responseHelper.error(res, "验证短信验证码失败: " + error.message);
  }
})

// 获取管理员详细信息
router.get('/profile', async function(req, res, next) {
  try {
    const adminId = req.query.userId || req.body.userId || req.query.id;
    if (!adminId) {
      return responseHelper.error(res, "管理员ID不能为空");
    }

    let result = await adminDal.getAdminById(adminId);
    if (result) {
      responseHelper.success(res, result, "获取管理员信息成功");
    } else {
      responseHelper.error(res, "管理员不存在");
    }
  } catch (error) {
    responseHelper.error(res, "获取管理员信息失败: " + error.message);
  }
})

// 客户端：获取用户资产信息（钱包、积分、优惠券、卡包）
router.get('/client/:id/assets', async function(req, res, next) {
  try {
    const { id } = req.params;
    if (!id) {
      return responseHelper.error(res, "用户ID不能为空");
    }

    const user = await User.findByPk(id);
    if (!user) {
      return responseHelper.error(res, "用户不存在");
    }

    const couponCount = await CouponUsage.count({
      where: { userId: id }
    });

    const activityCount = 0;

    const now = new Date();

    const validCoupons = await Coupon.count({
      where: {
        status: '进行中',
        endTime: { [Op.gte]: now }
      }
    });

    responseHelper.success(res, {
      walletBalance: user.walletBalance || 0,
      wallet: user.walletBalance || 0,
      points: user.points || 0,
      couponCount: validCoupons,
      coupons: validCoupons,
      cardPack: activityCount
    }, "获取用户资产成功");
  } catch (error) {
    responseHelper.error(res, "获取用户资产失败: " + error.message);
  }
})

// 统一用户资产接口（兼容前端调用）
router.get('/:id/assets', async function(req, res, next) {
  try {
    const { id } = req.params;
    if (!id) {
      return responseHelper.error(res, "用户ID不能为空");
    }

    // 先尝试从管理员表获取
    let user = await adminDal.getAdminById(id);
    let isAdmin = true;

    // 如果不是管理员，从用户表获取
    if (!user) {
      user = await User.findByPk(id);
      isAdmin = false;
    }

    if (!user) {
      return responseHelper.error(res, "用户不存在");
    }

    // 获取用户优惠券数量（基于实际使用的优惠券）
    const couponCount = await CouponUsage.count({
      where: { userId: id }
    });

    const activityCount = 0;

    const now = new Date();

    // 获取有效优惠券数量（可用于领取的）
    const availableCoupons = await Coupon.count({
      where: {
        status: '进行中',
        endTime: { [Op.gte]: now }
      }
    });

    responseHelper.success(res, {
      walletBalance: user.walletBalance || 0,
      wallet: user.walletBalance || 0,
      points: user.points || 0,
      couponCount: couponCount,
      coupons: couponCount,
      availableCoupons: availableCoupons,
      cardPack: activityCount,
      isAdmin: isAdmin
    }, "获取用户资产成功");
  } catch (error) {
    responseHelper.error(res, "获取用户资产失败: " + error.message);
  }
})

// 客户端：更新管理员信息
router.put('/profile', async function(req, res, next) {
  try {
    const { id, username, phone, email, avatar } = req.body;
    if (!id) {
      return responseHelper.error(res, "管理员ID不能为空");
    }

    const updates = {};
    if (username) updates.username = username;
    if (phone) updates.phone = phone;
    if (email) updates.email = email;
    if (avatar) updates.avatar = avatar;

    await adminDal.updateAdmin(id, updates);
    const result = await adminDal.getAdminById(id);
    responseHelper.success(res, result, "更新管理员信息成功");
  } catch (error) {
    responseHelper.error(res, "更新管理员信息失败: " + error.message);
  }
})

// 手动触发会员等级检查和升级（调试用）
router.post('/check-level', async function(req, res, next) {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return responseHelper.error(res, "用户ID不能为空");
    }
    
    console.log(`\n[CheckLevel] ========================================`);
    console.log(`[CheckLevel] 🎯 手动触发用户${userId}的等级检查...`);
    console.log(`[CheckLevel] ========================================\n`);
    
    // 获取用户当前信息
    const user = await User.findByPk(userId);
    if (!user) {
      return responseHelper.error(res, "用户不存在");
    }
    
    const beforePoints = user.points || 0;
    const beforeLevel = user.level || 0;
    
    console.log(`[CheckLevel] 📊 检查前状态:`, {
      userId: userId,
      username: user.username,
      points: beforePoints,
      level: beforeLevel
    });
    
    // 执行等级检查
    const newLevel = await userDal.autoUpgradeLevel(userId);
    
    // 获取更新后的用户信息
    const updatedUser = await User.findByPk(userId);
    const afterPoints = updatedUser.points || 0;
    const afterLevel = updatedUser.level || 0;
    
    console.log(`\n[CheckLevel] ✅ 等级检查完成!`);
    console.log(`[CheckLevel] 📊 检查后状态:`, {
      points: afterPoints,
      level: afterLevel
    });
    console.log(`[CheckLevel] 🔄 变化情况:`, {
      pointsChanged: afterPoints !== beforePoints,
      levelChanged: afterLevel !== beforeLevel,
      pointsDiff: afterPoints - beforePoints,
      levelDiff: afterLevel - beforeLevel
    });
    console.log(`[CheckLevel] ========================================\n`);
    
    // 获取等级配置信息
    const { MemberLevel } = require('../models');
    const levels = await MemberLevel.findAll({
      where: { isActive: true },
      order: [['levelId', 'ASC']]
    });
    
    responseHelper.success(res, {
      userId: userId,
      username: user.username,
      before: {
        points: beforePoints,
        level: beforeLevel
      },
      after: {
        points: afterPoints,
        level: afterLevel
      },
      changed: {
        points: afterPoints !== beforePoints,
        level: afterLevel !== beforeLevel
      },
      currentLevelConfig: levels.find(lv => lv.levelId === afterLevel),
      allLevels: levels.map(lv => ({
        levelId: lv.levelId,
        levelName: lv.levelName,
        minPoints: lv.minPoints,
        maxPoints: lv.maxPoints,
        isCurrentLevel: lv.levelId === afterLevel,
        isQualified: afterPoints >= lv.minPoints
      }))
    }, "会员等级检查完成");
    
  } catch (error) {
    console.error('[CheckLevel] ❌ 等级检查失败:', error);
    console.error(error.stack);
    responseHelper.error(res, "等级检查失败: " + error.message);
  }
})

// 快速获取用户等级同步信息（轻量级，用于App缓存比对）
router.get('/me/level-sync', async function(req, res, next) {
  try {
    const userId = req.query.userId || req.body.userId;
    if (!userId) {
      return responseHelper.error(res, "用户ID不能为空");
    }

    const user = await User.findByPk(userId, {
      attributes: ['id', 'level', 'points', 'levelUpdatedAt']
    });
    if (!user) {
      return responseHelper.error(res, "用户不存在");
    }

    const { MemberLevel } = require('../models');
    const levels = await MemberLevel.findAll({
      where: { isActive: true },
      order: [['levelId', 'ASC']],
      attributes: ['id', 'levelId', 'levelName', 'minPoints', 'maxPoints', 'discountRate', 'benefits', 'icon', 'color']
    });

    const currentLevel = levels.find(lv => lv.levelId === user.level);
    const nextLevel = levels.find(lv => lv.levelId > user.level);

    responseHelper.success(res, {
      userId: user.id,
      level: user.level,
      points: user.points,
      levelUpdatedAt: user.levelUpdatedAt,
      currentLevelInfo: currentLevel ? {
        name: currentLevel.levelName,
        discountRate: currentLevel.discountRate,
        benefits: currentLevel.benefits,
        icon: currentLevel.icon,
        color: currentLevel.color
      } : null,
      nextLevelInfo: nextLevel ? {
        level: nextLevel.levelId,
        name: nextLevel.levelName,
        minPoints: nextLevel.minPoints,
        pointsNeeded: Math.max(0, nextLevel.minPoints - user.points)
      } : null
    }, "获取等级同步信息成功");
  } catch (error) {
    console.error('[LevelSync] ❌ 获取失败:', error);
    responseHelper.error(res, "获取等级同步信息失败: " + error.message);
  }
})

// 验证会员等级一致性（用于App端对比本地缓存）
router.post('/verify-level-consistency', async function(req, res, next) {
  try {
    const { userId, cachedLevel, cachedPoints } = req.body;
    if (!userId) {
      return responseHelper.error(res, "用户ID不能为空");
    }

    const user = await User.findByPk(userId, {
      attributes: ['id', 'level', 'points', 'levelUpdatedAt']
    });
    if (!user) {
      return responseHelper.error(res, "用户不存在");
    }

    const levelMismatch = (cachedLevel !== undefined && user.level !== cachedLevel);
    const pointsMismatch = (cachedPoints !== undefined && user.points !== cachedPoints);
    const needsSync = levelMismatch || pointsMismatch;

    if (needsSync) {
      console.log(`[Consistency] ⚠️ 用户${userId}数据不一致:`, {
        cached: { level: cachedLevel, points: cachedPoints },
        server: { level: user.level, points: user.points }
      });
    }

    responseHelper.success(res, {
      consistent: !needsSync,
      userId: user.id,
      server: {
        level: user.level,
        points: user.points,
        levelUpdatedAt: user.levelUpdatedAt
      },
      mismatch: {
        level: levelMismatch,
        points: pointsMismatch
      }
    }, needsSync ? "数据不一致，需要同步" : "数据一致");
  } catch (error) {
    console.error('[Consistency] ❌ 校验失败:', error);
    responseHelper.error(res, "一致性校验失败: " + error.message);
  }
})

module.exports = router;
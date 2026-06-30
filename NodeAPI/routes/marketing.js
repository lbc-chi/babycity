var express = require('express');
var router = express.Router();
var responseHelper = require('../utils/responseHelper');
var marketingService = require('../services/marketingService');
var couponDAL = require('../repositories/coupon.repository');
var { authenticateToken } = require('../middlewares/auth');

// 优惠券管理

// 创建优惠券
router.post('/coupon', async function (req, res, next) {
  try {
    const couponData = req.body;
    const coupon = await couponDAL.createCoupon(couponData);
    responseHelper.success(res, coupon, "创建优惠券成功");
  } catch (error) {
    responseHelper.error(res, "创建优惠券失败: " + error.message);
  }
});

// 更新优惠券
router.put('/coupon/:id', async function (req, res, next) {
  try {
    const { id } = req.params;
    const couponData = req.body;
    const coupon = await couponDAL.updateCoupon(id, couponData);
    responseHelper.success(res, coupon, "更新优惠券成功");
  } catch (error) {
    responseHelper.error(res, "更新优惠券失败: " + error.message);
  }
});

// 删除优惠券
router.delete('/coupon/:id', async function (req, res, next) {
  try {
    const { id } = req.params;
    await couponDAL.deleteCoupon(id);
    responseHelper.success(res, null, "删除优惠券成功");
  } catch (error) {
    responseHelper.error(res, "删除优惠券失败: " + error.message);
  }
});

// 获取优惠券详情
router.get('/coupon/:id', async function (req, res, next) {
  try {
    const { id } = req.params;
    const coupon = await couponDAL.getCouponById(id);
    responseHelper.success(res, coupon, "获取优惠券详情成功");
  } catch (error) {
    responseHelper.error(res, "获取优惠券详情失败: " + error.message);
  }
});

// 获取优惠券列表
router.get('/coupon', async function (req, res, next) {
  try {
    const params = req.query;
    const result = await couponDAL.getCouponList(params);
    responseHelper.success(res, result, "获取优惠券列表成功");
  } catch (error) {
    responseHelper.error(res, "获取优惠券列表失败: " + error.message);
  }
});

// 获取优惠券使用记录
router.get('/coupon/:id/usage', async function (req, res, next) {
  try {
    const { id } = req.params;
    const params = req.query;
    const result = await couponDAL.getCouponUsageList(id, params);
    responseHelper.success(res, result, "获取优惠券使用记录成功");
  } catch (error) {
    responseHelper.error(res, "获取优惠券使用记录失败: " + error.message);
  }
});

// 计算优惠券折扣
router.post('/coupon/calculate', async function (req, res, next) {
  try {
    const { orderInfo, coupons } = req.body;
    
    if (!orderInfo) {
      return responseHelper.error(res, "订单信息不能为空");
    }
    
    const result = marketingService.calculateCouponDiscount(orderInfo, coupons);
    responseHelper.success(res, result, "优惠券折扣计算成功");
  } catch (error) {
    responseHelper.error(res, "计算优惠券折扣失败: " + error.message);
  }
});

// 检查优惠券是否有效
router.post('/coupon/validate', async function (req, res, next) {
  try {
    const { coupon } = req.body;
    
    if (!coupon) {
      return responseHelper.error(res, "优惠券信息不能为空");
    }
    
    const isValid = marketingService.isCouponValid(coupon);
    responseHelper.success(res, { isValid }, "优惠券验证成功");
  } catch (error) {
    responseHelper.error(res, "验证优惠券失败: " + error.message);
  }
});

// ========== 客户端优惠券 API ==========

// 获取可领取的优惠券列表（需要登录）
router.get('/client/coupons', authenticateToken, async function (req, res, next) {
  try {
    const userId = req.user?.id;
    console.log('[Marketing] 客户端请求可领取优惠券列表, userId:', userId);
    const coupons = await couponDAL.getAvailableCoupons(userId);
    console.log('[Marketing] 返回', coupons.length, '张优惠券');
    responseHelper.success(res, coupons, "获取可领取优惠券成功");
  } catch (error) {
    console.error('[Marketing] 获取可领取优惠券失败:', error);
    responseHelper.error(res, error.message);
  }
});

// 领取优惠券（需要认证）
router.post('/client/coupon/:id/claim', authenticateToken, async function (req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    console.log('[Marketing] 用户领取优惠券, userId:', userId, 'couponId:', id);
    
    const result = await couponDAL.claimCoupon(userId, parseInt(id));
    console.log('[Marketing] 领取成功, claimId:', result.id);
    responseHelper.success(res, result, "领取成功");
  } catch (error) {
    console.error('[Marketing] 领取优惠券失败:', error.message);
    responseHelper.error(res, error.message);
  }
});

// 获取我的优惠券列表（需要认证）
router.get('/client/my-coupons', authenticateToken, async function (req, res, next) {
  try {
    const userId = req.user.id;
    const { status } = req.query;
    const coupons = await couponDAL.getUserCoupons(userId, status);
    responseHelper.success(res, coupons, "获取我的优惠券成功");
  } catch (error) {
    responseHelper.error(res, error.message);
  }
});

// 获取订单可用优惠券（需要认证）
router.get('/client/coupons/available', authenticateToken, async function (req, res, next) {
  try {
    const userId = req.user.id;
    const orderAmount = req.query.amount || '0';
    const coupons = await couponDAL.getUserAvailableCouponsForOrder(userId, orderAmount);
    responseHelper.success(res, coupons, "获取可用优惠券成功");
  } catch (error) {
    responseHelper.error(res, error.message);
  }
});

// 计算优惠券折扣（客户端用）
router.post('/client/coupon/calculate', async function (req, res, next) {
  try {
    const { totalAmount, coupons } = req.body;
    if (!totalAmount && totalAmount !== 0) return responseHelper.error(res, "订单金额不能为空");

    const orderInfo = { totalAmount: parseFloat(totalAmount), items: [] };
    const result = marketingService.calculateCouponDiscount(orderInfo, coupons || []);
    responseHelper.success(res, result, "计算成功");
  } catch (error) {
    responseHelper.error(res, error.message);
  }
});

module.exports = router;
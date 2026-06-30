var express = require('express');
var router = express.Router();
var responseHelper = require('../utils/responseHelper');
var paymentService = require('../services/paymentService');
var orderDal = require('../repositories/order.repository');

// 创建支付
router.post('/create', async function (req, res, next) {
  try {
    const { paymentMethod, orderInfo } = req.body;
    
    if (!paymentMethod || !orderInfo) {
      return responseHelper.error(res, "支付方式和订单信息不能为空");
    }
    
    let result;
    if (paymentMethod === 'wechat') {
      result = await paymentService.createWechatPayment(orderInfo);
    } else if (paymentMethod === 'alipay') {
      result = await paymentService.createAlipayPayment(orderInfo);
    } else {
      return responseHelper.error(res, "不支持的支付方式");
    }
    
    if (result.success) {
      responseHelper.success(res, result.data, "支付创建成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "创建支付失败: " + error.message);
  }
});

// 支付回调
router.post('/callback/:paymentMethod', async function (req, res, next) {
  try {
    const { paymentMethod } = req.params;
    
    if (!paymentMethod) {
      return responseHelper.error(res, "支付方式不能为空");
    }
    
    const callbackResult = paymentService.handlePaymentCallback(paymentMethod, req.body);
    
    if (callbackResult.success) {
      // 更新订单状态
      if (callbackResult.status === 'success') {
        // 查找订单
        const { order } = require('../models');
        const userDal = require('../repositories/user.repository');
        const orderInstance = await order.findOne({ where: { orderNo: callbackResult.orderNo } });
        
        if (orderInstance) {
          await orderDal.updateOrderStatus(orderInstance.id, 'payment_confirmed');

          // 发放积分：订单金额等值积分
          try {
            const pointsAmount = Math.round(parseFloat(orderInstance.totalAmount));
            if (pointsAmount > 0) {
              await userDal.logPointsChange(orderInstance.userId, pointsAmount, `购物奖励-订单${orderInstance.orderNo}`, null, orderInstance.id);
            }
          } catch (ptsErr) {
            console.error(`[Payment] 积分发放失败(订单${orderInstance.id}):`, ptsErr.message);
          }
        }
      }
      
      // 返回成功响应
      if (paymentMethod === 'wechat') {
        res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code><return_msg><![CDATA[OK]]></return_msg></xml>');
      } else if (paymentMethod === 'alipay') {
        res.send('success');
      } else {
        responseHelper.success(res, callbackResult, "回调处理成功");
      }
    } else {
      responseHelper.error(res, callbackResult.message);
    }
  } catch (error) {
    console.error('支付回调处理失败:', error);
    responseHelper.error(res, "回调处理失败: " + error.message);
  }
});

// 申请退款
router.post('/refund', async function (req, res, next) {
  try {
    const { orderNo, amount, refundReason } = req.body;
    
    if (!orderNo || !amount) {
      return responseHelper.error(res, "订单号和退款金额不能为空");
    }
    
    const result = await paymentService.refund({ orderNo, amount, refundReason });
    
    if (result.success) {
      // 更新订单状态为退款中
      const { order } = require('../models');
      const orderInstance = await order.findOne({ where: { orderNo } });
      
      if (orderInstance) {
        await orderDal.updateOrderStatus(orderInstance.id, 'refunding');
      }
      
      responseHelper.success(res, result, "退款申请成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "退款申请失败: " + error.message);
  }
});

// 查询支付状态
router.get('/status/:orderNo', async function (req, res, next) {
  try {
    const { orderNo } = req.params;
    
    if (!orderNo) {
      return responseHelper.error(res, "订单号不能为空");
    }
    
    // 查找订单
    const { order } = require('../models');
    const orderInstance = await order.findOne({ where: { orderNo } });
    
    if (!orderInstance) {
      return responseHelper.error(res, "订单不存在");
    }
    
    responseHelper.success(res, {
      orderNo: orderInstance.orderNo,
      status: orderInstance.status,
      paymentMethod: orderInstance.paymentMethod
    }, "查询成功");
  } catch (error) {
    responseHelper.error(res, "查询支付状态失败: " + error.message);
  }
});

module.exports = router;
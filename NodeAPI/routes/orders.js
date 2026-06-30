const express = require('express');
const router = express.Router();
const responseHelper = require('../utils/responseHelper');
const { authenticateToken } = require('../middlewares/auth');
const orderDal = require('../repositories/order.repository');
const userDal = require('../repositories/user.repository');
const { getStatusConfig } = require('../utils/constants');
const addressDal = require('../repositories/address.repository');
const cmsDal = require('../repositories/cms.repository');
const couponDAL = require('../repositories/coupon.repository');
const marketingService = require('../services/marketingService');
const statisticsService = require('../services/statisticsService');
const { user: UserModel, MemberLevel } = require('../models');
const refundConfig = require('../config/refundConfig');
const logger = require('../utils/refundLogger');

// 获取用户订单状态数量统计（供移动端订单Tab使用）
router.get('/status-counts', authenticateToken, async function(req, res, next) {
  try {
    const userId = req.user.id;
    const counts = await statisticsService.getUserOrderStatusCounts(userId);
    responseHelper.success(res, counts, "获取订单状态数量成功");
  } catch (error) {
    console.error('[Orders] 获取订单状态数量失败:', error);
    responseHelper.error(res, "获取订单状态数量失败: " + error.message);
  }
});

// 获取用户订单状态数量统计（带自动修复功能）
router.get('/status-counts-fixed', authenticateToken, async function(req, res, next) {
  try {
    const userId = req.user.id;
    const dataConsistencyService = require('../services/dataConsistencyService');
    
    console.log(`\n[StatusCounts-Fixed] ========================================`);
    console.log(`[StatusCounts-Fixed] 🔍 开始检查用户${userId}的退款数据一致性...`);
    console.log(`[StatusCounts-Fixed] ========================================\n`);
    
    // Step 1: 检查数据一致性
    const consistencyCheck = await dataConsistencyService.checkRefundDataConsistency({
      userId: userId
    });
    
    console.log(`[StatusCounts-Fixed] 📊 数据一致性检查结果:`, {
      totalChecked: consistencyCheck.totalChecked,
      orphanRefunding: consistencyCheck.orphanRefundingOrders.length,
      orphanRefunded: consistencyCheck.orphanRefundedOrders.length,
      totalInconsistent: consistencyCheck.inconsistentRecords.length
    });
    
    // Step 2: 如果发现不一致，自动修复
    let fixReport = null;
    if (consistencyCheck.inconsistentRecords.length > 0) {
      console.log(`\n[StatusCounts-Fixed] ⚠️ 发现 ${consistencyCheck.inconsistentRecords.length} 条不一致记录:`);
      consistencyCheck.inconsistentRecords.forEach((issue, index) => {
        console.log(`  ${index + 1}. 订单${issue.orderNo} (${issue.orderId}): ${issue.problem}`);
      });
      
      console.log(`\n[StatusCounts-Fixed] 🔧 开始自动修复...`);
      
      fixReport = await dataConsistencyService.batchFixOrphanOrders({
        dryRun: false,
        fixType: 'auto',
        maxFixCount: 10,
        userId: userId,
        includeRefunded: true
      });
      
      console.log(`[StatusCounts-Fixed] ✅ 修复完成!`, {
        totalFound: fixReport.totalFound,
        totalFixed: fixReport.totalFixed,
        totalFailed: fixReport.totalFailed
      });
      
      if (fixReport.details && fixReport.details.length > 0) {
        console.log(`[StatusCounts-Fixed] 📝 修复详情:`);
        fixReport.details.forEach((detail, index) => {
          console.log(`  ${index + 1}. ${detail.message || JSON.stringify(detail)}`);
        });
      }
    } else {
      console.log(`[StatusCounts-Fixed] ✅ 数据一致性检查通过，无需修复`);
    }
    
    // Step 3: 获取修复后的准确统计数据
    console.log(`\n[StatusCounts-Fixed] 📈 开始获取修复后的统计数据...`);
    const counts = await statisticsService.getUserOrderStatusCounts(userId);
    
    console.log(`\n[StatusCounts-Fixed] ========================================`);
    console.log(`[StatusCounts-Fixed] ✅ 最终统计结果 (用户${userId}):`, {
      售后Tab数量: (counts.refunding || 0) + (counts.refunded || 0),
      refunding_退款中: counts.refunding,
      refunded_已退款: counts.refunded,
      其他状态已隐藏: '见上方完整日志'
    });
    console.log(`[StatusCounts-Fixed] ========================================\n`);
    
    responseHelper.success(res, {
      ...counts,
      _meta: {
        checkedAt: new Date().toISOString(),
        inconsistencyFound: consistencyCheck.inconsistentRecords.length > 0,
        fixedCount: fixReport?.totalFixed || 0,
        fixDetails: fixReport?.details || []
      }
    }, "获取订单状态数量成功（已自动修复数据不一致）");
  } catch (error) {
    console.error('[StatusCounts-Fixed] 获取订单状态数量失败:', error);
    responseHelper.error(res, "获取订单状态数量失败: " + error.message);
  }
});

// 获取订单状态配置（供前端统一使用）
router.get('/status-config', async function(req, res, next) {
  try {
    const config = await getStatusConfig();
    responseHelper.success(res, config, "获取状态配置成功");
  } catch (error) {
    responseHelper.error(res, "获取状态配置失败: " + error.message);
  }
});

// 订单分页列表 - 仅返回当前登录用户的订单（管理员可查看所有订单）
router.get('/', authenticateToken, async function(req, res, next) {
  try {
    // 区分管理员和普通用户
    const isAdmin = req.user.type === 'admin';
    const userId = isAdmin ? null : req.user.id;

    const { currentPage = 1, pageSize = 10, status, statuses, keyword, startDate, endDate } = req.query;

    console.log('========== 订单列表请求 ==========');
    console.log('[Backend] 用户类型:', isAdmin ? '管理员(可查看所有订单)' : '普通用户(仅自己的订单)');
    console.log('[Backend] userId:', userId || '(不过滤 - 查询所有订单)');
    console.log('[Backend] status 参数:', '"' + status + '"');
    console.log('[Backend] statuses 参数 (多状态):', '"' + (statuses || '未传递') + '"');
    console.log('[Backend] 完整查询参数:', JSON.stringify(req.query));

    // 确定最终使用的状态过滤条件 - 优先使用statuses（支持多状态）
    let finalStatuses = null;
    if (statuses && statuses.trim()) {
      finalStatuses = statuses;
      console.log('[Backend] ✅ 使用 statuses 参数:', finalStatuses);
    } else if (status && status.trim() && status !== 'all') {
      finalStatuses = status;
      console.log('[Backend] ✅ 使用 status 参数:', finalStatuses);
    } else {
      console.log('[Backend] ⚠️ 无状态过滤条件（将返回所有状态订单）');
    }

    const result = await orderDal.getOrdersWithFilters({
      currentPage,
      pageSize,
      status: status || null,
      statuses: finalStatuses,
      keyword,
      startDate,
      endDate,
      userId
    });

    console.log('[Backend] 查询结果: 返回 ' + result.list.length + ' 条订单');

    // 验证返回的订单是否符合预期
    if (finalStatuses) {
        var expectedStatuses = finalStatuses.split(',').map(function(s) { return s.trim(); });
        var mismatched = result.list.filter(function(order) { return expectedStatuses.indexOf(order.status) === -1; });
        if (mismatched.length > 0) {
            console.error('[Backend ERROR] 状态不匹配! 期望: [' + expectedStatuses.join(', ') + '], 找到 ' + mismatched.length + ' 个不匹配:');
            mismatched.forEach(function(order) {
                console.error('   ❌ ' + order.orderNo + ': 实际状态=' + order.status);
            });
        } else {
            console.log('[Backend SUCCESS] ✅ 所有订单状态匹配筛选条件');
        }
    }

    result.list.forEach(function(o) { console.log('   - ' + o.orderNo + ': status=' + o.status); });

    responseHelper.paginate(
      res,
      result.list,
      result.pagination.total,
      result.pagination.page,
      result.pagination.limit,
      "获取订单列表成功"
    );
    console.log('========== 订单列表响应完成 ==========\n');
  } catch (error) {
    console.error('[Backend ERROR] 获取订单列表失败:', error);
    responseHelper.error(res, "获取订单列表失败: " + error.message);
  }
});

// 订单分页列表 (旧路径，保持兼容) - 支持管理员查看所有订单
router.get('/list', authenticateToken, async function(req, res, next) {
  try {
    // 区分管理员和普通用户
    const isAdmin = req.user.type === 'admin';
    const userId = isAdmin ? null : req.user.id;  // 管理员不限制userId

    const { currentPage = 1, pageSize = 10, status, statuses, keyword, startDate, endDate } = req.query;

    console.log('[Backend /list] 用户类型:', isAdmin ? '管理员(可查看所有订单)' : '普通用户(仅自己的订单)');
    console.log('[Backend /list] userId:', userId || '(不过滤)');
    console.log('[Backend /list] 查询参数:', JSON.stringify(req.query));

    // 确定最终使用的状态过滤条件
    const finalStatuses = statuses || (status ? status : null);

    // 使用orderDal获取订单列表
    const result = await orderDal.getOrdersWithFilters({
      currentPage,
      pageSize,
      status,
      statuses: finalStatuses,
      keyword,
      startDate,
      endDate,
      userId  // 管理员时为null，表示查询所有订单
    });

    console.log('[Backend /list] 返回 ' + result.list.length + ' 条订单');

    responseHelper.paginate(
      res,
      result.list,
      result.pagination.total,
      result.pagination.page,
      result.pagination.limit,
      "获取订单列表成功"
    );
  } catch (error) {
    console.error('[Backend ERROR] /list 获取订单列表失败:', error);
    responseHelper.error(res, "获取订单列表失败: " + error.message);
  }
});

// 发起支付（需要登录，仅当前用户可支付自己的待付款订单）
router.post('/:id/pay', authenticateToken, async function(req, res, next) {
  try {
    const userId = req.user.id;
    const id = parseInt(req.params.id);
    const paymentMethod = req.body.paymentMethod || 'wechat';

    // 验证订单属于当前用户
    const order = await orderDal.getOrderById(id);
    if (!order) {
      return responseHelper.error(res, "未找到订单", 404);
    }
    if (order.userId !== userId) {
      return responseHelper.error(res, "无权操作此订单", 403);
    }
    if (order.status !== 'pending_payment') {
      return responseHelper.error(res, "订单状态不允许支付", 400);
    }

    // 模拟支付处理（实际项目中应接入微信/支付宝支付）
    const transactionId = 'TXN' + Date.now() + Math.floor(Math.random() * 10000);

    // 更新订单状态为已支付
    const result = await orderDal.updateOrderStatus(id, 'payment_confirmed');

    if (result.success) {
      // 记录支付方式
      await orderDal.updateOrder(id, { paymentMethod: paymentMethod, transactionId: transactionId });

      // 发放积分：订单金额等值积分
      try {
        const pointsAmount = Math.round(parseFloat(order.totalAmount));
        if (pointsAmount > 0) {
          await userDal.logPointsChange(order.userId, pointsAmount, `购物奖励-订单${order.orderNo}`, null, id);
        }
      } catch (ptsErr) {
        console.error(`[Order] 积分发放失败(订单${id}):`, ptsErr.message);
      }

      responseHelper.success(res, {
        orderId: id,
        orderNo: order.orderNo,
        transactionId: transactionId,
        amount: order.totalAmount,
        paymentMethod: paymentMethod,
        status: 'payment_confirmed'
      }, "支付成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    console.error('支付失败:', error);
    responseHelper.error(res, "支付失败: " + error.message);
  }
});

// ===== 退款/售后流程 =====

// 获取退款原因列表
router.get('/refund/reasons', function(req, res, next) {
    responseHelper.success(res, refundConfig.reasons);
});

// 生成退款单号
function generateRefundNo() {
    const now = new Date();
    const dateStr = now.getFullYear().toString() +
        String(now.getMonth() + 1).padStart(2, '0') +
        String(now.getDate()).padStart(2, '0');
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${refundConfig.refundNoPrefix}${dateStr}${random}`;
}

// 查询订单退款详情（从tb_refund表读取）
router.get('/:id/refund', authenticateToken, async function(req, res, next) {
  try {
    const userId = req.user.id;
    const id = parseInt(req.params.id);
    const { refund } = require('../models');

    const foundOrder = await orderDal.getOrderById(id);
    if (!foundOrder) return responseHelper.error(res, "未找到订单", 404);
    if (foundOrder.userId !== userId) return responseHelper.error(res, "无权查看此订单", 403);

    const isRefundStatus = ['refunding', 'refunded'].includes(foundOrder.status);
    const canApplyRefund = refundConfig.allowedOrderStatusesForRefund.includes(foundOrder.status);

    let refundRecord = null;
    let timeline = [];
    if (isRefundStatus) {
        refundRecord = await refund.findOne({ where: { orderId: id }, include: [{ model: require('../models').RefundItem, as: 'items' }] });
        
        // 从操作日志查询退款时间线（兼容App端显示）
        const { OrderLog } = require('../models');
        const Op = require('sequelize').Op;
        const logs = await OrderLog.findAll({
            where: { orderId: id, action: { [Op.in]: ['refund_request', 'refund_approve', 'refund_reject', 'refund_cancel'] } },
            order: [['created_at', 'ASC']],
            attributes: ['action', 'oldStatus', 'newStatus', 'operatorType', 'remark', 'created_at']
        });
        timeline = logs.map(log => ({
            action: log.action,
            actionText: refundConfig.timelineActionTexts[log.action] || log.action,
            fromStatus: log.oldStatus,
            toStatus: log.newStatus,
            operatorType: log.operatorType,
            remark: log.remark,
            time: log.created_at
        }));
    }

    responseHelper.success(res, {
        orderId: foundOrder.id,
        orderNo: foundOrder.orderNo,
        status: foundOrder.status,
        statusText: foundOrder.status === 'refunding' ? '退款中' : foundOrder.status === 'refunded' ? '已退款' : '',
        totalAmount: foundOrder.totalAmount,
        canApplyRefund: canApplyRefund && !isRefundStatus,
        isRefunding: foundOrder.status === 'refunding',
        isRefunded: foundOrder.status === 'refunded',
        timeline: timeline,
        refundRecord: refundRecord ? {
            id: refundRecord.id,
            refundNo: refundRecord.refundNo,
            refundType: refundRecord.refundType,
            refundAmount: refundRecord.refundAmount,
            reason: refundRecord.reason,
            reasonCategory: refundRecord.reasonCategory,
            images: refundRecord.images ? JSON.parse(refundRecord.images) : [],
            status: refundRecord.status,
            reviewRemark: refundRecord.reviewRemark,
            createdAt: refundRecord.createdAt,
            reviewedAt: refundRecord.reviewedAt,
            items: (refundRecord.items || []).map(item => ({
                id: item.id,
                productName: item.productName,
                quantity: item.quantity,
                refundPrice: item.refundPrice,
                refundAmount: item.refundAmount
            }))
        } : null
    });
  } catch (error) {
    responseHelper.error(res, "查询退款详情失败: " + error.message);
  }
});

// 申请退款（写入tb_refund表）- 使用事务确保数据一致性
router.post('/:id/refund/request', authenticateToken, async function(req, res, next) {
  const transaction = await require('../models').sequelize.transaction();
  let isCommitted = false;
  
  try {
    const userId = req.user.id;
    const id = parseInt(req.params.id);
    const { reason, reasonCategory, refundType, images } = req.body;
    const { refund: RefundModel, RefundItem, order: OrderModel, orderItem: OrderItemModel, sequelize } = require('../models');

    const foundOrder = await orderDal.getOrderById(id);
    if (!foundOrder) {
      if (!isCommitted) await transaction.rollback();
      return responseHelper.error(res, "未找到订单", 404);
    }
    if (foundOrder.userId !== userId) {
      if (!isCommitted) await transaction.rollback();
      return responseHelper.error(res, "无权操作此订单", 403);
    }

    const allowedStatuses = refundConfig.allowedOrderStatusesForRefund;
    if (!allowedStatuses.includes(foundOrder.status)) {
      if (!isCommitted) await transaction.rollback();
      return responseHelper.error(res, "当前订单状态不允许申请退款");
    }

    const existingRefund = await RefundModel.findOne({ 
      where: { orderId: id, status: 'pending' },
      transaction 
    });
    if (existingRefund) {
      if (!isCommitted) await transaction.rollback();
      return responseHelper.error(res, "该订单已有待审核的退款申请", 400);
    }

    const orderItems = await OrderItemModel.findAll({ 
      where: { orderId: id },
      transaction 
    });

    const refundRecord = await RefundModel.create({
      refundNo: generateRefundNo(),
      orderId: id,
      userId: userId,
      refundType: refundType || refundConfig.defaultRefundType,
      refundAmount: foundOrder.totalAmount,
      reason: reason || '',
      reasonCategory: reasonCategory || '',
      images: images && images.length > 0 ? JSON.stringify(images) : null,
      status: 'pending'
    }, { transaction });

    for (const item of orderItems) {
      await RefundItem.create({
        refundId: refundRecord.id,
        orderItemId: item.id,
        productId: item.productId,
        productName: item.productName || item.product_name || '',
        quantity: item.quantity || 1,
        refundPrice: item.price || 0,
        refundAmount: parseFloat((item.price * (item.quantity || 1)).toFixed(2))
      }, { transaction });
    }

    await OrderModel.update(
      { status: 'refunding' },
      { where: { id }, transaction }
    );

    await orderDal.logOrderAction(
      id, foundOrder.orderNo, 'refund_request',
      foundOrder.status, 'refunding', userId, 'user',
      `退款单号: ${refundRecord.refundNo} | 原因: ${reason || '-'} | 类型: ${refundType || 'full'}`,
      transaction
    );

    await transaction.commit();
    isCommitted = true;

    console.log(`[Refund Request] ✅ 事务提交成功: 订单${id}, 退款单号${refundRecord.refundNo}`);

    responseHelper.success(res, {
      refundId: refundRecord.id,
      refundNo: refundRecord.refundNo
    }, "退款申请已提交，请等待审核");
  } catch (error) {
    if (!isCommitted) {
      await transaction.rollback();
      console.error('[Refund Request] ❌ 事务回滚:', error.message);
    } else {
      console.error('[Refund Request] ⚠️ 事务已提交但响应失败:', error.message);
    }
    if (!res.headersSent) {
      responseHelper.error(res, "申请退款失败: " + error.message);
    }
  }
});

// 审核通过 → 完成退款（更新tb_refund.status=approved）- 使用事务
router.post('/:id/refund/approve', authenticateToken, async function(req, res, next) {
  const transaction = await require('../models').sequelize.transaction();
  let isCommitted = false;
  
  try {
    const id = parseInt(req.params.id);
    const adminId = req.admin?.id || req.user?.id || 0;
    const { refund: RefundModel, order: OrderModel } = require('../models');

    const foundOrder = await orderDal.getOrderById(id);
    if (!foundOrder) {
      if (!isCommitted) await transaction.rollback();
      return responseHelper.error(res, "未找到订单", 404);
    }

    const refundRecord = await RefundModel.findOne({ 
      where: { orderId: id, status: 'pending' },
      transaction 
    });
    if (!refundRecord) {
      if (!isCommitted) await transaction.rollback();
      return responseHelper.error(res, "未找到待审核的退款记录", 404);
    }

    await refundRecord.update({
      status: 'approved',
      reviewerId: adminId,
      reviewRemark: refundConfig.reviewRemarks.approve,
      reviewedAt: new Date(),
      refundedAt: new Date()
    }, { transaction });

    await OrderModel.update(
      { status: 'refunded' },
      { where: { id }, transaction }
    );

    try { 
      await orderDal.batchCancelOrders([id]); 
    } catch (stockErr) { 
      console.error(`[Refund] 退款后库存恢复失败(订单${id}):`, stockErr.message); 
    }

    await orderDal.logOrderAction(
      id, foundOrder.orderNo, 'refund_approve', 
      'refunding', 'refunded', adminId, 'admin', 
      `退款单号: ${refundRecord.refundNo} | 审核通过`,
      transaction
    );

    await transaction.commit();
    isCommitted = true;

    console.log(`[Refund Approve] ✅ 事务提交成功: 订单${id}, 退款单号${refundRecord.refundNo}`);

    responseHelper.success(res, {
      refundNo: refundRecord.refundNo,
      refundAmount: refundRecord.refundAmount
    }, "退款审核通过，已恢复库存");
  } catch (error) {
    if (!isCommitted) {
      await transaction.rollback();
      console.error('[Refund Approve] ❌ 事务回滚:', error.message);
    } else {
      console.error('[Refund Approve] ⚠️ 事务已提交但响应失败:', error.message);
    }
    if (!res.headersSent) {
      responseHelper.error(res, "退款审核失败: " + error.message);
    }
  }
});

// 审核拒绝（更新tb_refund.status=rejected）- 使用事务
router.post('/:id/refund/reject', authenticateToken, async function(req, res, next) {
  const transaction = await require('../models').sequelize.transaction();
  let isCommitted = false;
  
  try {
    const id = parseInt(req.params.id);
    const adminId = req.admin?.id || req.user?.id || 0;
    const { remark } = req.body;
    const { refund: RefundModel, order: OrderModel } = require('../models');

    const foundOrder = await orderDal.getOrderById(id);
    if (!foundOrder) {
      if (!isCommitted) await transaction.rollback();
      return responseHelper.error(res, "未找到订单", 404);
    }

    const refundRecord = await RefundModel.findOne({ 
      where: { orderId: id, status: 'pending' },
      transaction 
    });
    if (!refundRecord) {
      if (!isCommitted) await transaction.rollback();
      return responseHelper.error(res, "未找到待审核的退款记录", 404);
    }

    await refundRecord.update({
      status: 'rejected',
      reviewerId: adminId,
      reviewRemark: remark || refundConfig.reviewRemarks.reject,
      reviewedAt: new Date()
    }, { transaction });

    const rollbackTo = await getOriginalOrderStatusBeforeRefund(id);
    
    await OrderModel.update(
      { status: rollbackTo },
      { where: { id }, transaction }
    );

    await orderDal.logOrderAction(
      id, foundOrder.orderNo, 'refund_reject',
      'refunding', rollbackTo, adminId, 'admin',
      `退款单号: ${refundRecord.refundNo} | ${remark || refundConfig.reviewRemarks.reject}`,
      transaction
    );

    await transaction.commit();
    isCommitted = true;

    console.log(`[Refund Reject] ✅ 事务提交成功: 订单${id}, 回退到${rollbackTo}`);

    responseHelper.success(res, { refundNo: refundRecord.refundNo }, "已拒绝退款申请");
  } catch (error) {
    if (!isCommitted) {
      await transaction.rollback();
      console.error('[Refund Reject] ❌ 事务回滚:', error.message);
    } else {
      console.error('[Refund Reject] ⚠️ 事务已提交但响应失败:', error.message);
    }
    if (!res.headersSent) {
      responseHelper.error(res, "拒绝退款失败: " + error.message);
    }
  }
});

// 撤销退款（更新tb_refund.status=cancelled）- 使用事务 + 专业日志
router.post('/:id/refund/cancel', authenticateToken, async function(req, res, next) {
  const ACTION = 'CANCEL';
  const transaction = await require('../models').sequelize.transaction();
  let isCommitted = false;
  let errorReport = [];
  
  logger.start(ACTION, req);
  
  try {
    const id = parseInt(req.params.id);
    const userId = req.user.id;
    const operatorType = req.user.type === 'admin' ? 'admin' : 'user';
    const { refund: RefundModel, order: OrderModel } = require('../models');

    // Step 1: 验证订单存在性
    logger.debug(ACTION, '查询订单信息', { orderId: id });
    const foundOrder = await orderDal.getOrderById(id);
    
    if (!foundOrder) {
      errorReport.push({ step: 1, success: false, description: '订单不存在', error: `订单ID ${id} 不存在` });
      logger.stepFail(ACTION, 1, '订单不存在', { orderId: id });
      if (!isCommitted) await transaction.rollback();
      return responseHelper.error(res, '未找到该订单', 404, {
        code: 'ORDER_NOT_FOUND',
        orderId: id,
        suggestion: '请检查订单ID是否正确'
      });
    }
    
    errorReport.push({ step: 1, success: true, description: '订单存在', details: { orderNo: foundOrder.orderNo } });
    logger.stepPass(ACTION, 1, '找到订单', { 
      orderNo: foundOrder.orderNo,
      status: foundOrder.status,
      userId: foundOrder.userId
    });

    // Step 2: 验证订单状态
    if (foundOrder.status !== 'refunding') {
      errorReport.push({ 
        step: 2, 
        success: false, 
        description: '订单状态不正确',
        error: `期望状态: refunding, 实际: ${foundOrder.status}`
      });
      logger.stepFail(ACTION, 2, '订单状态不是refunding', { 
        expected: 'refunding',
        actual: foundOrder.status,
        possibleReasons: [
          '订单可能已被撤销/拒绝/通过',
          '订单从未申请过退款',
          '数据不一致（需修复）'
        ]
      });
      if (!isCommitted) await transaction.rollback();
      return responseHelper.error(res, '当前订单不在退款中状态，无法撤销', 400, {
        code: 'INVALID_ORDER_STATUS',
        currentStatus: foundOrder.status,
        requiredStatus: 'refunding',
        suggestion: '请确认订单当前状态'
      });
    }
    
    errorReport.push({ step: 2, success: true, description: '订单状态正确' });
    logger.stepPass(ACTION, 2, '订单状态验证通过');

    // Step 3: 验证用户权限
    if (operatorType === 'user' && foundOrder.userId !== userId) {
      errorReport.push({
        step: 3,
        success: false,
        description: '权限不足',
        error: `订单属于用户${foundOrder.userId}, 当前用户${userId}`
      });
      logger.stepFail(ACTION, 3, '无权操作此订单', {
        orderOwner: foundOrder.userId,
        currentUser: userId,
        operatorType
      });
      if (!isCommitted) await transaction.rollback();
      return responseHelper.error(res, '您无权操作此订单', 403, {
        code: 'PERMISSION_DENIED',
        reason: '该订单不属于当前登录用户',
        suggestion: '请联系订单所有者或管理员处理'
      });
    }
    
    errorReport.push({ step: 3, success: true, description: '权限验证通过' });
    logger.stepPass(ACTION, 3, '权限验证通过', { operatorType });

    // Step 4: 查询并验证退款记录
    logger.debug(ACTION, '查找可撤销的退款记录');
    const refundRecord = await RefundModel.findOne({ 
      where: { orderId: id, status: 'pending' },
      transaction 
    });
    
    if (!refundRecord) {
      // 额外诊断：查看所有相关退款记录
      const allRefunds = await RefundModel.findAll({
        where: { orderId: id },
        attributes: ['id', 'refundNo', 'status', 'created_at', 'reviewedAt'],
        order: [['created_at', 'DESC']]
      });
      
      errorReport.push({
        step: 4,
        success: false,
        description: '未找到可撤销的退款记录',
        error: '没有status=pending的退款记录',
        details: {
          allRefundsCount: allRefunds.length,
          refunds: allRefunds.map(r => ({
            refundNo: r.refundNo,
            status: r.status,
            createdAt: r.createdAt
          }))
        }
      });
      
      logger.stepFail(ACTION, 4, '无待审核退款记录', {
        searchedStatus: 'pending',
        allRecordsFound: allRefunds.length,
        recordsDetail: allRefunds.map(r => ({
          refundNo: r.refundNo,
          status: r.status,
          time: r.createdAt
        })),
        possibleCauses: allRefunds.length > 0 ? [
          '退款已经被撤销过了',
          '退款已经被管理员审核（通过或拒绝）',
          '退款记录处于其他异常状态'
        ] : [
          '这是一个孤儿订单（有refunding状态但无退款记录）',
          '需要运行数据修复脚本'
        ]
      });
      
      if (!isCommitted) await transaction.rollback();
      return responseHelper.error(res, '未找到可撤销的退款记录', 404, {
        code: 'NO_PENDING_REFUND',
        diagnosis: {
          totalRefunds: allRefunds.length,
          existingRefunds: allRefunds.map(r => ({
            refundNo: r.refundNo,
            status: r.status
          }))
        },
        suggestion: allRefunds.length > 0 
          ? '该订单的退款已经处理完成，无法重复撤销' 
          : '数据异常：订单处于退款中但无对应退款记录，请联系技术支持'
      });
    }
    
    errorReport.push({ 
      step: 4, 
      success: true, 
      description: '找到待撤销退款记录',
      details: { refundNo: refundRecord.refundNo }
    });
    logger.stepPass(ACTION, 4, '找到退款记录', {
      refundId: refundRecord.id,
      refundNo: refundRecord.refundNo,
      currentStatus: refundRecord.status
    });

    // Step 5: 更新退款状态为cancelled
    logger.debug(ACTION, '更新退款状态为cancelled');
    await refundRecord.update({ status: 'cancelled' }, { transaction });
    
    errorReport.push({ step: 5, success: true, description: '退款状态已更新' });
    logger.stepPass(ACTION, 5, '退款状态更新成功', { newStatus: 'cancelled' });

    // Step 6: 查询原始状态并回退订单
    logger.debug(ACTION, '查询退款前的原始状态');
    const rollbackTo = await getOriginalOrderStatusBeforeRefund(id);
    
    logger.info(ACTION, null, '准备回退订单状态', {
      from: 'refunding',
      to: rollbackTo,
      source: rollbackTo ? '从操作日志获取' : '使用默认值completed'
    });
    
    await OrderModel.update(
      { status: rollbackTo },
      { where: { id }, transaction }
    );
    
    errorReport.push({ 
      step: 6, 
      success: true, 
      description: '订单状态已回退',
      details: { fromStatus: 'refunding', toStatus: rollbackTo }
    });
    logger.stepPass(ACTION, 6, '订单状态回退成功', { 
      previousStatus: 'refunding',
      newStatus: rollbackTo
    });

    // Step 7: 记录操作日志
    const actionRemark = operatorType === 'admin' 
      ? refundConfig.reviewRemarks.adminCancel 
      : refundConfig.reviewRemarks.userCancel;
    
    logger.debug(ACTION, '写入操作日志');
    await orderDal.logOrderAction(
      id, foundOrder.orderNo, 'refund_cancel',
      'refunding', rollbackTo, userId, operatorType,
      `退款单号: ${refundRecord.refundNo} | ${actionRemark}`,
      transaction
    );
    
    errorReport.push({ step: 7, success: true, description: '操作日志已记录' });
    logger.stepPass(ACTION, 7, '操作日志写入成功');

    // Step 8: 提交事务
    logger.debug(ACTION, '提交数据库事务');
    await transaction.commit();
    isCommitted = true;
    
    logger.transactionStatus(ACTION, isCommitted);

    // 输出最终成功报告
    logger.success(ACTION, {
      orderId: id,
      orderNo: foundOrder.orderNo,
      refundNo: refundRecord.refundNo,
      operatorType,
      statusChange: {
        from: 'refunding',
        to: rollbackTo
      },
      stepsCompleted: errorReport.filter(s => s.success).length,
      totalSteps: errorReport.length
    });

    // 返回成功响应（包含调试信息）
    responseHelper.success(res, {
      refundNo: refundRecord.refundNo,
      rollbackStatus: rollbackTo,
      operationDetails: {
        action: 'cancel_refund',
        performedBy: operatorType,
        timestamp: new Date().toISOString(),
        stepsExecuted: errorReport.length
      }
    }, "退款申请已撤销");

  } catch (error) {
    // 统一错误处理
    if (!isCommitted) {
      await transaction.rollback();
      logger.transactionStatus(ACTION, false, true);
    } else {
      logger.warn(ACTION, '事务已提交但响应生成失败', { errorMessage: error.message });
    }
    
    logger.error(ACTION, 'CATCH', error, {
      isCommitted,
      stepsAttempted: errorReport.length,
      stepsSucceeded: errorReport.filter(s => s.success).length
    });
    
    // 生成详细错误报告
    if (errorReport.some(s => !s.success)) {
      logger.generateErrorReport(ACTION, errorReport);
    }
    
    // 发送结构化错误响应
    if (!res.headersSent) {
      responseHelper.error(res, '撤销退款过程中发生错误', 500, {
        code: 'INTERNAL_ERROR',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        debugInfo: {
          isCommitted,
          lastSuccessfulStep: errorReport.filter(s => s.success).pop()?.description || '无',
          failedSteps: errorReport.filter(s => !s.success)
        },
        suggestion: '请稍后重试或联系技术支持',
        requestId: Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
      });
    }
  }
});

// ===== 后台管理：退款列表（直接查tb_refund表）=====
router.get('/admin/refund-list', authenticateToken, async function(req, res, next) {
  try {
    const isAdmin = req.user.type === 'admin';
    if (!isAdmin) return responseHelper.error(res, "无权访问", 403);

    const { currentPage = 1, pageSize = 10, status, keyword, startDate, endDate } = req.query;
    const Op = require('sequelize').Op;
    const { refund: RefundModel, order: OrderModel, RefundItem } = require('../models');

    let where = {};
    if (status && status !== 'all') {
      where.status = status;  // pending/approved/rejected/cancelled 直接对应
    }

    if (keyword) {
      where[Op.or] = [
        { refundNo: { [Op.like]: `%${keyword}%` } },
        { reason: { [Op.like]: `%${keyword}%` } }
      ];
    }

    if (startDate || endDate) {
      where['$created_at$'] = {};
      if (startDate) where['$created_at$'][Op.gte] = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where['$created_at$'][Op.lte] = end;
      }
    }

    const page = parseInt(currentPage);
    const limit = parseInt(pageSize);
    const offset = (page - 1) * limit;

    const { count, rows } = await RefundModel.findAndCountAll({
      where,
      offset,
      limit,
      order: [['created_at', 'DESC']],
      include: [
        {
          model: OrderModel,
          as: 'order',
          attributes: ['orderNo', 'userName', 'userPhone', 'totalAmount'],
          required: false
        },
        {
          model: RefundItem,
          as: 'items',
          required: false
        }
      ],
      distinct: true
    });

    const list = rows.map(row => {
      const r = row.toJSON();
      return {
        ...r,
        orderNo: r.order?.orderNo,
        userName: r.order?.userName || '',
        userPhone: r.order?.userPhone || '',
        totalAmount: r.order?.totalAmount || r.refundAmount,
        refundStatus: r.status,
        refundStatusText: refundConfig.refundStatuses[r.status] || '未知',
        appliedAt: r.createdAt,
        processedAt: r.reviewedAt,
        rejectReason: r.status === 'rejected' ? r.reviewRemark : ''
      };
    });

    responseHelper.paginate(res, list, count, page, limit, "获取退款列表成功");
  } catch (error) {
    console.error('[Admin Refund List] Error:', error.message);
    responseHelper.error(res, "获取退款列表失败: " + error.message);
  }
});

// 获取退款统计（直接查tb_refund表）
router.get('/admin/refund-stats', authenticateToken, async function(req, res, next) {
  try {
    const isAdmin = req.user.type === 'admin';
    if (!isAdmin) return responseHelper.error(res, "无权访问", 403);

    const { refund: RefundModel } = require('../models');
    const Op = require('sequelize').Op;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [pending, approved, rejected, cancelled, total, todayNew] = await Promise.all([
      RefundModel.count({ where: { status: 'pending' } }),
      RefundModel.count({ where: { status: 'approved' } }),
      RefundModel.count({ where: { status: 'rejected' } }),
      RefundModel.count({ where: { status: 'cancelled' } }),
      RefundModel.count(),
      RefundModel.count({ where: { [Op.and]: [{ '$created_at$': { [Op.gte]: today } }] } })
    ]);

    responseHelper.success(res, {
      pending, approved, rejected, cancelled, total, todayNew
    }, "获取退款统计成功");
  } catch (error) {
    console.error('[Admin Refund Stats] Error:', error.message);
    responseHelper.error(res, "获取退款统计失败: " + error.message);
  }
});

// 获取订单详情（需要登录）
router.get('/:id', authenticateToken, async function(req, res, next) {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.type === 'admin';
    const id = parseInt(req.params.id);
    const order = await orderDal.getOrderById(id);

    if (!order) {
      return responseHelper.error(res, "未找到订单", 404);
    }

    // 验证订单属于当前用户（管理员可以查看所有订单）
    if (!isAdmin && order.userId !== userId) {
      return responseHelper.error(res, "无权访问此订单", 403);
    }

    responseHelper.success(res, order, "获取订单详情成功");
  } catch (error) {
    responseHelper.error(res, "获取订单详情失败: " + error.message);
  }
});

// 取消订单（需要登录，仅当前用户可取消自己的订单）
router.post('/:id/cancel', authenticateToken, async function(req, res, next) {
  try {
    const userId = req.user.id;
    const id = parseInt(req.params.id);

    const foundOrder = await orderDal.getOrderById(id);
    if (!foundOrder) {
      return responseHelper.error(res, "未找到订单", 404);
    }
    if (foundOrder.userId !== userId) {
      return responseHelper.error(res, "无权操作此订单", 403);
    }
    if (foundOrder.status !== 'pending_payment' && foundOrder.status !== 'payment_confirmed' && foundOrder.status !== 'pending_shipment') {
      return responseHelper.error(res, "当前订单状态不允许取消");
    }

    // 使用批量取消逻辑（含库存回滚 + 事务）
    const result = await orderDal.batchCancelOrders([id]);

    if (result.success) {
      responseHelper.success(res, {}, "订单取消成功，库存已恢复");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "取消订单失败: " + error.message);
  }
});

// 确认收货（需要登录，仅当前用户可确认自己的订单）
router.post('/:id/confirm', authenticateToken, async function(req, res, next) {
  console.log(`\n[Confirm Receipt] 🚀 收到确认收货请求`);
  console.log(`[Confirm Receipt] 📋 参数:`, {
    orderId: req.params.id,
    userId: req.user?.id,
    userType: req.user?.type,
    timestamp: new Date().toLocaleString()
  });
  
  try {
    const userId = req.user.id;
    const id = parseInt(req.params.id);

    // 验证订单属于当前用户
    const order = await orderDal.getOrderById(id);
    if (!order) {
      console.log(`[Confirm Receipt] ❌ 订单不存在: ${id}`);
      return responseHelper.error(res, "未找到订单", 404);
    }
    
    console.log(`[Confirm Receipt] 📦 找到订单:`, {
      orderNo: order.orderNo,
      currentStatus: order.status,
      expectedStatus: 'shipped'
    });
    
    if (order.userId !== userId) {
      console.log(`[Confirm Receipt] ❌ 权限不足: 订单属于${order.userId}, 当前用户${userId}`);
      return responseHelper.error(res, "无权操作此订单", 403);
    }

    // 使用专门的确认收货方法（shipped -> delivered -> completed）
    console.log(`[Confirm Receipt] 🔄 调用confirmReceipt方法...`);
    const result = await orderDal.confirmReceipt(id, userId);
    
    console.log(`[Confirm Receipt] 📊 confirmReceipt返回结果:`, {
      success: result.success,
      message: result.message,
      newStatus: result.data?.status
    });

    if (result.success) {
      console.log(`[Confirm Receipt] ✅✅✅ 确认收货成功！新状态: ${result.data?.status} ✅✅✅\n`);
      responseHelper.success(res, result.data, "确认收货成功");
    } else {
      console.log(`[Confirm Receipt] ❌ 确认收货失败: ${result.message}\n`);
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    console.error(`[Confirm Receipt] 💥 异常:`, error.message);
    console.error(error.stack);
    responseHelper.error(res, "确认收货失败: " + error.message);
  }
});

// 删除订单（需要登录，仅当前用户可删除自己的已取消/已完成订单）
router.delete('/:id', authenticateToken, async function(req, res, next) {
  try {
    const userId = req.user.id;
    const id = parseInt(req.params.id);

    const result = await orderDal.deleteOrder(id, userId);

    if (!result.success) {
      return responseHelper.error(res, result.message);
    }

    responseHelper.success(res, null, result.message);
  } catch (error) {
    console.error('删除订单失败:', error);
    responseHelper.error(res, "删除订单失败: " + error.message);
  }
});

// 更新订单状态
router.put('/:id/status', async function(req, res, next) {
  try {
    const id = parseInt(req.params.id);
    const status = req.body.status;
    const trackingNo = req.body.trackingNo;
    const carrier = req.body.carrier;

    if (!status) {
      return responseHelper.error(res, "状态不能为空");
    }

    const result = await orderDal.updateOrderStatus(id, status, trackingNo, carrier);

    if (!result.success) {
      return responseHelper.error(res, result.message);
    }

    responseHelper.success(res, result.data, result.message);
  } catch (error) {
    responseHelper.error(res, "更新订单状态失败: " + error.message);
  }
});

// 发货操作
router.post('/:id/ship', async function(req, res, next) {
  try {
    const id = parseInt(req.params.id);
    const trackingNo = req.body.trackingNo;
    const carrier = req.body.carrier || '顺丰速运';

    if (!trackingNo) {
      return responseHelper.error(res, "物流单号不能为空");
    }

    const result = await orderDal.shipOrder(id, trackingNo, carrier);

    if (!result.success) {
      return responseHelper.error(res, result.message);
    }

    responseHelper.success(res, result.data, result.message);
  } catch (error) {
    responseHelper.error(res, "发货失败: " + error.message);
  }
});

// 批量操作（导出、打印等）
router.post('/batch', async function(req, res, next) {
  try {
    const action = req.body.action;
    const orderIds = req.body.orderIds;

    if (!action || !orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      return responseHelper.error(res, "参数错误");
    }

    // 根据action执行不同的批量操作
    switch (action) {
      case 'export':
        try {
          var exportOrders = [];
          for (var i = 0; i < orderIds.length; i++) {
            var order = await orderDal.getOrderById(orderIds[i]);
            if (order) {
              exportOrders.push(order);
            }
          }

          responseHelper.success(res, {
            count: exportOrders.length,
            data: exportOrders,
            filename: 'orders_export_' + Date.now() + '.xlsx'
          }, "导出成功");
        } catch (error) {
          responseHelper.error(res, "导出失败: " + error.message);
        }
        break;

      case 'print':
        try {
          var printOrders = [];
          for (var j = 0; j < orderIds.length; j++) {
            var order2 = await orderDal.getOrderById(orderIds[j]);
            if (order2) {
              printOrders.push(order2);
            }
          }

          responseHelper.success(res, {
            count: printOrders.length,
            data: printOrders
          }, "打印数据准备成功");
        } catch (error) {
          responseHelper.error(res, "打印数据准备失败: " + error.message);
        }
        break;

      case 'cancel':
        var result = await orderDal.batchCancelOrders(orderIds);

        if (!result.success) {
          return responseHelper.error(res, result.message);
        }

        responseHelper.success(res, result.data, result.message);
        break;

      default:
        responseHelper.error(res, "不支持的操作类型");
    }
  } catch (error) {
    responseHelper.error(res, "批量操作失败: " + error.message);
  }
});

// 创建订单（需要登录）- 修复价格篡改(P2)、订单号可预测(M1)、地址验证(M3)
router.post('/', authenticateToken, async function(req, res, next) {
  try {
    const userId = req.user.id;
    const orderData = req.body.orderData;
    const items = req.body.items;

    if (!orderData || !items || !Array.isArray(items) || items.length === 0) {
      return responseHelper.error(res, "订单数据和商品信息不能为空");
    }

    // M2: 价格防抖验证 - 检查请求时间戳，防止快速重复提交
    const clientTimestamp = req.body.timestamp || 0;
    const now = Date.now();
    if (clientTimestamp && Math.abs(now - clientTimestamp) > 5 * 60 * 1000) {
      return responseHelper.error(res, "订单请求已过期，请刷新页面重新提交");
    }

    // P2: 后端重新验证商品价格 - 防止前端篡改价格
    const productDal = require('../repositories/product.repository');
    let totalAmount = 0;
    const validatedItems = [];

    for (var k = 0; k < items.length; k++) {
      var item = items[k];
      if (!item.id || !item.name || item.price === undefined || !item.quantity || item.quantity <= 0) {
        return responseHelper.error(res, "商品信息不完整或无效");
      }

      // 从数据库获取商品信息
      const productInfo = await productDal.getProductById(item.id);
      if (!productInfo) {
        return responseHelper.error(res, `商品ID ${item.id} 不存在`);
      }

      // 检查是否有进行中的限时特惠
      const flashSale = await cmsDal.getActiveFlashSaleForProduct(item.id);
      let officialPrice;
      if (flashSale) {
        // 使用限时特惠价格
        officialPrice = parseFloat(flashSale.salePrice);
        console.log(`[Order] 商品${item.id}有限时特惠: ¥${officialPrice} (原价¥${productInfo.price})`);
      } else {
        // 使用商品原价
        officialPrice = parseFloat(productInfo.price);
      }

      // 验证前端传递的价格是否与数据库一致（允许微小浮点误差）
      const clientPrice = parseFloat(item.price);
      if (Math.abs(officialPrice - clientPrice) > 0.01) {
        console.warn(`[Security] 价格异常: 商品${item.id} 前端价格${clientPrice} vs 实际价格${officialPrice}`);
        return responseHelper.error(res, `商品价格已变更，请刷新页面后重试`);
      }

      // 使用数据库价格计算小计
      const itemTotal = parseFloat((officialPrice * item.quantity).toFixed(2));
      totalAmount += itemTotal;

      validatedItems.push({
        id: item.id,
        name: item.name,
        price: officialPrice,
        quantity: item.quantity,
        image: productInfo.images && productInfo.images.length > 0 ? productInfo.images[0] : '',
        flashSaleId: flashSale ? flashSale.id : null,
        originalPrice: parseFloat(productInfo.price)
      });
    }

    // 验证前端传递的总价是否匹配计算出的总价（防止运费等附加费用篡改）
    // 计算预期总价 = 商品总价 + 运费 - 折扣
    const freightAmount = parseFloat(orderData.freightAmount || 0);
    let discountAmount = parseFloat(orderData.discountAmount || 0);
    const couponData = req.body.couponData;

    // 优惠券验证与折扣计算
    let appliedCoupon = null;
    if (couponData && couponData.couponId) {
      try {
        const userCoupons = await couponDAL.getUserCoupons(userId, 'unused');
        appliedCoupon = userCoupons.find(c => c.id === parseInt(couponData.couponId));
        if (!appliedCoupon) {
          return responseHelper.error(res, "优惠券不存在、已使用或已过期");
        }

        // 构建订单信息用于优惠券验证
        const orderInfoForCoupon = {
          totalAmount: totalAmount,
          items: validatedItems.map(item => ({
            id: item.productId,
            categoryId: item.categoryId,
            price: item.price,
            quantity: item.quantity
          }))
        };

        // 使用改进后的优惠券验证（返回详细的错误信息）
        const validation = marketingService.validateCouponForOrder(orderInfoForCoupon, appliedCoupon);
        if (!validation.valid) {
          return responseHelper.error(res, validation.message);
        }

        // 计算折扣金额
        const calcResult = marketingService.calculateSingleCouponDiscount(orderInfoForCoupon, appliedCoupon);
        if (calcResult <= 0) {
          return responseHelper.error(res, "该优惠券不满足使用条件");
        }

        // 使用后端计算的折扣金额（防止前端篡改）
        discountAmount = Math.min(calcResult, discountAmount);
        console.log(`[Order] 应用优惠券: ${appliedCoupon.name}, 折扣 ¥${discountAmount}`);
      } catch (couponError) {
        console.error('[Order] 优惠券验证失败:', couponError);
        return responseHelper.error(res, "优惠券验证失败: " + couponError.message);
      }
    }

    // 会员等级折扣计算（用于记录，不参与前端校验）
    let memberDiscount = 0;
    let memberDiscountRate = 100;
    try {
      const foundUser = await UserModel.findByPk(userId);
      if (foundUser) {
        const userLevel = foundUser.level || 0;
        const levelDef = await MemberLevel.findOne({ where: { levelId: userLevel } });
        if (levelDef && levelDef.discountRate && levelDef.discountRate < 100) {
          memberDiscountRate = levelDef.discountRate;
          memberDiscount = parseFloat((totalAmount * (100 - memberDiscountRate) / 100).toFixed(2));
          console.log(`[Order] 会员等级折扣: 等级${userLevel}, 折扣率${memberDiscountRate}%, 优惠¥${memberDiscount}`);
        }
      }
    } catch (levelError) {
      console.error('[Order] 会员折扣计算失败:', levelError);
    }

    // 校验订单总价（含会员折扣）
    // 前端可能尚未包含会员折扣，后端做两遍校验：不含会员折扣和含会员折扣，任一匹配即通过
    const expectedTotalWithoutMember = totalAmount + freightAmount - discountAmount;
    const finalTotal = parseFloat((expectedTotalWithoutMember - memberDiscount).toFixed(2));
    const clientTotal = parseFloat(orderData.totalAmount || 0);
    
    const diffWithout = Math.abs(expectedTotalWithoutMember - clientTotal);
    const diffWith = Math.abs(finalTotal - clientTotal);
    if (diffWithout > 0.01 && diffWith > 0.01) {
      console.warn(`[Security] 总价异常: 前端${clientTotal} vs 不含会员${expectedTotalWithoutMember} vs 含会员${finalTotal}`);
      return responseHelper.error(res, "订单金额异常，请刷新页面后重试");
    }
    console.log(`[Order] 💰 价格验证: 商品¥${totalAmount} + 运费¥${freightAmount} - 优惠券¥${discountAmount} - 会员¥${memberDiscount} = 最终¥${finalTotal}`);

    // M3: 增强地址验证
    if (orderData.addressId) {
      const validAddress = await addressDal.validateAddressOwnership(userId, orderData.addressId);
      if (!validAddress) {
        return responseHelper.error(res, "收货地址不存在或不属于当前用户");
      }
      // 使用验证后的地址信息填充订单
      orderData.userName = validAddress.name;
      orderData.userPhone = validAddress.phone;
      orderData.shippingAddress = validAddress.province + validAddress.city + validAddress.district + validAddress.detail;
    } else if (!orderData.userName || !orderData.userPhone || !orderData.shippingAddress) {
      return responseHelper.error(res, "订单缺少收货地址信息");
    }

    // 从 token 获取用户信息，覆盖前端传递的 userId
    var finalOrderData = Object.assign({}, orderData, {
      userId: userId,
      totalAmount: finalTotal,
      memberDiscount: memberDiscount,
      memberDiscountRate: memberDiscountRate,
      orderSource: orderData.orderSource || 'cart',
      discountBreakdown: {
        member: { rate: memberDiscountRate, amount: memberDiscount },
        coupon: appliedCoupon ? { id: appliedCoupon.id, name: appliedCoupon.name, amount: discountAmount } : null,
        totalDiscount: parseFloat((memberDiscount + discountAmount).toFixed(2)),
        originalGoodsTotal: totalAmount,
        freight: freightAmount,
        finalTotal: finalTotal
      }
    });

    // M1: 生成唯一订单号 - 使用UUID确保不可预测
    var orderNo = 'ORD' + require('crypto').randomUUID().replace(/-/g, '').substring(0, 16).toUpperCase();

    var orderInfo = Object.assign({}, finalOrderData, {
      orderNo: orderNo,
      status: 'pending_payment',
      createdAt: new Date(),
      updatedAt: new Date()
    });

    var newOrder = await orderDal.createOrder(orderInfo, validatedItems);

    // 核销优惠券（标记为已使用）
    if (appliedCoupon && newOrder && newOrder.orderNo) {
      try {
        await couponDAL.useCoupon(appliedCoupon.id, userId, newOrder.orderNo, finalTotal);
        console.log(`[Order] 优惠券核销成功: ${appliedCoupon.name}, 订单号: ${newOrder.orderNo}`);
      } catch (useError) {
        console.error('[Order] 优惠券核销失败:', useError);
      }
    }

    // M4: 购物车清理 — 仅购物车结算才清理，立即购买不清理
    const isBuyNow = finalOrderData.orderSource === 'buyNow';
    if (!isBuyNow && items && items.length > 0) {
      try {
        var cartDal = require('../repositories/cart.repository');
        var productIds = items.map(function(item) { return item.id; });
        console.log('[Order] 准备清理购物车，userId: ' + userId + ', productIds:', productIds);
        var clearResult = await cartDal.removeCartItemsByProductIds(userId, productIds);
        if (clearResult.success) {
          console.log('[Order] 订单' + orderNo + '创建成功，已清理购物车中 ' + (clearResult.removedCount || productIds.length) + ' 个商品');
        } else {
          console.warn('[Order] 购物车清理失败（已记录）: ' + clearResult.message);
        }
      } catch (cartError) {
        console.warn('[Order] 购物车清理异常（已记录）:', cartError.message);
      }
    } else if (isBuyNow) {
      console.log('[Order] 立即购买模式，跳过购物车清理');
    }

    responseHelper.success(res, newOrder, "订单创建成功");
  } catch (error) {
    console.error('创建订单失败:', error);
    responseHelper.error(res, "创建订单失败: " + error.message);
  }
});

// 支付回调 - P4修复：添加幂等性检查
router.post('/payment/callback', async function(req, res, next) {
  try {
    const orderNo = req.body.orderNo;
    const paymentStatus = req.body.paymentStatus;
    const paymentMethod = req.body.paymentMethod;
    const transactionId = req.body.transactionId;

    if (!orderNo || !paymentStatus) {
      return responseHelper.error(res, "订单号和支付状态不能为空");
    }

    var db = require('../models');
    var orderInstance = await db.order.findOne({ where: { orderNo: orderNo } });

    if (!orderInstance) {
      return responseHelper.error(res, "订单不存在");
    }

    // P4: 幂等性检查 - 检查当前状态防止重复处理
    if (paymentStatus === 'success') {
      // 如果已经是已付款状态，直接返回成功（幂等）
      if (orderInstance.status === 'payment_confirmed') {
        console.log(`[Payment Callback] 订单${orderNo}已是支付成功状态，忽略重复回调`);
        return responseHelper.success(res, { orderId: orderInstance.id, status: 'payment_confirmed' }, "已支付");
      }

      // 只有待付款状态才能转为已付款
      if (orderInstance.status !== 'pending_payment') {
        console.warn(`[Payment Callback] 订单${orderNo}状态为${orderInstance.status}，不允许转为支付成功`);
        return responseHelper.error(res, `订单状态不允许支付（当前状态：${orderInstance.status}）`);
      }

      // 执行支付成功状态更新
      var result = await orderDal.updateOrderStatus(orderInstance.id, 'payment_confirmed');
      if (result.success) {
        // 记录支付方式和事务ID
        await orderDal.updateOrder(orderInstance.id, {
          paymentMethod: paymentMethod || 'wechat',
          transactionId: transactionId || ('TXN' + Date.now())
        });

        // 发放积分：订单金额等值积分
        try {
          const pointsAmount = Math.round(parseFloat(orderInstance.totalAmount));
          if (pointsAmount > 0) {
            await userDal.logPointsChange(orderInstance.userId, pointsAmount, `购物奖励-订单${orderInstance.orderNo}`, null, orderInstance.id);
          }
        } catch (ptsErr) {
          console.error(`[Payment Callback] 积分发放失败(订单${orderInstance.id}):`, ptsErr.message);
        }

        responseHelper.success(res, { orderId: orderInstance.id, status: 'payment_confirmed' }, "支付成功");
      } else {
        responseHelper.error(res, result.message);
      }
    } else if (paymentStatus === 'failed') {
      // 支付失败也需要幂等处理
      if (orderInstance.status === 'payment_confirmed') {
        return responseHelper.success(res, { orderId: orderInstance.id, status: 'payment_confirmed' }, "已支付");
      }
      console.warn(`[Payment Callback] 订单${orderNo}支付失败`);
      responseHelper.success(res, { orderId: orderInstance.id, status: 'payment_failed' }, "支付失败已记录");
    } else {
      responseHelper.error(res, "无效的支付状态");
    }
  } catch (error) {
    console.error('[Payment Callback] 处理失败:', error);
    responseHelper.error(res, "支付回调处理失败: " + error.message);
  }
});

// 订单状态流转
router.post('/status/transition', async function(req, res, next) {
  try {
    const orderId = req.body.orderId;
    const targetStatus = req.body.targetStatus;
    const trackingNo = req.body.trackingNo;
    const carrier = req.body.carrier;

    if (!orderId || !targetStatus) {
      return responseHelper.error(res, "订单ID和目标状态不能为空");
    }

    var result = await orderDal.updateOrderStatus(orderId, targetStatus, trackingNo, carrier);
    if (result.success) {
      responseHelper.success(res, result.data, result.message);
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "状态流转失败: " + error.message);
  }
});

// 获取退款前的订单原始状态（从操作日志中查询）
async function getOriginalOrderStatusBeforeRefund(orderId) {
  try {
    const { OrderLog } = require('../models');
    
    // 查询最近的"申请退款"操作日志，获取oldStatus（即退款前的原始状态）
    const refundRequestLog = await OrderLog.findOne({
      where: {
        orderId: orderId,
        action: 'refund_request'
      },
      order: [['created_at', 'DESC']],
      attributes: ['oldStatus']
    });
    
    if (refundRequestLog && refundRequestLog.oldStatus) {
      console.log(`[Refund] 订单${orderId}回退到原始状态: ${refundRequestLog.oldStatus}`);
      return refundRequestLog.oldStatus;
    }
    
    // 如果找不到日志，使用配置中的默认回退状态（如果配置了的话）
    if (refundConfig.defaultRollbackStatus) {
      console.warn(`[Refund] 未找到订单${orderId}的退款前状态，使用默认值: ${refundConfig.defaultRollbackStatus}`);
      return refundConfig.defaultRollbackStatus;
    }
    
    // 最终兜底：返回completed
    console.warn(`[Refund] 未找到订单${orderId}的退款前状态且无配置默认值，使用兜底值: completed`);
    return 'completed';
  } catch (error) {
    console.error(`[Refund] 查询订单${orderId}退款前状态失败:`, error.message);
    // 出错时返回completed作为安全兜底
    return 'completed';
  }
}

module.exports = router;

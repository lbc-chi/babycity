const { Op, Sequelize } = require('sequelize');
const mysqldb = require('../models');

class DataConsistencyService {
  constructor() {
    this.order = mysqldb.order;
    this.refund = mysqldb.refund;
    this.orderLog = mysqldb.OrderLog;
  }

  async checkRefundDataConsistency(options = {}) {
    const { userId } = options;
    const results = {
      timestamp: new Date(),
      totalChecked: 0,
      totalOrdersWithRefundStatus: 0,
      orphanRefundingOrders: [],
      orphanRefundedOrders: [],
      inconsistentRecords: [],
      summary: {
        healthy: 0,
        warning: 0,
        error: 0
      }
    };

    try {
      // 构建查询条件（支持按用户ID筛选）
      const baseWhere = userId ? { userId } : {};
      
      const refundingOrders = await this.order.findAll({
        where: { ...baseWhere, status: 'refunding' },
        attributes: ['id', 'orderNo', 'status', 'userId', 'totalAmount', 'created_at']
      });

      const refundedOrders = await this.order.findAll({
        where: { ...baseWhere, status: 'refunded' },
        attributes: ['id', 'orderNo', 'status', 'userId', 'totalAmount', 'created_at']
      });

      results.totalChecked = refundingOrders.length + refundedOrders.length;
      results.totalOrdersWithRefundStatus = results.totalChecked;

      for (const order of refundingOrders) {
        const refundRecord = await this.refund.findOne({
          where: { orderId: order.id, status: { [Op.in]: ['pending', 'approved'] } }
        });

        if (!refundRecord) {
          const issue = {
            type: 'ORPHAN_REFUNDING_ORDER',
            orderId: order.id,
            orderNo: order.orderNo,
            currentStatus: order.status,
            userId: order.userId,
            problem: '订单状态为"退款中"，但退款表中无对应的待审核/已通过退款记录',
            severity: 'HIGH',
            detectedAt: new Date()
          };
          results.orphanRefundingOrders.push(issue);
          results.inconsistentRecords.push(issue);
          results.summary.error++;
        } else {
          results.summary.healthy++;
        }
      }

      for (const order of refundedOrders) {
        const refundRecord = await this.refund.findOne({
          where: { orderId: order.id }
        });

        if (!refundRecord) {
          const issue = {
            type: 'ORPHAN_REFUNDED_ORDER',
            orderId: order.id,
            orderNo: order.orderNo,
            currentStatus: order.status,
            userId: order.userId,
            problem: '订单状态为"已退款"，但退款表中完全无对应记录',
            severity: 'CRITICAL',
            detectedAt: new Date()
          };
          results.orphanRefundedOrders.push(issue);
          results.inconsistentRecords.push(issue);
          results.summary.error++;
        } else if (refundRecord.status !== 'approved') {
          const issue = {
            type: 'STATUS_MISMATCH',
            orderId: order.id,
            orderNo: order.orderNo,
            currentStatus: order.status,
            refundStatus: refundRecord.status,
            refundId: refundRecord.id,
            problem: `订单状态为"已退款"，但退款记录状态为"${refundRecord.status}"（应为approved）`,
            severity: 'MEDIUM',
            detectedAt: new Date()
          };
          results.inconsistentRecords.push(issue);
          results.summary.warning++;
        } else {
          results.summary.healthy++;
        }
      }

      console.log(`[DataConsistency] 检查完成:`, {
        总订单数: results.totalOrdersWithRefundStatus,
        健康: results.summary.healthy,
        警告: results.summary.warning,
        错误: results.summary.error
      });

      if (results.inconsistentRecords.length > 0) {
        console.error(`[DataConsistency] ❌ 发现 ${results.inconsistentRecords.length} 条数据不一致记录:`);
        results.inconsistentRecords.forEach((issue, idx) => {
          console.error(`  [${idx + 1}] ${issue.type}: 订单${issue.orderNo} (${issue.orderId}) - ${issue.problem}`);
        });
      }

      return results;
    } catch (error) {
      console.error('[DataConsistency] 检查过程出错:', error);
      throw error;
    }
  }

  async getOriginalOrderStatusFromLog(orderId) {
    try {
      const logEntry = await this.orderLog.findOne({
        where: {
          orderId: orderId,
          action: 'refund_request'
        },
        order: [['created_at', 'DESC']],
        attributes: ['oldStatus', 'created_at']
      });

      return logEntry ? logEntry.oldStatus : null;
    } catch (error) {
      console.error(`[DataConsistency] 查询订单${orderId}日志失败:`, error.message);
      return null;
    }
  }

  async fixOrphanOrder(orderId, fixType = 'auto') {
    const result = {
      success: false,
      orderId: orderId,
      actionTaken: null,
      originalStatus: null,
      newStatus: null,
      message: '',
      timestamp: new Date()
    };

    try {
      const order = await this.order.findByPk(orderId);
      if (!order) {
        result.message = '订单不存在';
        return result;
      }

      if (!['refunding', 'refunded'].includes(order.status)) {
        result.message = `订单当前状态为${order.status}，无需修复`;
        result.success = true;
        return result;
      }

      result.originalStatus = order.status;

      const originalStatus = await this.getOriginalOrderStatusFromLog(orderId);
      
      let targetStatus;
      if (fixType === 'auto') {
        targetStatus = originalStatus || 'completed';
      } else if (fixType === 'from_log' && originalStatus) {
        targetStatus = originalStatus;
      } else {
        targetStatus = 'completed';
      }

      await order.update({ 
        status: targetStatus,
        updatedAt: new Date()
      });

      await this.orderLog.create({
        orderId: order.id,
        orderNo: order.orderNo,
        action: 'data_fix_rollback',
        oldStatus: order.status,
        newStatus: targetStatus,
        operatorId: null,
        operatorType: 'system',
        remark: `数据一致性自动修复：孤儿订单回退 | 原始状态: ${originalStatus || '未知'} | 目标状态: ${targetStatus}`
      });

      result.newStatus = targetStatus;
      result.actionTaken = 'ROLLBACK_TO_ORIGINAL';
      result.success = true;
      result.message = `已将订单从"${result.originalStatus}"回退到"${targetStatus}"`;

      console.log(`[DataFix] ✅ 订单${order.orderNo}(${orderId})修复成功: ${result.message}`);

      return result;
    } catch (error) {
      result.message = `修复失败: ${error.message}`;
      console.error(`[DataFix] ❌ 订单${orderId}修复失败:`, error);
      return result;
    }
  }

  async batchFixOrphanOrders(options = {}) {
    const {
      dryRun = false,
      fixType = 'auto',
      maxFixCount = 100,
      includeRefunded = true,
      userId
    } = options;

    const report = {
      startTime: new Date(),
      dryRun: dryRun,
      totalFound: 0,
      totalFixed: 0,
      totalFailed: 0,
      details: [],
      endTime: null
    };

    try {
      const consistencyCheck = await this.checkRefundDataConsistency({ userId });
      
      let orphanOrders = [...consistencyCheck.orphanRefundingOrders];
      if (includeRefunded) {
        orphanOrders = orphanOrders.concat(consistencyCheck.orphanRefundedOrders);
      }

      report.totalFound = orphanOrders.length;

      if (orphanOrders.length === 0) {
        report.details.push({ message: '✅ 未发现需要修复的孤儿订单' });
        report.endTime = new Date();
        return report;
      }

      console.log(`[BatchFix] 发现 ${orphanOrders.length} 个孤儿订单，开始批量修复...`);
      console.log(`[BatchFix] 配置: dryRun=${dryRun}, fixType=${fixType}, maxFixCount=${maxFixCount}`);

      const ordersToFix = orphanOrders.slice(0, maxFixCount);

      for (const issue of ordersToFix) {
        if (dryRun) {
          report.details.push({
            orderId: issue.orderId,
            orderNo: issue.orderNo,
            action: 'DRY_RUN_WOULD_FIX',
            problem: issue.problem,
            suggestedAction: `将状态从"${issue.currentStatus}"回退`
          });
          report.totalFixed++;
        } else {
          const fixResult = await this.fixOrphanOrder(issue.orderId, fixType);
          
          report.details.push({
            orderId: issue.orderId,
            orderNo: issue.orderNo,
            success: fixResult.success,
            originalStatus: fixResult.originalStatus,
            newStatus: fixResult.newStatus,
            message: fixResult.message
          });

          if (fixResult.success) {
            report.totalFixed++;
          } else {
            report.totalFailed++;
          }
        }
      }

      report.endTime = new Date();
      
      console.log(`[BatchFix] 批量修复完成:`, {
        总计发现: report.totalFound,
        成功修复: report.totalFixed,
        失败: report.totalFailed,
        耗时: `${(report.endTime - report.startTime) / 1000}秒`
      });

      return report;
    } catch (error) {
      report.endTime = new Date();
      report.error = error.message;
      console.error('[BatchFix] 批量修复失败:', error);
      return report;
    }
  }

  validateRefundOperation(orderId, operation) {
    const errors = [];
    const warnings = [];

    return {
      isValid: errors.length === 0,
      hasWarnings: warnings.length > 0,
      errors,
      warnings
    };
  }
}

module.exports = new DataConsistencyService();
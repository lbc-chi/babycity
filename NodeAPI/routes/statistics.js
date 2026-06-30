var express = require('express');
var router = express.Router();
var responseHelper = require('../utils/responseHelper');
var statisticsService = require('../services/statisticsService');

router.get('/realtime', async function(req, res, next) {
  try {
    const end = new Date().toISOString().split('T')[0];
    const start = new Date();
    start.setDate(start.getDate() - 30);
    const startStr = start.toISOString().split('T')[0];

    const [stats, trend, ranking, orderStatus] = await Promise.all([
      statisticsService.getStatistics(startStr, end),
      statisticsService.getSalesTrend(startStr, end, 'day'),
      statisticsService.getProductRanking(15, 'sales'),
      statisticsService.getOrderStatusDistribution()
    ]);

    const totalPending = orderStatus.pending_payment + orderStatus.pending_shipment;
    const totalCompleted = orderStatus.completed + orderStatus.delivered;
    const totalAfterSale = orderStatus.refunding + orderStatus.refunded + orderStatus.cancelled;

    responseHelper.success(res, {
      kpi: {
        totalSales: stats.totalSales,
        totalOrders: stats.totalOrders,
        totalUsers: stats.totalUsers,
        conversionRate: stats.conversionRate,
        salesGrowth: stats.salesGrowth,
        orderGrowth: stats.orderGrowth,
        userGrowth: stats.userGrowth
      },
      salesTrend: trend,
      productRanking: ranking,
      orderStatus: { ...orderStatus, totalPending, totalCompleted, totalAfterSale },
      updateTime: new Date().toISOString()
    }, '获取实时数据成功');
  } catch (error) {
    console.error('[Statistics] 获取实时数据失败:', error);
    responseHelper.error(res, '获取实时数据失败: ' + error.message);
  }
});

router.get('/trend-detail', async function(req, res, next) {
  try {
    const { period = 'day', startDate, endDate } = req.query;

    const validPeriods = ['day', 'week', 'month', 'quarter', 'year'];
    if (!validPeriods.includes(period)) {
      return responseHelper.error(res, '无效的period参数，支持: day, week, month, quarter, year');
    }

    const end = endDate || new Date().toISOString().split('T')[0];
    const start = startDate || (() => {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      return d.toISOString().split('T')[0];
    })();

    const data = await statisticsService.getTrendDetail(period, start, end);
    responseHelper.success(res, data, '获取趋势详情成功');
  } catch (error) {
    console.error('[Statistics] 获取趋势详情失败:', error);
    responseHelper.error(res, '获取趋势详情失败: ' + error.message);
  }
});

router.get('/recent-orders', async function(req, res, next) {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const status = req.query.status || '';

    const data = await statisticsService.getRecentOrders(limit, status);
    responseHelper.success(res, data, '获取最近订单成功');
  } catch (error) {
    console.error('[Statistics] 获取最近订单失败:', error);
    responseHelper.error(res, '获取最近订单失败: ' + error.message);
  }
});

router.get('/product-ranking', async function(req, res, next) {
  try {
    const { period = 'month', limit = 15, sortBy = 'sales' } = req.query;

    const validPeriods = ['today', 'week', 'month'];
    if (!validPeriods.includes(period)) {
      return responseHelper.error(res, '无效的period参数，支持: today, week, month');
    }

    const parsedLimit = parseInt(limit) || 15;
    const validSortBy = ['sales', 'amount'].includes(sortBy) ? sortBy : 'sales';

    const data = await statisticsService.getProductRankingWithGrowth(period, parsedLimit, validSortBy);
    responseHelper.success(res, data, '获取商品排行成功');
  } catch (error) {
    console.error('[Statistics] 获取商品排行失败:', error);
    responseHelper.error(res, '获取商品排行失败: ' + error.message);
  }
});

module.exports = router;
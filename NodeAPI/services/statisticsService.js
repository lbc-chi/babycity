const { Op, Sequelize } = require('sequelize');
const sequelizeInstance = require('../models').sequelize;

class StatisticsService {
  constructor() {
    this.order = require('../models').order;
    this.orderItem = require('../models').orderItem;
    this.product = require('../models').product;
    this.user = require('../models').user;
  }

  async getSalesStats(startDate, endDate) {
    try {
      const orders = await this.order.findAll({
        where: {
          created_at: {
            [Op.between]: [startDate, endDate]
          },
          status: {
            [Op.in]: ['completed', 'delivered', 'shipped']
          }
        },
        attributes: ['totalAmount']
      });

      const totalSales = orders.reduce((sum, order) => {
        const val = parseFloat(order.totalAmount);
        return sum + (isNaN(val) ? 0 : val);
      }, 0);
      const totalOrders = orders.length;

      const salesTrend = await this.getSalesTrend(startDate, endDate);

      return { totalSales, totalOrders, salesTrend };
    } catch (error) {
      console.error('[Statistics] 获取销售统计失败:', error);
      return { totalSales: 0, totalOrders: 0, salesTrend: [] };
    }
  }

  async getSalesTrend(startDate, endDate, period = 'day') {
    try {
      const orders = await this.order.findAll({
        where: {
          created_at: {
            [Op.between]: [startDate, endDate]
          },
          status: {
            [Op.in]: ['completed', 'delivered', 'shipped']
          }
        },
        attributes: [
          [Sequelize.fn('DATE', Sequelize.col('created_at')), 'date'],
          [Sequelize.fn('SUM', Sequelize.col('total_amount')), 'sales']
        ],
        group: [Sequelize.fn('DATE', Sequelize.col('created_at'))],
        order: [[Sequelize.fn('DATE', Sequelize.col('created_at')), 'ASC']]
      });

      return orders.map(item => ({
        date: item.get('date'),
        sales: parseFloat(item.get('sales')) || 0
      }));
    } catch (error) {
      console.error('[Statistics] 获取销售趋势失败:', error);
      return [];
    }
  }

  async getProductRanking(limit = 10, type = 'sales') {
    try {
      const rows = await sequelizeInstance.query(
        `SELECT
          oi.product_id,
          p.name,
          p.price,
          SUM(oi.quantity) AS sales,
          SUM(oi.price * oi.quantity) AS amount
        FROM tb_order_item oi
        INNER JOIN tb_product p ON p.id = oi.product_id
        INNER JOIN tb_order o ON o.id = oi.order_id
        WHERE o.status IN ('completed', 'delivered', 'shipped')
        GROUP BY oi.product_id, p.name, p.price
        ORDER BY ${type === 'sales' ? 'sales' : 'amount'} DESC
        LIMIT ?`,
        {
          replacements: [limit],
          type: Sequelize.QueryTypes.SELECT
        }
      );

      return rows.map(r => ({
        id: r.product_id,
        name: r.name,
        price: parseFloat(r.price) || 0,
        sales: parseInt(r.sales) || 0,
        amount: parseFloat(r.amount) || 0
      }));
    } catch (error) {
      console.error('[Statistics] 获取商品销售排行失败:', error);
      return [];
    }
  }

  async getUserStats(startDate, endDate) {
    try {
      const totalUsers = await this.user.count();

      const newUsers = await this.user.count({
        where: {
          createdAt: {
            [Op.between]: [startDate, endDate]
          }
        }
      });

      return { totalUsers, newUsers };
    } catch (error) {
      console.error('[Statistics] 获取用户统计失败:', error);
      return { totalUsers: 0, newUsers: 0 };
    }
  }

  async getOrderStatusDistribution() {
    try {
      const statusCounts = await this.order.findAll({
        attributes: [
          'status',
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
        ],
        group: ['status']
      });

      const distribution = {
        pending_payment: 0,
        pending_shipment: 0,
        shipped: 0,
        delivered: 0,
        completed: 0,
        cancelled: 0,
        refunding: 0,
        refunded: 0
      };

      statusCounts.forEach(item => {
        distribution[item.status] = parseInt(item.get('count')) || 0;
      });

      return distribution;
    } catch (error) {
      console.error('[Statistics] 获取订单状态分布失败:', error);
      return {
        pending_payment: 0, pending_shipment: 0, shipped: 0,
        delivered: 0, completed: 0, cancelled: 0,
        refunding: 0, refunded: 0
      };
    }
  }

  async getConversionRate(startDate, endDate) {
    try {
      const orderCount = await this.order.count({
        where: {
          created_at: { [Op.between]: [startDate, endDate] }
        }
      });

      const activeUsers = await this.order.findAll({
        attributes: [
          [Sequelize.fn('DISTINCT', Sequelize.col('user_id')), 'userId']
        ],
        where: {
          created_at: { [Op.between]: [startDate, endDate] }
        },
        raw: true
      });

      const activeUserCount = activeUsers.length;
      return activeUserCount > 0 ? (orderCount / activeUserCount) * 100 : 0;
    } catch (error) {
      console.error('[Statistics] 获取转化率失败:', error);
      return 0;
    }
  }

  async getUserGrowth(startDate, endDate) {
    try {
      const currentUsers = await this.user.count({
        where: {
          createdAt: { [Op.between]: [startDate, endDate] }
        }
      });

      const periodDays = Math.max(1, Math.ceil(
        (new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)
      ));
      const lastStartDate = new Date(startDate);
      lastStartDate.setDate(lastStartDate.getDate() - periodDays);

      const lastUsers = await this.user.count({
        where: {
          createdAt: { [Op.between]: [lastStartDate.toISOString().split('T')[0], startDate] }
        }
      });

      return lastUsers > 0 ? ((currentUsers - lastUsers) / lastUsers) * 100 : 0;
    } catch (error) {
      console.error('[Statistics] 获取用户增长率失败:', error);
      return 0;
    }
  }

  async getStatistics(startDate, endDate) {
    try {
      const [salesStats, productRanking, userStats, orderStatus, conversionRate, userGrowth] = await Promise.all([
        this.getSalesStats(startDate, endDate),
        this.getProductRanking(15, 'sales'),
        this.getUserStats(startDate, endDate),
        this.getOrderStatusDistribution(),
        this.getConversionRate(startDate, endDate),
        this.getUserGrowth(startDate, endDate)
      ]);

      const periodDays = Math.max(1, Math.ceil(
        (new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)
      ));
      const lastStartDate = new Date(startDate);
      lastStartDate.setDate(lastStartDate.getDate() - periodDays);

      const lastSalesStats = await this.getSalesStats(
        lastStartDate.toISOString().split('T')[0],
        startDate
      );

      const salesGrowth = lastSalesStats.totalSales > 0 ?
        ((salesStats.totalSales - lastSalesStats.totalSales) / lastSalesStats.totalSales) * 100 : 0;

      const orderGrowth = lastSalesStats.totalOrders > 0 ?
        ((salesStats.totalOrders - lastSalesStats.totalOrders) / lastSalesStats.totalOrders) * 100 : 0;

      const lastConversionRate = await this.getConversionRate(
        lastStartDate.toISOString().split('T')[0], startDate
      );
      const conversionChange = conversionRate - lastConversionRate;

      return {
        totalSales: salesStats.totalSales,
        totalOrders: salesStats.totalOrders,
        totalUsers: userStats.totalUsers,
        conversionRate: conversionRate,
        salesGrowth: salesGrowth,
        orderGrowth: orderGrowth,
        userGrowth: userGrowth,
        conversionChange: conversionChange,
        orderStatus: orderStatus,
        productRanking: productRanking,
        salesTrend: salesStats.salesTrend,
        totalVisits: salesStats.totalOrders * 10,
        uniqueVisitors: userStats.newUsers,
        avgStayTime: 0,
        visitGrowth: orderGrowth,
        visitorGrowth: userGrowth,
        stayTimeChange: 0
      };
    } catch (error) {
      console.error('[Statistics] 获取统计数据失败:', error);
      return {
        totalSales: 0, totalOrders: 0, totalUsers: 0,
        conversionRate: 0, salesGrowth: 0, orderGrowth: 0, userGrowth: 0,
        conversionChange: 0,
        orderStatus: { pending_payment: 0, pending_shipment: 0, shipped: 0,
          delivered: 0, completed: 0, cancelled: 0, refunding: 0, refunded: 0 },
        productRanking: [], salesTrend: [],
        totalVisits: 0, uniqueVisitors: 0, avgStayTime: 0,
        visitGrowth: 0, visitorGrowth: 0, stayTimeChange: 0
      };
    }
  }

  async getUserOrderStatusCounts(userId) {
    try {
      const { refund: RefundModel } = require('../models');

      const statusCounts = await this.order.findAll({
        where: { userId: userId },
        attributes: [
          'status',
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
        ],
        group: ['status']
      });

      const distribution = {
        all: 0,
        pending_payment: 0, payment_confirmed: 0, pending_shipment: 0,
        shipped: 0, delivered: 0, completed: 0, cancelled: 0,
        refunding: 0, refunded: 0
      };

      let total = 0;
      statusCounts.forEach(item => {
        const count = parseInt(item.get('count')) || 0;
        if (distribution.hasOwnProperty(item.status)) {
          distribution[item.status] = count;
        }
        total += count;
      });

      try {
        const [actualPendingRefunds, actualApprovedRefunds] = await Promise.all([
          RefundModel.count({
            where: { userId: userId, status: 'pending' },
            include: [{ model: this.order, as: 'order', where: { status: 'refunding' }, required: true }]
          }),
          RefundModel.count({
            where: { userId: userId, status: 'approved' },
            include: [{ model: this.order, as: 'order', where: { status: 'refunded' }, required: true }]
          })
        ]);
        distribution.refunding = actualPendingRefunds;
        distribution.refunded = actualApprovedRefunds;
        total = total - (distribution.refunding || 0) - (distribution.refunded || 0) +
          actualPendingRefunds + actualApprovedRefunds;
      } catch (refundError) {
        console.error('[Statistics] 查询退款表失败:', refundError.message);
      }

      distribution.all = total;
      return distribution;
    } catch (error) {
      console.error('[Statistics] 获取用户订单状态数量失败:', error);
      return {
        all: 0, pending_payment: 0, payment_confirmed: 0, pending_shipment: 0,
        shipped: 0, delivered: 0, completed: 0, cancelled: 0,
        refunding: 0, refunded: 0
      };
    }
  }

  async getTrendDetail(period, startDate, endDate) {
    try {
      let dateFormat, groupFormat;

      switch (period) {
        case 'week':
          dateFormat = "DATE_FORMAT(created_at, '%Y-%u')";
          groupFormat = "YEARWEEK(created_at)";
          break;
        case 'month':
          dateFormat = "DATE_FORMAT(created_at, '%Y-%m')";
          groupFormat = "DATE_FORMAT(created_at, '%Y-%m')";
          break;
        case 'quarter':
          dateFormat = "CONCAT(YEAR(created_at), '-Q', QUARTER(created_at))";
          groupFormat = "CONCAT(YEAR(created_at), QUARTER(created_at))";
          break;
        case 'year':
          dateFormat = "DATE_FORMAT(created_at, '%Y')";
          groupFormat = "YEAR(created_at)";
          break;
        default:
          dateFormat = "DATE(created_at)";
          groupFormat = "DATE(created_at)";
      }

      const rows = await sequelizeInstance.query(
        `SELECT
          ${dateFormat} AS period,
          SUM(total_amount) AS salesAmount,
          COUNT(*) AS orderCount,
          SUM(total_amount) / COUNT(*) AS avgOrderValue
        FROM tb_order
        WHERE created_at BETWEEN ? AND ?
          AND status IN ('completed', 'delivered', 'shipped')
        GROUP BY ${groupFormat}
        ORDER BY ${groupFormat} ASC`,
        {
          replacements: [startDate, endDate],
          type: Sequelize.QueryTypes.SELECT
        }
      );

      const trendData = rows.map(r => ({
        period: r.period,
        salesAmount: parseFloat(r.salesAmount) || 0,
        orderCount: parseInt(r.orderCount) || 0,
        avgOrderValue: parseFloat(r.avgOrderValue) || 0
      }));

      const yoyData = this._calculateYoY(trendData, period);
      const momData = this._calculateMoM(trendData);

      return {
        trend: trendData,
        yoy: yoyData,
        mom: momData
      };
    } catch (error) {
      console.error('[Statistics] 获取趋势详情失败:', error);
      return { trend: [], yoy: [], mom: [] };
    }
  }

  _calculateYoY(trendData, period) {
    if (trendData.length === 0) return [];

    const result = [];
    for (let i = 0; i < trendData.length; i++) {
      const current = trendData[i];
      const lastYearPeriod = this._getLastYearPeriod(current.period, period);
      const lastYearItem = trendData.find(item => item.period === lastYearPeriod);

      const yoySalesGrowth = lastYearItem && lastYearItem.salesAmount > 0
        ? ((current.salesAmount - lastYearItem.salesAmount) / lastYearItem.salesAmount * 100).toFixed(2)
        : null;

      const yoyOrderGrowth = lastYearItem && lastYearItem.orderCount > 0
        ? ((current.orderCount - lastYearItem.orderCount) / lastYearItem.orderCount * 100).toFixed(2)
        : null;

      result.push({
        period: current.period,
        salesAmount: current.salesAmount,
        lastYearSalesAmount: lastYearItem ? lastYearItem.salesAmount : null,
        yoySalesGrowth: yoySalesGrowth !== null ? parseFloat(yoySalesGrowth) : null,
        orderCount: current.orderCount,
        lastYearOrderCount: lastYearItem ? lastYearItem.orderCount : null,
        yoyOrderGrowth: yoyOrderGrowth !== null ? parseFloat(yoyOrderGrowth) : null
      });
    }

    return result;
  }

  _calculateMoM(trendData) {
    if (trendData.length === 0) return [];

    const result = [];
    for (let i = 0; i < trendData.length; i++) {
      const current = trendData[i];
      const prevItem = i > 0 ? trendData[i - 1] : null;

      const momSalesGrowth = prevItem && prevItem.salesAmount > 0
        ? ((current.salesAmount - prevItem.salesAmount) / prevItem.salesAmount * 100).toFixed(2)
        : null;

      const momOrderGrowth = prevItem && prevItem.orderCount > 0
        ? ((current.orderCount - prevItem.orderCount) / prevItem.orderCount * 100).toFixed(2)
        : null;

      result.push({
        period: current.period,
        salesAmount: current.salesAmount,
        prevSalesAmount: prevItem ? prevItem.salesAmount : null,
        momSalesGrowth: momSalesGrowth !== null ? parseFloat(momSalesGrowth) : null,
        orderCount: current.orderCount,
        prevOrderCount: prevItem ? prevItem.orderCount : null,
        momOrderGrowth: momOrderGrowth !== null ? parseFloat(momOrderGrowth) : null
      });
    }

    return result;
  }

  _getLastYearPeriod(periodStr, periodType) {
    if (!periodStr) return null;

    const parts = periodStr.split('-');
    if (parts.length < 1) return null;

    const year = parseInt(parts[0]);
    if (isNaN(year)) return null;

    switch (periodType) {
      case 'year':
        return String(year - 1);
      case 'month':
        return `${year - 1}-${parts[1] || '01'}`;
      case 'quarter': {
        const quarterMatch = periodStr.match(/Q(\d)/);
        return quarterMatch ? `${year - 1}-Q${quarterMatch[1]}` : null;
      }
      case 'week': {
        const weekNum = parseInt(parts[1]) || 1;
        return `${year - 1}-${String(weekNum).padStart(2, '0')}`;
      }
      default: {
        const month = parseInt(parts[1]) || 1;
        const day = parseInt(parts[2]) || 1;
        return `${year - 1}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }
    }
  }

  async getRecentOrders(limit = 20, status = '') {
    try {
      let query = `SELECT
        o.id,
        o.order_no AS orderNo,
        u.username AS userName,
        u.phone AS userPhone,
        o.total_amount AS totalAmount,
        o.status,
        o.payment_method AS paymentMethod,
        o.created_at AS createdAt
      FROM tb_order o
      LEFT JOIN tb_user u ON u.id = o.user_id`;

      const params = [];
      const conditions = [];

      if (status) {
        conditions.push('o.status = ?');
        params.push(status);
      }

      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }

      query += ' ORDER BY o.id DESC LIMIT ?';
      params.push(limit);

      const rows = await sequelizeInstance.query(query, {
        replacements: params,
        type: Sequelize.QueryTypes.SELECT
      });

      return rows.map(row => ({
        id: row.id,
        orderNo: row.orderNo,
        userName: row.userName,
        userPhone: row.userPhone,
        totalAmount: parseFloat(row.totalAmount) || 0,
        status: row.status,
        paymentMethod: row.paymentMethod,
        createdAt: row.createdAt
      }));
    } catch (error) {
      console.error('[Statistics] 获取最近订单失败:', error);
      return [];
    }
  }

  async getProductRankingWithGrowth(period, limit = 15, sortBy = 'sales') {
    try {
      let dateCondition = '';

      const today = new Date().toISOString().split('T')[0];

      switch (period) {
        case 'today':
          dateCondition = `AND DATE(o.created_at) = '${today}'`;
          break;
        case 'week': {
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          dateCondition = `AND o.created_at >= '${weekAgo.toISOString().split('T')[0]}'`;
          break;
        }
        case 'month': {
          const monthAgo = new Date();
          monthAgo.setMonth(monthAgo.getMonth() - 1);
          dateCondition = `AND o.created_at >= '${monthAgo.toISOString().split('T')[0]}'`;
          break;
        }
        default:
          dateCondition = '';
      }

      const validSortBy = ['sales', 'amount'].includes(sortBy) ? sortBy : 'sales';

      const rows = await sequelizeInstance.query(
        `SELECT
          p.id AS productId,
          p.name AS productName,
          SUM(oi.quantity) AS sales,
          SUM(oi.price * oi.quantity) AS amount
        FROM tb_order_item oi
        INNER JOIN tb_product p ON p.id = oi.product_id
        INNER JOIN tb_order o ON o.id = oi.order_id
        WHERE o.status IN ('completed', 'delivered', 'shipped')
          ${dateCondition}
        GROUP BY p.id, p.name
        ORDER BY ${validSortBy} DESC
        LIMIT ?`,
        {
          replacements: [limit],
          type: Sequelize.QueryTypes.SELECT
        }
      );

      const result = [];
      for (const row of rows) {
        const growthRate = await this._calculateProductGrowth(row.productId, period);
        result.push({
          productId: row.productId,
          productName: row.productName,
          sales: parseInt(row.sales) || 0,
          amount: parseFloat(row.amount) || 0,
          growthRate: growthRate
        });
      }

      return result;
    } catch (error) {
      console.error('[Statistics] 获取商品排行失败:', error);
      return [];
    }
  }

  async _calculateProductGrowth(productId, period) {
    try {
      const now = new Date();
      let currentStartDate, previousStartDate, previousEndDate;

      switch (period) {
        case 'today':
          currentStartDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          previousEndDate = new Date(currentStartDate);
          previousEndDate.setDate(previousEndDate.getDate() - 1);
          previousStartDate = new Date(previousEndDate);
          previousStartDate.setDate(previousStartDate.getDate() - 1);
          break;
        case 'week':
          currentStartDate = new Date(now);
          currentStartDate.setDate(currentStartDate.getDate() - 7);
          previousEndDate = new Date(currentStartDate);
          previousStartDate = new Date(now);
          previousStartDate.setDate(previousStartDate.getDate() - 14);
          break;
        case 'month':
          currentStartDate = new Date(now);
          currentStartDate.setMonth(currentStartDate.getMonth() - 1);
          previousEndDate = new Date(currentStartDate);
          previousStartDate = new Date(now);
          previousStartDate.setMonth(previousStartDate.getMonth() - 2);
          break;
        default:
          return 0;
      }

      const [currentResult, previousResult] = await Promise.all([
        sequelizeInstance.query(
          `SELECT COALESCE(SUM(oi.quantity), 0) AS totalSales
           FROM tb_order_item oi
           INNER JOIN tb_order o ON o.id = oi.order_id
           WHERE oi.product_id = ?
             AND o.created_at BETWEEN ? AND ?
             AND o.status IN ('completed', 'delivered', 'shipped')`,
          {
            replacements: [productId, currentStartDate.toISOString().split('T')[0], now.toISOString().split('T')[0]],
            type: Sequelize.QueryTypes.SELECT
          }
        ),
        sequelizeInstance.query(
          `SELECT COALESCE(SUM(oi.quantity), 0) AS totalSales
           FROM tb_order_item oi
           INNER JOIN tb_order o ON o.id = oi.order_id
           WHERE oi.product_id = ?
             AND o.created_at BETWEEN ? AND ?
             AND o.status IN ('completed', 'delivered', 'shipped')`,
          {
            replacements: [productId, previousStartDate.toISOString().split('T')[0], previousEndDate.toISOString().split('T')[0]],
            type: Sequelize.QueryTypes.SELECT
          }
        )
      ]);

      const currentSales = parseInt(currentResult[0].totalSales) || 0;
      const previousSales = parseInt(previousResult[0].totalSales) || 0;

      if (previousSales === 0) {
        return currentSales > 0 ? 100 : 0;
      }

      return parseFloat(((currentSales - previousSales) / previousSales * 100).toFixed(2));
    } catch (error) {
      console.error('[Statistics] 计算商品增长率失败:', error);
      return 0;
    }
  }
}

module.exports = new StatisticsService();

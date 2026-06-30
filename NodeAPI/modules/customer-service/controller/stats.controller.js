const responseHelper = require('../../../utils/responseHelper');
const ticketRepo = require('../repository/ticket.repo');
const chatRepo = require('../repository/chat-message.repo');
const ratingRepo = require('../repository/rating.repo');
const agentRepo = require('../repository/agent.repo');
const { Op } = require('sequelize');

class StatsController {
  async summary(req, res) {
    try {
      const period = req.query.period || 'today';

      const [statusStats, typeStats, priorityStats, todayCount,
            pendingCount, weekTrend, avgResponseTime,
            satisfactionRate, chatTodayCount] = await Promise.all([
        ticketRepo.countByStatus(),
        ticketRepo.countByType(),
        ticketRepo.countByPriority(),
        ticketRepo.getTodayCount(),
        ticketRepo.getPendingCount(),
        ticketRepo.getWeekTrend(),
        ticketRepo.getAvgResponseTime(),
        ticketRepo.getSatisfactionRate(),
        chatRepo.getTodayChatCount()
      ]);

      let avgResponseStr = '暂无数据';
      if (avgResponseTime !== null) {
        if (avgResponseTime < 1) avgResponseStr = '1分钟内';
        else if (avgResponseTime < 60) avgResponseStr = `${avgResponseTime}分钟`;
        else { const h = Math.floor(avgResponseTime / 60); avgResponseStr = `${h}小时`; }
      }

      responseHelper.success(res, {
        overview: {
          totalTickets: statusStats.reduce((s, item) => s + Number(item.count), 0),
          todayNew: todayCount,
          pendingCount,
          resolvedToday: statusStats.find(s => s.status === 'resolved')?.count || 0,
          avgFirstResponse: avgResponseStr,
          satisfactionRate: satisfactionRate || '-'
        },
        byStatus: statusStats,
        byType: typeStats,
        byPriority: priorityStats,
        trend: { tickets7Days: weekTrend },
        chatTodayCount
      }, '统计获取成功');
    } catch (error) {
      console.error('[StatsCtrl] 获取统计失败:', error);
      responseHelper.error(res, error.message || '获取失败');
    }
  }

  async trend(req, res) {
    try {
      const { days = 30 } = req.query;
      const results = [];
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);

        const [created, resolved] = await Promise.all([
          ticketRepo.model?.count({ where: { created_at: { [Op.gte]: date, [Op.lt]: nextDate } } }),
          ticketRepo.model?.count({ where: { resolvedAt: { [Op.gte]: date, [Op.lt]: nextDate }, status: 'resolved' } })
        ]);

        results.push({
          date: date.toISOString().split('T')[0],
          created,
          resolved
        });
      }
      responseHelper.success(res, results);
    } catch (error) {
      console.error('[StatsCtrl] trend 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async agentPerformance(req, res) {
    try {
      const agentId = Number(req.params.id);
      if (!agentId || Number.isNaN(agentId)) {
        console.warn('[StatsCtrl] agentPerformance 收到无效agentId:', req.params.id);
        return responseHelper.error(res, '坐席ID不合法');
      }

      const stats = await agentRepo.getPerformanceStats(agentId);
      responseHelper.success(res, stats);
    } catch (error) {
      console.error('[StatsCtrl] agentPerformance 失败:', error.message, { agentId: req.params.id });
      responseHelper.error(res, error.message);
    }
  }

  async agentList(req, res) {
    try {
      const result = await agentRepo.getAllWithStats(req.query);
      responseHelper.paginate(res, result.rows, result.count, req.query.page || 1, req.query.pageSize || 20);
    } catch (error) {
      console.error('[StatsCtrl] agentList 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async agentPerformance(req, res) {
    try {
      const agentId = req.params.id;
      if (agentId) {
        const stats = await agentRepo.getPerformanceStats(Number(agentId));
        responseHelper.success(res, stats);
      } else {
        const agents = await agentRepo.getAllWithStats(req.query);
        responseHelper.success(res, agents.rows || []);
      }
    } catch (error) {
      console.error('[StatsCtrl] agentPerformance 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async updateAgentStatus(req, res) {
    try {
      const { adminId, status } = req.body;
      if (!adminId || !status) return responseHelper.error(res, 'adminId和status不能为空');
      const validStatuses = ['online', 'busy', 'offline', 'away'];
      if (!validStatuses.includes(status)) return responseHelper.error(res, '无效的状态值');

      const agent = await agentRepo.findByAdminId(adminId);
      if (!agent) return responseHelper.error(res, '坐席不存在');

      await agent.update({ status });
      responseHelper.success(res, { id: agent.id, adminId, status }, '状态更新成功');
    } catch (error) {
      console.error('[StatsCtrl] updateAgentStatus 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }
}

module.exports = new StatsController();

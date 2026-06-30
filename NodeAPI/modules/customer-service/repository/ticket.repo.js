const { Op } = require('sequelize');
const { CsTicket, CsAgent, user, sequelize } = require('../../../models');

class TicketRepository {
  toSafeId(val) {
    const num = Number(val);
    return val && !Number.isNaN(num) ? num : null;
  }

  async findById(id) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[TicketRepo] findById 收到无效ID:', id);
      return null;
    }
    return CsTicket.findByPk(safeId, {
      include: ['session', 'user', 'assignee']
    });
  }

  async findByTicketNo(ticketNo) {
    return CsTicket.findOne({
      where: { ticketNo },
      include: ['session', 'user', 'assignee']
    });
  }

  async create(data) {
    const ticketNo = `TK${Date.now()}${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`;
    return CsTicket.create({ ...data, ticketNo });
  }

  async update(id, data) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[TicketRepo] update 收到无效ID:', id);
      return null;
    }
    await CsTicket.update(data, { where: { id: safeId } });
    return this.findById(safeId);
  }

  async updateStatus(id, status, extraData = {}) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[TicketRepo] updateStatus 收到无效ID:', id);
      return null;
    }
    const ticket = await CsTicket.findByPk(safeId);
    if (ticket) {
      await ticket.update({
        previousStatus: ticket.status,
        status,
        ...extraData
      });
    }
    return ticket;
  }

  async softDelete(id) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[TicketRepo] softDelete 收到无效ID:', id);
      return 0;
    }
    return CsTicket.destroy({ where: { id: safeId } });
  }

  async batchSoftDelete(ids) {
    const safeIds = (ids || []).map(id => this.toSafeId(id)).filter(id => id !== null);
    if (safeIds.length === 0) return 0;
    return CsTicket.destroy({ where: { id: { [Op.in]: safeIds } } });
  }

  async findUserTickets(userId, options = {}) {
    const safeId = this.toSafeId(userId);
    if (!safeId) {
      console.warn('[TicketRepo] findUserTickets 收到无效userId:', userId);
      return { rows: [], count: 0 };
    }
    const { page = 1, pageSize = 10, status } = options;
    const where = { userId: safeId };
    if (status && ['pending', 'assigned', 'processing', 'resolved', 'closed'].includes(status)) {
      where.status = status;
    }
    const offset = (page - 1) * pageSize;
    return CsTicket.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      offset,
      limit: pageSize
    });
  }

  async findAdminTickets(options = {}) {
    const {
      page = 1, pageSize = 10, status, type, priority,
      agentId, keyword, startDate, endDate,
      sortBy = 'created_at', sortOrder = 'DESC'
    } = options;

    const where = {};
    if (status) where.status = status;
    if (type) where.type = type;
    if (priority) where.priority = priority;
    if (agentId) where.assigneeId = this.toSafeId(agentId) || agentId;

    if (keyword) {
      where[Op.or] = [
        { title: { [Op.like]: `%${keyword}%` } },
        { content: { [Op.like]: `%${keyword}%` } },
        { userName: { [Op.like]: `%${keyword}%` } }
      ];
    }
    if (startDate && endDate) {
      where.created_at = { [Op.between]: [new Date(startDate), new Date(endDate + ' 23:59:59')] };
    }

    const orderMap = {
      priority: ['priority', 'DESC'],
      created_at: ['created_at', sortOrder],
      updated_at: ['updated_at', sortOrder],
      firstResponseAt: ['firstResponseAt', 'ASC']
    };

    const offset = (page - 1) * pageSize;
    return CsTicket.findAndCountAll({
      where,
      include: [
        { model: CsAgent, as: 'assignee', required: false },
        { model: user, as: 'user', attributes: ['id', 'username', 'phone'] }
      ],
      order: [orderMap[sortBy] || ['created_at', 'DESC']],
      offset,
      limit: Math.min(pageSize, 100)
    });
  }

  async countByStatus() {
    return CsTicket.findAll({
      attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['status'],
      raw: true
    });
  }

  async countByType() {
    return CsTicket.findAll({
      attributes: ['type', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['type'],
      raw: true
    });
  }

  async countByPriority() {
    return CsTicket.findAll({
      attributes: ['priority', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['priority'],
      raw: true
    });
  }

  async getTodayCount() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return CsTicket.count({ where: { created_at: { [Op.gte]: today } } });
  }

  async getPendingCount() {
    return CsTicket.count({ where: { status: 'pending' } });
  }

  async getWeekTrend() {
    const results = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      const count = await CsTicket.count({
        where: { created_at: { [Op.gte]: date, [Op.lt]: nextDate } }
      });
      results.push(count);
    }
    return results;
  }

  async getAvgResponseTime() {
    const results = await CsTicket.findAll({
      attributes: [
        [sequelize.fn('TIMESTAMPDIFF', sequelize.literal('MINUTE'), sequelize.col('created_at'), sequelize.col('firstResponseAt')), 'responseMinutes']
      ],
      where: {
        firstResponseAt: { [Op.ne]: null },
        created_at: { [Op.ne]: null }
      },
      raw: true
    });

    if (results.length === 0) return null;
    const total = results.reduce((sum, r) => sum + (Number(r.responseMinutes) || 0), 0);
    return Math.round(total / results.length);
  }

  async getSatisfactionRate() {
    const result = await CsTicket.findAll({
      attributes: [[sequelize.fn('AVG', sequelize.col('satisfaction')), 'avgSatisfaction']],
      where: { satisfaction: { [Op.ne]: null } },
      raw: true
    });
    return result[0]?.avgSatisfaction ? parseFloat(result[0].avgSatisfaction).toFixed(2) : null;
  }
}

module.exports = new TicketRepository();

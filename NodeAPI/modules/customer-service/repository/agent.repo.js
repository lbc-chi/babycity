const { Op } = require('sequelize');
const { CsAgent, CsTicket, sequelize } = require('../../../models');

class AgentRepository {
  toSafeId(val) {
    const num = Number(val);
    return val && !Number.isNaN(num) ? num : null;
  }

  async findById(id) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[AgentRepo] findById 收到无效ID:', id);
      return null;
    }
    return CsAgent.findByPk(safeId, { include: ['admin'] });
  }

  async findByAdminId(adminId) {
    return CsAgent.findOne({ where: { adminId }, include: ['admin'] });
  }

  async findAll(options = {}) {
    const { status, skills } = options;
    const where = {};
    if (status) where.status = status;

    if (skills && skills.length > 0) {
      where.skills = { [Op.like]: `%${skills[0]}%` };
    }

    return CsAgent.findAll({
      where,
      order: [['status', 'ASC'], ['currentLoad', 'ASC']]
    });
  }

  async create(data) {
    return CsAgent.create(data);
  }

  async update(id, data) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[AgentRepo] update 收到无效ID:', id);
      return null;
    }
    const [affected] = await CsAgent.update(data, { where: { id: safeId } });
    return affected > 0 ? this.findById(safeId) : null;
  }

  async updateStatus(id, status) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[AgentRepo] updateStatus 收到无效ID:', id);
      return;
    }
    await CsAgent.update(
      { status, lastActiveAt: new Date() },
      { where: { id: safeId } }
    );
  }

  async incrementLoad(agentId) {
    const safeId = this.toSafeId(agentId);
    if (!safeId) {
      console.warn('[AgentRepo] incrementLoad 收到无效agentId:', agentId);
      return;
    }
    await CsAgent.increment('currentLoad', { by: 1, where: { id: safeId } });
    await CsAgent.increment('totalServed', { by: 1, where: { id: safeId } });
  }

  async decrementLoad(agentId) {
    const safeId = this.toSafeId(agentId);
    if (!safeId) {
      console.warn('[AgentRepo] decrementLoad 收到无效agentId:', agentId);
      return;
    }
    const agent = await CsAgent.findByPk(safeId);
    if (agent && agent.currentLoad > 0) {
      await CsAgent.decrement('currentLoad', { by: 1, where: { id: safeId } });
    }
  }

  async getAvailableAgents(skillFilter = null) {
    const where = {
      status: 'online',
      [Op.or]: [
        { currentLoad: { [Op.lt]: sequelize.col('maxConcurrent') } },
        { maxConcurrent: null }
      ]
    };

    if (skillFilter) {
      where.skills = { [Op.like]: `%${skillFilter}%` };
    }

    return CsAgent.findAll({
      where,
      order: [['currentLoad', 'ASC'], ['satisfactionRate', 'DESC']]
    });
  }

  async getLeastLoaded() {
    return CsAgent.findOne({
      where: {
        status: { [Op.in]: ['online', 'busy'] },
        [Op.or]: [
          { currentLoad: { [Op.lt]: sequelize.col('maxConcurrent') } },
          { maxConcurrent: null }
        ]
      },
      order: [['currentLoad', 'ASC']]
    });
  }

  async getBySkill(skill) {
    return CsAgent.findAll({
      where: {
        status: { [Op.in]: ['online', 'busy'] },
        skills: { [Op.like]: `%${skill}%` }
      },
      order: [['currentLoad', 'ASC']]
    });
  }

  async getPerformanceStats(agentId) {
    const safeId = this.toSafeId(agentId);
    if (!safeId) {
      console.warn('[AgentRepo] getPerformanceStats 收到无效agentId:', agentId);
      return {
        totalAssigned: 0, totalResolved: 0, resolveRate: '0%',
        avgSatisfaction: null, totalRatings: 0
      };
    }
    const assignedTickets = await CsTicket.count({
      where: { assigneeId: safeId }
    });

    const resolvedTickets = await CsTicket.count({
      where: { assigneeId: safeId, status: 'resolved' }
    });

    const ratings = await sequelize.query(
      `SELECT AVG(satisfaction) as avgScore, COUNT(*) as total
       FROM tb_cs_rating r
       JOIN tb_cs_ticket t ON r.ticket_id = t.id
       WHERE t.assignee_id = :agentId`,
      { replacements: { agentId: safeId }, type: sequelize.QueryTypes.SELECT }
    );

    return {
      totalAssigned: assignedTickets,
      totalResolved: resolvedTickets,
      resolveRate: assignedTickets > 0 ? ((resolvedTickets / assignedTickets) * 100).toFixed(1) + '%' : '0%',
      avgSatisfaction: ratings[0]?.avgScore?.toFixed(2) || null,
      totalRatings: ratings[0]?.total || 0
    };
  }

  async getAllWithStats(options = {}) {
    const { page = 1, pageSize = 20, status } = options;
    const where = {};
    if (status) where.status = status;

    const offset = (page - 1) * pageSize;
    const agents = await CsAgent.findAndCountAll({
      where,
      include: [{
        model: CsTicket,
        as: 'assignedTickets',
        attributes: []
      }],
      order: [['status', 'DESC']],
      offset,
      limit: pageSize
    });

    return agents;
  }
}

module.exports = new AgentRepository();

const { Op } = require('sequelize');
const { CsAssignment, sequelize } = require('../../../models');

class AssignmentRepository {
  async findById(id) {
    return CsAssignment.findByPk(id, { include: ['ticket', 'agent', 'assigner'] });
  }

  async create(data) {
    return CsAssignment.create(data);
  }

  async findActiveByTicket(ticketId) {
    return CsAssignment.findOne({
      where: { ticketId, status: 'active' },
      include: ['agent']
    });
  }

  async findActiveByAgent(agentId) {
    return CsAssignment.findAll({
      where: { agentId, status: 'active' },
      include: ['ticket'],
      order: [['assignedAt', 'DESC']]
    });
  }

  async findAllByTicket(ticketId) {
    return CsAssignment.findAll({
      where: { ticketId },
      include: ['agent', 'assigner'],
      order: [['assignedAt', 'ASC']]
    });
  }

  async transfer(assignmentId, toAgentId, reason) {
    const assignment = await CsAssignment.findByPk(assignmentId);
    if (assignment && assignment.status === 'active') {
      await assignment.update({
        status: 'transferred',
        transferredTo: toAgentId,
        transferredAt: new Date(),
        transferReason: reason
      });
      await this.create({
        ticketId: assignment.ticketId,
        agentId: toAgentId,
        assignedBy: assignment.assignedBy
      });
    }
    return assignment;
  }

  async complete(assignmentId) {
    await CsAssignment.update(
      { status: 'completed', completedAt: new Date() },
      { where: { id: assignmentId } }
    );
  }

  async getAgentHistory(agentId, options = {}) {
    const { page = 1, pageSize = 20, status } = options;
    const where = { agentId };
    if (status) where.status = status;

    const offset = (page - 1) * pageSize;
    return CsAssignment.findAndCountAll({
      where,
      include: ['ticket'],
      order: [['assignedAt', 'DESC']],
      offset,
      limit
    });
  }

  async getTodayAssignCount(agentId) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return CsAssignment.count({
      where: { agentId, assignedAt: { [Op.gte]: today } }
    });
  }
}

module.exports = new AssignmentRepository();

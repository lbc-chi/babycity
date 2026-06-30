const assignmentRepo = require('../repository/assignment.repo');
const agentRepo = require('../repository/agent.repo');
const ticketRepo = require('../repository/ticket.repo');
const notificationService = require('./notification.service');

class AssignmentService {
  constructor() {
    this.roundRobinIndex = 0;
  }

  async autoAssign(ticketId, strategy = 'least_loaded') {
    const ticket = await ticketRepo.findById(ticketId);
    if (!ticket) throw new Error('工单不存在');

    let agent;
    switch (strategy) {
      case 'round_robin':
        agent = await this.roundRobinAssign();
        break;
      case 'skill_based':
        agent = await this.skillBasedAssign(ticket.type);
        break;
      case 'least_loaded':
      default:
        agent = await agentRepo.getLeastLoaded();
        break;
    }

    if (!agent) {
      return { success: false, message: '暂无可用坐席' };
    }

    return await this.assignToAgent(ticketId, agent.id, null);
  }

  async assignToAgent(ticketId, agentId, assignedBy) {
    const existing = await assignmentRepo.findActiveByTicket(ticketId);
    if (existing) {
      await this.transfer(existing.id, agentId, '重新分配');
    } else {
      await assignmentRepo.create({
        ticketId,
        agentId,
        assignedBy
      });
    }

    await ticketRepo.update(ticketId, { status: 'assigned', assigneeId: agentId });
    await agentRepo.incrementLoad(agentId);

    const ticket = await ticketRepo.findById(ticketId);
    const agent = await agentRepo.findById(agentId);
    if (ticket?.sessionId && agent) {
      await notificationService.sendAgentJoinedNotice(ticket.sessionId, agent.nickname || `坐席${agentId}`);
    }

    return { success: true, agentId };
  }

  async transfer(assignmentId, toAgentId, reason) {
    const result = await assignmentRepo.transfer(assignmentId, toAgentId, reason);
    if (result) {
      await agentRepo.decrementLoad(result.agentId);
      await agentRepo.incrementLoad(toAgentId);

      await ticketRepo.update(result.ticketId, { assigneeId: toAgentId });
    }
    return result;
  }

  async completeAssignment(assignmentId) {
    await assignmentRepo.complete(assignmentId);
  }

  async getAgentActiveTickets(agentId) {
    return await assignmentRepo.findActiveByAgent(agentId);
  }

  async getTicketAssignmentHistory(ticketId) {
    return await assignmentRepo.findAllByTicket(ticketId);
  }

  async roundRobinAssign() {
    const agents = await agentRepo.findAll({ status: 'online' });
    if (agents.length === 0) return null;

    const index = this.roundRobinIndex % agents.length;
    this.roundRobinIndex = (this.roundRobinIndex + 1) % agents.length;
    return agents[index];
  }

  async skillBasedAssign(type) {
    const typeSkillMap = {
      consultation: null,
      complaint: '投诉',
      suggestion: null,
      after_sale: '售后',
      other: null
    };

    const skill = typeSkillMap[type];
    if (!skill) return await agentRepo.getLeastLoaded();

    const skilledAgents = await agentRepo.getBySkill(skill);
    if (skilledAgents.length > 0) return skilledAgents[0];

    return await agentRepo.getLeastLoaded();
  }
}

module.exports = new AssignmentService();

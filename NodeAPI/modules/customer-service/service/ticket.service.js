const { Op, CsTicket } = require('../../../models');
const ticketRepo = require('../repository/ticket.repo');
const chatRepo = require('../repository/chat-message.repo');
const sessionRepo = require('../repository/session.repo');
const ratingRepo = require('../repository/rating.repo');

class TicketService {
  async createTicket(data) {
    const { userId, userName, userAvatar, type, title, content,
            images, orderId, productId, sessionId } = data;

    const priority = data.priority || 'normal';
    const deadlineMap = { urgent: 4, high: 8, normal: 24, low: 72 };
    const resolveDeadline = new Date(Date.now() + (deadlineMap[priority] || 24) * 60 * 60 * 1000);

    const ticketData = {
      userId, userName: userName || '', userAvatar: userAvatar || null,
      type: type || 'consultation', title: title.trim(), content: content.trim(),
      images: images ? JSON.stringify(images) : null,
      orderId: orderId || null, productId: productId || null,
      status: 'pending', priority,
      resolveDeadline
    };

    if (sessionId) ticketData.sessionId = sessionId;

    const ticket = await ticketRepo.create(ticketData);

    if (ticketData.sessionId) {
      await chatRepo.create({
        sessionId: ticketData.sessionId,
        userId,
        senderType: 'user',
        messageType: 'consultation',
        content: `[${this.getTypeLabel(type)}] ${title.trim()}\n${content.trim()}`,
        imageUrl: images?.[0] || null,
        ticketId: ticket.id,
        metadata: JSON.stringify({ type, title: title.trim(), images: images || [] })
      });
    }

    return ticket;
  }

  async getMyTickets(userId, options) {
    if (!userId || Number.isNaN(Number(userId))) {
      console.warn('[TicketService] getMyTickets 收到无效userId:', userId);
      return { rows: [], count: 0 };
    }
    const result = await ticketRepo.findUserTickets(userId, options);
    return result;
  }

  async getTicketDetail(id, userId) {
    const safeId = Number(id);
    if (!safeId || Number.isNaN(safeId)) {
      console.warn('[TicketService] getTicketDetail 收到无效ID:', id);
      throw new Error('无效的工单ID');
    }
    const ticket = await ticketRepo.findById(safeId);
    if (!ticket) throw new Error('工单不存在');
    if (userId && ticket.userId !== userId) throw new Error('无权访问此工单');

    if (ticket.status === 'pending') {
      await ticketRepo.updateStatus(safeId, 'assigned');
    }

    const chatHistory = await chatRepo.findByTicketId(safeId);
    return {
      ...ticket.toJSON(),
      chatHistory: chatRepo.parseJsonFields(chatHistory)
    };
  }

  async adminGetList(options) {
    return await ticketRepo.findAdminTickets(options);
  }

  async updateStatus(id, status, adminId, adminName) {
    const updateData = { status };
    if (status === 'resolved') updateData.resolvedAt = new Date();
    if (adminId) {
      updateData.adminId = adminId;
      updateData.adminName = adminName || '';
    }
    await ticketRepo.updateStatus(id, status, updateData);
    return await ticketRepo.findById(id);
  }

  async replyToTicket(id, replyContent, adminId, adminName) {
    const ticket = await ticketRepo.findById(id);
    if (!ticket) throw new Error('工单不存在');

    const now = new Date();
    const isFirstReply = !ticket.firstResponseAt;
    const updateData = {
      replyContent,
      replyAt: now,
      adminId: adminId || null,
      adminName: adminName || ''
    };
    if (isFirstReply) updateData.firstResponseAt = now;

    const newStatus = ['pending', 'closed'].includes(ticket.status) ? 'processing' : ticket.status;
    updateData.status = newStatus;

    await ticketRepo.update(id, updateData);

    if (ticket.sessionId) {
      await chatRepo.create({
        sessionId: ticket.sessionId,
        userId: ticket.userId,
        senderType: 'agent',
        messageType: 'text',
        content: replyContent,
        ticketId: id
      });
    }

    return await ticketRepo.findById(id);
  }

  async submitRating(id, data) {
    const safeId = Number(id);
    if (!safeId || Number.isNaN(safeId)) {
      console.warn('[TicketService] submitRating 收到无效ID:', id);
      throw new Error('无效的工单ID');
    }
    const ticket = await ticketRepo.findById(safeId);
    if (!ticket) throw new Error('工单不存在');
    if (ticket.satisfaction) throw new Error('已评价过了');

    const { satisfaction, responseSpeed, solutionQuality, attitude,
            npsScore, tags, reason, feedbackText } = data;

    await ticketRepo.update(id, { satisfaction });

    const fullFeedback = JSON.stringify({
      tags: tags || [],
      reason: reason || null,
      text: feedbackText || '',
      submittedAt: new Date().toISOString()
    });

    await ratingRepo.create({
      ticketId: id,
      sessionId: ticket.sessionId,
      userId: ticket.userId,
      satisfaction,
      responseSpeed: responseSpeed || null,
      solutionQuality: solutionQuality || null,
      attitude: attitude || null,
      npsScore: npsScore || null,
      tags: tags ? JSON.stringify(tags) : null,
      reason: reason || null,
      feedbackText: feedbackText || null,
      source: 'ticket'
    });

    return { satisfaction, tags, reason, feedbackText };
  }

  async batchUpdateStatus(ids, status) {
    const updateData = { status };
    if (status === 'resolved') updateData.resolvedAt = new Date();
    const affectedRows = await CsTicket.update(updateData, { where: { id: { [Op.in]: ids } } });
    return affectedRows;
  }

  async deleteTicket(id) {
    const safeId = Number(id);
    if (!safeId || Number.isNaN(safeId)) {
      console.warn('[TicketService] deleteTicket 收到无效ID:', id);
      return 0;
    }
    return await ticketRepo.softDelete(safeId);
  }

  async batchDelete(ids) {
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      console.warn('[TicketService] batchDelete 收到空ids数组');
      return 0;
    }
    return await ticketRepo.batchSoftDelete(ids);
  }

  getTypeLabel(type) {
    const map = { consultation: '咨询', complaint: '投诉', suggestion: '建议', after_sale: '售后', other: '其他' };
    return map[type] || type;
  }
}

module.exports = new TicketService();

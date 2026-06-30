const { Op } = require('sequelize');
const { CsMessage, sequelize } = require('../../../models');

class ChatMessageRepository {
  toSafeId(val) {
    const num = Number(val);
    return val && !Number.isNaN(num) ? num : null;
  }

  async findById(id) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[ChatMsgRepo] findById 收到无效ID:', id);
      return null;
    }
    return CsMessage.findByPk(safeId, { include: ['session', 'ticket', 'user'] });
  }

  async create(data) {
    return CsMessage.create(data);
  }

  async batchCreate(messages) {
    return CsMessage.bulkCreate(messages);
  }

  async findBySessionId(sessionId, options = {}) {
    const { sinceId, limit = 50, senderType } = options;
    const where = { sessionId };
    if (sinceId) where.id = { [Op.gt]: sinceId };
    if (senderType) where.senderType = senderType;

    return CsMessage.findAll({
      where,
      order: [['created_at', 'ASC']],
      limit: Math.min(limit, 100)
    });
  }

  async findByTicketId(ticketId) {
    const safeId = this.toSafeId(ticketId);
    if (!safeId) {
      console.warn('[ChatMsgRepo] findByTicketId 收到无效ticketId:', ticketId);
      return [];
    }
    return CsMessage.findAll({
      where: { ticketId: safeId },
      order: [['created_at', 'ASC']],
      limit: 100
    });
  }

  async findUserMessages(userId, options = {}) {
    const safeId = this.toSafeId(userId);
    if (!safeId) {
      console.warn('[ChatMsgRepo] findUserMessages 收到无效userId:', userId);
      return { rows: [], count: 0 };
    }
    const { page = 1, pageSize = 50, senderType } = options;
    const where = { userId: safeId };
    if (senderType) where.senderType = senderType;

    const offset = (page - 1) * pageSize;
    return CsMessage.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      offset,
      limit: pageSize
    });
  }

  async findUnreadByUserId(userId) {
    const safeId = this.toSafeId(userId);
    if (!safeId) {
      console.warn('[ChatMsgRepo] findUnreadByUserId 收到无效userId:', userId);
      return 0;
    }
    return CsMessage.count({
      where: {
        userId: safeId,
        senderType: { [Op.in]: ['agent', 'bot', 'system'] },
        isRead: false
      }
    });
  }

  async markAsRead(messageIds) {
    const safeIds = (messageIds || []).map(id => this.toSafeId(id)).filter(id => id !== null);
    if (safeIds.length === 0) return;
    await CsMessage.update(
      { isRead: true, readAt: new Date() },
      { where: { id: { [Op.in]: safeIds } } }
    );
  }

  async markAllReadForSession(sessionId, userId) {
    const safeSessionId = this.toSafeId(sessionId);
    if (!safeSessionId) {
      console.warn('[ChatMsgRepo] markAllReadForSession 收到无效sessionId:', sessionId);
      return;
    }
    const where = { sessionId: safeSessionId, isRead: false };
    const safeUserId = this.toSafeId(userId);
    if (safeUserId) where.userId = safeUserId;
    await CsMessage.update(
      { isRead: true, readAt: new Date() },
      { where }
    );
  }

  async findRecentByUserId(userId, limit = 20) {
    const safeId = this.toSafeId(userId);
    if (!safeId) {
      console.warn('[ChatMsgRepo] findRecentByUserId 收到无效userId:', userId);
      return [];
    }
    return CsMessage.findAll({
      where: { userId: safeId },
      order: [['created_at', 'DESC']],
      limit: Math.min(limit, 50)
    });
  }

  async countBySessionId(sessionId) {
    const safeId = this.toSafeId(sessionId);
    if (!safeId) {
      console.warn('[ChatMsgRepo] countBySessionId 收到无效sessionId:', sessionId);
      return 0;
    }
    return CsMessage.count({ where: { sessionId: safeId } });
  }

  async getTodayChatCount() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return CsMessage.count({
      where: {
        senderType: 'user',
        created_at: { [Op.gte]: today }
      }
    });
  }

  parseJsonFields(messages) {
    return (messages || []).map(msg => {
      const json = msg.toJSON ? msg.toJSON() : msg;
      if (json.relatedQuestions) {
        try { json.relatedQuestions = JSON.parse(json.relatedQuestions); } catch (e) { json.relatedQuestions = []; }
      }
      if (json.metadata) {
        try { json.metadata = JSON.parse(json.metadata); } catch (e) { json.metadata = null; }
      }
      return json;
    });
  }
}

module.exports = new ChatMessageRepository();

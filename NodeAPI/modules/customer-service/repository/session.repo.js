const { Op } = require('sequelize');
const { CsSession, CsTicket, CsMessage, user } = require('../../../models');

class SessionRepository {
  toSafeId(val) {
    const num = Number(val);
    return val && !Number.isNaN(num) ? num : null;
  }

  async findById(id) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[SessionRepo] findById 收到无效ID:', id);
      return null;
    }
    return CsSession.findByPk(safeId);
  }

  async findBySessionNo(sessionNo) {
    return CsSession.findOne({ where: { sessionNo } });
  }

  async findActiveByUserId(userId) {
    const safeId = this.toSafeId(userId);
    if (!safeId) {
      console.warn('[SessionRepo] findActiveByUserId 收到无效userId:', userId);
      return null;
    }
    return CsSession.findOne({
      where: { userId: safeId, status: 'active' },
      order: [['lastActiveAt', 'DESC']]
    });
  }

  async findOrCreateActive(userId, channel = 'miniapp') {
    const safeId = this.toSafeId(userId);
    if (!safeId) {
      console.warn('[SessionRepo] findOrCreateActive 收到无效userId:', userId);
      return { session: null, wasCreated: false };
    }
    let session = await this.findActiveByUserId(safeId);
    if (session) {
      await this.updateActivity(session.id);
      return { session, wasCreated: false };
    }
    const sessionNo = `CS${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    session = await CsSession.create({
      sessionNo,
      userId: safeId,
      channel,
      status: 'active'
    });
    return { session, wasCreated: true };
  }

  async updateActivity(sessionId) {
    if (!this.toSafeId(sessionId)) {
      console.warn('[SessionRepo] updateActivity 收到无效sessionId:', sessionId);
      return;
    }
    await CsSession.update(
      { lastActiveAt: new Date() },
      { where: { id: sessionId } }
    );
  }

  async incrementMessageCount(sessionId) {
    if (!this.toSafeId(sessionId)) {
      console.warn('[SessionRepo] incrementMessageCount 收到无效sessionId:', sessionId);
      return;
    }
    await CsSession.increment('messageCount', { by: 1, where: { id: sessionId } });
  }

  async incrementUnreadCount(sessionId, count = 1) {
    if (!this.toSafeId(sessionId)) {
      console.warn('[SessionRepo] incrementUnreadCount 收到无效sessionId:', sessionId);
      return;
    }
    await CsSession.increment('unreadCount', { by: count, where: { id: sessionId } });
  }

  async markAllRead(sessionId) {
    if (!this.toSafeId(sessionId)) {
      console.warn('[SessionRepo] markAllRead 收到无效sessionId:', sessionId);
      return;
    }
    await CsSession.update({ unreadCount: 0 }, { where: { id: sessionId } });
  }

  async closeSession(sessionId) {
    if (!this.toSafeId(sessionId)) {
      console.warn('[SessionRepo] closeSession 收到无效sessionId:', sessionId);
      return;
    }
    await CsSession.update({ status: 'closed' }, { where: { id: sessionId } });
  }

  async getUserSessions(userId, page = 1, limit = 10) {
    const safeId = this.toSafeId(userId);
    if (!safeId) {
      console.warn('[SessionRepo] getUserSessions 收到无效userId:', userId);
      return { rows: [], count: 0 };
    }
    const offset = (page - 1) * limit;
    const result = await CsSession.findAndCountAll({
      where: { userId: safeId },
      order: [['lastActiveAt', 'DESC']],
      offset,
      limit
    });
    return result;
  }

  async getUnreadCount(userId) {
    const safeId = this.toSafeId(userId);
    if (!safeId) {
      console.warn('[SessionRepo] getUnreadCount 收到无效userId:', userId);
      return 0;
    }
    return CsSession.sum('unreadCount', {
      where: { userId: safeId, status: 'active' }
    }) || 0;
  }

  async getActiveSessions(options = {}) {
    const { page = 1, pageSize = 20, status, keyword } = options;
    const offset = (page - 1) * pageSize;
    const where = {};
    if (status) where.status = status;
    if (keyword) {
      where[Op.or] = [
        { sessionNo: { [Op.like]: `%${keyword}%` } }
      ];
    }

    return CsSession.findAndCountAll({
      where,
      include: [
        { model: user, as: 'user', attributes: ['id', 'username', 'phone'] },
        { model: CsTicket, as: 'tickets', attributes: ['id', 'title', 'status'], required: false }
      ],
      order: [['lastActiveAt', 'DESC']],
      offset,
      limit: Math.min(pageSize, 100)
    });
  }

  async getSessionWithMessages(sessionId) {
    const safeId = this.toSafeId(sessionId);
    if (!safeId) {
      console.warn('[SessionRepo] getSessionWithMessages 收到无效sessionId:', sessionId);
      return null;
    }
    const session = await CsSession.findByPk(safeId, {
      include: [
        { model: user, as: 'user', attributes: ['id', 'username', 'phone'] },
        { model: CsMessage, as: 'messages', limit: 100, separate: true, order: [['created_at', 'ASC']] }
      ]
    });
    return session;
  }
}

module.exports = new SessionRepository();

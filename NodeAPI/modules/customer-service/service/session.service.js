const sessionRepo = require('../repository/session.repo');
const ticketRepo = require('../repository/ticket.repo');
const chatRepo = require('../repository/chat-message.repo');
const csWebSocket = require('../../../utils/csWebSocket');

class SessionService {
  async getOrCreateSession(userId, channel = 'miniapp') {
    if (!userId || Number.isNaN(Number(userId))) {
      console.warn('[SessionService] getOrCreateSession 收到无效userId:', userId);
      return null;
    }
    const result = await sessionRepo.findOrCreateActive(userId, channel);
    const session = result.session || result;
    if (result.wasCreated || result.isNew) {
      try { csWebSocket.notifyNewSession(session.toJSON ? session.toJSON() : session); } catch (e) {}
    }
    return session;
  }

  async getSessionDetail(sessionId, userId) {
    const safeId = Number(sessionId);
    if (!safeId || Number.isNaN(safeId)) {
      console.warn('[SessionService] getSessionDetail 收到无效sessionId:', sessionId);
      return null;
    }
    const session = await sessionRepo.findById(safeId);
    if (!session) return null;
    if (session.userId !== userId) throw new Error('无权访问此会话');
    const unreadCount = await chatRepo.findUnreadByUserId(userId);
    const lastMessages = await chatRepo.findBySessionId(safeId, { limit: 3 });
    return {
      ...session.toJSON(),
      unreadCount,
      lastMessages: chatRepo.parseJsonFields(lastMessages)
    };
  }

  async getCurrentSessionInfo(userId) {
    if (!userId || Number.isNaN(Number(userId))) {
      console.warn('[SessionService] getCurrentSessionInfo 收到无效userId:', userId);
      return { hasActive: false };
    }
    const session = await sessionRepo.findActiveByUserId(userId);
    if (!session) return { hasActive: false };
    const unreadCount = await sessionRepo.getUnreadCount(userId);
    const recentMsgs = await chatRepo.findBySessionId(session.id, { limit: 1 });
    return {
      sessionId: session.id,
      sessionNo: session.sessionNo,
      status: session.status,
      messageCount: session.messageCount,
      unreadCount,
      lastMessage: recentMsgs.length > 0 ? recentMsgs[0] : null
    };
  }

  async closeSession(sessionId, userId) {
    const safeId = Number(sessionId);
    if (!safeId || Number.isNaN(safeId)) {
      console.warn('[SessionService] closeSession 收到无效sessionId:', sessionId);
      throw new Error('无效的会话ID');
    }
    const session = await sessionRepo.findById(safeId);
    if (!session || session.userId !== userId) throw new Error('会话不存在或无权限');
    await sessionRepo.closeSession(sessionId);
    return { success: true, message: '会话已关闭' };
  }

  async updateActivity(sessionId) {
    const safeId = Number(sessionId);
    if (!safeId || Number.isNaN(safeId)) {
      console.warn('[SessionService] updateActivity 收到无效sessionId:', sessionId);
      return;
    }
    await sessionRepo.updateActivity(safeId);
  }
}

module.exports = new SessionService();

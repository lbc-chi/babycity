const { Op } = require('sequelize');
const chatRepo = require('../repository/chat-message.repo');
const sessionRepo = require('../repository/session.repo');
const ticketRepo = require('../repository/ticket.repo');
const aiReplyService = require('./ai-reply.service');
const csWebSocket = require('../../../utils/csWebSocket');

function sanitizeHtml(text) {
  if (!text) return text;
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

class ChatService {
  constructor() {
    this.lastAiReplyTime = {};
  }

  async sendMessage(data) {
    const { sessionId, userId, content, messageType, imageUrl, ticketId } = data;
    if (!content && !imageUrl) throw new Error('消息内容不能为空');

    const safeContent = sanitizeHtml(content || '');
    const msgType = messageType || (imageUrl ? 'image' : 'text');

    const userMsg = await chatRepo.create({
      sessionId,
      userId,
      senderType: 'user',
      messageType: msgType,
      content: safeContent,
      imageUrl: imageUrl || null,
      ticketId: ticketId || null
    });

    await sessionRepo.updateActivity(sessionId);
    await sessionRepo.incrementMessageCount(sessionId);

    const now = Date.now();
    const lastReply = this.lastAiReplyTime[sessionId] || 0;
    const shouldAutoReply = (now - lastReply) > 2000;
    if (shouldAutoReply) {
      this.lastAiReplyTime[sessionId] = now;

      const autoReply = await aiReplyService.processMessage(safeContent);

      const serviceMsg = await chatRepo.create({
        sessionId,
        userId,
        senderType: autoReply.senderType || 'bot',
        messageType: autoReply.messageType || 'quick_reply',
        content: autoReply.content,
        relatedQuestions: autoReply.related ? JSON.stringify(autoReply.related) : null,
        metadata: autoReply.metadata ? JSON.stringify(autoReply.metadata) : null
      });

      if (autoReply.senderType !== 'bot') {
        await sessionRepo.incrementUnreadCount(sessionId);
      }

      csWebSocket.notifyNewMessage(serviceMsg.toJSON());

      return {
        userMessage: userMsg.toJSON(),
        serviceMessage: serviceMsg.toJSON(),
        matchedKnowledge: autoReply.matchedKnowledge || null,
        suggestedAction: autoReply.suggestedAction || null
      };
    }

    csWebSocket.notifyNewMessage(userMsg.toJSON());

    return {
      userMessage: userMsg.toJSON(),
      serviceMessage: null,
      matchedKnowledge: null,
      suggestedAction: null
    };
  }

  async getHistory(options) {
    const { userId, sessionId, sinceId, limit = 50, senderType } = options;

    let messages;
    if (sessionId) {
      messages = await chatRepo.findBySessionId(sessionId, { sinceId, limit, senderType });
    } else if (userId && !Number.isNaN(userId)) {
      const result = await chatRepo.findUserMessages(userId, { page: 1, pageSize: limit, senderType });
      messages = result.rows;
    } else {
      console.warn('[ChatService] getHistory 缺少有效的userId或sessionId:', { userId, sessionId });
      messages = [];
    }

    return chatRepo.parseJsonFields(messages);
  }

  async markAsRead(sessionId, userId) {
    await chatRepo.markAllReadForSession(sessionId, userId);
    await sessionRepo.markAllRead(sessionId);
    return { markedCount: -1 };
  }

  async getUnreadCount(userId) {
    if (!userId || Number.isNaN(Number(userId))) {
      console.warn('[ChatService] getUnreadCount 收到无效userId:', userId);
      return { unreadCount: 0 };
    }
    return { unreadCount: await chatRepo.findUnreadByUserId(userId) };
  }

  async getRecentByUser(userId, limit = 20) {
    if (!userId || Number.isNaN(Number(userId))) {
      console.warn('[ChatService] getRecentByUser 收到无效userId:', userId);
      return [];
    }
    const msgs = await chatRepo.findRecentByUserId(userId, limit);
    return chatRepo.parseJsonFields(msgs);
  }

  async sendMessageAsAgent(data) {
    const { sessionId, content, messageType, imageUrl, agentId } = data;
    if (!content) throw new Error('消息内容不能为空');

    const safeContent = sanitizeHtml(typeof content === 'string' ? content : String(content));

    const agentMsg = await chatRepo.create({
      sessionId,
      userId: 0,
      senderType: 'agent',
      messageType: messageType || 'text',
      content: safeContent,
      imageUrl: imageUrl || null
    });

    await sessionRepo.updateActivity(sessionId);
    await sessionRepo.incrementMessageCount(sessionId);
    await sessionRepo.incrementUnreadCount(sessionId);

    csWebSocket.notifyNewMessage(agentMsg.toJSON());

    return { message: agentMsg.toJSON() };
  }
}

module.exports = new ChatService();

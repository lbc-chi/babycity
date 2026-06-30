const responseHelper = require('../../../utils/responseHelper');
const chatService = require('../service/chat.service');
const sessionService = require('../service/session.service');
const aiReplyService = require('../service/ai-reply.service');
const sessionRepo = require('../repository/session.repo');

class ChatController {
  async sendMessage(req, res) {
    try {
      const result = await chatService.sendMessage({
        ...req.body,
        userId: req.user?.id || req.body.userId
      });
      responseHelper.success(res, result, '发送成功');
    } catch (error) {
      console.error('[ChatCtrl] sendMessage 失败:', error.message, { body: req.body });
      responseHelper.error(res, error.message);
    }
  }

  async getHistory(req, res) {
    try {
      const { sessionId, sinceId, limit, senderType } = req.query;
      const rawUserId = req.params?.userId;
      const parsedUserId = rawUserId ? Number(rawUserId) : undefined;
      const options = {
        userId: req.user?.id || (!Number.isNaN(parsedUserId) ? parsedUserId : undefined),
        sessionId,
        sinceId: sinceId ? Number(sinceId) : undefined,
        limit: limit ? Math.min(100, Number(limit)) : 50,
        senderType
      };
      const messages = await chatService.getHistory(options);
      responseHelper.success(res, messages);
    } catch (error) {
      console.error('[ChatCtrl] getHistory 失败:', error.message, { query: req.query });
      responseHelper.error(res, error.message);
    }
  }

  async markRead(req, res) {
    try {
      const sessionId = req.query.sessionId || req.body.sessionId;
      if (!sessionId) return responseHelper.error(res, 'sessionId不能为空');
      const rawUserId = req.params?.userId;
      const parsedUserId = rawUserId ? Number(rawUserId) : undefined;
      const result = await chatService.markAsRead(
        sessionId, req.user?.id || (!Number.isNaN(parsedUserId) ? parsedUserId : undefined)
      );
      responseHelper.success(res, result);
    } catch (error) {
      console.error('[ChatCtrl] markRead 失败:', error.message, { sessionId: req.query.sessionId || req.body.sessionId });
      responseHelper.error(res, error.message);
    }
  }

  async getUnread(req, res) {
    try {
      const rawUserId = req.params?.userId;
      const parsedUserId = rawUserId ? Number(rawUserId) : undefined;
      const userId = req.user?.id || (!Number.isNaN(parsedUserId) ? parsedUserId : undefined);
      const result = await chatService.getUnreadCount(userId);
      responseHelper.success(res, result);
    } catch (error) {
      console.error('[ChatCtrl] getUnread 失败:', error.message, { userId: req.params?.userId });
      responseHelper.error(res, error.message);
    }
  }

  async getQuickQuestions(req, res) {
    try {
      const count = Math.min(10, Math.max(4, parseInt(req.query.count) || 4));
      const questions = aiReplyService.getQuickQuestions(count);
      responseHelper.success(res, questions);
    } catch (error) {
      console.error('[ChatCtrl] getQuickQuestions 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async getFaq(req, res) {
    try {
      const faqs = await aiReplyService.getFaqList(req.query.category);
      responseHelper.success(res, faqs);
    } catch (error) {
      console.error('[ChatCtrl] getFaq 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async submitChatRating(req, res) {
    try {
      const data = req.body;
      data.userId = req.user?.id || data.userId;
      if (!data.userId || !data.satisfaction) {
        return responseHelper.error(res, '用户ID和满意度不能为空');
      }
      const ratingRepo = require('../repository/rating.repo');
      const rating = await ratingRepo.create({
        userId: data.userId,
        sessionId: data.sessionId || null,
        satisfaction: data.satisfaction,
        responseSpeed: data.responseSpeed || null,
        solutionQuality: data.solutionQuality || null,
        attitude: data.attitude || null,
        npsScore: data.npsScore || null,
        tags: data.tags ? JSON.stringify(data.tags) : null,
        reason: data.reason || null,
        feedbackText: data.feedbackText || null,
        source: 'chat'
      });

      responseHelper.success(res, { id: rating.id }, '感谢您的评价！');
    } catch (error) {
      console.error('[ChatCtrl] submitChatRating 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  // Session related
  async createSession(req, res) {
    try {
      const userId = req.user?.id || req.body.userId;
      if (!userId) return responseHelper.error(res, '用户ID不能为空');

      const session = await sessionService.getOrCreateSession(
        userId, req.body.channel || 'miniapp'
      );

      if (!session) {
        console.warn('[ChatCtrl] createSession 会话创建失败, userId:', userId);
        return responseHelper.error(res, '会话创建失败');
      }

      const notificationService = require('../service/notification.service');
      await notificationService.sendWelcomeMessage(session.id, userId);

      const welcomeMsg = await aiReplyService.getDefaultReply();
      responseHelper.success(res, {
        sessionId: session.id,
        sessionNo: session.sessionNo,
        status: session.status,
        messageCount: session.messageCount,
        unreadCount: session.unreadCount,
        welcomeMessage: {
          content: welcomeMsg.content,
          type: welcomeMsg.messageType,
          quickQuestions: aiReplyService.getQuickQuestions(4)
        }
      }, '会话就绪');
    } catch (error) {
      console.error('[ChatCtrl] createSession 失败:', error.message, { body: req.body });
      responseHelper.error(res, error.message);
    }
  }

  async getCurrentSession(req, res) {
    try {
      const rawUserId = req.params?.userId;
      const parsedUserId = rawUserId ? Number(rawUserId) : undefined;
      const userId = req.user?.id || (!Number.isNaN(parsedUserId) ? parsedUserId : undefined);
      const info = await sessionService.getCurrentSessionInfo(userId);
      responseHelper.success(res, info);
    } catch (error) {
      console.error('[ChatCtrl] getCurrentSession 失败:', error.message, { userId: req.params?.userId });
      responseHelper.error(res, error.message);
    }
  }

  async sendMessageAsAgent(req, res) {
    try {
      const { sessionId, content, messageType, imageUrl, agentId } = req.body;
      if (!sessionId || !content) return responseHelper.error(res, 'sessionId和content不能为空');

      const result = await chatService.sendMessageAsAgent({
        sessionId,
        content,
        messageType: messageType || 'text',
        imageUrl: imageUrl || null,
        agentId: agentId || req.admin?.id
      });
      responseHelper.success(res, result, '发送成功');
    } catch (error) {
      console.error('[ChatCtrl] sendMessageAsAgent 失败:', error.message, { sessionId: req.body.sessionId });
      responseHelper.error(res, error.message);
    }
  }

  async getActiveSessions(req, res) {
    try {
      const { page, pageSize, status, keyword } = req.query;
      const result = await sessionRepo.getActiveSessions({
        page: Number(page) || 1,
        pageSize: Number(pageSize) || 20,
        status,
        keyword
      });
      responseHelper.success(res, {
        list: result.rows,
        total: result.count
      });
    } catch (error) {
      console.error('[ChatCtrl] getActiveSessions 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async getSessionDetail(req, res) {
    try {
      const { sessionId } = req.params;
      if (!sessionId) return responseHelper.error(res, 'sessionId不能为空');
      const session = await sessionRepo.getSessionWithMessages(sessionId);
      if (!session) return responseHelper.error(res, '会话不存在');
      responseHelper.success(res, session);
    } catch (error) {
      console.error('[ChatCtrl] getSessionDetail 失败:', error.message, { sessionId: req.params.sessionId });
      responseHelper.error(res, error.message);
    }
  }
}

module.exports = new ChatController();

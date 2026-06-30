const express = require('express');
const router = express.Router();
const ticketController = require('../controller/ticket.controller');
const chatController = require('../controller/chat.controller');
const ratingController = require('../controller/rating.controller');
const knowledgeController = require('../controller/knowledge.controller');
const statsController = require('../controller/stats.controller');
const sessionService = require('../service/session.service');
const responseHelper = require('../../../utils/responseHelper');

// ==================== 工单管理（管理员） ====================
router.get('/ticket/list', ticketController.adminList);
router.get('/ticket/:id', ticketController.getDetail);
router.post('/ticket', ticketController.create);
router.put('/ticket/:id/status', ticketController.updateStatus);
router.put('/ticket/batch/status', ticketController.batchUpdateStatus);
router.post('/ticket/:id/assign', ticketController.assign);
router.post('/ticket/:id/reply', ticketController.reply);
router.post('/ticket/:id/rating', ticketController.submitRating);
router.delete('/ticket/:id', ticketController.delete);
router.delete('/ticket/batch', ticketController.batchDelete);
router.get('/ticket/my/:userId', ticketController.getMyList);

// ==================== 聊天 ====================
router.post('/chat/send', chatController.sendMessage);
router.post('/chat/send-as-agent', chatController.sendMessageAsAgent);
router.get('/chat/history', chatController.getHistory);
router.get('/chat/history/:userId', chatController.getHistory);
router.put('/chat/read', chatController.markRead);
router.get('/chat/unread/:userId', chatController.getUnread);
router.get('/chat/quick-questions', chatController.getQuickQuestions);
router.get('/chat/faq', chatController.getFaq);
router.post('/chat/rating', chatController.submitChatRating);

// ==================== 会话管理 ====================
router.get('/session/list', chatController.getActiveSessions);
router.get('/session/:sessionId/detail', chatController.getSessionDetail);
router.put('/session/:sessionId/close', async (req, res) => {
  try {
    const sessionId = Number(req.params.sessionId);
    if (!sessionId || Number.isNaN(sessionId)) {
      console.warn('[AdminRouter] closeSession 收到无效sessionId:', req.params.sessionId);
      return responseHelper.error(res, '无效的会话ID');
    }
    const result = await sessionService.closeSession(sessionId);
    responseHelper.success(res, result, '会话已关闭');
  } catch (error) {
    console.error('[AdminRouter] closeSession 失败:', error.message, { sessionId: req.params.sessionId });
    responseHelper.error(res, error.message);
  }
});
router.post('/session', chatController.createSession);
router.get('/session/current/:userId?', chatController.getCurrentSession);

// ==================== 评价 ====================
router.get('/rating/list', async (req, res) => {
  try {
    const { page, pageSize, status, userId } = req.query;
    const safePage = Math.max(1, Number(page) || 1);
    const safePageSize = Math.min(100, Math.max(1, Number(pageSize) || 20));
    const repo = require('../repository/rating.repo');
    const result = await repo.findAll({ page: safePage, pageSize: safePageSize, status, userId });
    responseHelper.paginate(res, result.rows || result, result.count || result.length, safePage, safePageSize);
  } catch (error) {
    console.error('[AdminRouter] rating/list 失败:', error.message);
    responseHelper.error(res, error.message);
  }
});
router.get('/rating/report', ratingController.getReport);
router.get('/rating/user/:userId', ratingController.getList);

// ==================== 统计 ====================
router.get('/stats/summary', statsController.summary);
router.get('/stats/trend', statsController.trend);

// ==================== 知识库 ====================
router.get('/knowledge/list', knowledgeController.list);
router.post('/knowledge/create', knowledgeController.create);
router.get('/knowledge/search', knowledgeController.search);
router.get('/knowledge/categories', knowledgeController.getCategories);
router.get('/knowledge', knowledgeController.list);
router.post('/knowledge', knowledgeController.create);
router.get('/knowledge/:id', knowledgeController.getById);
router.put('/knowledge/:id', knowledgeController.update);
router.delete('/knowledge/:id', knowledgeController.delete);

// ==================== 快捷回复 ====================
router.get('/quick-reply/list', knowledgeController.quickReplyList);
router.post('/quick-reply/create', knowledgeController.createQuickReply);
router.get('/quick-reply', knowledgeController.quickReplyList);
router.post('/quick-reply', knowledgeController.createQuickReply);
router.put('/quick-reply/:id', knowledgeController.updateQuickReply);
router.delete('/quick-reply/:id', knowledgeController.deleteQuickReply);

// ==================== FAQ ====================
router.get('/faq/list', async (req, res) => {
  try {
    const repo = require('../repository/knowledge.repo');
    const { page, pageSize } = req.query;
    const faqRepo = repo.CsFaq ? repo : require('../repository/knowledge.repo');
    const { CsFaq } = require('../../../models');
    const list = await CsFaq.findAll({
      where: { isPublished: true },
      order: [['sortOrder', 'ASC']],
      limit: Math.min(Number(pageSize) || 50, 100)
    });
    responseHelper.success(res, list);
  } catch (error) {
    console.error('[AdminRouter] faq/list 失败:', error.message);
    responseHelper.error(res, error.message);
  }
});

// ==================== 坐席管理 ====================
router.get('/agent/list', statsController.agentList);
router.get('/agent/performance', statsController.agentPerformance);
router.get('/agent/:id/performance', statsController.agentPerformance);
router.put('/agent/status', statsController.updateAgentStatus);

module.exports = router;

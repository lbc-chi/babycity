const express = require('express');
const router = express.Router();
const ticketController = require('../controller/ticket.controller');
const chatController = require('../controller/chat.controller');
const ratingController = require('../controller/rating.controller');

// 用户端 - 工单
router.post('/ticket', ticketController.create);
router.get('/ticket/my/:userId', ticketController.getMyList);
router.get('/ticket/:id', ticketController.getDetail);
router.post('/ticket/:id/rating', ticketController.submitRating);

// 用户端 - 聊天
router.post('/chat/send', chatController.sendMessage);
router.get('/chat/history/:userId', chatController.getHistory);
router.put('/chat/read', chatController.markRead);
router.get('/chat/unread/:userId', chatController.getUnread);
router.post('/chat/rating', chatController.submitChatRating);

// 用户端 - 会话
router.post('/session', chatController.createSession);
router.get('/session/current/:userId?', chatController.getCurrentSession);

// 用户端 - 评价
router.get('/rating/my/:userId', ratingController.getList);

module.exports = router;

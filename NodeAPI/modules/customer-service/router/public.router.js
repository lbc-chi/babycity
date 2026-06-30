const express = require('express');
const router = express.Router();
const chatController = require('../controller/chat.controller');

// 公开接口 - 无需认证
router.get('/faq', chatController.getFaq);
router.get('/quick-questions', chatController.getQuickQuestions);

module.exports = router;

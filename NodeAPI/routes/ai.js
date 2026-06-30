const express = require('express');
const router = express.Router();
const aiService = require('../services/aiService');
const responseHelper = require('../utils/responseHelper');

// AI聊天接口
router.post('/chat', async function (req, res, next) {
    try {
        const { sessionId } = req.body;
        let message = req.body.message;
        if (message && typeof message === 'object' && !Array.isArray(message)) {
            message = message.content || message.text || message.query || '';
        }
        if (typeof message !== 'string') {
            message = String(message || '');
        }
        message = message.trim();

        if (!message) {
            return responseHelper.error(res, "消息内容不能为空");
        }

        const reply = await aiService.chat(message);
        responseHelper.success(res, { reply }, "AI回复成功");
    } catch (error) {
        console.error('[AI] Chat error:', error);
        responseHelper.error(res, "AI回复失败: " + error.message);
    }
});

// 获取AI配置
router.get('/config', async function (req, res, next) {
    try {
        const config = await aiService.getConfig();
        responseHelper.success(res, config, "获取AI配置成功");
    } catch (error) {
        console.error('[AI] Get config error:', error);
        responseHelper.error(res, "获取AI配置失败: " + error.message);
    }
});

module.exports = router;
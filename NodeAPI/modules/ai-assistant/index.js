const aiAssistantRouter = require('./router/ai-assistant.router');
const { authenticateToken } = require('../../middlewares/auth');

function registerAiAssistantRoutes(app) {
    app.use('/ai-assistant', authenticateToken, aiAssistantRouter());
    console.log('[AI-Assistant] 路由注册完成: /ai-assistant');
}

module.exports = { registerAiAssistantRoutes };
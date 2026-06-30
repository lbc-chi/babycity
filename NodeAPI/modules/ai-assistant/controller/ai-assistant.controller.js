const aiAssistantService = require('../service/ai-assistant.service');
const responseHelper = require('../../../utils/responseHelper');

class AiAssistantController {

    async chat(req, res) {
        try {
            const { sessionId } = req.body;
            const userId = req.user.id;

            let message = req.body.message;
            if (message && typeof message === 'object' && !Array.isArray(message)) {
                message = message.content || message.text || message.query || '';
            }
            if (typeof message !== 'string') {
                message = String(message || '');
            }
            message = message.trim();

            if (!message) {
                return responseHelper.error(res, '消息内容不能为空');
            }

            if (message.length > 500) {
                return responseHelper.error(res, '消息内容过长，请控制在500字以内');
            }

            const result = await aiAssistantService.chat(userId, message, { sessionId });
            responseHelper.success(res, result, '回复成功');
        } catch (error) {
            console.error('[AI-Assistant] Chat error:', error);
            responseHelper.error(res, 'AI回复失败: ' + error.message);
        }
    }

    async getHistory(req, res) {
        try {
            const { sessionId } = req.params;
            const { beforeId, limit } = req.query;
            const userId = req.user.id;

            const messages = await aiAssistantService.getChatHistory(userId, sessionId, {
                beforeId: beforeId ? parseInt(beforeId) : null,
                limit: limit ? parseInt(limit) : 50
            });

            responseHelper.success(res, {
                messages: messages.map(m => ({
                    id: m.id,
                    role: m.role,
                    content: m.content,
                    messageType: m.messageType,
                    metadata: m.metadata,
                    createdAt: m.created_at
                }))
            }, '获取成功');
        } catch (error) {
            console.error('[AI-Assistant] GetHistory error:', error);
            responseHelper.error(res, '获取历史记录失败: ' + error.message);
        }
    }

    async getSessions(req, res) {
        try {
            const userId = req.user.id;
            const sessions = await aiAssistantService.getSessions(userId);
            responseHelper.success(res, { sessions }, '获取成功');
        } catch (error) {
            console.error('[AI-Assistant] GetSessions error:', error);
            responseHelper.error(res, '获取会话列表失败: ' + error.message);
        }
    }

    async createSession(req, res) {
        try {
            const userId = req.user.id;
            const { title } = req.body;
            const result = await aiAssistantService.createSession(userId, title || '新对话');
            responseHelper.success(res, result, '会话创建成功');
        } catch (error) {
            console.error('[AI-Assistant] CreateSession error:', error);
            responseHelper.error(res, '创建会话失败: ' + error.message);
        }
    }

    async deleteSession(req, res) {
        try {
            const { sessionId } = req.params;
            const userId = req.user.id;
            const result = await aiAssistantService.deleteSession(userId, sessionId);
            responseHelper.success(res, result, '删除成功');
        } catch (error) {
            console.error('[AI-Assistant] DeleteSession error:', error);
            responseHelper.error(res, '删除会话失败: ' + error.message);
        }
    }

    async getRecommendations(req, res) {
        try {
            const userId = req.user.id;
            const { limit } = req.query;
            const result = await aiAssistantService.getPersonalizedRecommendations(
                userId,
                limit ? parseInt(limit) : 6
            );
            responseHelper.success(res, result, '获取成功');
        } catch (error) {
            console.error('[AI-Assistant] GetRecommendations error:', error);
            responseHelper.error(res, '获取推荐失败: ' + error.message);
        }
    }

    async getSuggestedQuestions(req, res) {
        try {
            const userId = req.user.id;
            const questions = await aiAssistantService.getSuggestedQuestions(userId);
            responseHelper.success(res, { questions }, '获取成功');
        } catch (error) {
            console.error('[AI-Assistant] GetSuggestedQuestions error:', error);
            const questions = [
                { id: 1, text: '有什么适合新生儿的商品推荐？', icon: '👶' },
                { id: 2, text: '最近有什么优惠活动？', icon: '🎁' },
                { id: 3, text: '如何选择适合宝宝的奶粉？', icon: '🍼' },
                { id: 4, text: '宝宝红屁股怎么办？', icon: '🩹' }
            ];
            responseHelper.success(res, { questions }, '获取成功');
        }
    }
}

module.exports = new AiAssistantController();
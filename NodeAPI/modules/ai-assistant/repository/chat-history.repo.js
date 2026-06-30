const { AiChatHistory } = require('../../../models');
const { Op } = require('sequelize');

class ChatHistoryRepository {

    async create(data) {
        return AiChatHistory.create({
            userId: data.userId,
            sessionId: data.sessionId,
            role: data.role,
            content: data.content,
            messageType: data.messageType || 'text',
            metadata: data.metadata || null
        });
    }

    async findBySessionId(sessionId, { limit = 50, beforeId = null } = {}) {
        const where = { sessionId };
        if (beforeId) {
            where.id = { [Op.lt]: beforeId };
        }
        return AiChatHistory.findAll({
            where,
            order: [['created_at', 'ASC']],
            limit
        });
    }

    async findRecentByUserId(userId, limit = 5) {
        return AiChatHistory.findAll({
            where: { userId, role: 'user' },
            order: [['created_at', 'DESC']],
            limit
        });
    }

    async countBySessionId(sessionId) {
        return AiChatHistory.count({ where: { sessionId } });
    }

    async deleteBySessionId(sessionId) {
        return AiChatHistory.destroy({ where: { sessionId } });
    }
}

module.exports = new ChatHistoryRepository();
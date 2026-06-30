const { AiSession } = require('../../../models');

class SessionRepository {

    async create(data) {
        return AiSession.create({
            userId: data.userId,
            sessionId: data.sessionId,
            title: data.title || null,
            messageCount: 0,
            isActive: 1
        });
    }

    async findBySessionId(sessionId) {
        return AiSession.findOne({ where: { sessionId } });
    }

    async findByUserId(userId, { limit = 20 } = {}) {
        return AiSession.findAll({
            where: { userId, isActive: 1 },
            order: [['updated_at', 'DESC']],
            limit
        });
    }

    async incrementMessageCount(sessionId) {
        const session = await this.findBySessionId(sessionId);
        if (session) {
            session.messageCount = (session.messageCount || 0) + 1;
            session.changed('updated_at', true);
            await session.save();
        }
        return session;
    }

    async deactivate(sessionId) {
        return AiSession.update(
            { isActive: 0 },
            { where: { sessionId } }
        );
    }

    async updateTitle(sessionId, title) {
        return AiSession.update(
            { title: title.substring(0, 200) },
            { where: { sessionId } }
        );
    }
}

module.exports = new SessionRepository();
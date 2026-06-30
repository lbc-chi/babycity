const { AiUserPreferences } = require('../../../models');

class UserPreferencesRepository {

    async findByUserId(userId) {
        return AiUserPreferences.findOne({ where: { userId } });
    }

    async upsert(userId, data) {
        const [record] = await AiUserPreferences.findOrCreate({
            where: { userId },
            defaults: {
                userId,
                preferredCategories: data.preferredCategories || null,
                babyInfo: data.babyInfo || null,
                recentQueries: data.recentQueries || null,
                interactionCount: 1,
                lastInteractionAt: new Date()
            }
        });

        if (!record.isNewRecord && record._options?.isNewRecord !== false) {
            const updateData = { lastInteractionAt: new Date() };
            if (data.preferredCategories) updateData.preferredCategories = data.preferredCategories;
            if (data.babyInfo) updateData.babyInfo = data.babyInfo;
            if (data.recentQueries) updateData.recentQueries = data.recentQueries;
            updateData.interactionCount = (record.interactionCount || 0) + 1;
            await record.update(updateData);
        }

        return record;
    }

    async incrementInteraction(userId) {
        const prefs = await this.findByUserId(userId);
        if (prefs) {
            prefs.interactionCount = (prefs.interactionCount || 0) + 1;
            prefs.lastInteractionAt = new Date();
            await prefs.save();
        }
        return prefs;
    }

    async updateRecentQueries(userId, query) {
        const prefs = await this.findByUserId(userId);
        const queries = prefs?.recentQueries || [];
        const updated = [query, ...queries.filter(q => q !== query)].slice(0, 10);
        if (prefs) {
            prefs.recentQueries = updated;
            prefs.lastInteractionAt = new Date();
            prefs.interactionCount = (prefs.interactionCount || 0) + 1;
            await prefs.save();
        } else {
            await AiUserPreferences.create({
                userId,
                recentQueries: updated,
                interactionCount: 1,
                lastInteractionAt: new Date()
            });
        }
        return updated;
    }
}

module.exports = new UserPreferencesRepository();
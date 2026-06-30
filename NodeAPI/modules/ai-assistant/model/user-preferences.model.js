module.exports = (sequelize, DataTypes) => {
    const AiUserPreferences = sequelize.define('AiUserPreferences', {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        userId: { type: DataTypes.INTEGER, allowNull: false, unique: true, field: 'user_id' },
        preferredCategories: { type: DataTypes.JSON, allowNull: true, field: 'preferred_categories' },
        babyInfo: { type: DataTypes.JSON, allowNull: true, field: 'baby_info' },
        recentQueries: { type: DataTypes.JSON, allowNull: true, field: 'recent_queries' },
        interactionCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'interaction_count' },
        lastInteractionAt: { type: DataTypes.DATE, allowNull: true, field: 'last_interaction_at' }
    }, {
        tableName: 'tb_ai_user_preferences',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            { fields: ['user_id'] }
        ]
    });

    return AiUserPreferences;
};
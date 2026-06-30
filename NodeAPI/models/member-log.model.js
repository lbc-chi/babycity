const Sequelize = require('sequelize');
module.exports = (seq) => {
    var model = seq.define('memberLog', {
        userId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'user_id'
        },
        action: {
            type: Sequelize.STRING(50),
            allowNull: false,
            comment: '操作类型：level_change/status_change/points_change/profile_update'
        },
        oldValue: {
            type: Sequelize.STRING(100),
            field: 'old_value',
            comment: '变更前值'
        },
        newValue: {
            type: Sequelize.STRING(100),
            field: 'new_value',
            comment: '变更后值'
        },
        operatorId: {
            type: Sequelize.INTEGER,
            field: 'operator_id',
            comment: '操作人ID'
        },
        remark: {
            type: Sequelize.STRING(500),
            defaultValue: '',
            comment: '备注说明'
        }
    },
    {
        tableName: 'tb_member_log',
        freezeTableName: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });
    return model;
}
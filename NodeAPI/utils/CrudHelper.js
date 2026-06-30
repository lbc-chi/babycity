const CrudHelper = {
    async create(Model, data, uniqueField = null) {
        try {
            const record = await Model.create(data);
            return { success: true, data: record, message: "创建成功" };
        } catch (error) {
            if (error.name === 'SequelizeUniqueConstraintError') {
                throw new Error(`${uniqueField || '记录'}已存在`);
            }
            throw error;
        }
    },

    async updateById(Model, id, data) {
        const [updated] = await Model.update(data, { where: { id } });
        if (updated === 0) {
            throw new Error("记录不存在");
        }
        return { success: true, message: "更新成功" };
    },

    async deleteById(Model, id) {
        const deleted = await Model.destroy({ where: { id } });
        if (deleted === 0) {
            throw new Error("记录不存在");
        }
        return { success: true, message: "删除成功" };
    },

    filterUpdateData(data, allowedFields) {
        const updateData = {};
        for (const field of allowedFields) {
            if (data[field] !== undefined) {
                updateData[field] = data[field];
            }
        }
        return updateData;
    }
};

module.exports = CrudHelper;

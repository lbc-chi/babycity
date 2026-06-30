const { BrowsingHistory, product, image } = require('../models');
const { Op } = require('sequelize');

const browsingHistoryDal = {
    /**
     * 添加浏览记录（同一用户同一商品不重复，更新浏览时间）
     */
    async addRecord(userId, productId, productInfo = {}) {
        try {
            if (!userId || !productId) return { success: false, message: '参数不完整' };

            // 查找是否已有该用户对该商品的浏览记录
            const existing = await BrowsingHistory.findOne({
                where: { userId, productId }
            });

            if (existing) {
                // 更新浏览时间（touch updatedAt）
                existing.changed('updatedAt', true);
                await existing.update({
                    created_at: new Date(),
                    productName: productInfo.name || existing.productName,
                    productImage: productInfo.image || existing.productImage,
                    productPrice: productInfo.price || existing.productPrice
                });
                return { success: true, message: '浏览时间已更新' };
            }

            // 新记录
            await BrowsingHistory.create({
                userId,
                productId,
                productName: productInfo.name || '',
                productImage: productInfo.image || '',
                productPrice: productInfo.price || 0
            });

            return { success: true, message: '浏览记录已添加' };
        } catch (error) {
            console.error('[BrowsingHistory] 添加记录失败:', error.message);
            return { success: false, message: error.message };
        }
    },

    /**
     * 获取用户浏览记录列表
     */
    async getUserHistory(userId, params = {}) {
        try {
            const { page = 1, pageSize = 20 } = params;
            const offset = (parseInt(page) - 1) * parseInt(pageSize);

            const result = await BrowsingHistory.findAndCountAll({
                where: { userId },
                order: [['created_at', 'DESC']],
                offset,
                limit: parseInt(pageSize)
            });

            return {
                success: true,
                data: {
                    list: result.rows,
                    total: result.count,
                    page: parseInt(page),
                    pageSize: parseInt(pageSize)
                }
            };
        } catch (error) {
            console.error('[BrowsingHistory] 获取列表失败:', error.message);
            return { success: false, message: error.message };
        }
    },

    /**
     * 删除单条浏览记录
     */
    async deleteRecord(id, userId) {
        try {
            const where = { id };
            if (userId) where.userId = userId; // 确保只能删自己的记录

            const deleted = await BrowsingHistory.destroy({ where });
            if (deleted === 0) {
                return { success: false, message: '记录不存在' };
            }
            return { success: true, message: '已删除' };
        } catch (error) {
            console.error('[BrowsingHistory] 删除失败:', error.message);
            return { success: false, message: error.message };
        }
    },

    /**
     * 清空用户所有浏览记录
     */
    async clearAll(userId) {
        try {
            await BrowsingHistory.destroy({ where: { userId } });
            return { success: true, message: '浏览记录已清空' };
        } catch (error) {
            console.error('[BrowsingHistory] 清空失败:', error.message);
            return { success: false, message: error.message };
        }
    }
};

module.exports = browsingHistoryDal;

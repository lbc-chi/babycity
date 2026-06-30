const express = require('express');
const router = express.Router();
const browsingHistoryDal = require('../repositories/browsing-history.repository');
const { authenticateToken } = require('../middlewares/auth');
const responseHelper = require('../utils/responseHelper');

// 获取用户浏览记录列表
router.get('/', authenticateToken, async function(req, res) {
    try {
        const userId = req.user.id;
        const result = await browsingHistoryDal.getUserHistory(userId, req.query);

        if (result.success) {
            responseHelper.paginate(res, result.data.list, result.data.total, result.data.page, result.data.pageSize, '获取成功');
        } else {
            responseHelper.error(res, result.message);
        }
    } catch (error) {
        console.error('[BrowsingHistory Route] 获取列表异常:', error);
        responseHelper.error(res, '获取浏览记录失败');
    }
});

// 添加浏览记录
router.post('/', authenticateToken, async function(req, res) {
    try {
        const userId = req.user.id;
        const { productId, productName, productImage, productPrice } = req.body;

        if (!productId) {
            return responseHelper.error(res, '商品ID不能为空');
        }

        const result = await browsingHistoryDal.addRecord(userId, productId, {
            name: productName,
            image: productImage,
            price: productPrice
        });

        if (result.success) {
            responseHelper.success(res, null, result.message);
        } else {
            responseHelper.error(res, result.message);
        }
    } catch (error) {
        console.error('[BrowsingHistory Route] 添加记录异常:', error);
        responseHelper.error(res, '添加浏览记录失败');
    }
});

// 删除单条浏览记录
router.delete('/:id', authenticateToken, async function(req, res) {
    try {
        const userId = req.user.id;
        const recordId = parseInt(req.params.id);

        const result = await browsingHistoryDal.deleteRecord(recordId, userId);

        if (result.success) {
            responseHelper.success(res, null, result.message);
        } else {
            responseHelper.error(res, result.message);
        }
    } catch (error) {
        console.error('[BrowsingHistory Route] 删除异常:', error);
        responseHelper.error(res, '删除失败');
    }
});

// 清空所有浏览记录
router.delete('/', authenticateToken, async function(req, res) {
    try {
        const userId = req.user.id;
        const result = await browsingHistoryDal.clearAll(userId);

        if (result.success) {
            responseHelper.success(res, null, result.message);
        } else {
            responseHelper.error(res, result.message);
        }
    } catch (error) {
        console.error('[BrowsingHistory Route] 清空异常:', error);
        responseHelper.error(res, '清空失败');
    }
});

module.exports = router;

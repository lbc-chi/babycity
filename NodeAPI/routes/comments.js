const express = require('express');
const router = express.Router();
const commentDal = require('../repositories/comment.repository');
const { authenticateToken, requirePermission } = require('../middlewares/auth');
const responseHelper = require('../utils/responseHelper');

// 获取商品的评论列表（供前端用户使用，不需要权限验证）
router.get('/product/:productId', async function (req, res, next) {
    try {
        const productId = req.params.productId;
        const { page = 1, pageSize = 10 } = req.query;

        const result = await commentDal.getProductComments(productId, {
            page: parseInt(page, 10) || 1,
            pageSize: parseInt(pageSize, 10) || 10
        });

        responseHelper.success(res, result, "获取商品评论成功");
    } catch (error) {
        console.error('[Comment] Get product comments error:', error);
        responseHelper.error(res, "获取商品评论失败: " + error.message);
    }
});

// 获取我的评论列表（需要登录）
router.get('/my', authenticateToken, async function (req, res, next) {
    try {
        const userId = req.user.id;
        const params = {
            ...req.query,
            userId: userId,
            page: parseInt(req.query.page, 10) || 1,
            pageSize: parseInt(req.query.pageSize, 10) || 10
        };
        const result = await commentDal.getCommentList(params);
        responseHelper.success(res, result, "获取我的评论成功");
    } catch (error) {
        console.error('[Comment] Get my comments error:', error);
        responseHelper.error(res, "获取我的评论失败: " + error.message);
    }
});

// 获取评论列表
router.get('/list', authenticateToken, requirePermission('comment:view'), async function (req, res, next) {
    try {
        const params = {
            ...req.query,
            page: parseInt(req.query.page, 10) || 1,
            pageSize: parseInt(req.query.pageSize, 10) || 10
        };
        const result = await commentDal.getCommentList(params);
        responseHelper.success(res, result, "获取评论列表成功");
    } catch (error) {
        console.error('[Comment] Get comment list error:', error);
        responseHelper.error(res, "获取评论列表失败: " + error.message);
    }
});

// 获取评论统计
router.get('/stats', authenticateToken, requirePermission('comment:view'), async function (req, res, next) {
    try {
        const result = await commentDal.getCommentStats();
        responseHelper.success(res, result, "获取评论统计成功");
    } catch (error) {
        console.error('[Comment] Get comment stats error:', error);
        responseHelper.error(res, "获取评论统计失败: " + error.message);
    }
});

// 获取订单的评论（需要登录，用户只能查看自己的订单评论）
router.get('/order/:orderId', authenticateToken, async function (req, res, next) {
    try {
        const userId = req.user.id;
        const isAdmin = req.user.type === 'admin';
        const orderId = req.params.orderId;

        // 如果不是管理员，验证订单是否属于当前用户
        if (!isAdmin) {
            const orderDal = require('../repositories/order.repository');
            const order = await orderDal.getOrderById(orderId);
            if (!order) {
                return responseHelper.error(res, "订单不存在", 404);
            }
            if (order.userId !== userId) {
                return responseHelper.error(res, "无权查看此订单的评价", 403);
            }
        }

        const result = await commentDal.getOrderComments(orderId);
        responseHelper.success(res, result, "获取订单评论成功");
    } catch (error) {
        console.error('[Comment] Get order comments error:', error);
        responseHelper.error(res, "获取订单评论失败: " + error.message);
    }
});

// 获取商品的评论统计
router.get('/product/:productId/stats', authenticateToken, requirePermission('comment:view'), async function (req, res, next) {
    try {
        const productId = req.params.productId;
        const result = await commentDal.getProductCommentStats(productId);
        responseHelper.success(res, result, "获取商品评论统计成功");
    } catch (error) {
        console.error('[Comment] Get product comment stats error:', error);
        responseHelper.error(res, "获取商品评论统计失败: " + error.message);
    }
});

// 获取评论详情
router.get('/:id', authenticateToken, requirePermission('comment:view'), async function (req, res, next) {
    try {
        const id = req.params.id;
        const result = await commentDal.getCommentById(id);
        if (result) {
            responseHelper.success(res, result, "获取评论详情成功");
        } else {
            responseHelper.error(res, "评论不存在");
        }
    } catch (error) {
        console.error('[Comment] Get comment detail error:', error);
        responseHelper.error(res, "获取评论详情失败: " + error.message);
    }
});

// 用户提交评论（需要登录）
router.post('/', authenticateToken, async function (req, res, next) {
    try {
        const userId = req.user.id;
        const { orderId, orderItemId, productId, rating, content, images } = req.body;

        // 验证必填参数
        if (!orderId || !orderItemId || !productId || !rating || !content) {
            return responseHelper.error(res, "缺少必填参数");
        }

        // 验证评分范围
        if (rating < 1 || rating > 5) {
            return responseHelper.error(res, "评分必须是1-5星");
        }

        // 验证评论内容长度
        if (content.length > 500) {
            return responseHelper.error(res, "评论内容不能超过500字");
        }

        // 验证图片数量（最多5张）
        if (images && images.length > 5) {
            return responseHelper.error(res, "评论图片最多上传5张");
        }

        // 验证订单是否属于该用户，且状态为已完成
        const orderDal = require('../repositories/order.repository');
        const orderDetail = await orderDal.getOrderById(orderId);
        if (!orderDetail) {
            return responseHelper.error(res, "订单不存在", 404);
        }
        if (orderDetail.userId !== userId) {
            return responseHelper.error(res, "无权评价此订单", 403);
        }
        if (orderDetail.status !== 'completed') {
            return responseHelper.error(res, "只能评价已完成的订单");
        }

        // 检查是否已经评价过该订单项
        const existingComments = await commentDal.getOrderComments(orderId);
        const alreadyReviewed = existingComments.some(c => c.orderItemId === orderItemId);
        if (alreadyReviewed) {
            return responseHelper.error(res, "该商品已评价");
        }

        // 创建评论
        const commentData = {
            orderId: parseInt(orderId),
            orderItemId: parseInt(orderItemId),
            productId: parseInt(productId),
            userId: userId,
            rating: parseInt(rating),
            content: content,
            images: images || [],
            status: 'approved'
        };

        const result = await commentDal.createComment(commentData);
        responseHelper.success(res, result, "评论提交成功");
    } catch (error) {
        console.error('[Comment] Create comment error:', error);
        responseHelper.error(res, "评论提交失败: " + error.message);
    }
});

// 更新评论状态
router.put('/:id/status', authenticateToken, requirePermission('comment:update'), async function (req, res, next) {
    try {
        const id = req.params.id;
        const { status } = req.body;

        if (!status) {
            return responseHelper.error(res, "状态不能为空");
        }

        const result = await commentDal.updateCommentStatus(id, status);
        responseHelper.success(res, result, "更新评论状态成功");
    } catch (error) {
        console.error('[Comment] Update comment status error:', error);
        responseHelper.error(res, "更新评论状态失败: " + error.message);
    }
});

// 删除评论
router.delete('/:id', authenticateToken, requirePermission('comment:delete'), async function (req, res, next) {
    try {
        const id = req.params.id;
        const result = await commentDal.deleteComment(id);
        responseHelper.success(res, result, "删除评论成功");
    } catch (error) {
        console.error('[Comment] Delete comment error:', error);
        responseHelper.error(res, "删除评论失败: " + error.message);
    }
});

module.exports = router;
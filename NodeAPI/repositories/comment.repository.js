const { comment, product, user, image } = require('../models');
const { Op } = require('sequelize');

const STATUS_MAP = {
    'pending': '待审核',
    'approved': '已通过',
    'rejected': '已拒绝'
};

function commentdal() {
    const formatComment = async (commentInstance) => {
        if (!commentInstance) return null;
        const commentData = commentInstance.toJSON ? commentInstance.toJSON() : commentInstance;

        return {
            id: commentData.id,
            orderId: commentData.orderId,
            orderItemId: commentData.orderItemId,
            productId: commentData.productId,
            userId: commentData.userId,
            rating: commentData.rating,
            content: commentData.content,
            images: commentData.images,
            status: commentData.status,
            statusText: getStatusText(commentData.status),
            createdAt: commentData.createdAt,
            updatedAt: commentData.updatedAt,
            user: commentData.user ? {
                id: commentData.user.id,
                userName: commentData.user.username
            } : null,
            product: commentData.product ? {
                id: commentData.product.id,
                name: commentData.product.name,
                image: commentData.product.images && commentData.product.images.length > 0
                    ? commentData.product.images[0].url
                    : ''
            } : null
        };
    };

    const getStatusText = (status) => {
        return STATUS_MAP[status] || status;
    };

    this.getCommentList = async function (params = {}) {
        try {
            const { page = 1, pageSize = 10, status, productId, userId, orderId } = params;

            const pageNum = parseInt(page, 10) || 1;
            const sizeNum = parseInt(pageSize, 10) || 10;

            const where = {};

            if (status) {
                where.status = status;
            }

            if (productId) {
                where.productId = productId;
            }

            if (userId) {
                where.userId = userId;
            }

            if (orderId) {
                where.orderId = orderId;
            }

            const offset = (pageNum - 1) * sizeNum;
            const { count, rows } = await comment.findAndCountAll({
                where,
                include: [
                    {
                        model: user,
                        as: 'user',
                        attributes: ['id', 'username']
                    },
                    {
                        model: product,
                        as: 'product',
                        include: [{
                            model: image,
                            as: 'images',
                            attributes: ['url'],
                            limit: 1
                        }]
                    }
                ],
                offset,
                limit: sizeNum,
                order: [['created_at', 'DESC']]
            });

            const formattedComments = await Promise.all(rows.map(formatComment));

            return {
                list: formattedComments,
                total: count,
                page: pageNum,
                pageSize: sizeNum
            };
        } catch (error) {
            console.error('[CommentDAL] Get comment list error:', error);
            throw error;
        }
    };

    this.getCommentById = async function (id) {
        try {
            const commentInstance = await comment.findOne({
                where: { id },
                include: [
                    {
                        model: user,
                        as: 'user',
                        attributes: ['id', 'username']
                    },
                    {
                        model: product,
                        as: 'product',
                        include: [{
                            model: image,
                            as: 'images',
                            attributes: ['url'],
                            limit: 1
                        }]
                    }
                ]
            });
            return await formatComment(commentInstance);
        } catch (error) {
            console.error('[CommentDAL] Get comment by ID error:', error);
            throw error;
        }
    };

    this.createComment = async function (commentData) {
        try {
            const newComment = await comment.create(commentData);
            return await this.getCommentById(newComment.id);
        } catch (error) {
            console.error('[CommentDAL] Create comment error:', error);
            throw error;
        }
    };

    this.updateCommentStatus = async function (id, status) {
        try {
            await comment.update({ status }, { where: { id } });
            return await this.getCommentById(id);
        } catch (error) {
            console.error('[CommentDAL] Update comment status error:', error);
            throw error;
        }
    };

    this.deleteComment = async function (id) {
        try {
            await comment.destroy({ where: { id } });
            return { success: true, message: '删除成功' };
        } catch (error) {
            console.error('[CommentDAL] Delete comment error:', error);
            throw error;
        }
    };

    this.getOrderComments = async function (orderId) {
        try {
            const comments = await comment.findAll({
                where: { orderId },
                include: [
                    {
                        model: product,
                        as: 'product',
                        include: [{
                            model: image,
                            as: 'images',
                            attributes: ['url'],
                            limit: 1
                        }]
                    }
                ],
                order: [['created_at', 'DESC']]
            });
            return await Promise.all(comments.map(formatComment));
        } catch (error) {
            console.error('[CommentDAL] Get order comments error:', error);
            throw error;
        }
    };

    this.getProductCommentStats = async function (productId) {
        try {
            const comments = await comment.findAll({
                where: { productId, status: 'approved' },
                attributes: ['rating']
            });

            if (comments.length === 0) {
                return {
                    total: 0,
                    average: 0,
                    ratingCounts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
                };
            }

            const total = comments.length;
            const sum = comments.reduce((acc, comment) => acc + comment.rating, 0);
            const average = (sum / total).toFixed(1);

            const ratingCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

            comments.forEach(comment => {
                ratingCounts[comment.rating]++;
            });

            return { total, average, ratingCounts };
        } catch (error) {
            console.error('[CommentDAL] Get product comment stats error:', error);
            throw error;
        }
    };

    this.getProductComments = async function (productId, params = {}) {
        try {
            const { page = 1, pageSize = 10 } = params;
            const pageNum = parseInt(page, 10) || 1;
            const sizeNum = parseInt(pageSize, 10) || 10;

            const { count, rows } = await comment.findAndCountAll({
                where: { productId, status: 'approved' },
                include: [
                    {
                        model: user,
                        as: 'user',
                        attributes: ['id', 'username']
                    },
                    {
                        model: product,
                        as: 'product',
                        include: [{
                            model: image,
                            as: 'images',
                            attributes: ['url'],
                            limit: 1
                        }]
                    }
                ],
                offset: (pageNum - 1) * sizeNum,
                limit: sizeNum,
                order: [['created_at', 'DESC']]
            });

            const formattedComments = await Promise.all(rows.map(formatComment));

            return {
                list: formattedComments,
                total: count,
                page: pageNum,
                pageSize: sizeNum
            };
        } catch (error) {
            console.error('[CommentDAL] Get product comments error:', error);
            throw error;
        }
    };

    this.getCommentStats = async function () {
        try {
            const total = await comment.count();
            const pending = await comment.count({ where: { status: 'pending' } });
            const approved = await comment.count({ where: { status: 'approved' } });
            const rejected = await comment.count({ where: { status: 'rejected' } });

            return { total, pending, approved, rejected };
        } catch (error) {
            console.error('[CommentDAL] Get comment stats error:', error);
            throw error;
        }
    };
}

module.exports = new commentdal();
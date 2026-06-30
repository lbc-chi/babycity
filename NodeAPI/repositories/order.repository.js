const { order, orderItem, product, image, OrderLog } = require('../models');
const { Op } = require('sequelize');
const { statusMap } = require('../utils/constants');

function orderdal() {
    // 统一格式化订单数据
    const formatOrder = async (orderInstance) => {
        if (!orderInstance) return null;
        const orderData = orderInstance.toJSON ? orderInstance.toJSON() : orderInstance;
        const statusInfo = statusMap[orderData.status] || { text: orderData.status, color: 'default' };

        // 如果 orderItems 存在（通过 include 查询得到），则使用它
        let items = [];
        if (orderData.orderItems && Array.isArray(orderData.orderItems)) {
            items = await Promise.all(orderData.orderItems.map(async (item) => {
                // ✅ 始终从商品表获取最新的商品图片，而不是使用订单中的旧图片
                let productImage = '';
                try {
                    const productData = await product.findOne({
                        where: { id: item.productId },
                        include: [{ model: image, as: 'images', attributes: ['url', 'sort_order'] }]
                    });
                    if (productData && productData.images && productData.images.length > 0) {
                        // 按sort_order排序，取第一张图片
                        const sortedImages = productData.images.sort((a, b) => a.sort_order - b.sort_order);
                        productImage = sortedImages[0].url;
                    }
                } catch (error) {
                    console.error(`[Order DAL] 获取商品${item.productId}图片失败:`, error);
                }
                return {
                    orderItemId: item.id,
                    id: item.productId,
                    productId: item.productId,
                    name: item.productName,
                    price: parseFloat(item.price),
                    quantity: item.quantity,
                    image: productImage
                };
            }));
        }

        return {
            id: orderData.id,
            orderNo: orderData.orderNo,
            userId: orderData.userId,
            userName: orderData.userName,
            userPhone: orderData.userPhone,
            totalAmount: parseFloat(orderData.totalAmount),
            status: orderData.status,
            statusText: statusInfo.text,
            statusColor: statusInfo.color,
            paymentMethod: orderData.paymentMethod,
            shippingAddress: orderData.shippingAddress,
            items: items,
            goodsList: items,
            totalQuantity: items.reduce((sum, item) => sum + (item.quantity || 0), 0),  // 计算总件数
            trackingNo: orderData.trackingNo,
            carrier: orderData.carrier,
            createdAt: orderData.createdAt,
            updatedAt: orderData.updatedAt
        };
    };

    // 获取订单列表，支持分页、筛选、搜索
    this.getOrdersWithFilters = async function (filters = {}) {
        const {
            currentPage = 1,
            pageSize = 10,
            status,
            keyword,
            startDate,
            endDate,
            sortBy = 'created_at',
            sortOrder = 'DESC',
            userId
        } = filters;

        const where = {};
        // 如果传入了userId，则只返回该用户的订单
        if (userId) where.userId = userId;

        // 支持多状态查询（statuses参数，逗号分隔）
        // 优先使用statuses参数，如果没有则使用status参数
        if (filters.statuses) {
            const statusArray = filters.statuses.split(',').map(s => s.trim()).filter(s => s);
            if (statusArray.length > 0) {
                where.status = { [Op.in]: statusArray };
                console.log('[DAL] 使用多状态过滤:', statusArray);
            }
        } else if (status && status !== 'all') {
            where.status = status;
        }

        if (keyword) {
            where[Op.or] = [
                { orderNo: { [Op.like]: `%${keyword}%` } },
                { userName: { [Op.like]: `%${keyword}%` } },
                { userPhone: { [Op.like]: `%${keyword}%` } }
            ];
        }

        if (startDate || endDate) {
            where.created_at = {};
            if (startDate) where.created_at[Op.gte] = new Date(startDate);
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                where.created_at[Op.lte] = end;
            }
        }

        console.log('[DAL] 构建的 SQL WHERE 条件:', JSON.stringify(where, null, 2));
        if (where.status) {
            if (Array.isArray(where.status[Op.in])) {
                console.log('[DAL] 状态过滤条件: IN (', where.status[Op.in].join(', '), ')');
            } else {
                console.log('[DAL] 状态过滤条件: =', `"${where.status}"`);
            }
        } else {
            console.log('[DAL] 状态过滤条件: 无（将返回所有状态）');
        }

        const page = parseInt(currentPage);
        const limit = parseInt(pageSize);
        const offset = (page - 1) * limit;
        
        const orderFieldMap = {
        'id': 'id',
        'orderNo': 'order_no',
        'userName': 'user_name',
        'totalAmount': 'total_amount',
        'status': 'status',
        'created_at': 'created_at',
        'updated_at': 'updated_at'
    };

        const orderField = orderFieldMap[sortBy] || 'created_at';
        const orderDirection = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
        
        const { count, rows } = await order.findAndCountAll({
            where, 
            offset, 
            limit,
            order: [[orderField, orderDirection]],
            include: [{ model: orderItem, as: 'orderItems' }],
            distinct: true // 解决 include 导致 count 不准确的问题
        });
        
        const formattedOrders = await Promise.all(rows.map(formatOrder));
        return {
            list: formattedOrders,
            pagination: {
                total: count,
                page: page,
                limit: limit,
                pages: limit > 0 ? Math.ceil(count / limit) : 0
            }
        };
    };
    
    // 根据ID获取订单详情
    this.getOrderById = async function (id) {
        try {
            const orderInstance = await order.findOne({ 
                where: { id },
                include: [{ model: orderItem, as: 'orderItems' }]
            });
            return await formatOrder(orderInstance);
        } catch (error) {
            console.error(`Error fetching order by ID ${id}:`, error);
            return null;
        }
    };

    // 更新订单信息
    this.updateOrder = async function (id, data) {
        try {
            const result = await order.update(data, { where: { id } });
            return result;
        } catch (error) {
            console.error(`Error updating order ${id}:`, error);
            return null;
        }
    };
    
    // 记录订单操作日志（支持事务）
    this.logOrderAction = async function (orderId, orderNo, action, oldStatus, newStatus, operatorId, operatorType, remark, transaction = null) {
        try {
            const options = {};
            if (transaction) {
                options.transaction = transaction;
            }
            await OrderLog.create({ 
                orderId, 
                orderNo, 
                action, 
                oldStatus, 
                newStatus, 
                operatorId: operatorId || null, 
                operatorType: operatorType || 'system', 
                remark: remark || '' 
            }, options);
        } catch (e) {
            console.error('[OrderLog] 记录操作日志失败:', e.message);
        }
    };

    // 更新订单状态
    this.updateOrderStatus = async function (id, status, trackingNo, carrier, operatorId, operatorType) {
        try {
            const orderInstance = await order.findOne({ where: { id } });
            if (!orderInstance) return { success: false, message: "未找到订单" };
            
            const currentStatus = orderInstance.status;
            const validTransitions = {
                'pending_payment': ['cancelled', 'payment_confirmed'],
                'payment_confirmed': ['cancelled', 'pending_shipment', 'shipped'],
                'pending_shipment': ['shipped', 'cancelled'],
                'shipped': ['delivered', 'refunding'],
                'delivered': ['completed', 'refunding'],
                'completed': ['refunding'],
                'cancelled': [],
                'refunding': ['refunded'],
                'refunded': []
            };
            
            if (!validTransitions[currentStatus]?.includes(status)) {
                return { success: false, message: `无法从${currentStatus}转换为${status}` };
            }
            
            const updateData = { status };
            if (status === 'shipped' && trackingNo) {
                updateData.trackingNo = trackingNo;
                updateData.carrier = carrier || '顺丰速运';
            }
            
            await order.update(updateData, { where: { id } });
            await this.logOrderAction(id, orderInstance.orderNo, 'status_change', currentStatus, status, operatorId, operatorType || 'admin');
            const updatedOrder = await this.getOrderById(id);
            return { success: true, message: "更新成功", data: updatedOrder };
        } catch (error) {
            console.error(`Error updating order status for ID ${id}:`, error);
            return { success: false, message: "系统错误" };
        }
    };
    
    // 发货操作
    this.shipOrder = async function (id, trackingNo, carrier = '顺丰速运') {
        return this.updateOrderStatus(id, 'shipped', trackingNo, carrier);
    };

    // 确认收货（App端用户确认：shipped → delivered，然后管理员完成订单）
    this.confirmReceipt = async function (id, userId) {
        try {
            console.log(`[OrderDAL:confirmReceipt] 🔍 开始处理订单${id}的确认收货请求, 用户ID: ${userId}`);
            
            const orderInstance = await order.findOne({ where: { id } });
            if (!orderInstance) {
                console.log(`[OrderDAL:confirmReceipt] ❌ 订单不存在`);
                return { success: false, message: "未找到订单" };
            }

            const currentStatus = orderInstance.status;
            console.log(`[OrderDAL:confirmReceipt] 📦 当前状态: ${currentStatus}, 期望状态: shipped`);

            if (currentStatus !== 'shipped') {
                console.log(`[OrderDAL:confirmReceipt] ❌ 状态不匹配! 无法从 '${currentStatus}' 确认收货 (只允许 shipped)`);
                return { success: false, message: "当前订单状态不允许确认收货" };
            }

            // 修改为两步模式：先变为delivered（已收货），等待管理员完成
            console.log(`[OrderDAL:confirmReceipt] 🔄 准备更新状态: shipped → delivered`);
            
            await order.update({ status: 'delivered' }, { where: { id } });
            console.log(`[OrderDAL:confirmReceipt] ✅ 数据库UPDATE执行成功! status 已设为 'delivered'`);
            
            await this.logOrderAction(id, orderInstance.orderNo, 'confirm_receipt', 'shipped', 'delivered', userId, 'user', '买家确认收货，等待管理员完成订单');
            console.log(`[OrderDAL:confirmReceipt] 📝 操作日志已记录`);

            // 验证更新是否生效
            const verifyOrder = await order.findOne({ where: { id }, attributes: ['id', 'status'] });
            console.log(`[OrderDAL:confirmReceipt] ✅ 验证查询结果:`, {
                id: verifyOrder?.id,
                status: verifyOrder?.status,
                isDelivered: verifyOrder?.status === 'delivered'
            });

            const updatedOrder = await this.getOrderById(id);
            console.log(`[OrderDAL:confirmReceipt] ✅✅✅ confirmReceipt 执行完成! 返回数据状态: ${updatedOrder?.status} ✅✅✅\n`);
            
            return { success: true, message: "确认收货成功", data: updatedOrder };
        } catch (error) {
            console.error(`[OrderDAL:confirmReceipt] 💥 异常捕获:`, error.message);
            console.error(error.stack);
            return { success: false, message: "系统错误" };
        }
    };

    // 新增订单（包含订单项和库存扣减）
    this.createOrder = async function (orderData, items) {
        const t = await order.sequelize.transaction();
        try {
            // 1. 扣减库存
            const productDal = require('./product.repository');
            const stockItems = items.map(item => ({
                productId: item.id,
                quantity: item.quantity
            }));
            
            const stockResult = await productDal.deductStock(stockItems);
            if (!stockResult.success) {
                throw new Error(stockResult.message);
            }
            
            // 2. 创建订单主表（设置30分钟未支付自动过期）
            const orderDataWithExpire = {
                ...orderData,
                expire_at: new Date(Date.now() + 30 * 60 * 1000)
            };
            const newOrder = await order.create(orderDataWithExpire, { transaction: t });
            
            // 3. 创建订单项
            if (items && Array.isArray(items)) {
                const orderItemsData = items.map(item => ({
                    orderId: newOrder.id,
                    productId: item.id,
                    productName: item.name,
                    productImage: item.image,
                    price: item.price,
                    quantity: item.quantity
                }));
                await orderItem.bulkCreate(orderItemsData, { transaction: t });
            }
            
            await t.commit();
            return await this.getOrderById(newOrder.id);
        } catch (error) {
            await t.rollback();
            // 如果是库存不足，需要回滚库存
            if (items && Array.isArray(items)) {
                try {
                    const productDal = require('./product.repository');
                    const stockItems = items.map(item => ({
                        productId: item.id,
                        quantity: item.quantity
                    }));
                    await productDal.rollbackStock(stockItems);
                } catch (rollbackError) {
                    console.error('库存回滚失败:', rollbackError);
                }
            }
            throw error;
        }
    };

    // 批量取消订单
    this.batchCancelOrders = async function (orderIds) {
        const t = await order.sequelize.transaction();
        try {
            for (const orderId of orderIds) {
                const orderInstance = await order.findOne({
                    where: { id: orderId },
                    include: [{ model: orderItem, as: 'orderItems' }],
                    transaction: t
                });
                
                if (!orderInstance) {
                    continue;
                }
                
                // 待付款、已确认、待发货的订单可以取消
                if (['pending_payment', 'payment_confirmed', 'pending_shipment'].includes(orderInstance.status)) {
                    // 回滚库存
                    if (orderInstance.orderItems && orderInstance.orderItems.length > 0) {
                        const productDal = require('./product.repository');
                        const stockItems = orderInstance.orderItems.map(item => ({
                            productId: item.productId,
                            quantity: item.quantity
                        }));
                        await productDal.rollbackStock(stockItems);
                    }
                    
                    // 更新订单状态
                    await order.update(
                        { status: 'cancelled' },
                        { where: { id: orderId }, transaction: t }
                    );
                }
            }
            
            await t.commit();
            return { success: true, message: '批量取消成功' };
        } catch (error) {
            await t.rollback();
            return { success: false, message: error.message };
        }
    };

    // 删除订单（仅允许删除已取消或已完成的订单）
    this.deleteOrder = async function (orderId, userId) {
        try {
            const orderInstance = await order.findOne({
                where: { id: orderId, userId: userId },
                include: [{ model: orderItem, as: 'orderItems' }]
            });

            if (!orderInstance) {
                return { success: false, message: '订单不存在' };
            }

            // 只允许删除已取消或已完成的订单
            if (!['cancelled', 'completed'].includes(orderInstance.status)) {
                return { success: false, message: '只能删除已取消或已完成的订单' };
            }

            const transaction = await order.sequelize.transaction();
            try {
                // 先删除订单项
                await orderItem.destroy({
                    where: { orderId: orderId },
                    transaction
                });

                // 再删除订单
                await orderInstance.destroy({ transaction });
                await transaction.commit();

                return { success: true, message: '订单已删除' };
            } catch (error) {
                await transaction.rollback();
                return { success: false, message: error.message };
            }
        } catch (error) {
            console.error('删除订单失败:', error);
            return { success: false, message: '删除失败' };
        }
    };
}

module.exports = new orderdal();

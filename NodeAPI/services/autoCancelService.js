const { Op } = require('sequelize');
let intervalId = null;

async function scanExpiredOrders() {
    try {
        const { order, orderItem, OrderLog } = require('../models');
        const orderDal = require('../repositories/order.repository');

        const now = new Date();
        const expiredOrders = await order.findAll({
            where: {
                status: 'pending_payment',
                expire_at: { [Op.lte]: now, [Op.ne]: null }
            },
            include: [{ model: orderItem, as: 'orderItems' }]
        });

        if (expiredOrders.length === 0) return;

        const orderIds = expiredOrders.map(o => o.id);
        const orderNos = expiredOrders.map(o => o.orderNo);
        console.log(`[AutoCancel] 扫描到 ${expiredOrders.length} 个过期未支付订单: ${orderNos.join(', ')}`);

        const result = await orderDal.batchCancelOrders(orderIds);
        if (result.success) {
            for (const o of expiredOrders) {
                try {
                    await OrderLog.create({
                        orderId: o.id,
                        orderNo: o.orderNo,
                        action: 'status_change',
                        oldStatus: 'pending_payment',
                        newStatus: 'cancelled',
                        operatorType: 'system',
                        remark: '支付超时，系统自动取消'
                    });
                } catch (logErr) {
                    console.error(`[AutoCancel] 日志记录失败(订单${o.id}):`, logErr.message);
                }
            }
            console.log(`[AutoCancel] 成功自动取消 ${orderIds.length} 个订单，库存已恢复`);
        } else {
            console.error(`[AutoCancel] 批量取消失败: ${result.message}`);
        }
    } catch (error) {
        console.error('[AutoCancel] 定时扫描任务异常:', error.message);
    }
}

function startAutoCancelTask(intervalMs) {
    if (intervalId) return;
    const ms = intervalMs || 60000;
    console.log(`[AutoCancel] 启动过期订单扫描任务，间隔 ${ms / 1000}s`);
    setTimeout(() => {
        scanExpiredOrders();
        intervalId = setInterval(scanExpiredOrders, ms);
    }, 30000);
}

function stopAutoCancelTask() {
    if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
        console.log('[AutoCancel] 扫描任务已停止');
    }
}

module.exports = { startAutoCancelTask, stopAutoCancelTask, scanExpiredOrders };
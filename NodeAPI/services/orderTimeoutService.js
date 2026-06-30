const { order, orderItem, OrderLog } = require('../models');
const cmsDal = require('../repositories/cms.repository');
const CacheUtil = require('../utils/cacheUtil');
const { Op } = require('sequelize');

const configCache = CacheUtil.create(10 * 60 * 1000);

const DEFAULT_CONFIG = {
    autoConfirmDays: 7,
    refundDays: 7
};

async function loadTimeoutConfig() {
    console.log('[OrderService] 从数据库加载订单配置...');

    const result = await cmsDal.getSystemConfigs('order', false);

    if (!result.success || !result.data) {
        console.log('[OrderService] 使用默认配置');
        return DEFAULT_CONFIG;
    }

    const config = {
        autoConfirmDays: result.data['order.auto_confirm_days'] || 7,
        refundDays: result.data['order.refund_days'] || 7
    };

    console.log('[OrderService] 配置加载成功:', config);
    return config;
}

async function getConfig() {
    return configCache.get(loadTimeoutConfig, DEFAULT_CONFIG);
}

const handleAutoConfirm = async (config) => {
    try {
        const confirmTime = new Date();
        confirmTime.setDate(confirmTime.getDate() - (config ? config.autoConfirmDays : 7));

        const shippedOrders = await order.findAll({
            where: {
                status: 'shipped',
                updated_at: { [Op.lt]: confirmTime }
            }
        });

        if (shippedOrders.length === 0) {
            console.log('[AutoConfirm] 无需自动确认的订单');
            return;
        }

        console.log(`[AutoConfirm] 找到 ${shippedOrders.length} 个待自动确认订单`);

        for (const orderInstance of shippedOrders) {
            try {
                await order.update({ status: 'delivered' }, { where: { id: orderInstance.id } });
                await OrderLog.create({
                    orderId: orderInstance.id,
                    orderNo: orderInstance.orderNo,
                    action: 'status_change',
                    oldStatus: 'shipped',
                    newStatus: 'delivered',
                    operatorType: 'system',
                    remark: '系统自动确认收货'
                });

                await order.update({ status: 'completed' }, { where: { id: orderInstance.id } });
                await OrderLog.create({
                    orderId: orderInstance.id,
                    orderNo: orderInstance.orderNo,
                    action: 'status_change',
                    oldStatus: 'delivered',
                    newStatus: 'completed',
                    operatorType: 'system',
                    remark: '订单自动完成'
                });

                console.log(`[AutoConfirm] 订单 ${orderInstance.orderNo} 自动确认完成`);
            } catch (error) {
                console.error(`[AutoConfirm] 处理订单 ${orderInstance.orderNo} 时出错:`, error.message);
            }
        }
    } catch (error) {
        console.error('[AutoConfirm] 自动确认处理出错:', error.message);
    }
};

const runAutoConfirmTask = async () => {
    try {
        console.log('[AutoConfirm] 开始自动确认任务...');
        const config = await getConfig();
        await handleAutoConfirm(config);
        console.log('[AutoConfirm] 自动确认任务完成');
    } catch (error) {
        console.error('[AutoConfirm] 自动确认任务出错:', error);
    }
};

const getUserMemberLevel = async (user) => {
    try {
        const result = await cmsDal.getMemberLevels(user.points || 0);
        if (!result.success || !result.data) {
            return { levelId: 0, levelName: '普通会员', discountRate: 100 };
        }

        return {
            levelId: result.data.currentLevel?.levelId || 0,
            levelName: result.data.currentLevel?.levelName || '普通会员',
            discountRate: result.data.currentLevel?.discountRate || 100,
            nextLevel: result.data.nextLevel?.levelName || null,
            pointsToNext: result.data.pointsToNext || 0
        };
    } catch (error) {
        console.error('[Member] 获取会员等级失败:', error);
        return { levelId: 0, levelName: '普通会员', discountRate: 100 };
    }
};

const applyMemberDiscount = async (user, originalPrice) => {
    try {
        const memberInfo = await getUserMemberLevel(user);
        if (memberInfo.discountRate >= 100) {
            return { originalPrice, finalPrice: originalPrice, discount: 0, memberInfo };
        }

        const discount = originalPrice * (100 - memberInfo.discountRate) / 100;
        return {
            originalPrice,
            finalPrice: Number((originalPrice - discount).toFixed(2)),
            discount: Number(discount.toFixed(2)),
            memberInfo
        };
    } catch (error) {
        console.error('[Discount] 应用会员折扣失败:', error);
        return { originalPrice, finalPrice: originalPrice, discount: 0, memberInfo: { levelId: 0, levelName: '普通会员', discountRate: 100 } };
    }
};

const startOrderTimeoutTask = () => {
    runAutoConfirmTask();
    setInterval(runAutoConfirmTask, 60 * 60 * 1000);
    console.log('订单自动化服务已启动（自动确认收货，每60分钟）');
};

module.exports = {
    startOrderTimeoutTask,
    handleAutoConfirm,
    loadTimeoutConfig: getConfig,
    getUserMemberLevel,
    applyMemberDiscount
};
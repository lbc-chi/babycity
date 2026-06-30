const db = require('../models');
const { OrderStatusConfig } = db;
const CacheUtil = require('./cacheUtil');

const DEFAULT_STATUS_MAP = {
  'pending_payment': { text: '待付款', color: 'warning' },
  'payment_confirmed': { text: '已付款', color: 'primary' },
  'pending_shipment': { text: '待发货', color: 'primary' },
  'shipped': { text: '已发货', color: 'info' },
  'delivered': { text: '已收货', color: 'success' },
  'completed': { text: '已完成', color: 'success' },
  'cancelled': { text: '已取消', color: 'danger' },
  'refunding': { text: '退款中', color: 'warning' },
  'refunded': { text: '已退款', color: 'danger' }
};

const DEFAULT_STATUS_FLOW = [
  'pending_payment', 'payment_confirmed', 'pending_shipment',
  'shipped', 'delivered', 'completed'
];

const statusCache = CacheUtil.create(5 * 60 * 1000);

async function loadOrderStatusFromDB() {
    console.log('[Constants] 从数据库加载订单状态配置...');
    
    const statuses = await OrderStatusConfig.findAll({
        where: { isActive: true },
        order: [['sortOrder', 'ASC'], ['id', 'ASC']],
        attributes: { exclude: ['createdAt', 'updatedAt'] }
    });

    if (!statuses || statuses.length === 0) {
        console.log('[Constants] 数据库无配置，使用默认值');
        return { statusMap: DEFAULT_STATUS_MAP, statusFlow: DEFAULT_STATUS_FLOW };
    }

    const statusMap = {};
    const statusFlow = [];
    const tabStatusMap = {};

    statuses.forEach(s => {
        statusMap[s.statusCode] = {
            text: s.displayName,
            color: s.colorValue || s.colorType,
            icon: s.icon,
            description: s.description,
            buttonText: s.buttonText,
            buttonStyle: s.buttonStyle,
            allowCancel: s.allowCancel,
            nextStatuses: s.nextStatuses ? s.nextStatuses.split(',') : [],
            timeoutMinutes: s.timeoutMinutes,
            isVisibleInTab: s.isVisibleInTab,
            isVisibleInList: s.isVisibleInList
        };
        statusFlow.push(s.statusCode);

        if (s.tabName && s.isVisibleInTab) {
            (tabStatusMap[s.tabName] = tabStatusMap[s.tabName] || []).push(s.statusCode);
        }
    });

    console.log(`[Constants] 成功加载 ${statuses.length} 个状态配置`);
    return { statusMap, statusFlow, tabStatusMap };
}

async function getStatusConfig() {
    return statusCache.get(loadOrderStatusFromDB, {
        statusMap: DEFAULT_STATUS_MAP,
        statusFlow: DEFAULT_STATUS_FLOW
    });
}

function clearCache() {
    statusCache.clear();
}

module.exports = {
    DEFAULT_STATUS_MAP,
    DEFAULT_STATUS_FLOW,
    loadOrderStatusFromDB,
    getStatusConfig,
    clearCache,
    // 向后兼容：同步导出默认状态映射（供orderdal.js等使用）
    statusMap: DEFAULT_STATUS_MAP
};

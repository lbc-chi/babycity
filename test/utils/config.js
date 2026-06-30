const BASE_URL = 'http://10.192.178.196:3000';
const CONFIG_CACHE_DURATION = 5 * 60 * 1000;

const DEFAULTS = {
  orderStatus: {
    'pending_payment': { text: '待付款', color: 'warning' },
    'payment_confirmed': { text: '已付款', color: 'primary' },
    'pending_shipment': { text: '待发货', color: 'primary' },
    'shipped': { text: '已发货', color: 'info' },
    'delivered': { text: '已收货', color: 'success' },
    'completed': { text: '已完成', color: 'success' },
    'cancelled': { text: '已取消', color: 'danger' },
    'refunding': { text: '退款中', color: 'warning' },
    'refunded': { text: '已退款', color: 'danger' }
  },
  orderTabs: [
    { key: '', name: '全部' },
    { key: 'pending_payment', name: '待付款' },
    { key: 'pending_shipment', name: '待发货' },
    { key: 'shipped', name: '待收货' },
    { key: 'completed', name: '已完成' }
  ]
};

let state = {
  config: null,
  version: 0,
  lastFetch: 0
};

const configManager = {
  async init() {
    try {
      const res = await uni.request({ url: `${BASE_URL}/cms/config/bootstrap`, method: 'GET' });
      
      if (res.statusCode === 200 && res.data?.success) {
        state.config = res.data.data;
        state.version = state.config.version || Date.now();
        state.lastFetch = Date.now();
        
        this.saveLocal();
        console.log('[Config] ✅ 加载成功 v' + state.version);
        return true;
      }
      
      this.loadLocal();
      return false;
    } catch (error) {
      console.error('[Config] ❌ 加载失败:', error);
      this.loadLocal();
      return false;
    }
  },

  saveLocal() {
    try {
      uni.setStorageSync('bc_config', state);
    } catch (e) {}
  },

  loadLocal() {
    try {
      const cached = uni.getStorageSync('bc_config');
      if (cached) {
        state = cached;
        console.log('[Config] 使用缓存');
      }
    } catch (e) {}
  },

  async refreshIfNeeded() {
    if (!state.lastFetch || Date.now() - state.lastFetch > CONFIG_CACHE_DURATION) {
      return this.init();
    }
    return true;
  },

  get(path, defaultValue = null) {
    if (!state.config) {
      return defaultValue;
    }
    return path.split('.').reduce((obj, key) => obj?.[key], state.config) ?? defaultValue;
  },

  getSystemConfig(key, fallback = null) {
    return this.get(`system.${key}`, fallback);
  },

  getOrderStatus(code) {
    const defaultStatus = DEFAULTS.orderStatus[code] || { text: code, color: 'default' };
    if (!state.config?.order?.statuses) {
      return defaultStatus;
    }
    return this.get(`order.statuses.${code}`) || defaultStatus;
  },

  getOrderTabs() {
    const tabs = this.get('order.tabs', DEFAULTS.orderTabs);
    if (!tabs || !Array.isArray(tabs)) {
      return DEFAULTS.orderTabs;
    }
    return tabs.map(tab => ({
      key: tab.key || tab.code || tab.status || '',
      name: tab.name || tab.displayName || ''
    }));
  },

  getMyMenus() {
    return this.get('myPage', { tools: [], services: [] });
  },

  getUiCopy(page, element, fallback = '') {
    return this.get(`ui.${page}.${element}`, fallback);
  },

  getAppName() {
    return this.getSystemConfig('app.name', 'BabyCity');
  },

  isMaintenanceMode() {
    return this.getSystemConfig('app.maintenance_mode', false) === true;
  },

  clearCache() {
    state = { config: null, version: 0, lastFetch: 0 };
    try { uni.removeStorageSync('bc_config'); } catch (e) {}
  },

  get version() { return state.version; },
  get raw() { return state.config; }
};

export default configManager;

const express = require('express');
const router = express.Router();
const cmsDal = require('../repositories/cms.repository');
const uiCopywritingDal = require('../repositories/ui-copywriting.repository');
const responseHelper = require('../utils/responseHelper');

// =============================================
// 客户端接口（无需登录或需要登录）
// =============================================

/**
 * @api {get} /cms/home 获取首页完整配置
 * @apiName GetHomeConfig
 * @apiGroup CMS
 * @apiDescription 一次性获取首页所有动态内容（轮播图、入口、公告、活动、推荐等）
 * 
 * @apiSuccess {Object} data 首页配置数据
 * @apiSuccess {Array} data.banners 轮播图列表
 * @apiSuccess {Array} data.quickEntries 快捷入口列表
 * @apiSuccess {Array} data.notices 公告列表
 * @apiSuccess {Object} data.flashSale 限时特惠数据
 * @apiSuccess {Array} data.hotProducts 热门商品
 * @apiSuccess {Array} data.newProducts 新品商品
 * @apiSuccess {Array} data.brands 品牌列表
 */
router.get('/home', async function(req, res, next) {
    try {
        console.log('[CMS API] 获取首页配置');
        const result = await cmsDal.getHomeConfig();
        
        if (result.success) {
            responseHelper.success(res, result.data, "获取首页配置成功");
        } else {
            responseHelper.error(res, result.message || "获取首页配置失败", 500);
        }
    } catch (error) {
        console.error('[CMS ERROR] 获取首页配置失败:', error);
        responseHelper.error(res, "服务器内部错误: " + error.message, 500);
    }
});

/**
 * @api {get} /cms/banners 获取轮播图列表
 * @apiName GetBanners
 * @apiGroup CMS
 * @apiParam {Number} position 位置：1-首页，2-分类页
 * @apiParam {Boolean} isActive 是否启用
 */
router.get('/banners', async function(req, res, next) {
    try {
        const result = await cmsDal.getBanners(req.query);
        responseHelper.paginate(
            res,
            result.list,
            result.total,
            result.page,
            result.limit,
            "获取轮播图成功"
        );
    } catch (error) {
        responseHelper.error(res, "获取轮播图失败: " + error.message);
    }
});

/**
 * @api {get} /cms/entries 获取快捷入口列表
 */
router.get('/entries', async function(req, res, next) {
    try {
        const isActive = req.query.isActive !== 'false';
        const entries = await cmsDal.getQuickEntries(isActive);
        responseHelper.success(res, entries, "获取快捷入口成功");
    } catch (error) {
        responseHelper.error(res, "获取快捷入口失败: " + error.message);
    }
});

/**
 * @api {get} /cms/quick-entries 获取快捷入口列表
 * @apiName GetQuickEntries
 * @apiGroup CMS
 */
router.get('/quick-entries', async function(req, res, next) {
    try {
        const result = await cmsDal.getQuickEntries();
        responseHelper.success(res, result, "获取快捷入口成功");
    } catch (error) {
        responseHelper.error(res, "获取快捷入口失败: " + error.message);
    }
});

/**
 * @api {get} /cms/notices 获取公告列表
 */
router.get('/notices', async function(req, res, next) {
    try {
        const result = await cmsDal.getNotices(req.query);
        responseHelper.paginate(
            res,
            result.list,
            result.total,
            result.page,
            result.limit,
            "获取公告列表成功"
        );
    } catch (error) {
        responseHelper.error(res, "获取公告列表失败: " + error.message);
    }
});

/**
 * @api {get} /cms/flash-sale 获取限时特惠活动
 */
router.get('/flash-sale', async function(req, res, next) {
    try {
        const result = await cmsDal.getFlashSales(req.query);
        responseHelper.paginate(
            res,
            result.list,
            result.total,
            result.page,
            result.limit,
            "获取限时特惠活动成功"
        );
    } catch (error) {
        responseHelper.error(res, "获取限时特惠活动失败: " + error.message);
    }
});

/**
 * @api {get} /cms/brands 获取品牌专区列表
 */
router.get('/brands', async function(req, res, next) {
    try {
        const isActive = req.query.isActive !== 'false';
        const brands = await cmsDal.getHomeBrands(isActive);
        responseHelper.success(res, brands, "获取品牌列表成功");
    } catch (error) {
        responseHelper.error(res, "获取品牌列表失败: " + error.message);
    }
});

/**
 * @api {get} /cms/recommend/:code 根据编码获取推荐商品
 * @apiParam {String} code 推荐位编码 (如 home_hot, home_new)
 * @apiParam {Number} limit 数量限制
 */
router.get('/recommend/:code', async function(req, res, next) {
    try {
        const { code } = req.params;
        const { limit } = req.query;
        const products = await cmsDal.getRecommendProducts(code, limit ? parseInt(limit) : null);
        responseHelper.success(res, products, `获取推荐商品(${code})成功`);
    } catch (error) {
        responseHelper.error(res, "获取推荐商品失败: " + error.message);
    }
});

/**
 * @api {post} /cms/banner/:id/click 记录轮播图点击
 */
router.post('/banner/:id/click', async function(req, res, next) {
    try {
        const id = parseInt(req.params.id);
        const result = await cmsDal.recordBannerClick(id);
        responseHelper.success(res, null, "点击记录成功");
    } catch (error) {
        responseHelper.error(res, "记录点击失败: " + error.message);
    }
});

// =============================================
// 管理后台接口（需要管理员权限）
// =============================================

const { authenticateToken } = require('../middlewares/auth');

/**
 * @api {post} /cms/admin/config 更新全局配置
 * @apiPermission admin
 */
router.post('/admin/config', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }

        const configs = req.body; // { key1: value1, key2: value2 }
        const result = await cmsDal.batchUpdateSystemConfig(
            Object.entries(configs).map(([key, value]) => ({
                configKey: key.startsWith('home.') ? key : `home.${key}`,
                configValue: String(value),
                valueType: typeof value === 'boolean' ? 'boolean' :
                           typeof value === 'number' ? 'number' :
                           typeof value === 'object' ? 'json' : 'string'
            }))
        );
        responseHelper.success(res, null, result.message);
    } catch (error) {
        responseHelper.error(res, "更新配置失败: " + error.message);
    }
});

/**
 * @api {get} /cms/admin/config 获取全局配置
 * @apiPermission admin
 */
router.get('/admin/config', authenticateToken, async function(req, res, next) {
    try {
        const config = await cmsDal.getSystemConfigs('home');
        responseHelper.success(res, config.data, "获取全局配置成功");
    } catch (error) {
        responseHelper.error(res, "获取配置失败: " + error.message);
    }
});

/**
 * @api {post} /cms/admin/banners 创建轮播图
 * @apiPermission admin
 */
router.post('/admin/banners', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        const result = await cmsDal.saveBanner(req.body);
        responseHelper.success(res, result.data, result.message);
    } catch (error) {
        responseHelper.error(res, "创建轮播图失败: " + error.message);
    }
});

/**
 * @api {put} /cms/admin/banners/:id 更新轮播图
 * @apiPermission admin
 */
router.put('/admin/banners/:id', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        const id = parseInt(req.params.id);
        const result = await cmsDal.saveBanner(req.body, id);
        responseHelper.success(res, null, result.message);
    } catch (error) {
        responseHelper.error(res, "更新轮播图失败: " + error.message);
    }
});

/**
 * @api {delete} /cms/admin/banners/:id 删除轮播图
 * @apiPermission admin
 */
router.delete('/admin/banners/:id', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        const id = parseInt(req.params.id);
        const result = await cmsDal.deleteBanner(id);
        responseHelper.success(res, null, result.message);
    } catch (error) {
        responseHelper.error(res, "删除轮播图失败: " + error.message);
    }
});

// =============================================
// 快捷入口管理（CRUD）
// =============================================

/**
 * @api {post} /cms/admin/quick-entries 创建快捷入口
 * @apiPermission admin
 */
router.post('/admin/quick-entries', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        const result = await cmsDal.createQuickEntry(req.body);
        responseHelper.success(res, result.data, result.message);
    } catch (error) {
        responseHelper.error(res, "创建快捷入口失败: " + error.message);
    }
});

/**
 * @api {put} /cms/admin/quick-entries/:id 更新快捷入口
 * @apiPermission admin
 */
router.put('/admin/quick-entries/:id', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        const id = parseInt(req.params.id);
        const result = await cmsDal.updateQuickEntry(id, req.body);
        responseHelper.success(res, null, result.message);
    } catch (error) {
        responseHelper.error(res, "更新快捷入口失败: " + error.message);
    }
});

/**
 * @api {delete} /cms/admin/quick-entries/:id 删除快捷入口
 * @apiPermission admin
 */
router.delete('/admin/quick-entries/:id', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        const id = parseInt(req.params.id);
        const result = await cmsDal.deleteQuickEntry(id);
        responseHelper.success(res, null, result.message);
    } catch (error) {
        responseHelper.error(res, "删除快捷入口失败: " + error.message);
    }
});

/**
 * @api {put} /cms/admin/entries 批量更新快捷入口
 * @apiBody {Array} entries 快捷入口数组
 * @apiPermission admin
 */
router.put('/admin/entries', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        const { entries } = req.body;
        if (!Array.isArray(entries)) {
            return responseHelper.error(res, "参数错误：entries必须是数组");
        }
        const result = await cmsDal.saveQuickEntries(entries);
        responseHelper.success(res, null, result.message);
    } catch (error) {
        responseHelper.error(res, "更新快捷入口失败: " + error.message);
    }
});

/**
 * @api {post} /cms/admin/notices 创建公告
 * @apiPermission admin
 */
router.post('/admin/notices', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        req.body.createdBy = req.user.id;
        const result = await cmsDal.createNotice(req.body);
        responseHelper.success(res, result.data, result.message);
    } catch (error) {
        responseHelper.error(res, "创建公告失败: " + error.message);
    }
});

/**
 * @api {put} /cms/admin/notices/:id 更新公告
 * @apiPermission admin
 */
router.put('/admin/notices/:id', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        const result = await cmsDal.updateNotice(req.params.id, req.body);
        responseHelper.success(res, result.data, result.message);
    } catch (error) {
        responseHelper.error(res, "更新公告失败: " + error.message);
    }
});

/**
 * @api {delete} /cms/admin/notices/:id 删除公告
 * @apiPermission admin
 */
router.delete('/admin/notices/:id', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        await cmsDal.deleteNotice(req.params.id);
        responseHelper.success(res, null, "删除公告成功");
    } catch (error) {
        responseHelper.error(res, "删除公告失败: " + error.message);
    }
});

/**
 * @api {post} /cms/admin/flash-sale 创建限时特惠活动
 * @apiPermission admin
 */
router.post('/admin/flash-sale', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        const result = await cmsDal.createFlashSale(req.body);
        responseHelper.success(res, result.data, result.message);
    } catch (error) {
        responseHelper.error(res, "创建活动失败: " + error.message);
    }
});

/**
 * @api {put} /cms/admin/flash-sale/:id 更新限时特惠活动
 * @apiPermission admin
 */
router.put('/admin/flash-sale/:id', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        const result = await cmsDal.updateFlashSale(req.params.id, req.body);
        responseHelper.success(res, result.data, result.message);
    } catch (error) {
        responseHelper.error(res, "更新活动失败: " + error.message);
    }
});

/**
 * @api {delete} /cms/admin/flash-sale/:id 删除限时特惠活动
 * @apiPermission admin
 */
router.delete('/admin/flash-sale/:id', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        await cmsDal.deleteFlashSale(req.params.id);
        responseHelper.success(res, null, "删除活动成功");
    } catch (error) {
        responseHelper.error(res, "删除活动失败: " + error.message);
    }
});

/**
 * @api {put} /cms/admin/brands 批量更新品牌配置
 * @apiPermission admin
 */
router.put('/admin/brands', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        const { brands } = req.body;
        if (!Array.isArray(brands)) {
            return responseHelper.error(res, "参数错误：brands必须是数组");
        }
        const result = await cmsDal.saveHomeBrands(brands);
        responseHelper.success(res, null, result.message);
    } catch (error) {
        responseHelper.error(res, "更新品牌配置失败: " + error.message);
    }
});

/**
 * @api {get} /cms/admin/stats 获取CMS统计数据
 * @apiPermission admin
 */
router.get('/admin/stats', authenticateToken, async function(req, res, next) {
    try {
        if (req.user.type !== 'admin') {
            return responseHelper.error(res, "无权操作", 403);
        }
        const stats = await cmsDal.getHomeStats();
        responseHelper.success(res, stats.data, "获取统计数据成功");
    } catch (error) {
        responseHelper.error(res, "获取统计失败: " + error.message);
    }
});

/**
 * @api {post} /cms/admin/flash-sale/update-status 更新活动状态（定时任务调用）
 * @apiPermission internal
 */
router.post('/admin/flash-sale/update-status', async function(req, res, next) {
    try {
        const result = await cmsDal.updateFlashSaleStatuses();
        responseHelper.success(res, null, result.message || "状态更新完成");
    } catch (error) {
        responseHelper.error(res, "更新状态失败: " + error.message);
    }
});

// =============================================
// P0/P1 动态配置 API
// =============================================

const adminAuth = (req, res, next) => {
    if (req.user.type !== 'admin') {
        return responseHelper.error(res, "无权操作", 403);
    }
    next();
};

const asyncHandler = (fn) => async (req, res, next) => {
    try {
        await fn(req, res, next);
    } catch (error) {
        console.error('[CMS ERROR]', error);
        responseHelper.error(res, error.message || "服务器内部错误", 500);
    }
};

const createCrudRoutes = (basePath, dalMethods, options = {}) => {
    const { 
        getList = null, 
        create = null, 
        update = null, 
        delete: del = null,
        customRoutes = []
    } = dalMethods;

    if (getList) {
        router.get(`/admin/${basePath}`, authenticateToken, adminAuth, asyncHandler(async (req, res) => {
            const result = await getList(req.query);
            responseHelper.success(res, result.data, "获取成功");
        }));
    }

    if (create) {
        router.post(`/admin/${basePath}`, authenticateToken, adminAuth, asyncHandler(async (req, res) => {
            const result = await create(req.body);
            responseHelper.success(res, result.data, result.message);
        }));
    }

    if (update) {
        router.put(`/admin/${basePath}/:id`, authenticateToken, adminAuth, asyncHandler(async (req, res) => {
            const result = await update(req.params.id, req.body);
            responseHelper.success(res, null, result.message);
        }));
    }

    if (del) {
        router.delete(`/admin/${basePath}/:id`, authenticateToken, adminAuth, asyncHandler(async (req, res) => {
            const result = await del(req.params.id);
            responseHelper.success(res, null, result.message);
        }));
    }
};

// 客户端API
router.get('/config/bootstrap', asyncHandler(async (req, res) => {
    const result = await cmsDal.getClientBootstrapConfig();
    if (result.success) {
        const uiCopy = await uiCopywritingDal.getAllActive({
            language: req.query.language || 'zh',
            platform: req.query.platform || 'mini'
        });
        result.data.uiCopywriting = uiCopy;
        res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=60');
        responseHelper.success(res, result.data, "获取引导配置成功");
    } else {
        responseHelper.error(res, result.message, 500);
    }
}));

router.get('/config/order-statuses', asyncHandler(async (req, res) => {
    const options = {};
    if (req.query.visibleInTab !== undefined) options.visibleInTab = req.query.visibleInTab === 'true';
    if (req.query.visibleInList !== undefined) options.visibleInList = req.query.visibleInList === 'true';
    
    const result = await cmsDal.getOrderStatuses(options);
    if (result.success) {
        responseHelper.success(res, result.data, "获取订单状态成功");
    } else {
        responseHelper.error(res, result.message, 500);
    }
}));

router.get('/config/member-levels', asyncHandler(async (req, res) => {
    const points = req.query.points ? Number(req.query.points) : null;
    const result = await cmsDal.getMemberLevels(points);
    if (result.success) {
        responseHelper.success(res, result.data, "获取会员等级成功");
    } else {
        responseHelper.error(res, result.message, 500);
    }
}));

router.get('/config/system', asyncHandler(async (req, res) => {
    const group = req.query.group || null;
    const result = await cmsDal.getSystemConfigs(group, true);
    if (result.success) {
        responseHelper.success(res, result.data, "获取系统配置成功");
    } else {
        responseHelper.error(res, result.message, 500);
    }
}));

router.get('/config/menus', asyncHandler(async (req, res) => {
    const result = await cmsDal.getMyMenus(true);
    if (result.success) {
        responseHelper.success(res, result.data, "获取菜单配置成功");
    } else {
        responseHelper.error(res, result.message, 500);
    }
}));

// 管理端 - 使用通用CRUD生成器
createCrudRoutes('order-statuses', {
    getList: () => cmsDal.getOrderStatuses({}),
    create: (data) => cmsDal.createOrderStatus(data),
    update: (id, data) => cmsDal.updateOrderStatus(id, data),
    delete: (id) => cmsDal.deleteOrderStatus(id)
});

createCrudRoutes('member-levels', {
    getList: () => cmsDal.getMemberLevels(),
    create: (data) => cmsDal.createMemberLevel(data),
    update: (id, data) => cmsDal.updateMemberLevel(id, data),
    delete: (id) => cmsDal.deleteMemberLevel(id)
});

// 系统配置特殊处理
router.get('/admin/system-configs', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const group = req.query.group || null;
    const result = await cmsDal.getSystemConfigs(group, false);
    responseHelper.success(res, result.data, "获取成功");
}));

router.put('/admin/system-configs', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const { configs } = req.body;
    if (!Array.isArray(configs)) {
        return responseHelper.error(res, "参数错误：configs必须是数组");
    }
    const result = await cmsDal.saveSystemConfigs(configs);
    responseHelper.success(res, null, result.message);
}));

// 菜单管理
router.get('/admin/menus', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const result = await cmsDal.getMyMenus(req.query);
    if (req.query.page) {
        responseHelper.paginate(res, result.data.list, result.data.total, result.data.page, result.data.pageSize, "获取成功");
    } else {
        responseHelper.success(res, result.data, "获取成功");
    }
}));

router.get('/admin/menus/:id', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    const result = await cmsDal.getMyMenuById(id);
    responseHelper.success(res, result.data, "获取菜单详情成功");
}));

router.post('/admin/menus', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const result = await cmsDal.createMyMenu(req.body);
    responseHelper.success(res, result.data, result.message);
}));

router.put('/admin/menus/:id', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    const result = await cmsDal.updateMyMenu(id, req.body);
    responseHelper.success(res, null, result.message);
}));

router.delete('/admin/menus/:id', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    const result = await cmsDal.deleteMyMenu(id);
    responseHelper.success(res, null, result.message);
}));

router.put('/admin/menus', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const { menus } = req.body;
    if (!Array.isArray(menus)) {
        return responseHelper.error(res, "参数错误：menus必须是数组");
    }
    const result = await cmsDal.saveMyMenus(menus);
    responseHelper.success(res, null, result.message);
}));

// 客户端 - 记录菜单点击
router.post('/menus/:id/click', asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    const result = await cmsDal.recordMenuClick(id);
    responseHelper.success(res, null, result.message);
}));

// =============================================
// 推荐位配置管理 API
// =============================================

router.get('/admin/recommend-configs', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const result = await cmsDal.getRecommendConfigs(req.query);
    responseHelper.paginate(res, result.list, result.total, result.page, result.limit, "获取推荐位配置成功");
}));

router.post('/admin/recommend-configs', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const result = await cmsDal.createRecommendConfig(req.body);
    responseHelper.success(res, result.data, result.message);
}));

router.put('/admin/recommend-configs/:id', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const result = await cmsDal.updateRecommendConfig(req.params.id, req.body);
    responseHelper.success(res, null, result.message);
}));

router.delete('/admin/recommend-configs/:id', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const result = await cmsDal.deleteRecommendConfig(req.params.id);
    responseHelper.success(res, null, result.message);
}));

// =============================================
// 推荐商品管理 API
// =============================================

router.get('/admin/recommend-items', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const { configId, isActive, page, pageSize } = req.query;
    if (!configId) {
        return responseHelper.error(res, "缺少configId参数", 400);
    }
    const result = await cmsDal.getRecommendItems(parseInt(configId), { isActive, page, pageSize });
    responseHelper.paginate(res, result.list, result.total, result.page, result.limit, "获取推荐商品成功");
}));

router.post('/admin/recommend-items', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const result = await cmsDal.createRecommendItem(req.body);
    responseHelper.success(res, result.data, result.message);
}));

router.post('/admin/recommend-items/batch', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const { configId, productIds } = req.body;
    if (!configId || !Array.isArray(productIds)) {
        return responseHelper.error(res, "参数错误", 400);
    }
    const result = await cmsDal.batchCreateRecommendItems(configId, productIds);
    responseHelper.success(res, null, result.message);
}));

router.put('/admin/recommend-items/:id', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const result = await cmsDal.updateRecommendItem(req.params.id, req.body);
    responseHelper.success(res, null, result.message);
}));

router.delete('/admin/recommend-items/:id', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const result = await cmsDal.deleteRecommendItem(req.params.id);
    responseHelper.success(res, null, result.message);
}));

// =============================================
// UI 文案管理 API
// =============================================

router.get('/admin/ui-copywritings', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const result = await uiCopywritingDal.getList(req.query);
    responseHelper.paginate(res, result.list, result.total, result.page, result.pageSize, "获取UI文案列表成功");
}));

router.post('/admin/ui-copywritings', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const data = await uiCopywritingDal.create(req.body);
    responseHelper.success(res, data, "创建UI文案成功");
}));

router.put('/admin/ui-copywritings/:id', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const success = await uiCopywritingDal.update(req.params.id, req.body);
    if (success) {
        responseHelper.success(res, null, "更新UI文案成功");
    } else {
        responseHelper.error(res, "UI文案不存在", 404);
    }
}));

router.delete('/admin/ui-copywritings/:id', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    await uiCopywritingDal.delete(req.params.id);
    responseHelper.success(res, null, "删除UI文案成功");
}));

router.post('/admin/ui-copywritings/batch', authenticateToken, adminAuth, asyncHandler(async (req, res) => {
    const { items } = req.body;
    if (!Array.isArray(items)) {
        return responseHelper.error(res, "参数错误：items必须是数组");
    }
    for (const item of items) {
        if (item.id) {
            await uiCopywritingDal.update(item.id, item);
        } else {
            await uiCopywritingDal.create(item);
        }
    }
    responseHelper.success(res, null, "批量保存UI文案成功");
}));

module.exports = router;

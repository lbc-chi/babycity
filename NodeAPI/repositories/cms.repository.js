const db = require('../models');
const baseDal = require('./base.repository');

const {
  Banner,
  QuickEntry,
  Notice,
  FlashSale,
  RecommendConfig,
  RecommendItem,
  HomeBrand,
  OrderStatusConfig,
  MemberLevel,
  SystemConfig,
  MyMenu
} = db;

const Product = db.product;
const image = db.image;
const { Op } = db.Sequelize || require('sequelize');
const fs = require('fs');
const path = require('path');

const CrudHelper = require('../utils/CrudHelper');

// 检查上传的图片文件是否存在于磁盘上
function isImageFileValid(imageUrl) {
    if (!imageUrl) return false;
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) return true;
    const filePath = path.join(__dirname, '..', 'public', imageUrl);
    try {
        return fs.existsSync(filePath);
    } catch (e) {
        return false;
    }
}

// 获取商品的主图 URL，自动验证文件是否存在
async function getProductImageUrl(productId) {
    const productImage = await image.findOne({
        where: { product_id: productId },
        order: [['sort_order', 'ASC']]
    });
    if (productImage && productImage.url) {
        return isImageFileValid(productImage.url) ? productImage.url : '';
    }
    return '';
}

const cmsDal = {
    // =============================================
    // 1. 首页配置（一次性获取所有首页数据）
    // =============================================
    
    /**
     * 获取完整的首页配置数据
     * @returns {Object} 首页所有动态内容
     */
    getHomeConfig: async function() {
        try {
            const startTime = Date.now();
            const now = new Date();

            // 自动更新限时特惠状态（upcoming->active, active->ended）
            await this.updateFlashSaleStatuses();

            // 并行获取所有配置（含推荐商品）
            const [banners, entries, notices, flashSales, brands, systemGlobalConfig, hotProducts, newProducts] = await Promise.all([
                // 轮播图（位置1=首页，启用状态，时间范围内）
                Banner.findAll({
                    where: {
                        position: 1,
                        isActive: true,
                        [Op.or]: [
                            { startTime: null },
                            { startTime: { [Op.lte]: now } }
                        ],
                        [Op.or]: [
                            { endTime: null },
                            { endTime: { [Op.gte]: now } }
                        ]
                    },
                    order: [['sort_order', 'ASC'], ['id', 'ASC']],
                    limit: 10
                }),

                // 快捷入口（启用的）
                QuickEntry.findAll({
                    where: { isActive: true },
                    order: [['sort_order', 'ASC'], ['id', 'ASC']],
                    limit: 10
                }),

                // 公告（置顶的优先，启用的，时间范围内）
                Notice.findAll({
                    where: {
                        isActive: true,
                        [Op.or]: [
                            { startTime: null },
                            { startTime: { [Op.lte]: now } }
                        ],
                        [Op.or]: [
                            { endTime: null },
                            { endTime: { [Op.gte]: now } }
                        ]
                    },
                    order: [['isTop', 'DESC'], ['created_at', 'DESC']],
                    limit: 5
                }),

                // 限时特惠（进行中的，显示在首页的）
                (async () => {
                    const flashSales = await FlashSale.findAll({
                        where: {
                            status: 'active',
                            isActive: true,
                            startTime: { [Op.lte]: now },
                            endTime: { [Op.gte]: now }
                        },
                        order: [['sort_order', 'ASC']],
                        limit: 6
                    });
                    // 从 tb_image 表实时获取商品图片作为 productImage 的 fallback
                      const enrichedFlashSales = await Promise.all(flashSales.map(async (f) => {
                          if (!f.productImage || !isImageFileValid(f.productImage)) {
                              const imgUrl = await getProductImageUrl(f.productId);
                              f.productImage = imgUrl || '';
                          }
                          return f;
                      }));
                    return enrichedFlashSales;
                })(),

                // 品牌专区（启用的）
                HomeBrand.findAll({
                    where: { isActive: true },
                    order: [['sort_order', 'ASC']],
                    limit: 8
                }),

                // 全局配置（从SystemConfig获取home分组）
                SystemConfig.findAll({
                    where: { configGroup: 'home' },
                    attributes: ['configKey', 'configValue', 'valueType']
                }),

                // 推荐商品 - 热门
                this.getRecommendProducts('home_hot'),

                // 推荐商品 - 新品
                this.getRecommendProducts('home_new')
            ]);

            console.log(`[HomeConfig] 并行加载完成，耗时: ${Date.now() - startTime}ms`);

            // 处理全局配置为键值对对象（使用SystemConfig的字段名）
            const configMap = {};
            systemGlobalConfig.forEach(item => {
                let value = item.configValue;
                if (item.valueType === 'boolean') {
                    value = value === 'true' || value === true;
                } else if (item.valueType === 'number') {
                    value = Number(value);
                } else if (item.valueType === 'json') {
                    try { value = JSON.parse(value); } catch (e) {}
                }
                const key = item.configKey.replace('home.', '');
                configMap[key] = value;
            });
            
            return {
                success: true,
                data: {
                    version: configMap.version || '1.0.0',
                    modules: {
                        banner: configMap.banner_autoplay !== false,
                        flashSale: configMap.flash_sale_enabled !== false,
                        hotRecommend: configMap.hot_recommend_enabled !== false,
                        newArrival: configMap.new_arrival_enabled !== false,
                        brandSection: configMap.brand_section_enabled !== false,
                        notice: configMap.notice_enabled !== false
                    },
                    bannerSettings: {
                        autoplay: configMap.banner_autoplay !== false,
                        interval: parseInt(configMap.banner_interval) || 3000
                    },
                    banners: banners.map(b => ({
                        id: b.id,
                        title: b.title,
                        description: b.description,
                        image: b.imageUrl,
                        linkType: b.linkType,
                        linkValue: b.linkValue
                    })),
                    quickEntries: entries.map(e => ({
                        id: e.id,
                        name: e.name,
                        icon: e.iconValue,
                        iconType: e.iconType,
                        bgColor: e.bgColor,
                        linkType: e.linkType,
                        linkValue: e.linkValue,
                        badgeText: e.badgeText,
                        badgeColor: e.badgeColor
                    })),
                    notices: notices.map(n => ({
                        id: n.id,
                        title: n.title,
                        type: n.type,
                        linkType: n.linkType,
                        linkValue: n.linkValue
                    })),
                    flashSale: {
                        products: flashSales.map(f => ({
                            id: f.id,
                            productId: f.productId,
                            name: f.productName || '商品',
                            image: f.productImage || '',
                            price: parseFloat(f.salePrice).toFixed(2),
                            oldPrice: parseFloat(f.originalPrice).toFixed(2),
                            discount: f.discountPercent,
                            stockTotal: f.stockTotal,
                            stockSold: f.stockSold,
                            soldPercent: Math.round((f.stockSold / f.stockTotal) * 100) || 0,
                            limitPerUser: f.limitPerUser,
                            startTime: f.startTime,
                            endTime: f.endTime
                        }))
                    },
                    hotProducts: hotProducts,
                    newProducts: newProducts,
                    brands: brands.map(b => ({
                        id: b.id,
                        name: b.brandName,
                        logo: b.brandLogo,
                        desc: b.brandDesc
                    })),
                    timestamp: now.getTime()
                }
            };
        } catch (error) {
            console.error('[CMS DAL] 获取首页配置失败:', error);
            return { success: false, message: error.message };
        }
    },

    // =============================================
    // 2. 推荐商品获取逻辑
    // =============================================
    
    /**
     * 根据推荐位编码获取商品列表
     * @param {String} code 推荐位编码
     * @param {Number} limit 数量限制
     */
    getRecommendProducts: async function(code, limit = null) {
        try {
            const displayCount = limit || 10;
            
            let products = [];
            let configFound = false;

            const config = await RecommendConfig.findOne({ 
                where: { code, isActive: true } 
            });
            
            console.log(`[CMS DAL] getRecommendProducts(${code}):`, {
                configFound: !!config,
                configType: config?.type,
                configCode: config?.code
            });
            
            if (config) {
                configFound = true;
                
                switch (config.type) {
                    case 'manual':
                        const items = await RecommendItem.findAll({
                            where: { configId: config.id, isActive: true },
                            order: [['sort_order', 'ASC']],
                            limit: displayCount
                        });
                        
                        console.log(`[CMS DAL] Manual 推荐, items数量: ${items.length}`);
                        
                        const productIds = items.map(i => i.productId);
                        if (productIds.length > 0) {
                            const productList = await Product.findAll({
                                where: { id: productIds, isup: true },
                                include: [{ model: image, as: 'images', attributes: ['url', 'sort_order'] }]
                            });

                            console.log(`[CMS DAL] Manual 推荐, 查询到商品数量: ${productList.length}`);
                            if (productList.length > 0) {
                                console.log(`[CMS DAL] Manual 商品第一项 images:`, JSON.stringify(productList[0].images));
                            }

                            products = items.map(item => {
                                const p = productList.find(prod => prod.id === item.productId);
                                if (p) {
                                    const sortedImages = p.images ? [...p.images].sort((a, b) => a.sort_order - b.sort_order) : [];
                                    const result = {
                                        id: p.id,
                                        name: p.name,
                                        price: parseFloat(p.price).toFixed(2),
                                        image: sortedImages.length > 0 ? sortedImages[0].url : null,
                                        tagName: item.tagName,
                                        tagColor: item.tagColor
                                    };
                                    console.log(`[CMS DAL] Manual 商品 ${p.id} 图片:`, result.image);
                                    return result;
                                }
                                return null;
                            }).filter(Boolean);
                        }
                        break;
                        
                    case 'auto_sales':
                        products = await Product.findAll({
                            where: { isup: true },
                            order: [['sales', 'DESC'], ['created_at', 'DESC']],
                            limit: displayCount,
                            attributes: ['id', 'name', 'price', 'sales', 'created_at'],
                            include: [{ model: image, as: 'images', attributes: ['url', 'sort_order'] }]
                        });
                        console.log(`[CMS DAL] Auto sales 推荐, 查询到商品数量: ${products.length}`);
                        if (products.length > 0) {
                            console.log(`[CMS DAL] Auto sales 商品第一项 images:`, JSON.stringify(products[0].images));
                        }
                        break;

                    case 'auto_new':
                        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
                        products = await Product.findAll({
                            where: {
                                isup: true,
                                created_at: { [Op.gte]: thirtyDaysAgo }
                            },
                            order: [['created_at', 'DESC']],
                            limit: displayCount,
                            attributes: ['id', 'name', 'price', 'created_at'],
                            include: [{ model: image, as: 'images', attributes: ['url', 'sort_order'] }]
                        });
                        console.log(`[CMS DAL] Auto new 推荐, 查询到商品数量: ${products.length}`);
                        if (products.length > 0) {
                            console.log(`[CMS DAL] Auto new 商品第一项 images:`, JSON.stringify(products[0].images));
                        }
                        break;
                        
                    case 'auto_category':
                        let categoryIds = [];
                        if (config.extraConfig && config.extraConfig.categoryIds) {
                            categoryIds = Array.isArray(config.extraConfig.categoryIds)
                                ? config.extraConfig.categoryIds
                                : JSON.parse(config.extraConfig.categoryIds);
                        }

                        if (categoryIds.length > 0) {
                            products = await Product.findAll({
                                where: {
                                    isup: true,
                                    protype_id: { [Op.in]: categoryIds }
                                },
                                order: [['created_at', 'DESC']],
                                limit: displayCount,
                                attributes: ['id', 'name', 'price', 'protype_id', 'created_at'],
                                include: [{ model: image, as: 'images', attributes: ['url', 'sort_order'] }]
                            });
                        } else {
                            products = await Product.findAll({
                                where: { isup: true },
                                order: [['created_at', 'DESC']],
                                limit: displayCount,
                                include: [{ model: image, as: 'images', attributes: ['url', 'sort_order'] }]
                            });
                        }
                        console.log(`[CMS DAL] Auto category 推荐, 查询到商品数量: ${products.length}`);
                        if (products.length > 0) {
                            console.log(`[CMS DAL] Auto category 商品第一项 images:`, JSON.stringify(products[0].images));
                        }
                        break;
                }
            }
            
            if (!configFound || products.length === 0) {
                console.log(`[CMS DAL] ⚠️ 推荐位(${code})无配置或无商品，启用降级查询`);
                
                if (code === 'home_hot' || code === 'home_new') {
                    const orderBy = code === 'home_hot'
                        ? [['created_at', 'DESC'], ['id', 'DESC']]
                        : [['created_at', 'DESC']];

                    products = await Product.findAll({
                        where: { isup: true },
                        order: orderBy,
                        limit: displayCount,
                        attributes: ['id', 'name', 'price', 'sales', 'created_at'],
                        include: [{ model: image, as: 'images', attributes: ['url', 'sort_order'] }]
                    });
                    
                    console.log(`[CMS DAL] 🔧 降级查询(${code})返回 ${products.length} 个商品`);
                }
            }
            
            const formattedProducts = products.map(p => {
                const sortedImages = p.images ? [...p.images].sort((a, b) => a.sort_order - b.sort_order) : [];
                const result = {
                    id: p.id,
                    name: p.name,
                    price: parseFloat(p.price).toFixed(2),
                    image: sortedImages.length > 0 ? sortedImages[0].url : null,
                    isNew: code === 'home_new',
                    sales: p.sales || 0
                };
                console.log(`[CMS DAL] 格式化商品 ${p.id} 图片:`, result.image);
                return result;
            });
            
            console.log(`[CMS DAL] getRecommendProducts(${code}) 返回 ${formattedProducts.length} 个商品`);
            return formattedProducts;

        } catch (error) {
            console.error(`[CMS DAL] 获取推荐商品(${code})失败:`, error);
            return [];
        }
    },

    // =============================================
    // 3. 单独查询接口（用于管理后台或详情页）
    // =============================================

    /**
     * 获取轮播图列表（支持分页、筛选）
     */
    getBanners: async function(params = {}) {
        const { position, isActive, page = 1, pageSize = 20 } = params;
        const where = {};
        
        if (position) where.position = position;
        if (isActive !== undefined) where.isActive = isActive;
        
        const result = await Banner.findAndCountAll({
            where,
            offset: (page - 1) * pageSize,
            limit: parseInt(pageSize),
            order: [['sort_order', 'ASC'], ['id', 'DESC']]
        });
        
        return {
            list: result.rows,
            total: result.count,
            page: parseInt(page),
            limit: parseInt(pageSize)
        };
    },

    /**
     * 创建/更新轮播图
     */
    saveBanner: async function(data, id = null) {
        if (id) {
            const [affectedRows] = await Banner.update(data, { where: { id } });
            return affectedRows > 0 ? { success: true, message: '更新成功' } : { success: false, message: '记录不存在' };
        } else {
            const banner = await Banner.create(data);
            return { success: true, data: banner, message: '创建成功' };
        }
    },

    /**
     * 删除轮播图
     */
    deleteBanner: async function(id) {
        const affectedRows = await Banner.destroy({ where: { id } });
        return affectedRows > 0 ? { success: true, message: '删除成功' } : { success: false, message: '记录不存在' };
    },

    /**
     * 记录轮播图点击
     */
    recordBannerClick: async function(id) {
        await Banner.increment('clickCount', { where: { id } });
        return { success: true };
    },

    /**
     * 获取快捷入口列表
     */
    getQuickEntries: async function(isActive = true) {
        return await QuickEntry.findAll({
            where: isActive !== undefined ? { isActive } : {},
            order: [['sort_order', 'ASC']]
        });
    },

    /**
     * 批量保存快捷入口
     */
    saveQuickEntries: async function(entries) {
        const t = require('../models').sequelize.transaction();
        
        try {
            // 先清空现有数据
            await QuickEntry.destroy({ where: {}, transaction: t });
            
            // 批量插入新数据
            for (const entry of entries) {
                await QuickEntry.create(entry, { transaction: t });
            }
            
            await t.commit();
            return { success: true, message: `成功更新 ${entries.length} 个快捷入口` };
        } catch (error) {
            await t.rollback();
            throw error;
        }
    },

    /**
     * 创建单个快捷入口
     */
    createQuickEntry: async function(data) {
        const entry = await QuickEntry.create({
            name: data.name,
            iconType: data.iconType || 'emoji',
            iconValue: data.iconValue || '',
            imageUrl: data.imageUrl || '',
            linkType: data.linkType || 'page',
            linkValue: data.linkValue || '',
            sortOrder: data.sortOrder || 0,
            isActive: data.isActive !== undefined ? data.isActive : true,
            description: data.description || ''
        });
        return { success: true, data: entry, message: '创建成功' };
    },

    /**
     * 更新快捷入口
     */
    updateQuickEntry: async function(id, data) {
        const [affectedRows] = await QuickEntry.update(data, { where: { id } });
        if (affectedRows === 0) {
            throw new Error('快捷入口不存在');
        }
        return { success: true, message: '更新成功' };
    },

    /**
     * 删除快捷入口
     */
    deleteQuickEntry: async function(id) {
        const affectedRows = await QuickEntry.destroy({ where: { id } });
        if (affectedRows === 0) {
            throw new Error('快捷入口不存在');
        }
        return { success: true, message: '删除成功' };
    },

    /**
     * 获取公告列表
     */
    getNotices: async function(params = {}) {
        const { type, isTop, isActive, page = 1, pageSize = 20 } = params;
        const where = {};

        if (type) where.type = type;
        if (isTop !== undefined) where.isTop = isTop;
        if (isActive !== '' && isActive !== undefined) where.isActive = isActive;

        const result = await Notice.findAndCountAll({
            where,
            offset: (page - 1) * pageSize,
            limit: parseInt(pageSize),
            order: [['isTop', 'DESC'], ['created_at', 'DESC']]
        });

        return {
            list: result.rows,
            total: result.count,
            page: parseInt(page),
            limit: parseInt(pageSize)
        };
    },

    /**
     * 创建公告
     */
    createNotice: async function(data) {
        const notice = await Notice.create(data);
        return { success: true, data: notice };
    },

    /**
     * 更新公告
     */
    updateNotice: async function(id, data) {
        const notice = await Notice.update(data, { where: { id } });
        return { success: true, data: notice };
    },

    /**
     * 删除公告
     */
    deleteNotice: async function(id) {
        await Notice.destroy({ where: { id } });
        return { success: true };
    },

    /**
     * 获取限时特惠活动
     */
    getFlashSales: async function(params = {}) {
        const { status, isActive, page = 1, pageSize = 20 } = params;
        const where = {};
        
        if (status) where.status = status;
        if (isActive !== undefined) where.isActive = isActive;
        
        const result = await FlashSale.findAndCountAll({
            where,
            offset: (page - 1) * pageSize,
            limit: parseInt(pageSize),
            order: [['sort_order', 'ASC'], ['startTime', 'ASC']]
        });
        
        // 从 tb_image 表实时获取商品图片作为 productImage 的 fallback
        const rows = await Promise.all(result.rows.map(async (f) => {
            if (!f.productImage || !isImageFileValid(f.productImage)) {
                const imgUrl = await getProductImageUrl(f.productId);
                f.productImage = imgUrl || '';
            }
            return f;
        }));
        
        return {
            list: rows,
            total: result.count,
            page: parseInt(page),
            limit: parseInt(pageSize)
        };
    },

    /**
     * 创建限时特惠活动（自动获取商品名称和图片）
     */
    createFlashSale: async function(data) {
        if (data.productId) {
            const product = await Product.findByPk(data.productId);
            if (product) {
                data.productName = product.name;
                const imgUrl = await getProductImageUrl(data.productId);
                data.productImage = imgUrl || '';
            }
        }
        const flashSale = await FlashSale.create(data);
        return { success: true, data: flashSale };
    },

    /**
     * 更新限时特惠活动（自动获取商品名称和图片）
     */
    updateFlashSale: async function(id, data) {
        if (data.productId) {
            const product = await Product.findByPk(data.productId);
            if (product) {
                data.productName = product.name;
                const imgUrl = await getProductImageUrl(data.productId);
                data.productImage = imgUrl || '';
            }
        }
        await FlashSale.update(data, { where: { id } });
        const updated = await FlashSale.findByPk(id);
        return { success: true, data: updated };
    },

    /**
     * 删除限时特惠活动
     */
    deleteFlashSale: async function(id) {
        await FlashSale.destroy({ where: { id } });
        return { success: true };
    },

    /**
     * 获取商品的当前限时特惠（如果存在且有效）
     * @param {Number} productId - 商品ID
     * @returns {Object|null} 限时特惠对象或null
     */
    getActiveFlashSaleForProduct: async function(productId) {
        const now = new Date();
        return await FlashSale.findOne({
            where: {
                productId: productId,
                status: 'active',
                isActive: true,
                startTime: { [Op.lte]: now },
                endTime: { [Op.gte]: now }
            }
        });
    },

    /**
     * 更新限时特惠活动状态（定时任务调用）
     */
    updateFlashSaleStatuses: async function() {
        const now = new Date();
        
        // 将到期的活动标记为已结束
        await FlashSale.update(
            { status: 'ended' },
            { 
                where: {
                    status: 'active',
                    endTime: { [Op.lt]: now }
                }
            }
        );
        
        // 将即将开始的激活
        await FlashSale.update(
            { status: 'active' },
            {
                where: {
                    status: 'upcoming',
                    startTime: { [Op.lte]: now },
                    endTime: { [Op.gte]: now }
                }
            }
        );
        
        return { success: true, message: '活动状态更新完成' };
    },

    /**
     * 获取品牌列表
     */

    /**
     * 保存品牌配置
     */
    saveHomeBrands: async function(brands) {
        const t = require('../models').sequelize.transaction();
        
        try {
            await HomeBrand.destroy({ where: {}, transaction: t });
            
            for (const brand of brands) {
                await HomeBrand.create(brand, { transaction: t });
            }
            
            await t.commit();
            return { success: true, message: `成功更新 ${brands.length} 个品牌` };
        } catch (error) {
            await t.rollback();
            throw error;
        }
    },

    // =============================================
    // 4. 统计与分析接口
    // =============================================

    /**
     * 获取首页统计数据（供管理后台使用）
     */
    getHomeStats: async function() {
        const now = new Date();
        
        const [
            activeBanners,
            activeFlashSales,
            totalNotices,
            totalClicks
        ] = await Promise.all([
            Banner.count({ where: { isActive: true, position: 1 } }),
            FlashSale.count({ where: { status: 'active', isActive: true } }),
            Notice.count({ where: { isActive: true } }),
            Banner.sum('clickCount', { where: { position: 1 } })
        ]);
        
        return {
            success: true,
            data: {
                activeBanners,
                activeFlashSales,
                totalNotices,
                totalClicks: totalClicks || 0,
                lastUpdated: now.toISOString()
            }
        };
    }
};

// =============================================
// P0/P1 动态化 - 订单状态配置
// =============================================

/**
 * 获取所有订单状态配置（前端展示用）
 * @param {Object} options - { visibleInTab: true } 仅获取Tab可见的状态
 */
cmsDal.getOrderStatuses = async function(options = {}) {
    const where = {};
    if (options.visibleInTab !== undefined) {
        where.isVisibleInTab = options.visibleInTab;
    }
    if (options.visibleInList !== undefined) {
        where.isVisibleInList = options.visibleInList;
    }

    const statuses = await OrderStatusConfig.findAll({
        where,
        order: [['sortOrder', 'ASC'], ['id', 'ASC']],
        attributes: { exclude: ['created_at', 'updated_at'] }
    });

    // 转换为键值对格式，方便前端使用
    const statusMap = {};
    const tabList = [];
    
    statuses.forEach(s => {
        statusMap[s.statusCode] = {
            text: s.displayName,
            color: s.colorValue || s.colorType,
            icon: s.icon,
            description: s.description,
            buttonText: s.buttonText,
            buttonStyle: s.buttonStyle,
            allowCancel: s.allowCancel,
            nextStatuses: s.nextStatuses || []
        };
        
        if (s.isVisibleInTab) {
            tabList.push({
                code: s.statusCode,
                name: s.displayName,
                color: s.colorValue || s.colorType,
                icon: s.icon,
                sortOrder: s.sortOrder
            });
        }
    });

    return {
        success: true,
        data: {
            statusMap,      // 完整状态映射（用于详情页等）
            tabList,       // Tab列表（用于订单列表页筛选）
            all: statuses   // 原始数据
        }
    };
};

/**
 * 根据状态代码获取单个状态信息
 */
cmsDal.getOrderByStatusCode = async function(statusCode) {
    return await OrderStatusConfig.findOne({
        where: { statusCode },
        raw: true
    });
};

// =============================================
// P0/P1 动态化 - 会员等级配置
// =============================================

/**
 * 获取所有启用的会员等级
 * @param {Number} points - 用户当前积分（可选，用于计算下一等级）
 */
cmsDal.getMemberLevels = async function(points = null) {
    const levels = await MemberLevel.findAll({
        where: { isActive: true },
        order: [['levelId', 'ASC']]
    });

    // 如果传入了用户积分，计算当前等级和升级所需积分
    let currentLevel = null;
    let nextLevel = null;
    let pointsToNext = 0;

    if (points !== null) {
        for (let i = levels.length - 1; i >= 0; i--) {
            if (points >= levels[i].minPoints) {
                currentLevel = levels[i];
                if (i < levels.length - 1) {
                    nextLevel = levels[i + 1];
                    pointsToNext = nextLevel.minPoints - points;
                }
                break;
            }
        }
        if (!currentLevel && levels.length > 0) {
            currentLevel = levels[0];
            nextLevel = levels[1] || null;
            pointsToNext = nextLevel ? nextLevel.minPoints - points : 0;
        }
    }

    return {
        success: true,
        data: {
            levels,
            currentLevel,
            nextLevel,
            pointsToNext
        }
    };
};

/**
 * 根据积分获取对应的等级信息
 */
cmsDal.getMemberLevelByPoints = async function(userPoints) {
    const levels = await MemberLevel.findAll({
        where: { 
            isActive: true,
            minPoints: { [Op.lte]: userPoints }
        },
        order: [['minPoints', 'DESC']],
        limit: 1
    });
    return levels[0] || null;
};

// =============================================
// P0/P1 动态化 - 系统全局配置
// =============================================

/**
 * 获取系统配置（支持分组过滤）
 * @param {String} group - 配置分组（如 order/pagination/shipping/points 等）
 * @param {Boolean} onlyPublic - 是否只返回对客户端公开的配置
 */
cmsDal.getSystemConfigs = async function(group = null, onlyPublic = false) {
    const where = {};
    if (group) where.configGroup = group;
    if (onlyPublic) where.isPublic = true;

    const configs = await SystemConfig.findAll({ where });

    // 转换为键值对象，自动解析类型
    const result = {};
    configs.forEach(c => {
        let value = c.configValue;
        
        switch (c.valueType) {
            case 'number':
                value = Number(value);
                break;
            case 'boolean':
                value = value === 'true' || value === true;
                break;
            case 'json':
            case 'array':
                try { value = JSON.parse(value); } catch(e) { value = c.valueType === 'array' ? [] : {}; }
                break;
            default:
                // string 类型，去除引号
                if ((value.startsWith('"') && value.endsWith('"')) ||
                    (value.startsWith("'") && value.endsWith("'"))) {
                    value = value.slice(1, -1);
                }
        }
        
        result[c.configKey] = value;
    });

    return { success: true, data: result };
};

/**
 * 批量更新系统配置
 */
cmsDal.batchUpdateSystemConfig = async function(configs) {
    const t = require('../models').sequelize.transaction();
    
    try {
        for (const [key, value] of Object.entries(configs)) {
            const valueType = typeof value === 'boolean' ? 'boolean' :
                           typeof value === 'number' ? 'number' :
                           typeof value === 'object' ? 'json' : 'string';
            
            const [config, created] = await SystemConfig.findOrCreate({
                where: { configKey: key },
                defaults: { 
                    configKey: key, 
                    configValue: String(value), 
                    valueType 
                },
                transaction: t
            });
            
            if (!created) {
                await config.update({ configValue: String(value), valueType }, { transaction: t });
            }
        }
        
        await t.commit();
        return { success: true, message: `成功更新 ${Object.keys(configs).length} 个系统配置` };
    } catch (error) {
        await t.rollback();
        throw error;
    }
};

/**
 * 获取单个系统配置值（带类型转换）
 */
cmsDal.getSystemConfig = async function(key, defaultValue = null) {
    const config = await SystemConfig.findOne({ where: { configKey: key } });
    
    if (!config) return defaultValue;
    
    let value = config.configValue;
    switch (config.valueType) {
        case 'number': return Number(value);
        case 'boolean': return value === 'true' || value === true;
        case 'json':
        case 'array':
            try { return JSON.parse(value); } catch(e) { return defaultValue; }
        default:
            if ((value.startsWith('"') && value.endsWith('"')) || 
                (value.startsWith("'") && value.endsWith("'"))) {
                return value.slice(1, -1);
            }
            return value;
    }
};

// =============================================
// P0/P1 动态化 - 个人中心菜单
// =============================================

/**
 * 获取个人中心菜单（工具入口 + 服务列表）
 * @param {Object} filter - { menuType: 'tool'|'service', isActive: true, targetUser: 'all'|'member', keyword: '', page: 1, pageSize: 20 }
 */
cmsDal.getMyMenus = async function(filter = {}) {
    const where = {};
    if (filter.menuType) where.menuType = filter.menuType;
    if (filter.isActive !== undefined) where.isActive = filter.isActive;
    if (filter.targetUser) {
        // targetUser为vip_only时，返回all和vip_only；member时返回all和member
        if (filter.targetUser === 'vip_only') {
            where.targetUser = { [Op.in]: ['all', 'vip_only'] };
        } else if (filter.targetUser === 'member') {
            where.targetUser = { [Op.in]: ['all', 'member', 'vip_only'] };
        }
    }
    if (filter.keyword) {
        where[Op.or] = [
            { menuName: { [Op.like]: `%${filter.keyword}%` } },
            { description: { [Op.like]: `%${filter.keyword}%` } }
        ];
    }

    // 支持分页
    const page = parseInt(filter.page) || 1;
    const pageSize = parseInt(filter.pageSize) || 20;

    const result = await MyMenu.findAndCountAll({
        where,
        order: [['sortOrder', 'ASC'], ['id', 'ASC']],
        offset: (page - 1) * pageSize,
        limit: pageSize,
        attributes: { exclude: ['created_at', 'updated_at'] }
    });

    const menus = result.rows;

    // 按类型分组
    const tools = menus.filter(m => m.menuType === 'tool');
    const services = menus.filter(m => m.menuType === 'service');

    return {
        success: true,
        data: {
            list: menus,
            total: result.count,
            page: page,
            pageSize: pageSize,
            tools,
            services,
            all: menus
        }
    };
};

/**
 * 根据ID获取单个菜单详情
 */
cmsDal.getMyMenuById = async function(id) {
    const menu = await MyMenu.findByPk(id);
    if (!menu) {
        throw new Error('菜单不存在');
    }
    return { success: true, data: menu };
};

/**
 * 创建单个菜单项
 */
cmsDal.createMyMenu = async function(data) {
    const MY_MENU_FIELDS = ['menuId', 'menuName', 'menuIcon', 'menuUrl', 'menuType', 'targetUser', 'showBadge', 'badgeKey', 'needLogin', 'isNew', 'isHot', 'description', 'sortOrder', 'isActive'];

    const menuData = CrudHelper.filterUpdateData(data, MY_MENU_FIELDS);

    // 设置默认值
    menuData.menuType = menuData.menuType || 'tool';
    menuData.targetUser = menuData.targetUser || 'all';
    menuData.needLogin = menuData.needLogin !== undefined ? menuData.needLogin : true;
    menuData.isActive = menuData.isActive !== undefined ? menuData.isActive : true;
    menuData.sortOrder = menuData.sortOrder || 0;

    return CrudHelper.create(MyMenu, menuData, '菜单ID');
};

/**
 * 更新单个菜单项
 */
cmsDal.updateMyMenu = async function(id, data) {
    const MY_MENU_FIELDS = ['menuName', 'menuIcon', 'menuUrl', 'menuType', 'targetUser', 'showBadge', 'badgeKey', 'needLogin', 'isNew', 'isHot', 'description', 'sortOrder', 'isActive'];

    const updateData = CrudHelper.filterUpdateData(data, MY_MENU_FIELDS);
    return CrudHelper.updateById(MyMenu, id, updateData);
};

/**
 * 删除单个菜单项
 */
cmsDal.deleteMyMenu = async function(id) {
    return CrudHelper.deleteById(MyMenu, id);
};

/**
 * 记录菜单点击次数
 */
cmsDal.recordMenuClick = async function(id) {
    await MyMenu.increment('clickCount', { where: { id } });
    return { success: true, message: '点击记录成功' };
};

/**
 * 批量更新个人中心菜单
 */
cmsDal.saveMyMenus = async function(menus) {
    const t = require('../models').sequelize.transaction();
    
    try {
        await MyMenu.destroy({ where: {}, transaction: t });
        
        for (const menu of menus) {
            await MyMenu.create(menu, { transaction: t });
        }
        
        await t.commit();
        return { success: true, message: `成功更新 ${menus.length} 个菜单项` };
    } catch (error) {
        await t.rollback();
        throw error;
    }
};

// =============================================
// P0/P1 综合接口：获取客户端所需的全部动态配置
// =============================================

/**
 * 获取客户端初始化所需的全部配置（一次请求搞定）
 * 包含：系统参数、订单状态、会员等级、个人中心菜单等
 * 用于APP启动或首页加载时调用
 */
cmsDal.getClientBootstrapConfig = async function() {
    try {
        console.log('[CMS P0/P1] 开始获取客户端引导配置...');

        const [
            systemConfigsResult,
            orderStatusesResult,
            myMenusResult
        ] = await Promise.all([
            this.getSystemConfigs(null, true),
            this.getOrderStatuses({ visibleInTab: true }),
            this.getMyMenus({ isActive: true })
        ]);

        const bootstrapData = {
            version: Date.now(),
            timestamp: new Date().toISOString(),

            system: systemConfigsResult.data,

            order: {
                statuses: orderStatusesResult.data.statusMap,
                tabs: orderStatusesResult.data.tabList
            },

            myPage: {
                tools: myMenusResult.data.tools,
                services: myMenusResult.data.services
            }
        };

        console.log('[CMS P0/P1] ✅ 引导配置获取完成');
        return { success: true, data: bootstrapData };
    } catch (error) {
        console.error('[CMS P0/P1] ❌ 获取引导配置失败:', error);
        return { success: false, message: error.message };
    }
};

// =============================================
// 通用 CRUD 工具函数（消除重复代码）
// =============================================
// P0/P1 CRUD 方法 - 使用通用工具函数
// =============================================

const ORDER_STATUS_FIELDS = ['displayName', 'colorType', 'colorValue', 'icon', 'description', 'tabName', 'buttonText', 'buttonStyle', 'allowCancel', 'nextStatuses', 'timeoutMinutes', 'sortOrder', 'isVisibleInTab', 'isVisibleInList', 'isActive'];

cmsDal.createOrderStatus = async function(data) {
    const processedData = {
        ...CrudHelper.filterUpdateData(data, ORDER_STATUS_FIELDS),
        statusCode: data.statusCode,
        colorType: data.colorType || 'primary',
        colorValue: data.colorValue || null,
        icon: data.icon || null,
        description: data.description || '',
        tabName: data.tabName || null,
        buttonText: data.buttonText || null,
        buttonStyle: data.buttonStyle || 'default',
        allowCancel: data.allowCancel || false,
        nextStatuses: Array.isArray(data.nextStatuses) ? data.nextStatuses.join(',') : data.nextStatuses,
        timeoutMinutes: data.timeoutMinutes || null,
        sortOrder: data.sortOrder || 0,
        isVisibleInTab: data.isVisibleInTab !== undefined ? data.isVisibleInTab : true,
        isVisibleInList: data.isVisibleInList !== undefined ? data.isVisibleInList : true,
        isActive: data.isActive !== undefined ? data.isActive : true
    };
    
    return CrudHelper.create(OrderStatusConfig, processedData, '状态码');
};

cmsDal.updateOrderStatus = async function(id, data) {
    const updateData = CrudHelper.filterUpdateData(data, ORDER_STATUS_FIELDS);
    if (data.nextStatuses !== undefined) {
        updateData.nextStatuses = Array.isArray(data.nextStatuses) ? data.nextStatuses.join(',') : data.nextStatuses;
    }
    return CrudHelper.updateById(OrderStatusConfig, id, updateData);
};

cmsDal.deleteOrderStatus = baseDal.createDeleter(OrderStatusConfig);

// 会员等级
const MEMBER_LEVEL_FIELDS = ['levelName', 'minPoints', 'maxPoints', 'discountRate', 'icon', 'color', 'benefits', 'isActive'];

cmsDal.createMemberLevel = async function(data) {
    const processedData = {
        levelId: data.levelId,
        levelName: data.levelName,
        minPoints: data.minPoints || 0,
        maxPoints: data.maxPoints || null,
        discountRate: data.discountRate || 100,
        icon: data.icon || null,
        color: data.color || null,
        benefits: data.benefits ? JSON.stringify(data.benefits) : '[]',
        isActive: data.isActive !== undefined ? data.isActive : true
    };
    
    return CrudHelper.create(MemberLevel, processedData, '等级ID');
};

cmsDal.updateMemberLevel = async function(id, data) {
    const updateData = CrudHelper.filterUpdateData(data, MEMBER_LEVEL_FIELDS);
    if (data.benefits !== undefined) {
        updateData.benefits = JSON.stringify(data.benefits);
    }
    return CrudHelper.updateById(MemberLevel, id, updateData);
};

cmsDal.deleteMemberLevel = baseDal.createDeleter(MemberLevel);

// 系统配置
cmsDal.saveSystemConfigs = async function(configs) {
    const t = require('../models').sequelize.transaction();
    
    try {
        for (const config of configs) {
            const { configKey, ...updateData } = config;
            await SystemConfig.upsert({ configKey, ...updateData }, { transaction: t });
        }
        
        await t.commit();
        return { success: true, message: `成功更新 ${configs.length} 个配置项` };
    } catch (error) {
        await t.rollback();
        throw error;
    }
};

// =============================================
// 推荐位配置管理 (home_hot, home_new)
// =============================================

cmsDal.getRecommendConfigs = baseDal.createPaginatedFinder(RecommendConfig, [['id', 'ASC']]);

cmsDal.getRecommendConfigByCode = async function(code) {
    return RecommendConfig.findOne({ where: { code } });
};

cmsDal.createRecommendConfig = baseDal.createCreator(
    RecommendConfig,
    ['code', 'name', 'description', 'type', 'displayCount', 'refreshInterval', 'extraConfig', 'isActive'],
    '推荐位编码'
);

cmsDal.updateRecommendConfig = baseDal.createUpdater(
    RecommendConfig,
    ['name', 'description', 'type', 'displayCount', 'refreshInterval', 'extraConfig', 'isActive']
);

cmsDal.deleteRecommendConfig = async function(id) {
    const t = require('../models').sequelize.transaction();
    try {
        await RecommendItem.destroy({ where: { configId: id }, transaction: t });
        const result = await CrudHelper.deleteById(RecommendConfig, id);
        await t.commit();
        return result;
    } catch (error) {
        await t.rollback();
        throw error;
    }
};

// =============================================
// 推荐商品管理
// =============================================

cmsDal.getRecommendItems = async function(configId, params = {}) {
    const { isActive, page = 1, pageSize = 50 } = params;
    const where = { configId: configId };
    if (isActive !== undefined && isActive !== '') where.isActive = isActive === 'true' || isActive === true;

    const result = await RecommendItem.findAndCountAll({
        where,
        offset: (page - 1) * pageSize,
        limit: parseInt(pageSize),
        order: [['sort_order', 'ASC'], ['id', 'ASC']],
        include: [{
            model: Product,
            as: 'product',
            attributes: ['id', 'name', 'price', 'isup'],
            include: [{ model: image, as: 'images', attributes: ['url', 'sort_order'] }]
        }]
    });

    return {
        list: result.rows,
        total: result.count,
        page: parseInt(page),
        limit: parseInt(pageSize)
    };
};

cmsDal.createRecommendItem = async function(data) {
    const itemData = {
        configId: data.configId,
        productId: data.productId,
        sortOrder: data.sortOrder || 0,
        tagName: data.tagName || '',
        tagColor: data.tagColor || '#ff6b6b',
        isActive: data.isActive !== undefined ? data.isActive : true
    };
    return CrudHelper.create(RecommendItem, itemData);
};

cmsDal.updateRecommendItem = async function(id, data) {
    const ITEM_FIELDS = ['sortOrder', 'tagName', 'tagColor', 'isActive'];
    const updateData = {};
    for (const field of ITEM_FIELDS) {
        if (data[field] !== undefined) {
            updateData[field] = data[field];
        }
    }
    return CrudHelper.updateById(RecommendItem, id, updateData);
};

cmsDal.deleteRecommendItem = baseDal.createDeleter(RecommendItem);

cmsDal.batchCreateRecommendItems = async function(configId, productIds) {
    const t = await require('../models').sequelize.transaction();
    try {
        const items = productIds.map((productId, index) => ({
            configId,
            productId,
            sortOrder: index,
            tagName: '',
            tagColor: '#ff6b6b',
            isActive: true
        }));
        await RecommendItem.bulkCreate(items, { transaction: t });
        await t.commit();
        return { success: true, message: `成功添加 ${productIds.length} 个商品` };
    } catch (error) {
        await t.rollback();
        throw error;
    }
};

module.exports = cmsDal;

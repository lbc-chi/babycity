var express = require("express");
var router = express.Router();
var productDal = require('../repositories/product.repository');
var imageDal = require('../repositories/image.repository');
var responseHelper = require("../utils/responseHelper");
var browsingHistoryDal = require('../repositories/browsing-history.repository');
const { authenticateToken, requirePermission } = require('../middlewares/auth');
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
var multer = require("multer");
var path = require("path");
var redisService = require("../services/redisService");
var { FlashSale } = require('../models');
var { Op } = require("sequelize");

// 配置 multer 存储
var storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "../public/uploads")),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  },
});

var upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("只允许上传图片文件"), false);
  },
});

// 辅助函数：解析图片列表
const parseImages = (req) => {
  if (req.files && req.files.length > 0) {
    return req.files.map((file) => "/uploads/" + file.filename);
  }
  const imgData = req.body.image || req.body.images;
  if (!imgData) return [];
  return Array.isArray(imgData) ? imgData : [imgData];
};

// 辅助函数：解析 boolean 和 ID
const parseIsup = (val) => val === true || val === "true" || val === 1 || val === "1";
const parseTypeId = (val) => {
  if (!val) return null;
  const id = parseInt(val, 10);
  return isNaN(id) ? null : id;
};

// 新增商品
router.post("/", authenticateToken, requirePermission('product:create'), upload.array("images", 10), async function (req, res) {
  try {
    const { name, description, price, stock, isup, protype_id, shelfLife, stockAlertThreshold } = req.body;
    if (!name?.trim()) return responseHelper.error(res, "商品名称不能为空");
    
    const pPrice = Number(price);
    const pStock = Math.floor(Number(stock));
    const pStockAlertThreshold = stockAlertThreshold ? Math.floor(Number(stockAlertThreshold)) : 10;
    if (isNaN(pPrice) || pPrice < 0) return responseHelper.error(res, "价格无效");
    if (isNaN(pStock) || pStock < 0) return responseHelper.error(res, "库存必须为非负整数");
    if (isNaN(pStockAlertThreshold) || pStockAlertThreshold < 0) return responseHelper.error(res, "库存预警阈值必须为非负整数");

    const created = await productDal.addProduct({
      name: name.trim(),
      description: description?.trim() || '',
      price: pPrice,
      stock: pStock,
      isup: parseIsup(isup),
      protype_id: parseTypeId(protype_id),
      shelfLife: shelfLife || null,
      stockAlertThreshold: pStockAlertThreshold,
    });

    const images = parseImages(req);
    if (images.length > 0) {
      await productDal.addProductImages(created.id, images);
    }

    // 清除商品列表缓存，确保新增商品实时显示
    await redisService.clearProductCache(created.id);

    const product = await productDal.getProductById(created.id);
    responseHelper.success(res, product, "新增成功");
  } catch (error) {
    responseHelper.error(res, "新增失败: " + error.message);
  }
});

// 获取商品列表
router.get("/list", async function (req, res) {
  try {
    // 生成缓存键
    const listKey = `page:${req.query.currentPage || 1}:size:${req.query.pageSize || 10}:type:${req.query.protype_id || 'all'}`;
    
    // 尝试从缓存获取
    const cachedResult = await redisService.getCachedProductList(listKey);
    if (cachedResult) {
      return responseHelper.paginate(res, cachedResult.list, cachedResult.pagination.total, cachedResult.pagination.page, cachedResult.pagination.limit, "从缓存获取列表成功");
    }
    
    // 从数据库获取
    const result = await productDal.getProductPage(req.query);
    
    // 缓存结果
    await redisService.cacheProductList(listKey, result);
    
    responseHelper.paginate(res, result.list, result.pagination.total, result.pagination.page, result.pagination.limit, "获取列表成功");
  } catch (error) {
    responseHelper.error(res, "获取列表失败: " + error.message);
  }
});

// 搜索商品
router.get("/search", async function (req, res) {
  try {
    const { keyword, page = 1, pageSize = 20, protype_id } = req.query;
    
    if (!keyword || !keyword.trim()) {
      return responseHelper.error(res, "搜索关键词不能为空");
    }
    
    const result = await productDal.searchProducts(keyword.trim(), {
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      protype_id: protype_id ? parseInt(protype_id) : null
    });
    
    responseHelper.paginate(res, result.list, result.pagination.total, result.pagination.page, result.pagination.limit, "搜索成功");
  } catch (error) {
    responseHelper.error(res, "搜索失败: " + error.message);
  }
});

// 获取总库存
router.get("/total-stock", async function (req, res) {
  try {
    const total = await productDal.getTotalStock();
    responseHelper.success(res, total || 0, "获取总库存成功");
  } catch (error) {
    responseHelper.error(res, "获取总库存失败: " + error.message);
  }
});

// 获取库存预警信息
router.get("/stock-alerts", async function (req, res) {
  try {
    const alerts = await productDal.getStockAlerts();
    responseHelper.success(res, alerts, "获取库存预警信息成功");
  } catch (error) {
    responseHelper.error(res, "获取库存预警信息失败: " + error.message);
  }
});

// 上传图片
router.post("/upload", authenticateToken, upload.single("file"), function (req, res) {
  try {
    if (!req.file) {
      return responseHelper.error(res, "请选择要上传的文件");
    }
    const imageUrl = "/uploads/" + req.file.filename;
    responseHelper.success(res, { url: imageUrl }, "上传成功");
  } catch (error) {
    responseHelper.error(res, "上传失败: " + error.message);
  }
});

// 批量更新商品
router.put("/batch-update", authenticateToken, requirePermission('product:edit'), async function (req, res) {
  try {
    const { ids, data } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return responseHelper.error(res, "商品ID列表不能为空");
    }
    if (!data || Object.keys(data).length === 0) {
      return responseHelper.error(res, "更新数据不能为空");
    }
    
    // 批量更新商品
    for (const id of ids) {
      const productId = Number(id);
      if (isNaN(productId) || productId <= 0) {
        return responseHelper.error(res, `商品ID ${id} 不合法`);
      }
      await productDal.updateProduct(productId, data);
    }

    // 批量操作可能包含状态变更，清除全部商品缓存确保App实时可见
    if (data.isup !== undefined) {
      await redisService.clearAllProductCaches();
    } else {
      await redisService.clearProductCache(ids[0]);
    }

    responseHelper.success(res, {}, "批量更新成功");
  } catch (error) {
    responseHelper.error(res, "批量更新失败: " + error.message);
  }
});

// 编辑商品
router.put("/:id", authenticateToken, requirePermission('product:edit'), upload.array("images", 10), async function (req, res) {
  try {
    const id = Number(req.params.id);
    if (isNaN(id) || id <= 0) return responseHelper.error(res, "id 不合法");

    const updates = {};
    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (name) updates.name = name;
    }
    if (req.body.description !== undefined) {
      updates.description = String(req.body.description).trim();
    }
    if (req.body.price !== undefined) {
      const price = Number(req.body.price);
      if (isNaN(price) || price < 0) return responseHelper.error(res, "价格无效");
      updates.price = price;
    }
    if (req.body.stock !== undefined) {
      const stock = Number(req.body.stock);
      if (isNaN(stock) || stock < 0) return responseHelper.error(res, "库存必须为非负整数");
      updates.stock = Math.floor(stock);
    }
    if (req.body.isup !== undefined) updates.isup = parseIsup(req.body.isup);
    if (req.body.protype_id !== undefined) updates.protype_id = parseTypeId(req.body.protype_id);
    if (req.body.shelfLife !== undefined) {
      updates.shelfLife = req.body.shelfLife;
    }
    if (req.body.stockAlertThreshold !== undefined) {
      const stockAlertThreshold = Math.floor(Number(req.body.stockAlertThreshold));
      if (isNaN(stockAlertThreshold) || stockAlertThreshold < 0) {
        return responseHelper.error(res, "库存预警阈值必须为非负整数");
      }
      updates.stockAlertThreshold = stockAlertThreshold;
    }

    await productDal.updateProduct(id, updates);

    const images = parseImages(req);
    if (images.length > 0) {
      await imageDal.deleteImagesByProductId(id);
      await productDal.addProductImages(id, images);
    }

    // 清除缓存（状态变更时清除全部商品缓存，确保App端实时可见）
    if (updates.isup !== undefined) {
      await redisService.clearAllProductCaches();
    } else {
      await redisService.clearProductCache(id);
    }

    const product = await productDal.getProductById(id);
    responseHelper.success(res, product, "更新成功");
  } catch (error) {
    responseHelper.error(res, "更新失败: " + error.message);
  }
});

// 批量删除商品
router.delete("/batch", authenticateToken, requirePermission('product:delete'), async function (req, res) {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return responseHelper.error(res, "商品ID列表不能为空");
    }
    const productIds = ids.map(id => Number(id));
    if (productIds.some(id => isNaN(id) || id <= 0)) {
      return responseHelper.error(res, "商品ID不合法");
    }
    await productDal.batchDeleteProducts(productIds);

    for (const id of productIds) {
      await redisService.clearProductCache(id);
    }

    responseHelper.success(res, {}, `成功删除${productIds.length}个商品`);
  } catch (error) {
    responseHelper.error(res, "批量删除失败: " + error.message);
  }
});

// 删除商品
router.delete("/:id", authenticateToken, requirePermission('product:delete'), async function (req, res) {
  try {
    const id = Number(req.params.id);
    if (isNaN(id) || id <= 0) return responseHelper.error(res, "id 不合法");
    await productDal.deleteProduct(id);
    
    // 清除缓存
    await redisService.clearProductCache(id);
    
    responseHelper.success(res, {}, "删除成功");
  } catch (error) {
    responseHelper.error(res, "删除失败: " + error.message);
  }
});

// 获取单个商品详情
router.get("/:id", async function (req, res) {
  try {
    const id = Number(req.params.id);
    if (isNaN(id) || id <= 0) return responseHelper.error(res, "id 不合法");

    // 尝试解析用户Token（公开路由，用户可能未登录）
    let userId = null;
    try {
      const authHeader = req.headers['authorization'];
      if (authHeader) {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        userId = decoded.id;
      }
    } catch (e) {
      // Token无效或不存在，userId保持null
    }

    console.log(`[Products] 获取商品详情, id: ${id}`);

    // 尝试从缓存获取
    const cachedProduct = await redisService.getCachedProduct(id);
    if (cachedProduct) {
      console.log(`[Products] 从缓存获取到商品:`, {
        id: cachedProduct.id,
        name: cachedProduct.name,
        price: cachedProduct.price,
        hasImages: Array.isArray(cachedProduct.images) && cachedProduct.images.length > 0,
        imagesCount: cachedProduct.images?.length || 0
      });

      // 检查是否有进行中的限时特惠
      const flashSale = await FlashSale.findOne({
        where: {
          productId: id,
          status: 'active',
          isActive: true,
          startTime: { [Op.lte]: new Date() },
          endTime: { [Op.gte]: new Date() }
        }
      });

      if (flashSale) {
        cachedProduct.flashSalePrice = parseFloat(flashSale.salePrice).toFixed(2);
        cachedProduct.originalPrice = parseFloat(flashSale.originalPrice).toFixed(2);
        cachedProduct.flashSaleStock = flashSale.stockTotal - flashSale.stockSold;
        console.log(`[Products] 商品 ${id} 有特惠价格:`, cachedProduct.flashSalePrice);
      }

      // 异步记录浏览历史（不影响响应速度）
      if (userId) {
        browsingHistoryDal.addRecord(userId, id, {
          name: cachedProduct.name,
          image: cachedProduct.image || cachedProduct.images?.[0] || '',
          price: cachedProduct.flashSalePrice || cachedProduct.price
        }).catch(err => console.warn('[Products] 记录浏览历史异步失败:', err.message));
      }

      return responseHelper.success(res, cachedProduct, "从缓存获取详情成功");
    }

    console.log(`[Products] 缓存未命中，从数据库查询 id: ${id}`);

    // 从数据库获取
    const result = await productDal.getProductById(id);
    if (result) {
      console.log(`[Products] 数据库查询结果:`, {
        id: result.id,
        name: result.name,
        price: result.price,
        hasImages: Array.isArray(result.images) && result.images.length > 0,
        imagesCount: result.images?.length || 0,
        hasDescription: !!result.description
      });

      // 检查是否有进行中的限时特惠
      const flashSale = await FlashSale.findOne({
        where: {
          productId: id,
          status: 'active',
          isActive: true,
          startTime: { [Op.lte]: new Date() },
          endTime: { [Op.gte]: new Date() }
        }
      });

      if (flashSale) {
        result.flashSalePrice = parseFloat(flashSale.salePrice).toFixed(2);
        result.originalPrice = parseFloat(flashSale.originalPrice).toFixed(2);
        result.flashSaleStock = flashSale.stockTotal - flashSale.stockSold;
        console.log(`[Products] 商品 ${id} 有特惠价格:`, result.flashSalePrice);
      }

      // 缓存结果
      await redisService.cacheProduct(result);

      // 异步记录浏览历史
      if (userId) {
        browsingHistoryDal.addRecord(userId, id, {
          name: result.name,
          image: result.image || result.images?.[0] || '',
          price: result.flashSalePrice || result.price
        }).catch(err => console.warn('[Products] 记录浏览历史异步失败:', err.message));
      }

      responseHelper.success(res, result, "获取详情成功");
    } else {
      console.warn(`[Products] 商品不存在, id: ${id}`);
      responseHelper.error(res, "商品不存在", 404);
    }
  } catch (error) {
    console.error(`[Products] 获取详情失败:`, error);
    responseHelper.error(res, "获取详情失败: " + error.message);
  }
});

// 设置库存预警阈值
router.put("/:id/stock-threshold", authenticateToken, requirePermission('product:edit'), async function (req, res) {
  try {
    const id = Number(req.params.id);
    if (isNaN(id) || id <= 0) return responseHelper.error(res, "id 不合法");
    
    const { stockAlertThreshold } = req.body;
    if (stockAlertThreshold === undefined) {
      return responseHelper.error(res, "库存预警阈值不能为空");
    }
    
    const pStockAlertThreshold = Math.floor(Number(stockAlertThreshold));
    if (isNaN(pStockAlertThreshold) || pStockAlertThreshold < 0) {
      return responseHelper.error(res, "库存预警阈值必须为非负整数");
    }
    
    await productDal.updateProduct(id, { stockAlertThreshold: pStockAlertThreshold });

    // 清除缓存
    await redisService.clearProductCache(id);

    responseHelper.success(res, {}, "设置库存预警阈值成功");
  } catch (error) {
    responseHelper.error(res, "设置库存预警阈值失败: " + error.message);
  }
});

module.exports = router;

var express = require('express');
var router = express.Router();
var responseHelper = require('../utils/responseHelper');
var elasticsearchService = require('../services/elasticsearchService');

// 初始化索引
router.post('/init-index', async function (req, res, next) {
  try {
    await elasticsearchService.initIndex();
    responseHelper.success(res, {}, "索引初始化成功");
  } catch (error) {
    responseHelper.error(res, "索引初始化失败: " + error.message);
  }
});

// 索引商品
router.post('/index/product', async function (req, res, next) {
  try {
    const product = req.body;
    
    if (!product) {
      return responseHelper.error(res, "商品信息不能为空");
    }
    
    const result = await elasticsearchService.indexProduct(product);
    if (result.success) {
      responseHelper.success(res, result, "商品索引成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "商品索引失败: " + error.message);
  }
});

// 批量索引商品
router.post('/index/bulk', async function (req, res, next) {
  try {
    const products = req.body.products;
    
    if (!products || !Array.isArray(products)) {
      return responseHelper.error(res, "商品列表不能为空");
    }
    
    const result = await elasticsearchService.bulkIndexProducts(products);
    if (result.success) {
      responseHelper.success(res, result, "批量商品索引成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "批量商品索引失败: " + error.message);
  }
});

// 删除商品索引
router.delete('/index/product/:id', async function (req, res, next) {
  try {
    const { id } = req.params;
    
    if (!id) {
      return responseHelper.error(res, "商品ID不能为空");
    }
    
    const result = await elasticsearchService.deleteProductIndex(id);
    if (result.success) {
      responseHelper.success(res, result, "商品索引删除成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "商品索引删除失败: " + error.message);
  }
});

// 搜索商品
router.get('/search', async function (req, res, next) {
  try {
    const query = req.query;
    const options = {
      page: parseInt(query.page) || 1,
      size: parseInt(query.size) || 10,
      sortBy: query.sortBy || 'createdAt',
      sortOrder: query.sortOrder || 'desc'
    };
    
    const result = await elasticsearchService.searchProducts(query, options);
    if (result.success) {
      responseHelper.success(res, result.data, "商品搜索成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "商品搜索失败: " + error.message);
  }
});

// 自动补全
router.get('/autocomplete', async function (req, res, next) {
  try {
    const { prefix } = req.query;
    
    if (!prefix) {
      return responseHelper.error(res, "搜索前缀不能为空");
    }
    
    const result = await elasticsearchService.autocomplete(prefix);
    if (result.success) {
      responseHelper.success(res, result.data, "自动补全成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "自动补全失败: " + error.message);
  }
});

// 健康检查
router.get('/health', async function (req, res, next) {
  try {
    const result = await elasticsearchService.healthCheck();
    if (result.success) {
      responseHelper.success(res, result.data, "健康检查成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "健康检查失败: " + error.message);
  }
});

module.exports = router;
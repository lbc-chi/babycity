var express = require('express');
var router = express.Router();
var responseHelper = require('../utils/responseHelper');
var logisticsService = require('../services/logisticsService');

// 生成运单号
router.post('/waybill/generate', async function (req, res, next) {
  try {
    const orderInfo = req.body;
    
    if (!orderInfo) {
      return responseHelper.error(res, "订单信息不能为空");
    }
    
    const result = await logisticsService.generateWaybill(orderInfo);
    if (result.success) {
      responseHelper.success(res, result, "生成运单号成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "生成运单号失败: " + error.message);
  }
});

// 查询物流轨迹
router.get('/track/:trackingNo', async function (req, res, next) {
  try {
    const { trackingNo } = req.params;
    const { shipperCode } = req.query;
    
    if (!trackingNo || !shipperCode) {
      return responseHelper.error(res, "运单号和物流公司代码不能为空");
    }
    
    const result = await logisticsService.getLogisticsTrack(trackingNo, shipperCode);
    if (result.success) {
      responseHelper.success(res, result, "查询物流轨迹成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "查询物流轨迹失败: " + error.message);
  }
});

// 批量查询物流轨迹
router.post('/track/batch', async function (req, res, next) {
  try {
    const { trackInfos } = req.body;
    
    if (!trackInfos || !Array.isArray(trackInfos)) {
      return responseHelper.error(res, "轨迹信息不能为空");
    }
    
    const result = await logisticsService.batchGetLogisticsTrack(trackInfos);
    if (result.success) {
      responseHelper.success(res, result, "批量查询物流轨迹成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "批量查询物流轨迹失败: " + error.message);
  }
});

// 获取物流公司列表
router.get('/shippers', async function (req, res, next) {
  try {
    const result = await logisticsService.getShipperList();
    if (result.success) {
      responseHelper.success(res, result, "获取物流公司列表成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "获取物流公司列表失败: " + error.message);
  }
});

// 预估运费
router.post('/fee/calculate', async function (req, res, next) {
  try {
    const params = req.body;
    
    if (!params) {
      return responseHelper.error(res, "参数不能为空");
    }
    
    const result = await logisticsService.calculateShippingFee(params);
    if (result.success) {
      responseHelper.success(res, result, "预估运费成功");
    } else {
      responseHelper.error(res, result.message);
    }
  } catch (error) {
    responseHelper.error(res, "预估运费失败: " + error.message);
  }
});

module.exports = router;
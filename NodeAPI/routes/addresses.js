var express = require('express');
var router = express.Router();
var addressDal = require('../repositories/address.repository');
var responseHelper = require('../utils/responseHelper');

// 获取用户的所有地址
router.get('/', async function(req, res, next) {
  try {
    const userId = req.query.userId || req.body.userId;
    if (!userId) {
      return responseHelper.error(res, "用户ID不能为空");
    }
    
    let result = await addressDal.getUserAddresses(userId);
    responseHelper.success(res, result, "获取地址列表成功");
  } catch (error) {
    responseHelper.error(res, "获取地址列表失败: " + error.message);
  }
})

// 根据ID获取地址
router.get('/:id', async function(req, res, next) {
  try {
    const id = req.params.id;
    let result = await addressDal.getAddressById(id);
    
    if (result) {
      responseHelper.success(res, result, "获取地址成功");
    } else {
      responseHelper.error(res, "地址不存在", 404);
    }
  } catch (error) {
    responseHelper.error(res, "获取地址失败: " + error.message);
  }
})

// 添加地址
router.post('/', async function(req, res, next) {
  try {
    const { userId, name, phone, province, city, district, detail, tag, isDefault = false } = req.body;
    
    if (!userId || !name || !phone || !province || !city || !district || !detail) {
      return responseHelper.error(res, "请填写完整的地址信息");
    }
    
    let result = await addressDal.addAddress({ userId, name, phone, province, city, district, detail, tag, isDefault });
    responseHelper.success(res, result, "添加地址成功");
  } catch (error) {
    responseHelper.error(res, "添加地址失败: " + error.message);
  }
})

// 更新地址
router.put('/:id', async function(req, res, next) {
  try {
    const id = req.params.id;
    const { userId, name, phone, province, city, district, detail, tag, isDefault = false } = req.body;
    
    if (!userId || !name || !phone || !province || !city || !district || !detail) {
      return responseHelper.error(res, "请填写完整的地址信息");
    }
    
    let result = await addressDal.updateAddress(id, { userId, name, phone, province, city, district, detail, tag, isDefault });
    responseHelper.success(res, result, "更新地址成功");
  } catch (error) {
    responseHelper.error(res, "更新地址失败: " + error.message);
  }
})

// 删除地址
router.delete('/:id', async function(req, res, next) {
  try {
    const id = req.params.id;
    let result = await addressDal.deleteAddress(id);
    
    if (result) {
      responseHelper.success(res, null, "删除地址成功");
    } else {
      responseHelper.error(res, "地址不存在", 404);
    }
  } catch (error) {
    responseHelper.error(res, "删除地址失败: " + error.message);
  }
})

// 设置默认地址
router.post('/:id/default', async function(req, res, next) {
  try {
    const id = req.params.id;
    const userId = req.body.userId;
    
    if (!userId) {
      return responseHelper.error(res, "用户ID不能为空");
    }
    
    let result = await addressDal.setDefaultAddress(userId, id);
    responseHelper.success(res, result, "设置默认地址成功");
  } catch (error) {
    responseHelper.error(res, "设置默认地址失败: " + error.message);
  }
})

module.exports = router;

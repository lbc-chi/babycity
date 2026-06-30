const express = require('express');
const router = express.Router();
const responseHelper = require('../utils/responseHelper');
const cartDal = require('../repositories/cart.repository');
const { authenticateToken } = require('../middlewares/auth');

// 所有购物车接口都需要登录
router.use(authenticateToken);

// 获取购物车列表
router.get('/list', async function (req, res, next) {
  try {
    const userId = req.user.id;

    const cartItems = await cartDal.getCartByUserId(userId);
    responseHelper.success(res, cartItems, "获取购物车列表成功");
  } catch (error) {
    responseHelper.error(res, "获取购物车列表失败: " + error.message);
  }
});

// 添加商品到购物车
router.post('/add', async function (req, res, next) {
  try {
    console.log('[Cart Add] 请求到达，user:', req.user);
    console.log('[Cart Add] body:', req.body);
    
    const userId = req.user.id;
    const { productId, spec, quantity = 1 } = req.body;
    
    if (!productId) {
      console.log('[Cart Add] productId 为空');
      return responseHelper.error(res, "商品ID不能为空");
    }
    
    console.log('[Cart Add] 调用 DAL，userId:', userId, 'productId:', productId);
    const result = await cartDal.addToCart(userId, productId, spec, quantity);
    console.log('[Cart Add] DAL 返回:', result);
    
    if (!result.success) {
      return responseHelper.error(res, result.message);
    }
    
    console.log('[Cart Add] 成功返回');
    responseHelper.success(res, result.data, result.message);
  } catch (error) {
    console.error('[Cart Add] 异常:', error);
    responseHelper.error(res, "添加到购物车失败: " + error.message);
  }
});

// 更新购物车项数量
router.put('/:id/quantity', async function (req, res, next) {
  try {
    const userId = req.user.id;
    const id = parseInt(req.params.id);
    const { quantity } = req.body;
    
    if (quantity === undefined) {
      return responseHelper.error(res, "数量不能为空");
    }
    
    // 验证该购物车项属于当前用户
    const cartItem = await cartDal.getCartItemById(id);
    if (!cartItem || cartItem.userId !== userId) {
      return responseHelper.error(res, "购物车项不存在");
    }
    
    const result = await cartDal.updateCartQuantity(id, quantity);
    
    if (!result.success) {
      return responseHelper.error(res, result.message);
    }
    
    responseHelper.success(res, result.data, result.message);
  } catch (error) {
    responseHelper.error(res, "更新数量失败: " + error.message);
  }
});

// 更新购物车项选中状态
router.put('/:id/selected', async function (req, res, next) {
  try {
    const userId = req.user.id;
    const id = parseInt(req.params.id);
    const { selected } = req.body;
    
    if (selected === undefined) {
      return responseHelper.error(res, "选中状态不能为空");
    }
    
    // 验证该购物车项属于当前用户
    const cartItem = await cartDal.getCartItemById(id);
    if (!cartItem || cartItem.userId !== userId) {
      return responseHelper.error(res, "购物车项不存在");
    }
    
    const result = await cartDal.updateCartSelected(id, selected);
    
    if (!result.success) {
      return responseHelper.error(res, result.message);
    }
    
    responseHelper.success(res, result.data, result.message);
  } catch (error) {
    responseHelper.error(res, "更新选中状态失败: " + error.message);
  }
});

// 批量更新购物车项选中状态
router.put('/batch/selected', async function (req, res, next) {
  try {
    const userId = req.user.id;
    const { selected } = req.body;
    
    if (selected === undefined) {
      return responseHelper.error(res, "选中状态不能为空");
    }
    
    const result = await cartDal.batchUpdateCartSelected(userId, selected);
    
    if (!result.success) {
      return responseHelper.error(res, result.message);
    }
    
    responseHelper.success(res, null, result.message);
  } catch (error) {
    responseHelper.error(res, "批量更新选中状态失败: " + error.message);
  }
});

// 从购物车移除商品
router.delete('/:id', async function (req, res, next) {
  try {
    const userId = req.user.id;
    const id = parseInt(req.params.id);
    
    // 验证该购物车项属于当前用户
    const cartItem = await cartDal.getCartItemById(id);
    if (!cartItem || cartItem.userId !== userId) {
      return responseHelper.error(res, "购物车项不存在");
    }
    
    const result = await cartDal.removeFromCart(id);
    
    if (!result.success) {
      return responseHelper.error(res, result.message);
    }
    
    responseHelper.success(res, null, result.message);
  } catch (error) {
    responseHelper.error(res, "移除商品失败: " + error.message);
  }
});

// 批量从购物车移除商品
router.post('/batch/remove', async function (req, res, next) {
  try {
    const userId = req.user.id;
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids)) {
      return responseHelper.error(res, "商品ID列表不能为空");
    }
    
    // 验证所有购物车项属于当前用户
    const validIds = await cartDal.getCartIdsByUserId(userId, ids);
    if (validIds.length === 0) {
      return responseHelper.error(res, "没有找到有效的购物车项");
    }
    
    const result = await cartDal.batchRemoveFromCart(validIds);
    
    if (!result.success) {
      return responseHelper.error(res, result.message);
    }
    
    responseHelper.success(res, null, result.message);
  } catch (error) {
    responseHelper.error(res, "批量移除商品失败: " + error.message);
  }
});

// 清空购物车
router.delete('/clear', async function (req, res, next) {
  try {
    const userId = req.user.id;
    
    const result = await cartDal.clearCart(userId);
    
    if (!result.success) {
      return responseHelper.error(res, result.message);
    }
    
    responseHelper.success(res, null, result.message);
  } catch (error) {
    responseHelper.error(res, "清空购物车失败: " + error.message);
  }
});

// 获取购物车选中的商品
router.get('/selected', async function (req, res, next) {
  try {
    const userId = req.user.id;
    
    const selectedItems = await cartDal.getSelectedCartItems(userId);
    responseHelper.success(res, selectedItems, "获取选中商品成功");
  } catch (error) {
    responseHelper.error(res, "获取选中商品失败: " + error.message);
  }
});

module.exports = router;

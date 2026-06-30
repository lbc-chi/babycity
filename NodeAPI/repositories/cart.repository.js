const { cart, product, image } = require('../models');
const { Op } = require('sequelize');
const cmsDal = require('./cms.repository');

function cartdal() {
    // 统一格式化购物车数据
    const formatCartItem = async (cartInstance) => {
        if (!cartInstance) return null;
        const cartData = cartInstance.toJSON ? cartInstance.toJSON() : cartInstance;

        // 如果 product 存在（通过 include 查询得到），则使用它
        let productInfo = null;
        if (cartData.product) {
            let productImage = '';
            if (cartData.product.images && cartData.product.images.length > 0) {
                // 按sort_order排序，取第一张图片
                const sortedImages = cartData.product.images.sort((a, b) => a.sort_order - b.sort_order);
                productImage = sortedImages[0].url;
            }

            // 检查是否有进行中的限时特惠
            const flashSale = await cmsDal.getActiveFlashSaleForProduct(cartData.product.id);
            const originalPrice = parseFloat(cartData.product.price);
            const salePrice = flashSale ? parseFloat(flashSale.salePrice) : originalPrice;

            productInfo = {
                id: cartData.product.id,
                name: cartData.product.name,
                price: salePrice,
                originalPrice: originalPrice,
                hasFlashSale: !!flashSale,
                flashSaleId: flashSale ? flashSale.id : null,
                images: [productImage]
            };
        }

        return {
            id: cartData.id,
            userId: cartData.userId,
            productId: cartData.productId,
            spec: cartData.spec,
            product: productInfo,
            quantity: cartData.quantity,
            selected: cartData.selected,
            createdAt: cartData.createdAt,
            updatedAt: cartData.updatedAt
        };
    };

    // 获取用户的购物车列表
    this.getCartByUserId = async function (userId) {
        try {
            const cartItems = await cart.findAll({
                where: { userId },
                include: [{
                    model: product,
                    as: 'product',
                    include: [{ model: image, as: 'images', attributes: ['url', 'sort_order'] }]
                }]
            });
            
            const formattedItems = await Promise.all(cartItems.map(formatCartItem));
            return formattedItems;
        } catch (error) {
            console.error(`Error fetching cart for user ${userId}:`, error);
            return [];
        }
    };
    
    // 获取当前用户拥有的购物车项ID列表
    this.getCartIdsByUserId = async function (userId, ids) {
        try {
            const cartItems = await cart.findAll({
                where: {
                    id: { [Op.in]: ids },
                    userId
                },
                attributes: ['id']
            });
            return cartItems.map(item => item.id);
        } catch (error) {
            console.error(`Error fetching cart IDs for user ${userId}:`, error);
            return [];
        }
    };
    
    // 根据ID获取购物车项
    this.getCartItemById = async function (id) {
        try {
            const cartItem = await cart.findOne({ 
                where: { id },
                include: [{
                    model: product,
                    as: 'product',
                    include: [{ model: image, as: 'images', attributes: ['url', 'sort_order'] }]
                }]
            });
            return await formatCartItem(cartItem);
        } catch (error) {
            console.error(`Error fetching cart item by ID ${id}:`, error);
            return null;
        }
    };
    
    // 添加商品到购物车
    this.addToCart = async function (userId, productId, spec, quantity = 1) {
        try {
            // 检查商品是否存在
            const productInfo = await product.findByPk(productId);
            if (!productInfo) {
                return { success: false, message: "商品不存在" };
            }
            
            // 检查购物车中是否已有该商品（带规格匹配）
            const existingItem = await cart.findOne({
                where: { userId, productId, spec: spec || null }
            });
            
            if (existingItem) {
                // 如果已存在，更新数量
                const newQuantity = existingItem.quantity + quantity;
                await existingItem.update({ quantity: newQuantity });
                return { success: true, message: "商品数量已更新", data: await this.getCartItemById(existingItem.id) };
            } else {
                // 如果不存在，添加新项
                const newItem = await cart.create({
                    userId,
                    productId,
                    spec: spec || null,
                    quantity
                });
                return { success: true, message: "商品已添加到购物车", data: await this.getCartItemById(newItem.id) };
            }
        } catch (error) {
            console.error(`Error adding to cart:`, error);
            return { success: false, message: "添加失败" };
        }
    };
    
    // 更新购物车项数量
    this.updateCartQuantity = async function (id, quantity) {
        try {
            if (quantity <= 0) {
                return this.removeFromCart(id);
            }
            
            const cartItem = await cart.findByPk(id);
            if (!cartItem) {
                return { success: false, message: "购物车项不存在" };
            }
            
            await cartItem.update({ quantity });
            return { success: true, message: "数量已更新", data: await this.getCartItemById(id) };
        } catch (error) {
            console.error(`Error updating cart quantity:`, error);
            return { success: false, message: "更新失败" };
        }
    };
    
    // 更新购物车项选中状态
    this.updateCartSelected = async function (id, selected) {
        try {
            const cartItem = await cart.findByPk(id);
            if (!cartItem) {
                return { success: false, message: "购物车项不存在" };
            }
            
            await cartItem.update({ selected });
            return { success: true, message: "状态已更新", data: await this.getCartItemById(id) };
        } catch (error) {
            console.error(`Error updating cart selected status:`, error);
            return { success: false, message: "更新失败" };
        }
    };
    
    // 批量更新购物车项选中状态
    this.batchUpdateCartSelected = async function (userId, selected) {
        try {
            await cart.update(
                { selected },
                { where: { userId } }
            );
            return { success: true, message: "批量更新成功" };
        } catch (error) {
            console.error(`Error batch updating cart selected status:`, error);
            return { success: false, message: "更新失败" };
        }
    };
    
    // 从购物车移除商品
    this.removeFromCart = async function (id) {
        try {
            const cartItem = await cart.findByPk(id);
            if (!cartItem) {
                return { success: false, message: "购物车项不存在" };
            }
            
            await cartItem.destroy();
            return { success: true, message: "商品已从购物车移除" };
        } catch (error) {
            console.error(`Error removing from cart:`, error);
            return { success: false, message: "移除失败" };
        }
    };
    
    // 批量从购物车移除商品
    this.batchRemoveFromCart = async function (ids) {
        try {
            await cart.destroy({
                where: { id: { [Op.in]: ids } }
            });
            return { success: true, message: "商品已批量移除" };
        } catch (error) {
            console.error(`Error batch removing from cart:`, error);
            return { success: false, message: "移除失败" };
        }
    };
    
    // 清空购物车
    this.clearCart = async function (userId) {
        try {
            await cart.destroy({
                where: { userId }
            });
            return { success: true, message: "购物车已清空" };
        } catch (error) {
            console.error(`Error clearing cart:`, error);
            return { success: false, message: "清空失败" };
        }
    };

    // 按商品ID列表移除购物车中的对应项（用于订单创建后清理）
    this.removeCartItemsByProductIds = async function (userId, productIds) {
        try {
            if (!Array.isArray(productIds) || productIds.length === 0) {
                return { success: true, message: "无需清理" };
            }
            const result = await cart.destroy({
                where: {
                    userId,
                    productId: { [Op.in]: productIds }
                }
            });
            return { success: true, message: `已清理 ${result} 个商品`, removedCount: result };
        } catch (error) {
            console.error(`Error removing cart items by product IDs:`, error);
            return { success: false, message: "清理失败" };
        }
    };
    
    // 获取购物车选中的商品
    this.getSelectedCartItems = async function (userId) {
        try {
            const cartItems = await cart.findAll({
                where: { userId, selected: true },
                include: [{
                    model: product,
                    as: 'product',
                    include: [{ model: image, as: 'images', attributes: ['url', 'sort_order'] }]
                }]
            });
            
            const formattedItems = await Promise.all(cartItems.map(formatCartItem));
            return formattedItems;
        } catch (error) {
            console.error(`Error fetching selected cart items:`, error);
            return [];
        }
    };
}

module.exports = new cartdal();

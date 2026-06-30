const product = require('../models').product;
const proType = require('../models').protype;
const imageModel = require('../models').image;
const Op = require('../models').Op;
const sequelize = require('../models').sequelize;
const imageDal = require('./image.repository');
const cart = require('../models').cart;
const comment = require('../models').comment;
const { FlashSale, RecommendItem } = require('../models');
const BrowsingHistory = require('../models').BrowsingHistory;

function parseIsup(value) {
  if (value === true || value === 'true' || value === 1 || value === '1') return 1;
  if (value === false || value === 'false' || value === 0 || value === '0') return 0;
  return null;
}

function productdal() {
  // 统一处理商品数据
  const formatProduct = (p) => {
    if (!p) return null;
    const productData = p.toJSON ? p.toJSON() : p;
    
    // 获取服务器基础URL
    const baseUrl = process.env.SERVER_BASE_URL || 'http://localhost:3000';
    
    // 处理图片：按sort_order排序，提取URL数组
    const images = (productData.images || [])
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(img => {
        const url = img.url;
        return url.startsWith('http') ? url : `${baseUrl}${url}`;
      });
    
    // 如果分类停用，商品强制下架
    const isup = productData.protype && productData.protype.isActive === false ? false : productData.isup;
    
    return {
      id: productData.id,
      name: productData.name,
      description: productData.description,
      brand: productData.brand,
      typeId: productData.protype_id,
      typeName: productData.protype ? productData.protype.name : "",
      price: productData.price,
      stock: productData.stock,
      stockAlertThreshold: productData.stockAlertThreshold || 10,
      isup: isup,
      images: images,
      image: images.length > 0 ? images[0] : '',
      shelfLife: productData.shelfLife,
      videoUrl: productData.videoUrl,
      createdAt: productData.createdAt,
      updatedAt: productData.updatedAt,
    };
  };

  this.addProduct = async function (model) {
    const { images, ...productData } = model;
    return await product.create(productData);
  };

  this.getProductById = async function (id) {
    const productRecord = await product.findOne({
      where: { id },
      include: [
        { model: proType, as: "protype", attributes: ["id", "name", "isActive"] },
        { model: imageModel, as: "images", attributes: ["url", "sort_order"] },
      ],
      attributes: ["id", "name", "description", "brand", "protype_id", "price", "stock", "isup", "shelfLife", "videoUrl", "created_at", "updated_at"],
    });
    return formatProduct(productRecord);
  };

  this.updateProduct = async function (id, updates) {
    const { images, ...productUpdates } = updates;
    return await product.update(productUpdates, { where: { id } });
  };

  this.updateProductsIsupByProtypeId = async function (protypeId, isup) {
    return await product.update({ isup }, { where: { protype_id: protypeId } });
  };

  this.deleteProduct = async function (id) {
    await cleanupProductDependencies([id]);
    return await product.destroy({ where: { id } });
  };

  this.batchDeleteProducts = async function (ids) {
    await cleanupProductDependencies(ids);
    return await product.destroy({ where: { id: ids } });
  };

  async function cleanupProductDependencies(ids) {
    for (const id of ids) {
      await imageDal.deleteImagesByProductId(id);
    }
    await cart.destroy({ where: { productId: ids } });
    await comment.destroy({ where: { productId: ids } });
    await BrowsingHistory.destroy({ where: { product_id: ids } });
    await FlashSale.destroy({ where: { productId: ids } });
    await RecommendItem.destroy({ where: { productId: ids } });
  }

  this.getProductPage = async function (params) {
    const curPage = parseInt(params.currentPage || params.page, 10) || 1;
    const pageSize = parseInt(params.pageSize, 10) || 10;

    const where = {};
    if (params.isup !== undefined && params.isup !== null && params.isup !== '') {
      where.isup = parseIsup(params.isup);
    }
    if (params.protype_id) {
      const protypeId = parseInt(params.protype_id, 10);
      if (!isNaN(protypeId) && protypeId > 0) where.protype_id = protypeId;
    }
    if (params.keyword) {
      where.name = { [Op.like]: `%${params.keyword}%` };
    }

    const { count, rows } = await product.findAndCountAll({
      include: [
        { model: proType, as: "protype", attributes: ["id", "name", "isActive"] },
        { model: imageModel, as: "images", attributes: ["url", "sort_order"] },
      ],
      attributes: ["id", "name", "description", "brand", "protype_id", "price", "stock", "isup", "shelfLife", "videoUrl", "created_at", "updated_at"],
      where,
      offset: (curPage - 1) * pageSize,
      limit: pageSize,
      order: [["created_at", "DESC"]],
      distinct: true,
    });

    return {
      list: rows.map(formatProduct),
      pagination: {
        total: count,
        page: curPage,
        limit: pageSize,
        pages: pageSize > 0 ? Math.ceil(count / pageSize) : 0,
      },
    };
  };

  this.addProductImages = async function (productId, images) {
    if (!productId || !Array.isArray(images) || images.length === 0) return [];
    const imageRecords = images.map((url, index) => ({
      product_id: productId,
      url,
      sort_order: index,
    }));
    return await imageModel.bulkCreate(imageRecords);
  };

  this.getTotalStock = async function () {
    return await product.sum('stock');
  };
// 获取库存预警的商品列表
  this.getStockAlerts = async function () {
    const alertProducts = await product.findAll({
      include: [
        { model: proType, as: "protype", attributes: ["id", "name", "isActive"] },
        { model: imageModel, as: "images", attributes: ["url", "sort_order"] },
      ],
      attributes: ["id", "name", "description", "brand", "protype_id", "price", "stock", "stockAlertThreshold", "isup", "shelfLife", "videoUrl", "created_at", "updated_at"],
      where: sequelize.literal('stock < stock_alert_threshold'),
      order: [["stock", "ASC"]]
    });
    return alertProducts.map(formatProduct);
  };

  // 扣减库存（支持批量操作）- 修复并发超卖问题
  // 使用原子更新 + 乐观锁确保不会超卖
  this.deductStock = async function (products) {
    if (!Array.isArray(products) || products.length === 0) {
      return { success: true, message: '无库存扣减需求' };
    }

    const transaction = await sequelize.transaction();
    try {
      const failedItems = [];

      for (const item of products) {
        const { productId, quantity } = item;
        if (!productId || !quantity || quantity <= 0) {
          throw new Error('商品ID和数量必须有效');
        }

        // 使用原子更新 + 乐观锁 (P1+P3 修复)
        // 在单个 UPDATE 中检查并扣减库存，确保原子性
        const [affected] = await product.update(
          { stock: sequelize.literal(`stock - ${quantity}`) },
          {
            where: {
              id: productId,
              stock: { [Op.gte]: quantity }  // 乐观锁：库存必须足够
            },
            transaction
          }
        );

        if (affected === 0) {
          // 更新失败，可能是库存不足或商品不存在
          const productRecord = await product.findOne({
            where: { id: productId },
            transaction,
            attributes: ['id', 'name', 'stock']
          });

          if (!productRecord) {
            failedItems.push({ productId, reason: '商品不存在' });
          } else if (productRecord.stock < quantity) {
            failedItems.push({ productId, reason: `库存不足（当前${productRecord.stock}，需要${quantity}）` });
          } else {
            failedItems.push({ productId, reason: '更新失败' });
          }
        }
      }

      // 如果有任何商品失败，回滚整个事务
      if (failedItems.length > 0) {
        await transaction.rollback();
        return {
          success: false,
          message: `库存扣减失败: ${failedItems.map(f => `${f.productId}(${f.reason})`).join(', ')}`,
          failedItems
        };
      }

      await transaction.commit();
      return { success: true, message: '库存扣减成功' };
    } catch (error) {
      await transaction.rollback();
      return { success: false, message: error.message };
    }
  };

  // 回滚库存（支持批量操作）
  this.rollbackStock = async function (products) {
    if (!Array.isArray(products) || products.length === 0) {
      return { success: true, message: '无库存回滚需求' };
    }

    // 开启事务
    const transaction = await sequelize.transaction();
    try {
      for (const item of products) {
        const { productId, quantity } = item;
        if (!productId || !quantity || quantity <= 0) {
          throw new Error('商品ID和数量必须有效');
        }

        // 查找商品
        const productRecord = await product.findOne({
          where: { id: productId },
          transaction
        });

        if (!productRecord) {
          throw new Error(`商品ID ${productId} 不存在`);
        }

        // 回滚库存
        await product.update(
          { stock: productRecord.stock + quantity },
          {
            where: { id: productId },
            transaction
          }
        );
      }

      // 提交事务
      await transaction.commit();
      return { success: true, message: '库存回滚成功' };
    } catch (error) {
      // 回滚事务
      await transaction.rollback();
      return { success: false, message: error.message };
    }
  };

  // 搜索商品（按关键词模糊查询）
  this.searchProducts = async function (keyword, options = {}) {
    try {
      const { page = 1, pageSize = 20, protype_id } = options;
      const offset = (page - 1) * pageSize;
      
      const where = {
        name: {
          [Op.like]: `%${keyword}%`
        },
        isup: true
      };

      if (protype_id) {
        where.protype_id = protype_id;
      }

      const { count, rows } = await product.findAndCountAll({
        where,
        include: [
          {
            model: imageModel,
            as: 'images',
            attributes: ['url', 'sort_order']
          }
        ],
        order: [['created_at', 'DESC']],
        limit: pageSize,
        offset
      });

      const formattedRows = rows.map(formatProduct);
      
      return {
        list: formattedRows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(pageSize),
          totalPages: Math.ceil(count / pageSize)
        }
      };
    } catch (error) {
      console.error(`Error searching products with keyword "${keyword}":`, error);
      return {
        list: [],
        pagination: { total: 0, page: 1, limit: 20, totalPages: 0 }
      };
    }
  };
};

module.exports = new productdal();

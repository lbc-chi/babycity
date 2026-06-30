const image = require('../models').image;

function imagedal() {
  /**
   * 批量创建图片记录
   * @param {Array} images - 图片数组，每个元素包含 { product_id, url, sort_order }
   * @returns {Promise<Array>} 创建的图片记录
   */
  this.bulkCreateImages = async function (images) {
    if (!Array.isArray(images) || images.length === 0) {
      return [];
    }
    return await image.bulkCreate(images);
  };

  /**
   * 根据商品ID获取图片列表
   * @param {number} productId - 商品ID
   * @returns {Promise<Array>} 图片列表，按sort_order排序
   */
  this.getImagesByProductId = async function (productId) {
    if (!productId) {
      return [];
    }
    return await image.findAll({
      where: { product_id: productId },
      order: [["sort_order", "ASC"], ["created_at", "ASC"]],
      attributes: ["id", "url", "sort_order", "created_at"]
    });
  };

  /**
   * 根据商品ID删除所有图片
   * @param {number} productId - 商品ID
   * @returns {Promise<number>} 删除的记录数
   */
  this.deleteImagesByProductId = async function (productId) {
    if (!productId) {
      return 0;
    }
    return await image.destroy({
      where: { product_id: productId }
    });
  };

  /**
   * 更新图片排序
   * @param {number} imageId - 图片ID
   * @param {number} sortOrder - 新的排序值
   * @returns {Promise<Array>} 更新结果
   */
  this.updateImageSortOrder = async function (imageId, sortOrder) {
    if (!imageId) {
      return [0];
    }
    return await image.update(
      { sort_order: sortOrder },
      { where: { id: imageId } }
    );
  };

  /**
   * 根据图片ID删除单张图片
   * @param {number} imageId - 图片ID
   * @returns {Promise<number>} 删除的记录数
   */
  this.deleteImageById = async function (imageId) {
    if (!imageId) {
      return 0;
    }
    return await image.destroy({
      where: { id: imageId }
    });
  };

  /**
   * 根据商品ID获取图片URL列表
   * @param {number} productId - 商品ID
   * @returns {Promise<Array>} 图片URL数组
   */
  this.getImageUrlsByProductId = async function (productId) {
    const images = await this.getImagesByProductId(productId);
    return images.map(img => img.url);
  };
}

module.exports = new imagedal();
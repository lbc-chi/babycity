const protype = require('../models').protype;
const product = require('../models').product;

function protypedal() {
  this.add = async function (model) {
    return await protype.create(model);
  };

  this.getPage = async function (page = 1, limit = 10) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const offset = (safePage - 1) * safeLimit;
    return await protype.findAndCountAll({
      order: [
        ["typenum", "ASC"],
        ["id", "DESC"],
      ],
      limit: safeLimit,
      offset,
    });
  };

  this.getById = async function (id) {
    return await protype.findOne({ where: { id } });
  };

  this.deleteById = async function (id) {
    return await protype.destroy({ where: { id } });
  };

  this.update = async function (model) {
    const { id, ...updates } = model;
    return await protype.update(updates, { where: { id } });
  };

  /** 某分类下商品数量（按 protype_id） */
  this.countProducts = async function (protypeId) {
    return await product.count({ where: { protype_id: protypeId } });
  };

  /** 所有分类下的商品总数 */
  this.countAllProducts = async function () {
    return await product.count({ where: { protype_id: { $ne: null } } });
  };
}

module.exports = new protypedal();

var express = require("express");
var router = express.Router();
var protypeDal = require('../repositories/protype.repository');
var productDal = require('../repositories/product.repository');
var responseHelper = require("../utils/responseHelper");

const toApiRow = (row, productCount) => {
  const j = row.toJSON ? row.toJSON() : row;
  return {
    id: j.id,
    name: j.name,
    sort: j.typenum,
    status: j.isActive ? "启用" : "停用",
    productCount: productCount ?? 0,
  };
};

// 分类列表
router.get("/", async function (req, res) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const result = await protypeDal.getPage(page, limit);

    const list = await Promise.all(
      result.rows.map(async (row) => {
        const cnt = await protypeDal.countProducts(row.id);
        return toApiRow(row, cnt);
      })
    );

    responseHelper.paginate(res, list, result.count, page, limit, "获取成功");
  } catch (error) {
    responseHelper.error(res, "获取失败: " + error.message);
  }
});

// 获取所有品牌列表（从商品中提取）- 必须在 /:id 路由之前
router.get("/brands", async function (req, res) {
  try {
    const { sequelize } = require('../models');

    // 查询所有非空的品牌，按名称分组统计商品数量
    const [brands] = await sequelize.query(
      `SELECT brand, COUNT(*) as productCount
       FROM tb_product
       WHERE brand IS NOT NULL AND brand != '' AND isup = 1
       GROUP BY brand
       ORDER BY productCount DESC`
    );

    if (brands.length === 0) {
      return responseHelper.success(res, [], "暂无品牌数据");
    }

    const list = brands.map((b, index) => ({
      id: index + 1,
      name: b.brand,
      productCount: parseInt(b.productCount),
      initial: (b.brand || "").charAt(0).toUpperCase()
    }));

    responseHelper.success(res, list, "获取成功");
  } catch (error) {
    responseHelper.error(res, "获取失败: " + error.message);
  }
});

// 获取单个分类
router.get("/:id", async function (req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return responseHelper.error(res, "id 不合法");
    const item = await protypeDal.getById(id);
    if (!item) return responseHelper.error(res, "未找到分类", 404);
    const cnt = await protypeDal.countProducts(id);
    responseHelper.success(res, toApiRow(item, cnt), "获取成功");
  } catch (error) {
    responseHelper.error(res, "获取失败: " + error.message);
  }
});

// 新增分类
router.post("/", async function (req, res) {
  try {
    const { name, sort = 1, status = "启用" } = req.body;
    if (!name) return responseHelper.error(res, "name 不能为空");
    const created = await protypeDal.add({
      name,
      typenum: sort,
      isActive: status === "启用",
    });
    responseHelper.success(res, toApiRow(created, 0), "新增成功");
  } catch (error) {
    responseHelper.error(res, "新增失败: " + error.message);
  }
});

// 更新分类
router.put("/:id", async function (req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return responseHelper.error(res, "id 不合法");
    const existing = await protypeDal.getById(id);
    if (!existing) return responseHelper.error(res, "未找到分类", 404);

    const { name, sort, status } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (sort !== undefined) updates.typenum = Number(sort);
    if (status !== undefined) updates.isActive = status === "启用";

    if (existing.isActive && updates.isActive === false) {
      await productDal.updateProductsIsupByProtypeId(id, false);
    }

    await protypeDal.update({ id, ...updates });
    const updated = await protypeDal.getById(id);
    const cnt = await protypeDal.countProducts(id);
    responseHelper.success(res, toApiRow(updated, cnt), "更新成功");
  } catch (error) {
    responseHelper.error(res, "更新失败: " + error.message);
  }
});

// 删除分类
router.delete("/:id", async function (req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return responseHelper.error(res, "id 不合法");
    await protypeDal.deleteById(id);
    responseHelper.success(res, {}, "删除成功");
  } catch (error) {
    responseHelper.error(res, "删除失败: " + error.message);
  }
});

module.exports = router;

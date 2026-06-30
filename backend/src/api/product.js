import BaseAPI from "./base";
import { ElMessage } from "element-plus";
class ProductAPI extends BaseAPI {
  constructor() {
    super("/products");
  }

  /**
   * 商品分页列表
   * @param {{ currentPage: number, pageSize: number }} params
   * 返回 data: { list, pagination: { total, page, limit, pages } }
   */
  async getList(data) {
    try {
      const res = await this.get("/list", data);
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取数据失败");
      throw error;
    }
  }

  /** 新增商品 body: { name, protype_id?, price, stock, isup } */
  async create(data) {
    try {
      const res = await this.post("/", data);
      if (res.code === 200) {
        ElMessage.success(res.message || "新增成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "新增失败");
      throw error;
    }
  }

  /** 编辑商品 */
  async update(id, data) {
    try {
      const res = await this.put(`/${id}`, data);
      if (res.code === 200) ElMessage.success(res.message || "更新成功");
      return res;
    } catch (error) {
      ElMessage.error(error.message || "更新失败");
      throw error;
    }
  }

  /** 删除商品 */
  async remove(id) {
    try {
      const res = await this.delete(`/${id}`);
      if (res.code === 200) ElMessage.success(res.message || "删除成功");
      return res;
    } catch (error) {
      ElMessage.error(error.message || "删除失败");
      throw error;
    }
  }

  /** 获取商品详情 */
  async getDetail(id) {
    try {
      const res = await this.get(`/${id}`);
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取商品详情失败");
      throw error;
    }
  }

  /** 获取总库存 */
  async getTotalStock() {
    try {
      const res = await this.get("/total-stock");
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取总库存失败");
      throw error;
    }
  }

  /** 获取库存预警信息 */
  async getStockAlerts() {
    try {
      const res = await this.get("/stock-alerts");
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取库存预警失败");
      throw error;
    }
  }

  /** 批量更新商品 */
  async batchUpdate(ids, data) {
    try {
      const res = await this.put("/batch-update", { ids, data });
      if (res.code === 200) ElMessage.success(res.message || "批量更新成功");
      return res;
    } catch (error) {
      ElMessage.error(error.message || "批量更新失败");
      throw error;
    }
  }

  /** 批量删除商品 */
  async batchDelete(ids) {
    try {
      const res = await this.delete("/batch", {}, { data: { ids } });
      if (res.code === 200) ElMessage.success(res.message || "批量删除成功");
      return res;
    } catch (error) {
      ElMessage.error(error.message || "批量删除失败");
      throw error;
    }
  }
}
export default new ProductAPI();

import BaseAPI from "./base";
import { ElMessage } from "element-plus";

class AdminAPI extends BaseAPI {
  constructor() {
    super("/admins");
  }

  /**
   * 获取仪表盘统计数据
   * 返回 data: { totalSales, totalOrders, totalStock, totalUsers }
   */
  async getDashboardStats() {
    try {
      const res = await this.get("/dashboard-stats");
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取仪表盘统计失败");
      throw error;
    }
  }
}

export default new AdminAPI();

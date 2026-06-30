import BaseAPI from "./base";
import { ElMessage } from "element-plus";

class StatisticsAPI extends BaseAPI {
  constructor() {
    super("");
  }

  async getRealtimeData() {
    try {
      const res = await this.get("/statistics/realtime");
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取实时数据失败");
      throw error;
    }
  }

  async getTrendDetail(period) {
    try {
      const res = await this.get("/statistics/trend-detail", { period });
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取趋势详情失败");
      throw error;
    }
  }

  async getRecentOrders(limit = 20) {
    try {
      const res = await this.get("/statistics/recent-orders", { limit });
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取最新订单失败");
      throw error;
    }
  }

  async getProductRanking(period, sortBy) {
    try {
      const res = await this.get("/statistics/product-ranking", { period, sortBy });
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取商品排行失败");
      throw error;
    }
  }
}

export default new StatisticsAPI();

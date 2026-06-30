import BaseAPI from "./base";
import { ElMessage } from "element-plus";

class CommentAPI extends BaseAPI {
  constructor() {
    super("/comments");
  }

  /**
   * 评论分页列表
   * @param {{ page: number, pageSize: number, status: string, productId: string, userId: string, orderId: string }} params
   * 返回 data: { list, total, page, pageSize }
   */
  async getList(data) {
    try {
      const res = await this.get("/list", data);
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取评论列表失败");
      throw error;
    }
  }

  /** 获取评论详情 */
  async getDetail(id) {
    try {
      const res = await this.get(`/${id}`);
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取评论详情失败");
      throw error;
    }
  }

  /** 更新评论状态 */
  async updateStatus(id, status) {
    try {
      const res = await this.put(`/${id}/status`, { status });
      if (res.code === 200) {
        ElMessage.success(res.message || "更新评论状态成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "更新评论状态失败");
      throw error;
    }
  }

  /** 删除评论 */
  async deleteComment(id) {
    try {
      const res = await this.delete(`/${id}`);
      if (res.code === 200) {
        ElMessage.success(res.message || "删除评论成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "删除评论失败");
      throw error;
    }
  }

  /** 获取订单的评论 */
  async getOrderComments(orderId) {
    try {
      const res = await this.get(`/order/${orderId}`);
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取订单评论失败");
      throw error;
    }
  }

    /** 获取商品评论 */
  async getProductComments(productId, data = {}) {
    try {
      const res = await this.get(`/product/${productId}`, data);
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取商品评论失败");
      throw error;
    }
  }

  /** 获取商品的评论统计 */
  async getProductCommentStats(productId) {
    try {
      const res = await this.get(`/product/${productId}/stats`);
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取商品评论统计失败");
      throw error;
    }
  }

  /** 获取评论统计 */
  async getStats() {
    try {
      const res = await this.get(`/stats`);
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取评论统计失败");
      throw error;
    }
  }
}

export default new CommentAPI();
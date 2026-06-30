import BaseAPI from "./base";
import { ElMessage } from "element-plus";

class OrderAPI extends BaseAPI {
  constructor() {
    super("/orders");
  }

  /**
   * 订单分页列表
   * @param {{ currentPage: number, pageSize: number, status: string, keyword: string, startDate: string, endDate: string }} params
   * 返回 data: { list, pagination: { total, page, limit, pages } }
   */
  async getList(data) {
    try {
      const res = await this.get("/list", data);
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取订单列表失败");
      throw error;
    }
  }

  /** 获取订单详情 */
  async getDetail(id) {
    try {
      const res = await this.get(`/${id}`);
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取订单详情失败");
      throw error;
    }
  }

  /** 更新订单状态 */
  async updateStatus(id, status) {
    try {
      const res = await this.put(`/${id}/status`, { status });
      if (res.code === 200) {
        ElMessage.success(res.message || "更新订单状态成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "更新订单状态失败");
      throw error;
    }
  }

  /** 发货操作 */
  async shipOrder(id, trackingNo, carrier = "顺丰速运") {
    try {
      const res = await this.post(`/${id}/ship`, { trackingNo, carrier });
      if (res.code === 200) {
        ElMessage.success(res.message || "发货成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "发货失败");
      throw error;
    }
  }

  /** 批量操作 */
  async batchOperation(action, orderIds) {
    try {
      const res = await this.post("/batch", { action, orderIds });
      if (res.code === 200) {
        ElMessage.success(res.message || "批量操作成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "批量操作失败");
      throw error;
    }
  }

  // ===== 退款管理 =====

  /** 获取退款订单列表（管理员） */
  async getRefundList(params = {}) {
    try {
      const res = await this.get("/admin/refund-list", params);
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取退款列表失败");
      throw error;
    }
  }

  /** 获取退款统计信息（管理员） */
  async getRefundStats() {
    try {
      const res = await this.get("/admin/refund-stats");
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取退款统计失败");
      throw error;
    }
  }

  /** 审核通过退款 */
  async approveRefund(orderId) {
    try {
      const res = await this.post(`/${orderId}/refund/approve`, {});
      if (res.code === 200) {
        ElMessage.success(res.message || "退款审核通过");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "审核失败");
      throw error;
    }
  }

  /** 拒绝退款 */
  async rejectRefund(orderId, remark) {
    try {
      const res = await this.post(`/${orderId}/refund/reject`, { remark });
      if (res.code === 200) {
        ElMessage.success(res.message || "已拒绝退款申请");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "拒绝失败");
      throw error;
    }
  }

  /** 撤销退款申请 */
  async cancelRefund(orderId) {
    try {
      const res = await this.post(`/${orderId}/refund/cancel`, {});
      if (res.code === 200) {
        ElMessage.success(res.message || "退款申请已撤销");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "撤销退款失败");
      throw error;
    }
  }

  /** 获取退款原因列表 */
  async getRefundReasons() {
    try {
      const res = await this.get("/refund/reasons");
      return res;
    } catch (error) {
      console.error("获取退款原因失败:", error);
      throw error;
    }
  }
}

export default new OrderAPI();
import BaseAPI from "./base";
import { ElMessage } from "element-plus";

class AddressAPI extends BaseAPI {
  constructor() {
    super("/addresses");
  }

  // 获取用户的所有地址
  async getAddresses(userId) {
    try {
      const res = await this.get("/", { userId });
      if (res.code === 200) {
        // 可以在这里处理数据
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取地址列表失败");
      throw error;
    }
  }

  // 根据ID获取地址
  async getAddress(id) {
    try {
      const res = await this.get(`/${id}`);
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取地址失败");
      throw error;
    }
  }

  // 添加地址
  async addAddress(data) {
    try {
      const res = await this.post("/", data);
      if (res.code === 200) {
        ElMessage.success("地址添加成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "添加地址失败");
      throw error;
    }
  }

  // 更新地址
  async updateAddress(id, data) {
    try {
      const res = await this.put(`/${id}`, data);
      if (res.code === 200) {
        ElMessage.success("地址更新成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "更新地址失败");
      throw error;
    }
  }

  // 删除地址
  async deleteAddress(id) {
    try {
      const res = await this.delete(`/${id}`);
      if (res.code === 200) {
        ElMessage.success("地址删除成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "删除地址失败");
      throw error;
    }
  }

  // 设置默认地址
  async setDefaultAddress(userId, addressId) {
    try {
      const res = await this.post(`/${addressId}/default`, { userId });
      if (res.code === 200) {
        ElMessage.success("默认地址设置成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "设置默认地址失败");
      throw error;
    }
  }
}

export default new AddressAPI();

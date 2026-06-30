import BaseAPI from "./base";
import { ElMessage } from "element-plus";

class CategoryAPI extends BaseAPI {
  constructor() {
    super("/categories");
  }

  async list(params = {}) {
    return await this.get("/", params);
  }

  async create(data) {
    try {
      const res = await this.post("/", data);
      if (res.code === 200) ElMessage.success(res.message || "新增成功");
      return res;
    } catch (error) {
      ElMessage.error(error.message || "新增失败");
      throw error;
    }
  }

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
}

export default new CategoryAPI();


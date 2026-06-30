import BaseAPI from "./base";
import { ElMessage } from "element-plus";
import request from "@/utils/request";
class UserAPI extends BaseAPI {
  constructor() {
    super("/users");
  }

  // 登录
  async login(data) {
    try {
      const res = await this.post("/login", data);
      if (res.code === 200) {
        if (res.data) {
          sessionStorage.setItem(
            "user",
            typeof res.data === "string" ? res.data : JSON.stringify(res.data),
          );
          if (res.data.token) {
            sessionStorage.setItem("token", res.data.token);
          }
        }
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "登录失败");
      throw error;
    }
  }
  // 退出登录
  async logout() {
    try {
      const res = await this.post('/logout')
      // 清除本地存储
      sessionStorage.removeItem('user')
      sessionStorage.removeItem('token')
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
      ElMessage.success('已退出登录')
      return res
    } catch (error) {
      ElMessage.error('退出失败')
      throw error
    }
  }

  // 修改密码
  async changePassword(data) {
    try {
      const res = await this.post("/changepwd", data);
      if (res.code === 200) {
        ElMessage.success("密码修改成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "修改密码失败");
      throw error;
    }
  }

  // 注册
  async register(data) {
    try {
      const res = await this.post("/register", data);
      if (res.code === 200) {
        ElMessage.success("注册成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "注册失败");
      throw error;
    }
  }

  // 获取用户详细信息
  async getProfile(userId) {
    try {
      const res = await this.get("/profile", { userId });
      if (res.code === 200) {
        // 更新sessionStorage中的用户信息
        if (res.data) {
          const currentUserStr = sessionStorage.getItem('user');
          if (currentUserStr) {
            const currentUser = JSON.parse(currentUserStr);
            const updatedUser = { ...currentUser, ...res.data };
            sessionStorage.setItem('user', JSON.stringify(updatedUser));
          }
        }
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取用户信息失败");
      throw error;
    }
  }

  // 更新用户信息
  async updateProfile(data) {
    try {
      const res = await this.put("/profile", data);
      if (res.code === 200) {
        ElMessage.success("个人信息更新成功");
        // 更新sessionStorage中的用户信息
        if (data) {
          const currentUserStr = sessionStorage.getItem('user');
          if (currentUserStr) {
            const currentUser = JSON.parse(currentUserStr);
            const updatedUser = { ...currentUser, ...data };
            sessionStorage.setItem('user', JSON.stringify(updatedUser));
          }
        }
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "更新用户信息失败");
      throw error;
    }
  }

  // 上传头像
  async uploadAvatar(data) {
    try {
      const res = await this.post("/avatar", data);
      if (res.code === 200) {
        ElMessage.success("头像上传成功");
        // 更新sessionStorage中的用户头像
        if (res.data && res.data.url) {
          const currentUserStr = sessionStorage.getItem('user');
          if (currentUserStr) {
            const currentUser = JSON.parse(currentUserStr);
            currentUser.avatar = res.data.url;
            sessionStorage.setItem('user', JSON.stringify(currentUser));
          }
        }
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "头像上传失败");
      throw error;
    }
  }

  // ==================== 管理员会员管理 API ====================
  
  // 获取会员列表（管理员）
  async getAdminUsers(params) {
    try {
      // 使用相对路径，让 request.js 的 baseURL 和 vite.config.js 的 proxy 自动处理
      const res = await request({
        method: "get",
        url: "/admin/users",
        params
      });
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取会员列表失败");
      throw error;
    }
  }

  // 获取会员详情（管理员）
  async getAdminUserDetail(userId) {
    try {
      const res = await request({
        method: "get",
        url: `/admin/users/${userId}`
      });
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取会员详情失败");
      throw error;
    }
  }

  // 更新会员状态（启用/禁用）
  async updateUserStatus(userId, status) {
    try {
      const res = await request({
        method: "put",
        url: `/admin/users/${userId}/status`,
        data: { status }
      });
      if (res.code === 200) {
        ElMessage.success("会员状态更新成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "更新会员状态失败");
      throw error;
    }
  }

  // 重置会员密码
  async resetUserPassword(userId) {
    try {
      const res = await request({
        method: "post",
        url: `/admin/users/${userId}/reset-password`
      });
      if (res.code === 200) {
        ElMessage.success("密码重置成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "重置密码失败");
      throw error;
    }
  }

  // 更新会员信息
  async updateMember(userId, data) {
    try {
      const res = await request({
        method: "put",
        url: `/admin/users/${userId}`,
        data
      });
      if (res.code === 200) {
        ElMessage.success("会员信息更新成功");
      }
      return res;
    } catch (error) {
      ElMessage.error(error.message || "更新会员信息失败");
      throw error;
    }
  }

  // 获取会员订单列表
  async getUserOrders(userId) {
    try {
      const res = await request({
        method: "get",
        url: `/admin/users/${userId}/orders`
      });
      return res;
    } catch (error) {
      ElMessage.error(error.message || "获取会员订单列表失败");
      throw error;
    }
  }
}
export default new UserAPI();

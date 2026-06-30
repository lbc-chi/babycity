import request from '@/utils/request'

const roleAPI = {
  // 获取角色列表
  async getRoles(params) {
    try {
      const res = await request({
        method: 'get',
        url: '/roles',
        params
      })
      return res
    } catch (error) {
      console.error('获取角色列表失败:', error)
      throw error
    }
  },

  // 创建角色
  async createRole(data) {
    try {
      const res = await request({
        method: 'post',
        url: '/roles',
        data
      })
      return res
    } catch (error) {
      console.error('创建角色失败:', error)
      throw error
    }
  },

  // 更新角色
  async updateRole(data) {
    try {
      const res = await request({
        method: 'put',
        url: `/roles/${data.id}`,
        data
      })
      return res
    } catch (error) {
      console.error('更新角色失败:', error)
      throw error
    }
  },

  // 删除角色
  async deleteRole(id) {
    try {
      const res = await request({
        method: 'delete',
        url: `/roles/${id}`
      })
      return res
    } catch (error) {
      console.error('删除角色失败:', error)
      throw error
    }
  },

  // 获取权限列表
  async getPermissions() {
    try {
      const res = await request({
        method: 'get',
        url: '/permissions'
      })
      return res
    } catch (error) {
      console.error('获取权限列表失败:', error)
      throw error
    }
  },

  // 获取角色权限
  async getRolePermissions(roleId) {
    try {
      const res = await request({
        method: 'get',
        url: `/roles/${roleId}/permissions`
      })
      return res
    } catch (error) {
      console.error('获取角色权限失败:', error)
      throw error
    }
  },

  // 分配权限
  async assignPermissions(data) {
    try {
      const res = await request({
        method: 'post',
        url: '/roles/assign-permissions',
        data
      })
      return res
    } catch (error) {
      console.error('分配权限失败:', error)
      throw error
    }
  },

  // 获取用户角色
  async getUserRoles(userId) {
    try {
      const res = await request({
        method: 'get',
        url: `/users/${userId}/roles`
      })
      return res
    } catch (error) {
      console.error('获取用户角色失败:', error)
      throw error
    }
  },

  // 分配用户角色
  async assignUserRoles(data) {
    try {
      const res = await request({
        method: 'post',
        url: '/admin/users/assign-roles',
        data
      })
      return res
    } catch (error) {
      console.error('分配用户角色失败:', error)
      throw error
    }
  }
}

export default roleAPI
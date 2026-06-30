<template>
  <div class="admin-management-container">
    <el-card class="mb-6">
      <template #header>
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">用户管理</h2>
          <el-button 
            type="primary" 
            @click="handleCreateAdmin"
            v-permission="'admin:create'"
          >
            <el-icon><Plus /></el-icon>
            新增用户
          </el-button>
        </div>
      </template>
      
      <!-- 搜索和筛选区域 -->
      <el-form :model="searchForm" label-width="80px" class="demo-form-inline">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="用户名">
              <el-input 
                v-model="searchForm.keyword" 
                placeholder="请输入用户名"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="角色">
              <el-select v-model="searchForm.role" placeholder="请选择角色" clearable>
                <el-option label="超级管理员" value="admin" />
                <el-option label="商家" value="merchant" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item>
              <el-button type="primary" @click="handleSearch">查询</el-button>
              <el-button @click="handleReset">重置</el-button>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      
      <!-- 管理员列表 -->
      <el-table 
        :data="adminList" 
        v-loading="loading"
        style="width: 100%"
      >
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="username" label="用户名" min-width="120" />
        <el-table-column prop="email" label="邮箱" min-width="150" />
        <el-table-column label="角色" width="120">
          <template #default="{ row }">
            <el-tag 
              :type="row.role === 'admin' ? 'success' : 'primary'"
            >
              {{ row.role === 'admin' ? '超级管理员' : '商家' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="150">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button 
              size="small" 
              @click="handleEditAdmin(row)"
              v-permission="'admin:edit'"
            >
              编辑
            </el-button>
            <el-button 
              size="small" 
              type="primary" 
              @click="handleAssignRole(row)"
              v-permission="'admin:assign'"
            >
              分配角色
            </el-button>
            <el-button 
              size="small" 
              type="danger" 
              @click="handleDeleteAdmin(row)"
              v-permission="'admin:delete'"
              :disabled="row.username === 'admin'"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 分页 -->
      <div class="mt-4 flex justify-end">
        <el-pagination
          v-model:current-page="pagination.current"
          v-model:page-size="pagination.size"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>
    
    <!-- 管理员编辑对话框 -->
    <el-dialog
      v-model="adminDialog.visible"
      :title="adminDialog.title"
      width="500px"
    >
      <el-form 
        ref="adminFormRef" 
        :model="adminForm" 
        :rules="adminRules"
        label-width="100px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="adminForm.username" placeholder="请输入用户名" :disabled="adminDialog.isEdit" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input 
            v-model="adminForm.password" 
            type="password" 
            placeholder="请输入密码" 
            :required="!adminDialog.isEdit"
          />
          <div v-if="adminDialog.isEdit" class="text-xs text-gray-500 mt-1">留空则不修改密码</div>
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="adminForm.email" placeholder="请输入邮箱" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="adminDialog.visible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmitAdmin">确认</el-button>
        </span>
      </template>
    </el-dialog>
    
    <!-- 角色分配对话框 -->
    <el-dialog
      v-model="roleDialog.visible"
      title="分配角色"
      width="500px"
    >
      <el-form 
        ref="roleFormRef" 
        :model="roleForm" 
        :rules="roleRules"
        label-width="100px"
      >
        <el-form-item label="角色" prop="roleId">
          <el-select v-model="roleForm.roleId" placeholder="请选择角色">
            <el-option v-for="role in roleList" :key="role.id" :label="role.name" :value="role.id" />
          </el-select>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="roleDialog.visible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmitRole">确认</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import request from '@/utils/request'

// 权限指令
const vPermission = {
  mounted(el, binding) {
    const hasPerm = checkPermission(binding.value)
    if (!hasPerm) {
      el.parentNode && el.parentNode.removeChild(el)
    }
  }
}

// 检查权限函数
const checkPermission = (permissionName) => {
  try {
    const userStr = sessionStorage.getItem('user')
    if (!userStr) return false
    
    const user = JSON.parse(userStr)
    const permissions = user.permissions || []
    
    // 如果是超级管理员，拥有所有权限
    if (user.role === 'superadmin') {
      return true
    }
    
    return permissions.includes(permissionName)
  } catch (error) {
    console.error('检查权限失败:', error)
    return false
  }
}

// 搜索表单
const searchForm = reactive({
  keyword: '',
  role: ''
})

// 分页配置
const pagination = reactive({
  current: 1,
  size: 10,
  total: 0
})

// 管理员列表
const adminList = ref([])
const loading = ref(false)

// 管理员对话框
const adminDialog = reactive({
  visible: false,
  title: '新增用户',
  isEdit: false
})

// 管理员表单
const adminForm = reactive({
  id: '',
  username: '',
  password: '',
  email: ''
})

// 表单验证规则
const adminRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 2, max: 50, message: '用户名长度在2到50个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6个字符', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ]
}

// 角色分配对话框
const roleDialog = reactive({
  visible: false,
  adminId: ''
})

// 角色表单
const roleForm = reactive({
  roleId: ''
})

// 角色验证规则
const roleRules = {
  roleId: [
    { required: true, message: '请选择角色', trigger: 'change' }
  ]
}

// 角色列表
const roleList = ref([])

// 格式化日期时间
const formatDateTime = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleString('zh-CN')
}

// 获取管理员列表
const fetchAdmins = async () => {
  try {
    loading.value = true
    const params = {
      page: pagination.current,
      pageSize: pagination.size,
      ...searchForm
    }
    
    const res = await request({
      method: 'get',
      url: '/admins/users',
      params
    })
    if (res.code === 200) {
      adminList.value = res.data.list || []
      pagination.total = res.data.pagination?.total || 0
    } else {
      ElMessage.error(res.message || '获取管理员列表失败')
    }
  } catch (error) {
    console.error('获取管理员列表失败:', error)
    ElMessage.error('获取管理员列表失败')
  } finally {
    loading.value = false
  }
}

// 获取角色列表
const fetchRoles = async () => {
  try {
    const res = await request({
      method: 'get',
      url: '/roles'
    })
    if (res.code === 200) {
      roleList.value = res.data.list || []
    }
  } catch (error) {
    console.error('获取角色列表失败:', error)
  }
}

// 搜索管理员
const handleSearch = () => {
  pagination.current = 1
  fetchAdmins()
}

// 重置搜索
const handleReset = () => {
  searchForm.keyword = ''
  searchForm.role = ''
  pagination.current = 1
  fetchAdmins()
}

// 分页大小变化
const handleSizeChange = (size) => {
  pagination.size = size
  pagination.current = 1
  fetchAdmins()
}

// 当前页变化
const handleCurrentChange = (page) => {
  pagination.current = page
  fetchAdmins()
}

// 新增管理员
const handleCreateAdmin = () => {
  adminDialog.visible = true
  adminDialog.title = '新增用户'
  adminDialog.isEdit = false
  
  // 重置表单
  Object.assign(adminForm, {
    id: '',
    username: '',
    password: '',
    email: ''
  })
}

// 编辑管理员
const handleEditAdmin = (row) => {
  adminDialog.visible = true
  adminDialog.title = '编辑用户'
  adminDialog.isEdit = true
  
  Object.assign(adminForm, {
    id: row.id,
    username: row.username,
    password: '',
    email: row.email || ''
  })
}

// 提交管理员表单
const handleSubmitAdmin = async () => {
  try {
    let res
    if (adminDialog.isEdit) {
      // 编辑管理员
      const updateData = {
        email: adminForm.email
      }
      if (adminForm.password) {
        updateData.password = adminForm.password
      }
      
      res = await request({
        method: 'put',
        url: `/admins/${adminForm.id}`,
        data: updateData
      })
    } else {
      // 创建管理员
      res = await request({
        method: 'post',
        url: '/admins/users',
        data: {
          username: adminForm.username,
          password: adminForm.password,
          email: adminForm.email
        }
      })
    }
    
    if (res.code === 200) {
      ElMessage.success(adminDialog.isEdit ? '用户更新成功' : '用户创建成功')
      adminDialog.visible = false
      fetchAdmins()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('操作失败:', error)
    ElMessage.error('操作失败')
  }
}

// 删除管理员
const handleDeleteAdmin = async (row) => {
  if (row.username === 'admin') {
    ElMessage.warning('超级管理员账号不能删除')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要删除用户"${row.username}"吗？此操作不可恢复。`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const res = await request({
      method: 'delete',
      url: `/admins/${row.id}`
    })
    if (res.code === 200) {
      ElMessage.success('用户删除成功')
      fetchAdmins()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除用户失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 分配角色
const handleAssignRole = async (row) => {
  roleDialog.visible = true
  roleDialog.adminId = row.id
  
  // 重置表单
  roleForm.roleId = ''
  
  // 获取角色列表
  await fetchRoles()
  
  // 设置当前角色
  if (row.role) {
    const role = roleList.value.find(r => r.name === row.role)
    if (role) {
      roleForm.roleId = role.id
    }
  }
}

// 提交角色分配
const handleSubmitRole = async () => {
  try {
    const res = await request({
      method: 'post',
      url: '/roles/assign-user',
      data: {
        userId: roleDialog.adminId,
        roleIds: [roleForm.roleId]
      }
    })
    
    if (res.code === 200) {
      ElMessage.success('角色分配成功')
      roleDialog.visible = false
      fetchAdmins()
    } else {
      ElMessage.error(res.message || '角色分配失败')
    }
  } catch (error) {
    console.error('角色分配失败:', error)
    ElMessage.error('角色分配失败')
  }
}

// 初始化
onMounted(() => {
  fetchAdmins()
  fetchRoles()
})
</script>

<style scoped>
.admin-management-container {
  padding: 20px;
}
</style>
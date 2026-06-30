<template>
  <div class="role-management-container">
    <el-card class="mb-6">
      <template #header>
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">角色管理</h2>
          <el-button 
            type="primary" 
            @click="handleCreateRole"
            v-permission="'role:create'"
          >
            <el-icon><Plus /></el-icon>
            新增角色
          </el-button>
        </div>
      </template>
      
      <!-- 搜索和筛选区域 -->
      <el-form :model="searchForm" label-width="80px" class="demo-form-inline">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="角色名称">
              <el-input 
                v-model="searchForm.keyword" 
                placeholder="请输入角色名称"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="数据范围">
              <el-select v-model="searchForm.dataScope" placeholder="请选择数据范围" clearable>
                <el-option label="全部数据" value="all" />
                <el-option label="自定义数据" value="custom" />
                <el-option label="仅本人数据" value="self" />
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
      
      <!-- 角色列表 -->
      <el-table 
        :data="roleList" 
        v-loading="loading"
        style="width: 100%"
      >
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="name" label="角色名称" min-width="120" />
        <el-table-column prop="description" label="角色描述" min-width="150" />
        <el-table-column label="数据范围" width="100">
          <template #default="{ row }">
            <el-tag 
              :type="row.dataScope === 'all' ? 'success' : row.dataScope === 'self' ? 'warning' : 'info'"
            >
              {{ dataScopeMap[row.dataScope] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="权限数量" width="100">
          <template #default="{ row }">
            {{ row.permissionCount || 0 }}
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="150">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button 
              size="small" 
              @click="handleEditRole(row)"
              v-permission="'role:edit'"
            >
              编辑
            </el-button>
            <el-button 
              size="small" 
              type="primary" 
              @click="handleAssignPermission(row)"
              v-permission="'role:assign'"
            >
              分配权限
            </el-button>
            <el-button 
              size="small" 
              type="success" 
              @click="handleAssignUser(row)"
              v-permission="'role:assign'"
            >
              分配用户
            </el-button>
            <el-button 
              size="small" 
              type="danger" 
              @click="handleDeleteRole(row)"
              v-permission="'role:delete'"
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
    
    <!-- 角色编辑对话框 -->
    <el-dialog
      v-model="roleDialog.visible"
      :title="roleDialog.title"
      width="500px"
    >
      <el-form 
        ref="roleFormRef" 
        :model="roleForm" 
        :rules="roleRules"
        label-width="100px"
      >
        <el-form-item label="角色名称" prop="name">
          <el-input v-model="roleForm.name" placeholder="请输入角色名称" />
        </el-form-item>
        <el-form-item label="角色描述" prop="description">
          <el-input 
            v-model="roleForm.description" 
            type="textarea" 
            :rows="3"
            placeholder="请输入角色描述"
          />
        </el-form-item>
        <el-form-item label="数据范围" prop="dataScope">
          <el-select v-model="roleForm.dataScope" placeholder="请选择数据范围">
            <el-option label="全部数据" value="all" />
            <el-option label="自定义数据" value="custom" />
            <el-option label="仅本人数据" value="self" />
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
    
    <!-- 权限分配对话框 -->
    <el-dialog
      v-model="permissionDialog.visible"
      title="分配权限"
      width="700px"
    >
      <div class="permission-tree">
        <el-tree
          ref="permissionTreeRef"
          :data="permissionTree"
          show-checkbox
          node-key="id"
          :props="treeProps"
          :default-checked-keys="checkedPermissions"
        />
      </div>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="permissionDialog.visible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmitPermission">确认</el-button>
        </span>
      </template>
    </el-dialog>
    
    <!-- 用户分配对话框 -->
    <el-dialog
      v-model="userDialog.visible"
      title="分配用户"
      width="700px"
    >
      <el-table 
        ref="userTableRef"
        :data="userList" 
        v-loading="userLoading"
        style="width: 100%"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="用户名" min-width="120" />
        <el-table-column prop="email" label="邮箱" min-width="150" />
        <el-table-column prop="role" label="当前角色" width="120">
          <template #default="{ row }">
            <el-tag size="small">{{ row.role || '无' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="150">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
      </el-table>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="userDialog.visible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmitUser">确认</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import roleAPI from '@/api/role'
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

// 数据范围映射
const dataScopeMap = {
  all: '全部数据',
  custom: '自定义数据',
  self: '仅本人数据'
}

// 搜索表单
const searchForm = reactive({
  keyword: '',
  dataScope: ''
})

// 分页配置
const pagination = reactive({
  current: 1,
  size: 10,
  total: 0
})

// 角色列表
const roleList = ref([])
const loading = ref(false)

// 角色对话框
const roleDialog = reactive({
  visible: false,
  title: '新增角色',
  isEdit: false
})

// 角色表单
const roleForm = reactive({
  id: '',
  name: '',
  description: '',
  dataScope: 'all'
})

// 表单验证规则
const roleRules = {
  name: [
    { required: true, message: '请输入角色名称', trigger: 'blur' },
    { min: 2, max: 50, message: '角色名称长度在2到50个字符', trigger: 'blur' }
  ],
  dataScope: [
    { required: true, message: '请选择数据范围', trigger: 'change' }
  ]
}

// 权限分配对话框
const permissionDialog = reactive({
  visible: false,
  roleId: ''
})

// 权限树数据
const permissionTree = ref([])
const checkedPermissions = ref([])
const permissionTreeRef = ref(null)
const treeProps = {
  label: 'name',
  children: 'children'
}

// 用户分配对话框
const userDialog = reactive({
  visible: false,
  roleId: ''
})

// 用户列表
const userList = ref([])
const userLoading = ref(false)
const userTableRef = ref(null)
// 选中的用户
const selectedUsers = ref([])

// 格式化日期时间
const formatDateTime = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleString('zh-CN')
}

// 获取角色列表
const fetchRoles = async () => {
  try {
    loading.value = true
    const params = {
      page: pagination.current,
      pageSize: pagination.size,
      ...searchForm
    }
    
    const res = await roleAPI.getRoles(params)
    if (res.code === 200) {
      roleList.value = res.data.list || []
      pagination.total = res.data.pagination?.total || 0
    } else {
      ElMessage.error(res.message || '获取角色列表失败')
    }
  } catch (error) {
    console.error('获取角色列表失败:', error)
    ElMessage.error('获取角色列表失败')
  } finally {
    loading.value = false
  }
}

// 获取权限树
const fetchPermissions = async () => {
  try {
    const res = await roleAPI.getPermissions()
    if (res.code === 200) {
      // 按模块分组权限
      const modules = {}
      res.data.forEach(permission => {
        const module = permission.module || 'other'
        if (!modules[module]) {
          modules[module] = {
            id: `module-${module}`,
            name: `${module}模块`,
            children: []
          }
        }
        modules[module].children.push({
          id: permission.id,
          name: permission.description || permission.name
        })
      })
      
      permissionTree.value = Object.values(modules)
    }
  } catch (error) {
    console.error('获取权限列表失败:', error)
  }
 
}

// 获取角色权限
const fetchRolePermissions = async (roleId) => {
  try {
    const res = await roleAPI.getRolePermissions(roleId)
    if (res.code === 200) {
      checkedPermissions.value = res.data.map(p => p.id)
    }
  } catch (error) {
    console.error('获取角色权限失败:', error)
  }
}

// 搜索角色
const handleSearch = () => {
  pagination.current = 1
  fetchRoles()
}

// 重置搜索
const handleReset = () => {
  searchForm.keyword = ''
  searchForm.dataScope = ''
  pagination.current = 1
  fetchRoles()
}

// 分页大小变化
const handleSizeChange = (size) => {
  pagination.size = size
  pagination.current = 1
  fetchRoles()
}

// 当前页变化
const handleCurrentChange = (page) => {
  pagination.current = page
  fetchRoles()
}

// 新增角色
const handleCreateRole = () => {
  roleDialog.visible = true
  roleDialog.title = '新增角色'
  roleDialog.isEdit = false
  
  // 重置表单
  Object.assign(roleForm, {
    id: '',
    name: '',
    description: '',
    dataScope: 'all'
  })
}

// 编辑角色
const handleEditRole = (row) => {
  roleDialog.visible = true
  roleDialog.title = '编辑角色'
  roleDialog.isEdit = true
  
  Object.assign(roleForm, {
    id: row.id,
    name: row.name,
    description: row.description,
    dataScope: row.dataScope
  })
}

// 提交角色表单
const handleSubmitRole = async () => {
  try {
    let res
    if (roleDialog.isEdit) {
      res = await roleAPI.updateRole(roleForm)
    } else {
      res = await roleAPI.createRole(roleForm)
    }
    
    if (res.code === 200) {
      ElMessage.success(roleDialog.isEdit ? '角色更新成功' : '角色创建成功')
      roleDialog.visible = false
      fetchRoles()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('操作失败:', error)
    ElMessage.error('操作失败')
  }
}

// 删除角色
const handleDeleteRole = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除角色"${row.name}"吗？此操作不可恢复。`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const res = await roleAPI.deleteRole(row.id)
    if (res.code === 200) {
      ElMessage.success('角色删除成功')
      fetchRoles()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除角色失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 分配权限
const handleAssignPermission = async (row) => {
  permissionDialog.visible = true
  permissionDialog.roleId = row.id
  
  // 获取权限树和当前角色的权限
  await Promise.all([
    fetchPermissions(),
    fetchRolePermissions(row.id)
  ])
}

// 提交权限分配
const handleSubmitPermission = async () => {
  try {
    const treeRef = permissionTreeRef.value
    const checkedKeys = treeRef.getCheckedKeys()
    const halfCheckedKeys = treeRef.getHalfCheckedKeys()
    const allCheckedKeys = [...checkedKeys, ...halfCheckedKeys]
    
    // 过滤掉模块节点
    const permissionIds = allCheckedKeys.filter(key => !key.startsWith('module-'))
    
    const res = await roleAPI.assignPermissions({
      roleId: permissionDialog.roleId,
      permissionIds
    })
    
    if (res.code === 200) {
      ElMessage.success('权限分配成功')
      permissionDialog.visible = false
    } else {
      ElMessage.error(res.message || '权限分配失败')
    }
  } catch (error) {
    console.error('权限分配失败:', error)
    ElMessage.error('权限分配失败')
  }
}

// 分配用户
const handleAssignUser = async (row) => {
  userDialog.visible = true
  userDialog.roleId = row.id
  
  // 获取用户列表
  await fetchUsers()
}

// 获取用户列表
const fetchUsers = async () => {
  try {
    userLoading.value = true
    const res = await request({
      method: 'get',
      url: '/admins/users'
    })
    if (res.code === 200) {
      userList.value = res.data.list || []
    } else {
      ElMessage.error(res.message || '获取用户列表失败')
    }
  } catch (error) {
    console.error('获取用户列表失败:', error)
    ElMessage.error('获取用户列表失败')
  } finally {
    userLoading.value = false
  }
}

// 处理表格选择变化
const handleSelectionChange = (selection) => {
  selectedUsers.value = selection
  console.log('Selected users:', selectedUsers.value)
}

// 提交用户分配
const handleSubmitUser = async () => {
  try {
    if (selectedUsers.value.length === 0) {
      ElMessage.warning('请选择要分配的用户')
      return
    }
    
    const userIds = selectedUsers.value.map(user => user.id)
    
    // 为每个用户分配角色
    const promises = userIds.map(userId => {
      return roleAPI.assignUserRoles({
        userId,
        roleIds: [userDialog.roleId]
      })
    })
    
    const results = await Promise.all(promises)
    
    // 检查所有请求是否成功
    const allSuccess = results.every(res => res.code === 200)
    
    if (allSuccess) {
      ElMessage.success('用户分配成功')
      userDialog.visible = false
      // 清空选中状态
      selectedUsers.value = []
    } else {
      ElMessage.error('部分用户分配失败')
    }
  } catch (error) {
    console.error('用户分配失败:', error)
    ElMessage.error('用户分配失败')
  }
}

// 初始化
onMounted(() => {
  fetchRoles()
})
</script>

<style scoped>
.role-management-container {
  padding: 20px;
}

.permission-tree {
  max-height: 400px;
  overflow-y: auto;
}

:deep(.el-tree-node__content) {
  height: 36px;
}

:deep(.el-tree-node__label) {
  font-size: 14px;
}
</style>
<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4">
    <div class="max-w-4xl mx-auto">
      <!-- 面包屑导航 -->
      <el-breadcrumb separator="/" class="mb-6">
        <el-breadcrumb-item :to="{ path: '/main/dashboard' }">首页</el-breadcrumb-item>
        <el-breadcrumb-item>个人中心</el-breadcrumb-item>
      </el-breadcrumb>

      <!-- 页面标题 -->
      <div class="mb-8 text-center">
        <h1 class="text-3xl font-bold text-gray-900 mb-2">个人中心</h1>
        <p class="text-gray-600">管理您的账户信息和个性化设置</p>
      </div>

      <!-- 个人信息卡片 -->
      <el-card class="mb-8 overflow-hidden border-0 shadow-lg transition-all duration-300 hover:shadow-xl">
        <div class="bg-gradient-to-r from-blue-600 to-purple-600 h-32 relative">
          <div class="absolute bottom-0 left-6 transform translate-y-1/2">
            <div class="w-24 h-24 rounded-full bg-white border-4 border-white shadow-lg overflow-hidden relative">
              <img 
                v-if="userInfo.avatar" 
                :src="userInfo.avatar" 
                alt="头像" 
                class="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
              />
              <div v-else class="w-full h-full bg-gradient-to-r from-blue-400 to-purple-400 flex items-center justify-center">
                <el-icon :size="48" class="text-white"><User /></el-icon>
              </div>
              <div v-if="editMode" class="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-300">
                <el-upload
                  class="avatar-uploader"
                  action="/api/products/upload"
                  name="file"
                  :show-file-list="false"
                  :on-success="handleAvatarUpload"
                  :before-upload="beforeAvatarUpload"
                  :headers="getUploadHeaders()"
                >
                  <el-button type="primary" size="small" circle>
                    <el-icon><Camera /></el-icon>
                  </el-button>
                </el-upload>
              </div>
            </div>
          </div>
        </div>
        <div class="pt-16 px-6 pb-6">
          <div class="ml-20">
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-2xl font-bold text-gray-900">{{ userInfo.username || '管理员' }}</h3>
              <el-button type="primary" size="small" @click="editMode ? saveUserInfo() : (editMode = true)" :icon="editMode ? 'Check' : 'Edit'">
                {{ editMode ? '保存' : '编辑' }}
              </el-button>
            </div>
            <p class="text-blue-600 font-medium mb-4">超级管理员</p>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg transition-all duration-300 hover:bg-gray-100">
                <div class="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <el-icon class="text-blue-600"><Phone /></el-icon>
                </div>
                <div class="flex-1">
                  <p class="text-sm text-gray-500">手机号</p>
                  <el-input v-if="editMode" v-model="editForm.phone" placeholder="请输入手机号" class="mt-1" />
                  <p v-else class="font-medium">{{ userInfo.phone || '138****0000' }}</p>
                </div>
              </div>
              <div class="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg transition-all duration-300 hover:bg-gray-100">
                <div class="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                  <el-icon class="text-purple-600"><Message /></el-icon>
                </div>
                <div class="flex-1">
                  <p class="text-sm text-gray-500">邮箱</p>
                  <el-input v-if="editMode" v-model="editForm.email" placeholder="请输入邮箱" class="mt-1" />
                  <p v-else class="font-medium">{{ userInfo.email || 'admin@xxx.com' }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-card>


    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { User, Phone, Message, Setting, Check, Camera, Edit } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import userAPI from '@/api/user'
import { getUploadHeaders } from '@/utils/auth'

// 用户信息
const userInfo = reactive({
  id: '',
  username: '',
  phone: '',
  email: '',
  avatar: ''
})

// 编辑模式
const editMode = ref(false)

// 编辑表单
const editForm = reactive({
  phone: '',
  email: '',
  avatar: ''
})



// 获取用户信息
const getUserInfo = async () => {
  try {
    const userStr = sessionStorage.getItem('user')
    if (userStr) {
      const user = JSON.parse(userStr)
      userInfo.id = user.id || ''
      userInfo.username = user.username || ''
      userInfo.phone = user.phone || ''
      userInfo.email = user.email || ''
      userInfo.avatar = user.avatar || ''
      
      // 从API获取最新的用户信息
      if (user.id) {
        const res = await userAPI.getProfile(user.id)
        if (res.code === 200 && res.data) {
          userInfo.username = res.data.username || userInfo.username
          userInfo.phone = res.data.phone || userInfo.phone
          userInfo.email = res.data.email || userInfo.email
          userInfo.avatar = res.data.avatar || userInfo.avatar
        }
      }
      
      // 初始化编辑表单
      initEditForm()
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
  }
}

// 初始化编辑表单
const initEditForm = () => {
  editForm.phone = userInfo.phone || ''
  editForm.email = userInfo.email || ''
  editForm.avatar = userInfo.avatar || ''
}

// 头像上传前验证
const beforeAvatarUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  const isLt2M = file.size / 1024 / 1024 < 2
  
  if (!isImage) {
    ElMessage.error('只能上传图片文件!')
    return false
  }
  if (!isLt2M) {
    ElMessage.error('图片大小不能超过 2MB!')
    return false
  }
  return true
}

// 头像上传成功处理
const handleAvatarUpload = (response, file, fileList) => {
  console.log('头像上传响应:', response)
  console.log('上传的文件:', file)
  if (response && response.code === 200) {
    if (response.data && response.data.url) {
      let imageUrl = response.data.url
      // 确保图片路径正确，移除可能的/api前缀
      if (imageUrl.startsWith('/api')) {
        imageUrl = imageUrl.substring(4)
      }
      userInfo.avatar = imageUrl
      editForm.avatar = imageUrl
      ElMessage.success('头像上传成功')
    } else if (response.url) {
      let imageUrl = response.url
      // 确保图片路径正确，移除可能的/api前缀
      if (imageUrl.startsWith('/api')) {
        imageUrl = imageUrl.substring(4)
      }
      userInfo.avatar = imageUrl
      editForm.avatar = imageUrl
      ElMessage.success('头像上传成功')
    } else {
      ElMessage.error('头像上传失败：返回数据格式错误')
    }
  } else {
    ElMessage.error('头像上传失败：' + (response?.message || '未知错误'))
  }
}

// 保存用户信息
const saveUserInfo = async () => {
  try {
    if (!userInfo.id) {
      ElMessage.error('用户ID不存在')
      return
    }
    
    const updateData = {
      id: userInfo.id,
      phone: editForm.phone,
      email: editForm.email,
      avatar: editForm.avatar
    }
    
    const res = await userAPI.updateProfile(updateData)
    if (res.code === 200) {
      // 更新本地存储的用户信息
      const userStr = sessionStorage.getItem('user')
      if (userStr) {
        const user = JSON.parse(userStr)
        user.phone = editForm.phone
        user.email = editForm.email
        user.avatar = editForm.avatar
        sessionStorage.setItem('user', JSON.stringify(user))
        
        // 触发自定义事件，通知MainLayout.vue更新用户信息
        window.dispatchEvent(new Event('userInfoUpdated'))
      }
      
      ElMessage.success('个人信息更新成功')
      editMode.value = false
    } else {
      ElMessage.error(res.message || '个人信息更新失败')
    }
  } catch (error) {
    console.error('更新个人信息失败:', error)
    ElMessage.error('个人信息更新失败')
  }
}



// 组件挂载时初始化
onMounted(() => {
  getUserInfo()
})
</script>

<style scoped>
/* 自定义样式 */

/* 卡片悬停效果 */
.shadow-lg:hover {
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  transition: box-shadow 0.3s ease;
}

/* 表单样式 */
.space-y-8 :deep(.el-form-item) {
  margin-bottom: 2rem;
}

/* 按钮样式 */
:deep(.el-button) {
  transition: all 0.3s ease;
}

:deep(.el-button:hover) {
  transform: translateY(-1px);
}

/* 开关样式 */
:deep(.el-switch) {
  transition: all 0.3s ease;
}

/* 复选框样式 */
:deep(.el-checkbox) {
  transition: all 0.3s ease;
}

:deep(.el-checkbox:hover) {
  transform: translateY(-1px);
}

/* 选择器样式 */
:deep(.el-select) {
  transition: all 0.3s ease;
}

:deep(.el-select:hover) {
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.1);
}

/* 单选按钮样式 */
:deep(.el-radio-button) {
  transition: all 0.3s ease;
}

:deep(.el-radio-button:hover) {
  transform: translateY(-1px);
}

/* 响应式调整 */
@media (max-width: 768px) {
  .grid-cols-2 {
    grid-template-columns: 1fr;
  }
  
  .ml-20 {
    margin-left: 0;
    text-align: center;
  }
  
  .absolute {
    left: 50%;
    transform: translate(-50%, 50%);
  }
}
</style>

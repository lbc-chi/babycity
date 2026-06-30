<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-8">
    <div class="max-w-6xl mx-auto">
      <!-- 面包屑导航 -->
      <el-breadcrumb separator="/" class="mb-6">
        <el-breadcrumb-item :to="{ path: '/main/dashboard' }">首页</el-breadcrumb-item>
        <el-breadcrumb-item>个人中心</el-breadcrumb-item>
        <el-breadcrumb-item>{{ currentTabName }}</el-breadcrumb-item>
      </el-breadcrumb>

      <!-- 页面标题 -->
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 mb-2">个人中心</h1>
        <p class="text-gray-600">欢迎回来，查看系统概览和个人信息</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <!-- 左侧：导航菜单 -->
        <div class="lg:col-span-1">
          <el-card class="border-0 shadow-lg backdrop-blur-sm bg-white/90 sticky top-8">
            <template #header>
              <div class="flex items-center">
                <el-icon :size="24" class="mr-3 text-blue-600"><UserFilled /></el-icon>
                <span class="text-xl font-semibold text-gray-900">个人中心</span>
              </div>
            </template>
            
            <div class="text-center mb-6">
              <div class="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 text-white mb-4 shadow-lg overflow-hidden">
                <img 
                  v-if="userInfo.avatar" 
                  :src="userInfo.avatar" 
                  alt="头像" 
                  class="w-full h-full object-cover"
                />
                <el-icon v-else :size="40"><User /></el-icon>
              </div>
              <h3 class="text-lg font-semibold text-gray-900">{{ userInfo.username || '用户' }}</h3>
              <p class="text-gray-500 text-sm mt-1">{{ userInfo.email || '未设置邮箱' }}</p>
            </div>

            <el-menu
              :default-active="activeMenu"
              class="border-0"
              @select="handleMenuSelect"
            >
              <el-menu-item index="profile">
                <el-icon><User /></el-icon>
                <span>个人中心</span>
              </el-menu-item>
              <el-menu-item index="security">
                <el-icon><Lock /></el-icon>
                <span>安全设置</span>
              </el-menu-item>
            </el-menu>
          </el-card>
        </div>

        <!-- 右侧：内容区域 -->
        <div class="lg:col-span-3">
          <router-view />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { 
  User, 
  UserFilled, 
  Lock, 
  Location, 
  Document 
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()

// 用户信息
const userInfo = ref({
  id: '',
  username: '',
  email: '',
  phone: '',
  avatar: ''
})

// 获取当前激活的菜单
const activeMenu = computed(() => {
  const path = route.path
  if (path.includes('/profiles/profile')) return 'profile'
  if (path.includes('/profiles/security')) return 'security'
  return 'profile'
})

// 获取当前标签页名称
const currentTabName = computed(() => {
  switch (activeMenu.value) {
    case 'profile': return '个人中心'
    case 'security': return '安全设置'
    default: return '个人中心'
  }
})

// 菜单选择处理
const handleMenuSelect = (index) => {
  router.push(`/main/profiles/${index}`)
}

// 获取用户信息
const getUserInfo = () => {
  try {
    const userStr = sessionStorage.getItem('user')
    if (userStr) {
      const user = JSON.parse(userStr)
      userInfo.value = {
        id: user.id || '',
        username: user.username || '',
        email: user.email || '',
        phone: user.phone || '',
        avatar: user.avatar || ''
      }
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
  }
}

// 组件挂载时获取用户信息
onMounted(() => {
  getUserInfo()
})
</script>

<style scoped>
:deep(.el-card) {
  @apply backdrop-blur-sm bg-white/90 border-0;
}

:deep(.el-menu) {
  @apply border-0;
}

:deep(.el-menu-item) {
  @apply h-12 mb-1 rounded-lg;
}

:deep(.el-menu-item.is-active) {
  @apply bg-blue-50 text-blue-600;
}

:deep(.el-menu-item:hover) {
  @apply bg-gray-50;
}
</style>

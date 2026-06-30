<template>
  <div class="flex h-screen">
    
    <!-- 左侧菜单 -->
    <el-menu
      :default-active="activeMenu"
      :class="[tabsStore.menuCollapsed ? '!w-16' : '!w-64']"
      :collapse="tabsStore.menuCollapsed"
      :collapse-transition="false"
      @select="handleMenuSelect"
    >
      <!-- Logo区域 - 折叠时只显示图标，展开时显示图标+文字 -->
      <div class="h-16 flex items-center border-b bg-gradient-to-r from-blue-500 to-purple-600" :class="[tabsStore.menuCollapsed ? 'justify-center px-0' : 'px-4']">
        <div class="flex items-center" :class="[tabsStore.menuCollapsed ? 'flex-col' : '']">
          <el-icon :size="28" class="text-white">
            <ShoppingTrolley />
          </el-icon>
          <span v-if="!tabsStore.menuCollapsed" class="ml-2 text-2xl font-black text-white truncate tracking-wider">{{ systemName }}</span>
        </div>
      </div>

      <!-- 菜单项 -->
      <!-- 1. 数据大屏 - 首页概览 -->
      <el-menu-item index="/main/data-screen">
        <el-icon><Monitor /></el-icon>
        <template #title>
          <span class="ml-2">数据大屏</span>
        </template>
      </el-menu-item>

      <!-- 2. 商品管理 - 核心业务模块 -->
      <el-sub-menu index="/main/product" v-if="hasAnyPermission(['product:view', 'product:create', 'product:edit', 'product:delete'])">
        <template #title>
          <el-icon><Goods /></el-icon>
          <span class="ml-2">商品管理</span>
        </template>
        <el-menu-item index="/main/product/list" v-if="hasPermission('product:view')">商品列表</el-menu-item>
        <el-menu-item index="/main/product/category" v-if="hasPermission('category:view')">商品分类</el-menu-item>
      </el-sub-menu>

      <!-- 3. 订单管理 - 核心业务模块 -->
      <el-sub-menu index="/main/order" v-if="hasAnyPermission(['order:view', 'order:detail', 'order:status:update'])">
        <template #title>
          <el-icon><List /></el-icon>
          <span class="ml-2">订单管理</span>
        </template>
        <el-menu-item index="/main/order">订单列表</el-menu-item>
        <el-menu-item index="/main/order/refund">退款管理</el-menu-item>
      </el-sub-menu>

      <!-- 4. 会员管理 - 核心业务模块（含宝宝信息子菜单） -->
      <el-sub-menu index="/main/user" v-if="hasAnyPermission(['member:view', 'member:create', 'member:edit', 'member:delete'])">
        <template #title>
          <el-icon><UserFilled /></el-icon>
          <span class="ml-2">会员管理</span>
        </template>
        <el-menu-item index="/main/user/index">会员列表</el-menu-item>
        <el-menu-item index="/main/user/level">会员等级</el-menu-item>
        <el-menu-item index="/main/baby">宝宝信息</el-menu-item>
      </el-sub-menu>

      <!-- 5. 评论管理 - 内容审核 -->
      <el-menu-item index="/main/comment" v-if="hasAnyPermission(['comment:view', 'comment:update', 'comment:delete'])">
        <el-icon><ChatRound /></el-icon>
        <template #title>
          <span class="ml-2">评论管理</span>
        </template>
      </el-menu-item>

      <!-- 6. 营销管理 - 营销工具 -->
      <el-sub-menu index="/main/marketing">
        <template #title>
          <el-icon><TrendCharts /></el-icon>
          <span class="ml-2">营销管理</span>
        </template>
        <el-menu-item index="/main/marketing/coupon">优惠券管理</el-menu-item>
      </el-sub-menu>

      <!-- 7. 内容管理/CMS - 首页管理中心 -->
      <el-sub-menu index="/main/homepage">
        <template #title>
          <el-icon><HomeFilled /></el-icon>
          <span class="ml-2">内容管理</span>
        </template>
        <el-menu-item index="/main/homepage/banner">轮播图管理</el-menu-item>
        <el-menu-item index="/main/homepage/quick-entry">快捷入口</el-menu-item>
        <el-menu-item index="/main/homepage/notice">公告通知</el-menu-item>
        <el-menu-item index="/main/homepage/flash-sale">限时特惠</el-menu-item>
        <el-menu-item index="/main/homepage/recommend">推荐商品</el-menu-item>
      </el-sub-menu>

      <!-- 8. 客服中心 -->
      <el-menu-item index="/main/service">
        <el-icon><Headset /></el-icon>
        <template #title>
          <span class="ml-2">客服中心</span>
        </template>
      </el-menu-item>

      <!-- 9. AI助手 -->
      <el-menu-item index="/main/ai-assistant" v-if="hasPermission('ai:assistant:use')">
        <el-icon><ChatDotRound /></el-icon>
        <template #title>
          <span class="ml-2">AI助手</span>
        </template>
      </el-menu-item>

      <!-- 10. 系统设置 - 管理员配置（放最后） -->
      <el-sub-menu index="/main/settings">
        <template #title>
          <el-icon><Setting /></el-icon>
          <span class="ml-2">系统设置</span>
        </template>
        <el-menu-item index="/main/settings/basic">基本设置</el-menu-item>
        <el-menu-item index="/main/settings/users" v-if="hasPermission('admin:view')">用户管理</el-menu-item>
      </el-sub-menu>
    </el-menu>

    <!-- 右侧内容区-->
    <div 
      class="flex-1 flex flex-col overflow-hidden transition-all duration-300"
    >
      <!-- 顶部导航 - 标题和折叠按钮放在一起 -->
      <header class="h-16 border-b flex items-center justify-between px-4">
        <div class="flex items-center space-x-3">
          <!-- 折叠按钮 - 放在标题旁边 -->
          <el-button 
            :icon="tabsStore.menuCollapsed ? Expand : Fold" 
            @click="toggleCollapse"
            circle
            size="default"
          />
          <h2 class="text-lg font-medium">{{ currentTitle }}</h2>
        </div>
        
        <div class="flex items-center space-x-4">
          <!-- 主题切换 -->
          <ThemeSwitcher />
          
          <!-- <el-badge :value="3" class="item">
            <el-icon class="text-xl cursor-pointer"><Bell /></el-icon>
          </el-badge> -->
          <el-dropdown>
            <span class="flex items-center cursor-pointer">
              <el-avatar :size="32" :src="userInfo.avatar || '/images/user.png'" />
              <span class="ml-2 hidden sm:inline">{{ userInfo.username || '管理员' }}</span>
              <el-icon class="ml-1"><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleProfile">个人中心</el-dropdown-item>
                <el-dropdown-item @click="openPasswordDialog">修改密码</el-dropdown-item>
                <el-dropdown-item divided @click="handleLogout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <!-- Tab 标签页区域 -->
      <div class="flex-1 overflow-hidden flex flex-col p-4">
        <el-tabs
          v-model="tabsStore.activeTab"
          type="card"
          class="flex-1 flex flex-col"
          closable
          @tab-remove="removeTab"
          @tab-click="handleTabClick"
        >
          <el-tab-pane
            v-for="item in tabsStore.tabList"
            :key="item.path"
            :label="item.title"
            :name="item.path"
            :closable="item.closable"
            lazy
          >
            <template #label>
              <span class="flex items-center">
                <el-icon :size="14" class="mr-1">
                  <component :is="getRouteIcon(item.path)" />
                </el-icon>
                {{ item.title }}
              </span>
            </template>
            
            <!-- 内容区域  这是第2层路由 也就是 main的子菜单 -->
            <div class="h-full rounded-lg overflow-auto">           
              <router-view :key="$route.fullPath">               
              </router-view> 
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>

    <!-- 修改密码弹框 -->
    <el-dialog
      v-model="passwordDialogVisible"
      title="修改密码"
      width="500px"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
      @closed="resetPasswordForm"
    >
      <el-form
        ref="passwordFormRef"
        :model="passwordFormData"
        :rules="passwordFormRules"
        label-position="top"
        @keyup.enter="handlePasswordSubmit"
      >
        <!-- 旧密码输入 -->
        <el-form-item label="旧密码" prop="oldPassword">
          <el-input
            v-model="passwordFormData.oldPassword"
            type="password"
            placeholder="请输入当前密码"
            :prefix-icon="Lock"
            size="large"
            show-password
            class="custom-input"
          >
            <template #prefix>
              <el-icon class="text-gray-400"><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>

        <!-- 新密码输入 -->
        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="passwordFormData.newPassword"
            type="password"
            placeholder="请输入新密码"
            :prefix-icon="Lock"
            size="large"
            show-password
            class="custom-input"
          >
            <template #prefix>
              <el-icon class="text-gray-400"><Lock /></el-icon>
            </template>
          </el-input>
          <div class="text-xs text-gray-500 mt-1">
            密码长度至少6位，建议包含字母、数字和特殊字符
          </div>
        </el-form-item>

        <!-- 确认新密码输入 -->
        <el-form-item label="确认新密码" prop="confirmPassword">
          <el-input
            v-model="passwordFormData.confirmPassword"
            type="password"
            placeholder="请再次输入新密码"
            :prefix-icon="Lock"
            size="large"
            show-password
            class="custom-input"
          >
            <template #prefix>
              <el-icon class="text-gray-400"><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="passwordDialogVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="passwordLoading"
            @click="handlePasswordSubmit"
          >
            确认修改
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, reactive, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useTabsStore } from '@/stores/tabs'
import { useSettingsStore } from '@/stores/settings'
import UserAPI from '@/api/user'
import { hasPermission, hasAnyPermission, hasRole } from '@/utils/permission'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ArrowDown,
  Bell,
  Fold,
  Expand,
  Goods,
  Collection,
  List,
  User,
  UserFilled,
  ShoppingTrolley,
  Lock,
  ChatDotRound,
  ChatRound,
  Setting,
  TrendCharts,
  Monitor,
  Picture,
  Ticket,
  MagicStick,
  HomeFilled,
  Grid,
  Delete,
  Refresh,
  Search,
  RefreshLeft,
  Edit,
  Star,
  DocumentCopy,
  Calendar,
  Headset
} from '@element-plus/icons-vue'
import ThemeSwitcher from '@/components/ThemeSwitcher.vue'

const router = useRouter()
const route = useRoute()
const tabsStore = useTabsStore()

// 用户信息
const userInfo = reactive({
  id: '',
  username: '',
  avatar: ''
})

// 系统名称
const systemName = ref('BabyCity')

// 加载系统设置
const loadSystemSettings = () => {
  try {
    const systemSettingsStr = localStorage.getItem('systemSettings')
    if (systemSettingsStr) {
      const systemSettings = JSON.parse(systemSettingsStr)
      if (systemSettings.systemName) {
        systemName.value = systemSettings.systemName
      }
    }
  } catch (error) {
    console.error('加载系统设置失败:', error)
  }
}

// 监听设置更新事件
window.addEventListener('settingsUpdated', loadSystemSettings)

// 当前激活的菜单
const activeMenu = computed(() => route.path)

// 当前页面标题
const currentTitle = computed(() => {
  const tab = tabsStore.tabList.find(t => t.path === route.path)
  return tab?.title || '商城后台'
})

// 切换折叠状态
const toggleCollapse = () => {
  tabsStore.toggleMenuCollapse()
}

// 获取路由图标
const getRouteIcon = (path) => {
  const routeMap = {
    '/main/data-screen': 'Monitor',
    '/main/product/list': 'Goods',
    '/main/product/category': 'Collection',
    '/main/order': 'List',
    '/main/order/refund': 'RefreshLeft',
    '/main/user/index': 'UserFilled',
    '/main/user/level': 'Star',
    '/main/baby': 'User',
    '/main/comment': 'ChatRound',
    '/main/marketing/coupon': 'Ticket',
    '/main/homepage/banner': 'Picture',
    '/main/homepage/quick-entry': 'Grid',
    '/main/homepage/notice': 'Bell',
    '/main/homepage/flash-sale': 'MagicStick',
    '/main/homepage/recommend': 'Goods',
    '/main/service': 'Headset',
    '/main/ai-assistant': 'ChatDotRound',
    '/main/settings/basic': 'Setting'
  }
  return routeMap[path] || 'Document'
}

// 菜单选择处理
const handleMenuSelect = async (index) => {
  // index 现在是 '/main/data-screen' 这样的完整路径
  const routeInfo = router.getRoutes().find(r => r.path === index)
  if (routeInfo) {
    tabsStore.addTab({
      path: index,
      title: routeInfo.meta.title,
      closable: index !== '/main/data-screen'  // 数据大屏不可关闭
    })
    await router.push(index)
  }
}
// 移除标签页
const removeTab = async (path) => {
  tabsStore.removeTab(path)
  if (tabsStore.activeTab) {
    await router.push(tabsStore.activeTab)
  } else {
    await router.push('/main/data-screen')
  }
}

// 点击标签页
const handleTabClick = async (tab) => {
  await router.push(tab.props.name)
}

// 修改密码相关逻辑
// 表单数据
const passwordFormData = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 表单引用
const passwordFormRef = ref(null)
const passwordLoading = ref(false)
// 弹框显示控制
const passwordDialogVisible = ref(false)

// 打开修改密码弹框
const openPasswordDialog = () => {
  passwordDialogVisible.value = true
  resetPasswordForm()
}

// 重置表单
const resetPasswordForm = () => {
  passwordFormData.oldPassword = ''
  passwordFormData.newPassword = ''
  passwordFormData.confirmPassword = ''
  if (passwordFormRef.value) {
    passwordFormRef.value.clearValidate()
  }
}

// 密码验证函数
const validateNewPassword = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请输入新密码'))
  } else if (value.length < 6) {
    callback(new Error('密码长度不能少于6位'))
  } else if (value === passwordFormData.oldPassword) {
    callback(new Error('新密码不能与旧密码相同'))
  } else {
    if (passwordFormData.confirmPassword !== '') {
      passwordFormRef.value.validateField('confirmPassword')
    }
    callback()
  }
}

const validateConfirmPassword = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请再次输入新密码'))
  } else if (value !== passwordFormData.newPassword) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

// 表单验证规则
const passwordFormRules = {
  oldPassword: [
    { required: true, message: '请输入旧密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, validator: validateNewPassword, trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

// 获取当前用户信息
const getCurrentUserInfo = () => {
  try {
    const userStr = sessionStorage.getItem('user')
    if (userStr) {
      const user = JSON.parse(userStr)
      return user
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
  }
  return null
}

// 加载用户信息
const loadUserInfo = () => {
  try {
    const user = getCurrentUserInfo()
    if (user) {
      userInfo.id = user.id || ''
      userInfo.username = user.username || ''
      userInfo.avatar = user.avatar || ''
    }
  } catch (error) {
    console.error('加载用户信息失败:', error)
  }
}

// 组件挂载时加载用户信息
onMounted(() => {
  loadUserInfo()
  loadSystemSettings()
  
  // 监听sessionStorage变化，当用户信息更新时刷新
  window.addEventListener('storage', (event) => {
    if (event.key === 'user') {
      loadUserInfo()
    }
  })
  
  // 监听自定义事件，当个人中心更新用户信息时刷新
  window.addEventListener('userInfoUpdated', () => {
    loadUserInfo()
  })
})

// 处理密码修改提交
const handlePasswordSubmit = async () => {
  if (!passwordFormRef.value) return
  
  try {
    await passwordFormRef.value.validate()
    
    // 确认操作
    try {
      await ElMessageBox.confirm(
        '确定要修改密码吗？修改后需要重新登录。',
        '确认修改密码',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
          center: true
        }
      )
    } catch (cancelError) {
      // 用户点击了取消
      return
    }
    
    passwordLoading.value = true
    
    // 获取当前用户信息
    const userInfo = getCurrentUserInfo()
    if (!userInfo || !userInfo.id) {
      ElMessage.error('无法获取用户信息，请重新登录')
      return
    }
    
    // 准备请求数据
    const requestData = {
      id: userInfo.id,
      oldpwd: passwordFormData.oldPassword,
      newpwd: passwordFormData.newPassword
    }
    
    // 调用修改密码接口
    const res = await UserAPI.changePassword(requestData)
    
    if (res.code === 200) {
      ElMessage.success('密码修改成功！')
      
      // 关闭弹框
      passwordDialogVisible.value = false
      
      // 清空表单
      resetPasswordForm()
      
      // 提示重新登录并自动跳转
      setTimeout(() => {
        ElMessage.success('密码修改成功，3秒后自动跳转到登录页面')
        
        // 3秒后自动跳转到登录页面
        setTimeout(() => {
          // 清除用户信息
          sessionStorage.removeItem('user')
          localStorage.removeItem('token')
          localStorage.removeItem('userInfo')
          
          // 跳转到登录页面
          router.push('/login')
        }, 3000)
      }, 500)
    } else {
      ElMessage.error(res.message || '修改密码失败')
    }
    
  } catch (error) {
    console.error('修改密码错误:', error)
    if (error.message) {
      ElMessage.error('修改密码失败：' + error.message)
    }
  } finally {
    passwordLoading.value = false
  }
}

// 原有的修改密码函数（保留但不再使用，改为导航到用户页面）
const handleChangePassword = async () => {
  const targetPath = '/main/user'
  const routeInfo = router.getRoutes().find(r => r.path === targetPath)
  if (routeInfo) {
    tabsStore.addTab({
      path: targetPath,
      title: routeInfo.meta.title,
      closable: targetPath !== '/main/data-screen'
    })
    await router.push(targetPath)
  }
}

// 跳转到个人中心
const handleProfile = async () => {
  const targetPath = '/main/profiles'
  const routeInfo = router.getRoutes().find(r => r.path === targetPath)
  if (routeInfo) {
    tabsStore.addTab({
      path: targetPath,
      title: routeInfo.meta.title,
      closable: targetPath !== '/main/data-screen'
    })
    await router.push(targetPath)
  }
}

// 退出登录
const handleLogout = async () => {
  try {
    // 确认对话框
    await ElMessageBox.confirm(
      '确定要退出登录吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    await UserAPI.logout()
    // UserAPI.logout 方法已经清除了本地存储并显示了成功消息
    // 跳转到登录页面
    router.push('/login')
  } catch (error) {
    // 如果用户点击取消，不执行退出操作
    if (error === 'cancel' || error === 'close') {
      return
    }
    // UserAPI.logout 已经显示了错误消息，这里可以记录日志
    console.error('退出登录失败:', error)
    // 即使退出失败，也清除本地存储并跳转到登录页面以确保安全
    sessionStorage.removeItem('user')
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
    router.push('/login')
  }
}
</script>

<style scoped>
/* 菜单过渡动画 */
.el-menu:not(.el-menu--collapse) {
  width: 256px;
}

.el-menu--collapse {
  width: 64px;
}

/* 确保菜单项在折叠时正确显示 */
:deep(.el-menu--collapse .el-sub-menu__title span) {
  display: none;
}

:deep(.el-menu--collapse .el-menu-item span) {
  display: none;
}

:deep(.el-menu--collapse .el-sub-menu__title .el-icon) {
  margin: 0;
}

:deep(.el-menu--collapse .el-menu-item .el-icon) {
  margin: 0;
}

/* 标签页样式 */
:deep(.el-tabs__content) {
  flex: 1;
  overflow: auto;
  padding: 0 !important;
}

:deep(.el-tabs--card) {
  height: 100%;
  display: flex;
  flex-direction: column;
}

:deep(.el-tab-pane) {
  height: 100%;
}
</style>
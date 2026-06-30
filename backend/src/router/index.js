import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/login',    
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/user/login.vue'),
    meta: { title: '登录', icon: 'user', requiresAuth: false },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/user/register.vue'),
    meta: { title: '注册', icon: 'user', requiresAuth: false },
  },
  {
    path: '/main',
    name: 'Main',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/main/data-screen', // 默认重定向到数据大屏
    children: [
      {
        path: 'data-screen',
        name: 'DataScreen',
        component: () => import('@/views/statistics/data-screen.vue'),
        meta: { title: '数据大屏', icon: 'Monitor', requiresAuth: true }
      },
      {
        path: 'product/list',
        name: 'ProductList',
        component: () => import('@/views/product/index.vue'),
        meta: { title: '商品列表', icon: 'Goods', requiresAuth: true }
      },
      {
        path: 'product/category',
        name: 'ProductCategory',
        component: () => import('@/views/product/category.vue'),
        meta: { title: '商品分类', icon: 'Collection', requiresAuth: true  }
      },
      {
        path: 'product/detail/:id',
        name: 'ProductDetail',
        component: () => import('@/views/product/detail.vue'),
        meta: { title: '商品详情', icon: 'Goods', requiresAuth: true }
      },
      {
        path: 'settings',
        name: 'Settings',
        meta: { title: '系统设置', icon: 'Setting', requiresAuth: true },
        children: [
          {
            path: 'basic',
            name: 'BasicSettings',
            component: () => import('@/views/settings/BasicSettings.vue'),
            meta: { title: '基本设置', requiresAuth: true }
          },
          {
            path: 'users',
            name: 'AdminManagement',
            component: () => import('@/views/settings/AdminManagement.vue'),
            meta: { title: '用户管理', requiresAuth: true }
          }
        ]
      },
      {
        path: 'order',
        name: 'Order',
        meta: { title: '订单管理', icon: 'List' , requiresAuth: true },
        children: [
          {
            path: '',
            name: 'OrderList',
            component: () => import('@/views/order/index.vue'),
            meta: { title: '订单列表', requiresAuth: true }
          },
          {
            path: 'refund',
            name: 'RefundManagement',
            component: () => import('@/views/order/refund.vue'),
            meta: { title: '退款管理', icon: 'RefreshLeft', requiresAuth: true }
          }
        ]
      },
      {
        path: 'comment',
        name: 'Comment',
        component: () => import('@/views/comment/index.vue'),
        meta: { title: '评论管理', icon: 'ChatRound' , requiresAuth: true }
      },
      {
        path: 'marketing',
        name: 'Marketing',
        meta: { title: '营销管理', icon: 'TrendCharts', requiresAuth: true },
        children: [
          {
            path: 'coupon',
            name: 'Coupon',
            component: () => import('@/views/marketing/coupon.vue'),
            meta: { title: '优惠券管理', requiresAuth: true }
          }
        ]
      },
      {
        path: 'user',
        name: 'User',
        meta: { title: '会员管理', icon: 'User', requiresAuth: true },
        children: [
          {
            path: 'index',
            name: 'UserList',
            component: () => import('@/views/user/index.vue'),
            meta: { title: '会员列表', icon: 'List', requiresAuth: true }
          },
          {
            path: 'level',
            name: 'MemberLevel',
            component: () => import('@/views/user/level.vue'),
            meta: { title: '会员等级', icon: 'Medal', requiresAuth: true }
          }
        ]
      },
      {
        path: 'baby',
        name: 'BabyManagement',
        component: () => import('@/views/user/baby.vue'),
        meta: { title: '宝宝信息管理', icon: 'UserFilled', requiresAuth: true }
      },
      {
        path: 'ai-assistant',
        name: 'AIAssistant',
        component: () => import('@/views/ai-assistant/index.vue'),
        meta: { title: 'AI助手', icon: 'ChatDotRound', requiresAuth: true }
      },
      {
        path: 'service',
        name: 'CustomerService',
        component: () => import('@/views/service/index.vue'),
        meta: { title: '客服中心', icon: 'Headset', requiresAuth: true }
      },
      {
        path: 'ui-copywriting',
        name: 'UiCopywriting',
        component: () => import('@/views/uiCopywriting/index.vue'),
        meta: { title: 'UI文案管理', icon: 'EditPen', requiresAuth: true }
      },
      {
        path: 'homepage',
        name: 'HomepageManagement',
        meta: { title: '首页管理中心', icon: 'HomeFilled', requiresAuth: true },
        children: [
          {
            path: 'banner',
            name: 'HomepageBanner',
            component: () => import('@/views/cms/banner.vue'),
            meta: { title: '轮播图管理', description: '管理首页顶部轮播图展示内容', requiresAuth: true }
          },
          {
            path: 'quick-entry',
            name: 'HomepageQuickEntry',
            component: () => import('@/views/cms/quick-entry.vue'),
            meta: { title: '快捷入口', description: '管理首页图标导航入口', requiresAuth: true }
          },
          {
            path: 'notice',
            name: 'HomepageNotice',
            component: () => import('@/views/cms/notice.vue'),
            meta: { title: '公告通知', description: '发布系统公告和活动通知', requiresAuth: true }
          },
          {
        path: 'flash-sale',
        name: 'HomepageFlashSale',
        component: () => import('@/views/cms/flash-sale.vue'),
        meta: { title: '限时特惠', description: '配置秒杀活动和限时优惠', requiresAuth: true }
      },
      {
        path: 'recommend',
        name: 'HomepageRecommend',
        component: () => import('@/views/cms/recommend.vue'),
        meta: { title: '推荐商品', description: '管理热门推荐、新品上架等推荐位', requiresAuth: true }
      }
        ]
      },
      {
        path: 'profiles',
        name: 'Profiles',
        component: () => import('@/views/user/ProfileLayout.vue'),
        redirect: '/main/profiles/profile',
        meta: { title: '个人中心', icon: 'UserFilled', requiresAuth: true },
        children: [
          {
            path: 'profile',
            name: 'ProfileInfo',
            component: () => import('@/views/user/profile/Profile.vue'),
            meta: { title: '个人中心', requiresAuth: true }
          },
          {
            path: 'security',
            name: 'ProfileSecurity',
            component: () => import('@/views/user/profile/Security.vue'),
            meta: { title: '安全设置', requiresAuth: true }
          },
          {
            path: 'address',
            name: 'ProfileAddress',
            component: () => import('@/views/user/profile/Address.vue'),
            meta: { title: '地址管理', requiresAuth: true }
          },

        ]
      },
    ]
  }
]


const router = createRouter({
  history: createWebHistory(),
  routes
})


router.beforeEach((to, from) => {
  // 双重验证：检查用户信息和token
  const user = sessionStorage.getItem('user') || localStorage.getItem('user')
    || sessionStorage.getItem('userInfo') || localStorage.getItem('userInfo')
  const token = sessionStorage.getItem('token') || localStorage.getItem('token')
  const isLoggedIn = !!user && !!token

  console.log('[Router Guard] 路由验证:', {
    path: to.path,
    requiresAuth: to.meta?.requiresAuth,
    hasUser: !!user,
    hasToken: !!token,
    isLoggedIn: isLoggedIn,
    fromPath: from.path
  })

  // 如果页面不需要登录，直接放行
  if (!to.meta?.requiresAuth) {
    return true
  }

  // 如果需要登录但未登录（用户信息或token任一缺失）
  if (!isLoggedIn) {
    console.warn('[Router Guard] ⛔ 未登录访问受保护页面:', to.path, '- 重定向到登录页')

    // 记录原始目标路径，方便登录后跳回
    const redirectPath = to.fullPath !== '/login' ? `?redirect=${encodeURIComponent(to.fullPath)}` : ''

    return `/login${redirectPath}`
  }

  // ✅ 额外验证：解析用户信息确保有效性
  try {
    if (typeof user === 'string') {
      const userInfo = JSON.parse(user)
      if (!userInfo.id && !userInfo.userId && !userInfo._id) {
        console.warn('[Router Guard] ⚠️ 用户信息无效（缺少ID），强制重新登录')
        return '/login'
      }
    }
  } catch (e) {
    console.error('[Router Guard] ❌ 用户信息解析失败:', e)
    return '/login'
  }

  console.log('[Router Guard] ✅ 登录验证通过')
  // 其他情况放行
  return true
})

export default router
<template>
	<view class="my-page">
		<!-- 顶部背景区域 -->
		<view class="header-bg">
			<view class="bg-decoration"></view>
			<view class="header-content">
				<!-- 未登录：极简登录入口 -->
				<view v-if="!userInfo" class="login-prompt">
					<view class="login-btn" @click="navigateToLogin">登录/注册</view>
					<text class="login-hint">登录后享受更多权益</text>
				</view>

				<!-- 已登录：完整用户信息 -->
				<view class="user-card" v-else>
					<view class="logged-in-state">
						<view class="avatar-wrapper">
							<image 
								class="avatar-image" 
								:src="userInfo.avatar || 'https://picsum.photos/id/64/200/200'" 
								mode="aspectFill"
								@click="goProfile"
							></image>
							<view class="vip-badge" v-if="userInfo.vipLevel">VIP {{ userInfo.vipLevel }}</view>
						</view>
						<view class="user-detail">
							<text class="nickname">{{ userInfo.username || userInfo.Username || 'BabyCity用户' }}</text>
							<view class="user-meta">
								<text class="phone">{{ formatPhone(userInfo.phone || userInfo.Phone) }}</text>
								<view class="level-tag" :class="'level-' + (userInfo.level || 1)">
									<text>{{ getLevelText(userInfo.level) }}</text>
								</view>
							</view>
						</view>
						<view class="settings-btn" @click="goSettings">
							<text>⚙️</text>
						</view>
					</view>
				</view>

				<!-- 资产信息（仅登录后显示） -->
				<view v-if="userInfo" class="assets-card">
					<view class="assets-grid">
						<view class="asset-item" @click="goWallet">
							<text class="asset-amount">¥{{ userAssets.wallet || '0.00' }}</text>
							<text class="asset-label">钱包余额</text>
						</view>
						<view class="asset-divider"></view>
						<view class="asset-item" @click="goPoints">
							<text class="asset-amount">{{ userAssets.points || 0 }}</text>
							<text class="asset-label">积分</text>
						</view>
						<view class="asset-divider"></view>
						<view class="asset-item" @click="goCoupons">
							<text class="asset-amount">{{ userAssets.coupons || 0 }}</text>
							<text class="asset-label">优惠券</text>
						</view>
						<view class="asset-divider"></view>
						<view class="asset-item" @click="goCardPack">
							<text class="asset-amount">{{ userAssets.cardPack || 0 }}</text>
							<text class="asset-label">卡包</text>
						</view>
					</view>
				</view>
			</view>

			<!-- 会员等级进度（仅登录后显示） -->
			<view v-if="userInfo" class="level-card" @click="goLevelDetail">
				<view class="level-card-header">
					<view class="level-badge">
						<text class="level-icon">{{ getLevelIcon(userInfo.level || 0) }}</text>
						<view class="level-info">
							<text class="level-name">{{ getLevelText(userInfo.level) }}</text>
							<text class="level-points" v-if="nextLevelInfo">积分 {{ userAssets.points || 0 }}</text>
						</view>
					</view>
					<view class="next-level" v-if="nextLevelInfo">
						<text class="next-label">下一级：{{ nextLevelInfo.name }}</text>
						<text class="arrow">›</text>
					</view>
				</view>
				<view class="level-progress" v-if="nextLevelInfo">
					<view class="progress-bar">
						<view class="progress-fill" :style="{ width: getLevelProgress() + '%' }"></view>
					</view>
					<view class="progress-text">
						<text>还需 {{ Math.max(0, nextLevelInfo.minPoints - (userAssets.points || 0)) }} 积分升级</text>
					</view>
				</view>
				<view class="level-benefits" v-if="currentLevelInfo && currentLevelInfo.benefits">
					<text class="benefits-label">🎁 会员权益：</text>
					<text class="benefits-text">{{ currentLevelInfo.benefits }}</text>
				</view>
			</view>
		</view>

		<!-- 主内容区域 -->
		<scroll-view scroll-y class="main-content">
			<!-- 订单管理（仅登录后显示） -->
			<view v-if="userInfo" class="section-card order-section">
				<view class="section-header">
					<view class="header-left">
						<text class="section-icon">📋</text>
						<text class="section-title">{{ uiCopy.sectionTitleOrder }}</text>
					</view>
					<view class="header-right" @click="viewAllOrders">
						<text class="more-text">{{ uiCopy.allOrders }}</text>
						<text class="arrow">&gt;</text>
					</view>
				</view>
				<view class="order-nav">
					<view class="nav-item" @click="goOrderList('pending_payment')">
						<view class="nav-icon-wrapper pending-payment">
							<text class="nav-icon">💰</text>
						</view>
						<text class="nav-text">{{ uiCopy.pendingPayment }}</text>
						<view class="badge-dot" v-if="orderCount.pendingPayment > 0">{{ orderCount.pendingPayment > 99 ? '99+' : orderCount.pendingPayment }}</view>
					</view>
					<view class="nav-item" @click="goOrderList('pending_shipment')">
						<view class="nav-icon-wrapper pending-ship">
							<text class="nav-icon">📦</text>
						</view>
						<text class="nav-text">{{ uiCopy.pendingShipment }}</text>
						<view class="badge-dot" v-if="orderCount.pendingShipment > 0">{{ orderCount.pendingShipment > 99 ? '99+' : orderCount.pendingShipment }}</view>
					</view>
					<view class="nav-item" @click="goOrderList('shipped')">
						<view class="nav-icon-wrapper shipped">
							<text class="nav-icon">🚚</text>
						</view>
						<text class="nav-text">待收货</text>
						<view class="badge-dot" v-if="orderCount.shipped > 0">{{ orderCount.shipped > 99 ? '99+' : orderCount.shipped }}</view>
					</view>
					<view class="nav-item" @click="goOrderList('completed')">
						<view class="nav-icon-wrapper completed">
							<text class="nav-icon">⭐</text>
						</view>
						<text class="nav-text">待评价</text>
					</view>
					<view class="nav-item" @click="goRefundCenter">
						<view class="nav-icon-wrapper after-sale">
							<text class="nav-icon">🔄</text>
						</view>
						<text class="nav-text">退款/售后</text>
						<view class="badge-dot" v-if="orderCount.refunding > 0 || orderCount.refunded > 0">{{ (orderCount.refunding + orderCount.refunded) > 99 ? '99+' : (orderCount.refunding + orderCount.refunded) }}</view>
					</view>
				</view>
			</view>

			<!-- 常用工具 -->
			<view class="section-card tools-section">
				<view class="section-header">
					<view class="header-left">
						<text class="section-icon">⭐</text>
						<text class="section-title">常用工具</text>
					</view>
				</view>
				<view class="tools-grid">
					<view class="tool-item" v-for="(tool, index) in filteredCommonTools" :key="index" @click="handleToolClick(tool)">
						<view class="tool-icon-wrapper" :style="{ background: tool.bgColor }">
							<text class="tool-icon">{{ tool.icon }}</text>
							<view class="badge" v-if="tool.badge && serviceCount > 0">{{ serviceCount }}</view>
						</view>
						<text class="tool-name">{{ tool.name }}</text>
					</view>
				</view>
			</view>

			<!-- 服务列表 -->
			<view class="section-card service-section">
				<view class="service-list">
					<view 
						class="service-item" 
						v-for="(service, index) in filteredServiceList" 
						:key="index"
						@click="handleServiceClick(service)"
					>
						<view class="service-icon-wrapper">
							<text class="service-icon">{{ service.icon }}</text>
						</view>
						<text class="service-name">{{ service.name }}</text>
						<view class="service-right">
							<text class="service-desc" v-if="service.desc">{{ service.desc }}</text>
							<text class="service-arrow">&gt;</text>
						</view>
					</view>
				</view>
			</view>

			<!-- 推荐商品（可选） -->
			<view class="section-card recommend-section" v-if="recommendProducts.length > 0">
				<view class="section-header">
					<view class="header-left">
						<text class="section-icon">💝</text>
						<text class="section-title">猜你喜欢</text>
					</view>
					<view class="header-right" @click="showComingSoon('更多推荐')">
						<text class="more-text">更多</text>
						<text class="arrow">&gt;</text>
					</view>
				</view>
				<scroll-view scroll-x class="product-scroll" show-scrollbar="false">
					<view class="product-list">
						<view 
							class="product-card" 
							v-for="product in recommendProducts" 
							:key="product.id"
							@click="goProductDetail(product)"
						>
							<image class="product-img" :src="product.imgUrl" mode="aspectFill"></image>
							<view class="product-info">
								<text class="product-name">{{ product.name }}</text>
								<text class="product-price">¥{{ product.price }}</text>
							</view>
						</view>
					</view>
				</scroll-view>
			</view>

			<!-- 底部信息 -->
			<view class="footer-info">
				<text class="app-name">BabyCity 母婴商城</text>
				<text class="version">v1.0.0</text>
			</view>

			<!-- 底部安全区 -->
			<view class="safe-bottom"></view>
		</scroll-view>
	</view>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { onShow, onHide } from '@dcloudio/uni-app'
import configManager from '@/utils/config.js'
import { getOrderStatusCountsApi, getProductsApi, getUserInfoApi, getMyConsultationsApi, logoutApi, getMemberLevelsApi } from '@/api/index.js'
import request from '@/utils/request.js'
import levelSyncService from '@/utils/levelSyncService.js'

// 用户信息
const userInfo = ref(null)
// const isInitializing = ref(true)  // ⚠️ 暂时注释掉，简化逻辑
// const isLoggedIn = ref(false)     // ⚠️ 暂时注释掉

// 动态UI文案
const uiCopy = ref({
	loginTip: '点击登录',
	loginDesc: '登录后享受更多专属服务与优惠',
	loginBtn: '登录 / 注册',
	greeting: 'Hi，欢迎来到 BabyCity',
	sectionTitleOrder: '我的订单',
	allOrders: '全部订单',
	pendingPayment: '待付款',
	pendingShipment: '待发货',
	logoutBtn: '退出登录'
})

// 从配置管理器加载UI文案
const loadUiCopy = () => {
	uiCopy.value = {
		loginTip: configManager.getUiCopy('my', 'greeting_login', '点击登录'),
		loginDesc: configManager.getUiCopy('my', 'login_desc', '登录后享受更多专属服务与优惠'),
		loginBtn: configManager.getUiCopy('my', 'btn_login', '登录 / 注册'),
		greeting: configManager.getUiCopy('my', 'greeting', 'Hi，欢迎来到') + ' ' + configManager.getAppName(),
		sectionTitleOrder: configManager.getUiCopy('my', 'tools_title', '我的订单'),
		allOrders: configManager.getUiCopy('my', 'all_orders', '全部订单'),
		pendingPayment: configManager.getOrderStatus('pending_payment').text || '待付款',
		pendingShipment: configManager.getOrderStatus('pending_shipment').text || '待发货',
		logoutBtn: configManager.getUiCopy('my', 'logout_btn', '退出登录')
	}
}
const userAssets = ref({
	wallet: 0,
	points: 0,
	coupons: 0,
	cardPack: 0
})

// 订单数量统计（从API动态获取）
const orderCount = reactive({
	pendingPayment: 0,
	pendingShipment: 0,
	shipped: 0,
	completed: 0,
	refunding: 0,
	refunded: 0
})

// 获取订单状态数量
const fetchOrderCounts = async () => {
	try {
		const token = uni.getStorageSync('token')
		if (!token) {
			console.log('[My Page] 未登录，跳过获取订单数量')
			return
		}
		const res = await getOrderStatusCountsApi()
		if (res.code === 200 && res.data) {
			const counts = res.data
			orderCount.pendingPayment = counts.pending_payment || 0
			orderCount.pendingShipment = (counts.payment_confirmed || 0) + (counts.pending_shipment || 0)
			orderCount.shipped = counts.shipped || 0
			orderCount.completed = counts.completed || 0
			orderCount.refunding = counts.refunding || 0
			orderCount.refunded = counts.refunded || 0
			console.log('[My Page] ✅ 订单数量已更新:', orderCount)
		} else if (res.statusCode === 401) {
			console.log('[My Page] Token失效，清除登录状态')
			uni.removeStorageSync('token')
			uni.removeStorageSync('userInfo')
		}
	} catch (error) {
		if (error.statusCode === 401 || error.statusCode === 403) {
			console.log('[My Page] Token失效，清除登录状态')
			uni.removeStorageSync('token')
			uni.removeStorageSync('userInfo')
		} else {
			console.error('[My Page] ❌ 获取订单数量失败:', error)
		}
	}
}

// 获取用户资产（使用统一的request工具）
const fetchUserAssets = async (userId) => {
	try {
		const token = uni.getStorageSync('token')
		if (!token) {
			console.log('[My Page] 未登录，跳过获取用户资产')
			return
		}
		const res = await request({
			url: `/users/${userId}/assets`,
			method: 'GET'
		})
		if (res.code === 200 && res.data) {
			userAssets.value = {
				wallet: res.data.walletBalance || res.data.wallet || 0,
				points: res.data.points || 0,
				coupons: res.data.couponCount || res.data.coupons || 0,
				cardPack: res.data.cardPack || 0
			}
		} else if (res.statusCode === 401) {
			console.log('[My Page] Token失效，清除登录状态')
			uni.removeStorageSync('token')
			uni.removeStorageSync('userInfo')
		}
	} catch (error) {
		if (error.statusCode === 401 || error.statusCode === 403) {
			console.log('[My Page] Token失效，清除登录状态')
			uni.removeStorageSync('token')
			uni.removeStorageSync('userInfo')
		} else {
			console.error('[My Page] 获取用户资产失败:', error)
		}
	}
}

// 获取客服待回复数量
const fetchServiceCount = async () => {
	try {
		const token = uni.getStorageSync('token')
		if (!token) {
			console.log('[My Page] 未登录，跳过获取客服统计')
			return
		}
		const userId = uni.getStorageSync('userInfo')?.id || uni.getStorageSync('user')?.id
		if (!userId) return

		const res = await getMyConsultationsApi({ userId, page: 1, pageSize: 100 })
		if (res.code === 200 && res.data) {
			const list = res.data.list || []
			serviceCount.value = list.filter(item => item.status === 'pending' || item.status === 'processing').length
			console.log('[My Page] 客服待回复数:', serviceCount.value)
		} else if (res.statusCode === 401) {
			console.log('[My Page] Token失效，清除登录状态')
			uni.removeStorageSync('token')
			uni.removeStorageSync('userInfo')
		}
	} catch (error) {
		if (error.statusCode === 401 || error.statusCode === 403) {
			console.log('[My Page] Token失效，清除登录状态')
			uni.removeStorageSync('token')
			uni.removeStorageSync('userInfo')
		} else {
			console.error('[My Page] 获取客服统计失败:', error)
		}
	}
}

// 获取用户信息并更新本地存储（支持传入userId或自动获取）
const fetchUserInfo = async (userIdParam = null) => {
	try {
		const token = uni.getStorageSync('token')
		if (!token) {
			console.log('[My Page] 未登录，跳过获取用户信息')
			return
		}
		
		// 优先使用传入的参数，否则从缓存获取
		const userId = userIdParam || uni.getStorageSync('userInfo')?.id
		if (!userId) {
			console.log('[My Page] 无法获取用户ID')
			return
		}

		console.log(`[My Page] 📡 正在请求用户${userId}的最新信息...`)
		
		const res = await getUserInfoApi(userId)
		if (res.code === 200 && res.data) {
			const updatedUserInfo = res.data
			
			console.log('[My Page] 📦 API返回的用户信息:', {
				id: updatedUserInfo.id,
				username: updatedUserInfo.username,
				level: updatedUserInfo.level,  // ← 这是最新的等级！
				points: updatedUserInfo.points
			})
			
			// 更新本地缓存（重要！确保下次打开时也是新的）
			uni.setStorageSync('userInfo', updatedUserInfo)
			
			// 更新响应式数据（触发界面重新渲染）
			userInfo.value = updatedUserInfo
			
			console.log('[My Page] ✅ 用户信息已更新到本地和界面')
			console.log(`[My Page] 🎯 当前显示等级: ${updatedUserInfo.level} (${getLevelText(updatedUserInfo.level)})`)
			
			// 自动检查并更新会员等级（双重保险）
			await checkAndUpdateLevel(userId)
		} else if (res.statusCode === 401) {
			console.log('[My Page] Token失效，清除登录状态')
			uni.removeStorageSync('token')
			uni.removeStorageSync('userInfo')
		} else {
			console.warn('[My Page] API返回异常:', res)
		}
	} catch (error) {
		if (error.statusCode === 401 || error.statusCode === 403) {
			console.log('[My Page] Token失效，清除登录状态')
			uni.removeStorageSync('token')
			uni.removeStorageSync('userInfo')
		} else {
			console.error('[My Page] 获取用户信息失败:', error)
		}
	}
}

// 检查并更新会员等级（确保积分达标后等级正确）
const checkAndUpdateLevel = async (userId) => {
	try {
		console.log('[My Page] 🔍 开始检查会员等级...')
		
		const res = await request({
			url: `/users/check-level`,
			method: 'POST',
			data: { userId }
		})
		
		if (res.code === 200 && res.data) {
			const { before, after, changed } = res.data
			
			if (changed.level) {
				console.log(`[My Page] 🎉 等级已更新! ${before.level} → ${after.level}`)
				
				// 更新本地存储的用户信息
				const updatedUser = { ...userInfo.value, level: after.level }
				uni.setStorageSync('userInfo', updatedUser)
				userInfo.value = updatedUser
				
				// 重新计算等级信息
				updateLevelInfo()
				
				// 显示升级提示
				uni.showToast({
					title: `恭喜升级为${getLevelText(after.level)}!`,
					icon: 'success',
					duration: 2000
				})
			} else {
				console.log(`[My Page] ✅ 等级已是最新 (${after.level})`)
			}
		}
	} catch (error) {
		console.error('[My Page] ⚠️ 检查等级失败:', error)
	}
}

// 跳转到会员等级详情页
const goLevelDetail = () => {
	uni.navigateTo({
		url: '/pages/my/level-detail'
	})
}

// 常用工具
const commonTools = ref([
	{ name: '我的宝宝', icon: '👶', bgColor: 'linear-gradient(135deg, #fae0b5 0%, #f8b8a0 100%)', link: '/pages/baby/list', requiresAuth: true },
	{ name: '优惠券', icon: '🎫', bgColor: 'linear-gradient(135deg, #f8b8a0 0%, #f29c9f 100%)', link: '/pages/coupon/list?tab=my', requiresAuth: true },
	{ name: '退款/售后', icon: '↩️', bgColor: 'linear-gradient(135deg, #f8b8a0 0%, #f29c9f 100%)', link: '/pages/refund/list', requiresAuth: true },
	{ name: '收藏夹', icon: '❤️', bgColor: 'linear-gradient(135deg, #c4a8e0 0%, #f7c4de 100%)', link: '/pages/favorite/list', requiresAuth: true },
	{ name: '浏览记录', icon: '👁️', bgColor: 'linear-gradient(135deg, #f5c77e 0%, #c4a8e0 100%)', action: 'history', requiresAuth: true },
	{ name: '积分商城', icon: '⭐', bgColor: 'linear-gradient(135deg, #b3daf0 0%, #89c4e8 100%)', action: 'points', requiresAuth: true },
	{ name: '每日签到', icon: '📅', bgColor: 'linear-gradient(135deg, #8dd4b0 0%, #a8e6cf 100%)', action: 'checkin', requiresAuth: true },
	{ name: '邀请好友', icon: '👥', bgColor: 'linear-gradient(135deg, #89c4e8 0%, #a8d8f0 100%)', action: 'invite', requiresAuth: true },
	{ name: '客服中心', icon: '💬', bgColor: 'linear-gradient(135deg, #f29c9f 0%, #f5c77e 100%)', link: '/pages/my/service', badge: 'serviceCount' },
	{ name: 'AI助手', icon: '🤖', bgColor: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)', link: '/pages/ai-assistant/index', requiresAuth: true }
])

// 服务列表
const serviceList = ref([
	{ name: '地址管理', icon: '📍', desc: '管理收货地址', action: 'address', requiresAuth: true },
	{ name: '我的评价', icon: '⭐', desc: '查看评价记录', action: 'reviews', requiresAuth: true },
	{ name: '账户设置', icon: '⚙️', desc: '安全、隐私、通知', action: 'settings', requiresAuth: true },
	{ name: '意见反馈', icon: '📝', desc: '帮助我们改进', action: 'feedback' },
	{ name: '关于我们', icon: 'ℹ️', desc: '版本 v1.0.0', action: 'about' },
	{ name: '退出登录', icon: '🚪', desc: '退出当前账号', action: 'logout', requiresAuth: true }
])

// 根据登录状态过滤常用工具和服务
const filteredCommonTools = computed(() => {
	return commonTools.value.filter(tool => !tool.requiresAuth || userInfo.value)
})

const filteredServiceList = computed(() => {
	return serviceList.value.filter(service => !service.requiresAuth || userInfo.value)
})

// 推荐商品
const recommendProducts = ref([])
const serviceCount = ref(0)

// 会员等级数据（从API动态获取）
const memberLevels = ref([])
const currentLevelInfo = ref(null)
const nextLevelInfo = ref(null)

// 格式化手机号
const formatPhone = (phone) => {
	if (!phone) return ''
	return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
}

// 获取等级文本（优先使用API返回的动态等级名称，兜底使用硬编码）
const getLevelText = (level) => {
	const levels = { 0: '普通会员', 1: '铜牌会员', 2: '银牌会员', 3: '金牌会员', 4: '钻石会员' }
	if (currentLevelInfo.value && currentLevelInfo.value.name) {
		return currentLevelInfo.value.name
	}
	return levels[level] || '普通会员'
}

// 获取会员等级列表
const fetchMemberLevels = async () => {
	try {
		const res = await getMemberLevelsApi()
		if (res.code === 200 && res.data && res.data.length > 0) {
			memberLevels.value = res.data
			updateLevelInfo()
		}
	} catch (e) {
		console.error('[My Page] 获取会员等级列表失败:', e)
	}
}

// 根据用户当前等级更新等级信息
const updateLevelInfo = () => {
	const userLevel = userInfo.value?.level ?? 0
	const levels = memberLevels.value
	if (levels.length > 0) {
		currentLevelInfo.value = levels.find(l => l.level === userLevel) || null
		const next = levels.find(l => l.level > userLevel)
		nextLevelInfo.value = next || null
	}
}

// 计算等级升级进度（百分比）
const getLevelProgress = () => {
	if (!currentLevelInfo.value || !nextLevelInfo.value) return 100
	const current = currentLevelInfo.value
	const next = nextLevelInfo.value
	const currPoints = userAssets.value.points || 0
	const range = next.minPoints - current.minPoints
	if (range <= 0) return 0
	const progress = ((currPoints - current.minPoints) / range) * 100
	return Math.min(Math.max(progress, 0), 100)
}

// 等级图标映射
const getLevelIcon = (level) => {
	const icons = { 0: '🌱', 1: '🥉', 2: '🥈', 3: '🥇', 4: '💎' }
	return icons[level] || '🌱'
}

// 页面显示时获取数据
onShow(() => {
	loadUiCopy()

	let storedUserInfo = uni.getStorageSync('userInfo')
	if (!storedUserInfo) {
		storedUserInfo = uni.getStorageSync('user')
	}

	const token = uni.getStorageSync('token')
	const isLoggedIn = storedUserInfo && token

	if (isLoggedIn) {
		if (typeof storedUserInfo === 'string') {
			try {
				storedUserInfo = JSON.parse(storedUserInfo)
			} catch (e) {
				console.error('[My Page] 解析用户信息失败:', e)
			}
		}
		// 先显示缓存数据
		userInfo.value = storedUserInfo
		console.log('[My Page] 📦 缓存中的等级:', storedUserInfo.level)
		
		const userId = storedUserInfo.id

		// 使用轻量级同步接口快速校验缓存
		levelSyncService.fetchLevelSync(userId).then(syncData => {
			if (syncData && syncData.level !== undefined) {
				const oldLevel = userInfo.value?.level
				// 如果服务器等级与缓存不同，立即更新
				if (syncData.level !== oldLevel) {
					console.log(`[My Page] 🔄 等级变化: ${oldLevel} → ${syncData.level}`)
					const updated = { ...storedUserInfo, level: syncData.level, points: syncData.points, levelUpdatedAt: syncData.levelUpdatedAt }
					uni.setStorageSync('userInfo', updated)
					userInfo.value = updated
					if (syncData.level > (oldLevel || 0)) {
						uni.showToast({ title: `恭喜升级为${getLevelText(syncData.level)}!`, icon: 'success', duration: 2000 })
					}
				}
				// 更新等级信息（含当前等级配置和下一等级）
				if (syncData.currentLevelInfo) {
					memberLevels.value = [syncData.currentLevelInfo]
				}
			}
		})

		// 异步获取完整数据（不阻塞）
		fetchUserInfo(userId)
		fetchMemberLevels()
		fetchUserAssets(userId)
		fetchOrderCounts()
		fetchServiceCount()

		// 启动后台轮询，检测管理员手动修改等级
		levelSyncService.startPolling(userId, 15000)
	} else {
		console.log('[My Page] 用户未登录')
		userInfo.value = null
	}

	loadRecommendProducts()
})

// 页面隐藏时停止轮询
onHide(() => {
	levelSyncService.stopPolling()
})

// 监听其他页面发出的等级更新事件
uni.$on('userLevelUpdated', (updatedUserInfo) => {
	console.log('[My Page] 📢 收到等级更新事件:', updatedUserInfo.level)
	if (updatedUserInfo) {
		userInfo.value = updatedUserInfo
		// 更新等级相关信息
		updateLevelInfo()
	}
})

// 加载推荐商品（从API获取真实数据）
const loadRecommendProducts = async () => {
	try {
		const res = await getProductsApi({ page: 1, pageSize: 6, isup: true })
		if (res.code === 200 && res.data && res.data.list) {
			recommendProducts.value = res.data.list.slice(0, 6).map(item => ({
				id: item.id,
				name: item.name,
				price: item.price,
				imgUrl: item.image || (item.images && item.images[0]) || 'https://picsum.photos/id/77/280/350'
			}))
		}
	} catch (error) {
		console.error('[My Page] 加载推荐商品失败:', error)
		// 使用默认推荐数据
		recommendProducts.value = []
	}
}

// 导航方法
const navigateToLogin = () => {
	uni.navigateTo({ url: '/pages/auth/login' })
}

const goProfile = () => {
	uni.navigateTo({ url: '/pages/my/profile' })
}

const goSettings = () => {
	uni.navigateTo({ url: '/pages/my/settings' })
}

const viewAllOrders = () => {
	uni.navigateTo({ url: '/pages/order/list' })
}

const goOrderList = (status) => {
	uni.navigateTo({ url: `/pages/order/list?status=${status}` })
}

const goRefundCenter = () => {
	uni.navigateTo({ url: '/pages/refund/list' })
}

const goWallet = () => showComingSoon('钱包余额')
const goPoints = () => showComingSoon('积分商城开发中')
const goCoupons = () => uni.navigateTo({ url: '/pages/coupon/list?tab=my' })
const goCardPack = () => showComingSoon('卡包功能开发中')

// 检查是否已登录，未登录则跳转登录页
const checkLogin = () => {
	const token = uni.getStorageSync('token')
	const userInfoData = uni.getStorageSync('userInfo')
	if (!token || !userInfoData) {
		uni.showToast({
			title: '请先登录',
			icon: 'none'
		})
		setTimeout(() => {
			navigateToLogin()
		}, 500)
		return false
	}
	return true
}

const handleToolClick = (tool) => {
	// 需要登录的工具项
	const loginRequiredTools = ['coupon', 'favorite', 'history', 'points', 'checkin', 'invite']
	if (loginRequiredTools.includes(tool.action) || (tool.link && tool.link.includes('coupon'))) {
		if (!checkLogin()) return
	}

	if (tool.action) {
		switch (tool.action) {
			case 'history':
				uni.navigateTo({ url: '/pages/my/history' })
				break
			case 'points':
				showComingSoon('积分商城')
				break
			case 'checkin':
				showComingSoon('每日签到')
				break
			case 'invite':
				showComingSoon('邀请好友')
				break
			case 'service':
				uni.navigateTo({ url: '/pages/my/service' })
				break
			default:
				showComingSoon(tool.name)
		}
	} else if (tool.link) {
		if (tool.link.startsWith('/pages')) {
			uni.navigateTo({ url: tool.link })
		} else {
			uni.switchTab({ url: tool.link })
		}
	} else {
		showComingSoon(tool.name)
	}
}

const handleServiceClick = (service) => {
	// 需要登录的服务项
	const loginRequiredServices = ['address', 'reviews', 'settings', 'logout']
	if (loginRequiredServices.includes(service.action)) {
		if (service.action === 'logout') {
			handleLogout()
			return
		}
		if (!checkLogin()) return
	}

	switch (service.action) {
		case 'address':
			uni.navigateTo({ url: '/pages/address/list' })
			break
		case 'reviews':
			uni.navigateTo({ url: '/pages/review/list' })
			break
		case 'settings':
			uni.navigateTo({ url: '/pages/my/settings' })
			break
		case 'feedback':
			uni.showModal({
				title: '意见反馈',
				content: '感谢您的宝贵建议！\n可通过以下方式联系我们：\n\n邮箱: support@babycity.com\n电话: 400-123-4567',
				showCancel: false,
				confirmText: '知道了'
			})
			break
		case 'about':
			uni.showModal({
				title: '关于 BabyCity',
				content: 'BabyCity 母婴商城 v1.0.0\n\n专注母婴用品品质\n为宝宝提供最好的选择\n\n© 2026 BabyCity All Rights Reserved',
				showCancel: false,
				confirmText: '知道了'
			})
			break
		case 'logout':
			handleLogout()
			break
		default:
			showComingSoon(service.name)
	}
}

const goProductDetail = (product) => {
	uni.navigateTo({ url: `/pages/product/detail?id=${product.id}` })
}

const handleLogout = () => {
	uni.showModal({
		title: '退出登录',
		content: '确定要退出当前账号吗？退出后需重新登录。',
		confirmText: '确定退出',
		cancelText: '取消',
		success: async (modalRes) => {
			if (!modalRes.confirm) return

			try {
				// 1. 向服务器发送退出登录请求（使服务端Token失效）
				try {
					const serverRes = await logoutApi()
					console.log('[Logout] 服务端退出响应:', serverRes)
				} catch (serverError) {
					// 网络异常不影响本地清除
					console.warn('[Logout] 服务端退出请求失败（将仅执行本地清除）:', serverError.message || serverError)
				}

				// 2. 清除客户端所有存储的认证信息
				uni.removeStorageSync('token')
				uni.removeStorageSync('userInfo')
				uni.removeStorageSync('user')
				uni.removeStorageSync('userAssets')
				uni.removeStorageSync('cart')
				console.log('[Logout] 本地存储已清除')

				// 3. 重置内存中的应用状态
				userInfo.value = null
				userAssets.value = { wallet: 0, points: 0, coupons: 0, cardPack: 0 }
				orderCount.pendingPayment = 0
				orderCount.pendingShipment = 0
				orderCount.shipped = 0
				orderCount.completed = 0
				orderCount.refunding = 0
				orderCount.refunded = 0
				serviceCount.value = 0
				console.log('[Logout] 内存状态已重置')

				// 4. 反馈用户
				uni.showToast({
					title: '已退出登录',
					icon: 'success',
					duration: 1500
				})

				// 5. 重定向到首页
				setTimeout(() => {
					uni.switchTab({
						url: '/pages/index/index'
					})
				}, 800)

			} catch (error) {
				console.error('[Logout] 退出登录异常:', error)

				// 兜底：强制清除本地状态
				uni.removeStorageSync('token')
				uni.removeStorageSync('userInfo')
				uni.removeStorageSync('user')
				uni.removeStorageSync('userAssets')
				userInfo.value = null

				uni.showToast({
					title: '退出异常，请重新打开应用',
					icon: 'none'
				})
			}
		}
	})
}

const showComingSoon = (name) => {
	uni.showToast({ title: `${name}功能开发中`, icon: 'none' })
}
</script>

<style lang="scss" scoped>
/* ===== 设计变量 ===== */
.my-page {
	--primary-color: #f29c9f;
	--secondary-color: #89c4e8;
	--bg-color: #fdf6f0;
	--card-radius: 28rpx;
	
	min-height: 100vh;
	background: var(--bg-color);
	display: flex;
	flex-direction: column;
}

/* ===== 顶部背景区域 ===== */
.header-bg {
	position: relative;
	background: linear-gradient(180deg, #f8b8a0 0%, #f29c9f 50%, #f5c77e 100%);
	padding-bottom: 40rpx;
	
	.bg-decoration {
		position: absolute;
		top: -100rpx;
		right: -100rpx;
		width: 400rpx;
		height: 400rpx;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.08);
	}
	
	&::after {
		content: '';
		position: absolute;
		bottom: -60rpx;
		left: 0;
		right: 0;
		height: 120rpx;
		background: var(--bg-color);
		border-radius: 60rpx 60rpx 0 0;
	}
}

.header-content {
	position: relative;
	z-index: 1;
	padding: 40rpx 32rpx 20rpx;
}

/* 未登录提示 */
.login-prompt {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 40rpx 0 20rpx;
	margin-bottom: 24rpx;
}

.login-btn {
	padding: 20rpx 80rpx;
	background: rgba(255, 255, 255, 0.95);
	color: #f29c9f;
	font-size: 32rpx;
	font-weight: 600;
	border-radius: 50rpx;
	box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.1);
}

.login-hint {
	margin-top: 16rpx;
	font-size: 24rpx;
	color: rgba(255, 255, 255, 0.8);
}

/* ===== 用户卡片 ===== */
.user-card {
	background: rgba(255, 255, 255, 0.15);
	backdrop-filter: blur(10px);
	border-radius: var(--card-radius);
	padding: 32rpx;
	margin-bottom: 24rpx;

	&.loading-skeleton {
		.loading-hint {
			display: block;
			text-align: center;
			color: rgba(255, 255, 255, 0.7);
			font-size: 24rpx;
			margin-top: 20rpx;
			animation: pulse 1.5s ease-in-out infinite;
		}

		.skeleton-avatar {
			width: 120rpx;
			height: 120rpx;
			border-radius: 50%;
			background: linear-gradient(90deg, rgba(255,255,255,0.1) 25%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0.1) 75%);
			background-size: 200% 100%;
			animation: skeleton-loading 1.5s infinite;
		}

		.skeleton-text {
			height: 32rpx;
			border-radius: 8rpx;
			background: linear-gradient(90deg, rgba(255,255,255,0.1) 25%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0.1) 75%);
			background-size: 200% 100%;
			animation: skeleton-loading 1.5s infinite;

			&.skeleton-title {
				width: 200rpx;
				margin-bottom: 16rpx;
			}

			&.skeleton-subtitle {
				width: 280rpx;
			}
		}
	}
}

.login-state,
.logged-in-state {
	display: flex;
	align-items: center;
	gap: 24rpx;
}

.avatar-wrapper {
	position: relative;
	flex-shrink: 0;
	
	.avatar-default {
		width: 120rpx;
		height: 120rpx;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.25);
		display: flex;
		align-items: center;
		justify-content: center;
		border: 4rpx solid rgba(255, 255, 255, 0.4);
		
		.avatar-icon {
			font-size: 56rpx;
		}
	}
	
	.avatar-image {
		width: 120rpx;
		height: 120rpx;
		border-radius: 50%;
		border: 4rpx solid rgba(255, 255, 255, 0.5);
	}
	
	.login-badge {
		position: absolute;
		bottom: -4rpx;
		left: 50%;
		transform: translateX(-50%);
		background: white;
		color: var(--primary-color);
		font-size: 18rpx;
		padding: 4rpx 14rpx;
		border-radius: 20rpx;
		white-space: nowrap;
		font-weight: 600;
	}
	
	.vip-badge {
		position: absolute;
		top: -4rpx;
		right: -8rpx;
		background: linear-gradient(135deg, #ffd700 0%, #ffb347 100%);
		color: #8b4513;
		font-size: 18rpx;
		padding: 4rpx 12rpx;
		border-radius: 16rpx;
		font-weight: bold;
		box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.15);
	}
}

.login-info {
	flex: 1;
	
	.greeting {
		display: block;
		font-size: 36rpx;
		color: white;
		font-weight: bold;
		margin-bottom: 8rpx;
	}
	
	.sub-text {
		display: block;
		font-size: 24rpx;
		color: rgba(255, 255, 255, 0.85);
	}
}

.user-detail {
	flex: 1;
	
	.nickname {
		display: block;
		font-size: 36rpx;
		color: white;
		font-weight: bold;
		margin-bottom: 8rpx;
	}
	
	.user-meta {
		display: flex;
		align-items: center;
		gap: 12rpx;
		
		.phone {
			font-size: 26rpx;
			color: rgba(255, 255, 255, 0.85);
		}
		
		.level-tag {
			font-size: 20rpx;
			padding: 4rpx 12rpx;
			border-radius: 16rpx;
			background: rgba(255, 215, 0, 0.25);
			color: #fffacd;
			
			&.level-1 { background: rgba(192, 192, 192, 0.3); color: #e0e0e0; }
			&.level-2 { background: rgba(205, 127, 50, 0.3); color: #deb887; }
			&.level-3 { background: rgba(192, 192, 192, 0.35); color: #c0c0c0; }
			&.level-4 { background: rgba(255, 215, 0, 0.3); color: #ffd700; }
			&.level-5 { background: rgba(138, 43, 226, 0.3); color: #dda0dd; }
		}
	}
}

.btn-login {
	background: white;
	color: var(--primary-color);
	border: none;
	border-radius: 40rpx;
	padding: 18rpx 40rpx;
	font-size: 28rpx;
	font-weight: 600;
	box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.1);
	
	&:active {
		transform: scale(0.96);
	}
}

.settings-btn {
	width: 72rpx;
	height: 72rpx;
	border-radius: 50%;
	background: rgba(255, 255, 255, 0.2);
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 36rpx;
	
	&:active {
		background: rgba(255, 255, 255, 0.3);
	}
}

/* ===== 资产卡片 ===== */
.assets-card {
	background: white;
	border-radius: var(--card-radius);
	padding: 28rpx 24rpx;
	box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.06);
}

.assets-grid {
	display: flex;
	align-items: center;
}

.asset-item {
	flex: 1;
	text-align: center;
	
	.asset-amount {
		display: block;
		font-size: 36rpx;
		font-weight: bold;
		color: #4a3f44;
		margin-bottom: 6rpx;
	}
	
	.asset-label {
		font-size: 22rpx;
		color: #8c7d82;
	}
}

.asset-divider {
	width: 1rpx;
	height: 48rpx;
	background: #f0e4e0;
}

/* ===== 主内容区域 ===== */
.main-content {
	flex: 1;
	padding: 0 24rpx;
	margin-top: -20rpx;
	z-index: 2;
}

/* ===== 区块卡片通用样式 ===== */
.section-card {
	background: white;
	border-radius: var(--card-radius);
	padding: 28rpx 24rpx;
	margin-bottom: 20rpx;
	box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
}

.section-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 24rpx;
}

.header-left {
	display: flex;
	align-items: center;
	gap: 12rpx;
	
	.section-icon {
		font-size: 36rpx;
	}
	
	.section-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #4a3f44;
	}
}

.header-right {
	display: flex;
	align-items: center;
	gap: 4rpx;
	
	.more-text {
		font-size: 26rpx;
		color: #b8a9ae;
	}
	
	.arrow {
		font-size: 30rpx;
		color: #ccc;
	}
}

/* ===== 订单导航 ===== */
.order-nav {
	display: flex;
	justify-content: space-around;
}

.nav-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	position: relative;
	
	&:active {
		opacity: 0.7;
	}
	
	.nav-icon-wrapper {
		width: 96rpx;
		height: 96rpx;
		border-radius: 24rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 12rpx;
		
		&.pending-payment { background: linear-gradient(135deg, #fff8f5 0%, #f5ece8 100%); }
		&.pending-ship { background: linear-gradient(135deg, #f0f6fb 0%, #daeef6 100%); }
		&.shipped { background: linear-gradient(135deg, #f0faf4 0%, #d8f0e2 100%); }
		&.completed { background: linear-gradient(135deg, #fef9ee 0%, #f5ead5 100%); }
		&.after-sale { background: linear-gradient(135deg, #f8f2fc 0%, #eddef5 100%); }
		
		.nav-icon {
			font-size: 44rpx;
		}
	}
	
	.nav-text {
		font-size: 24rpx;
		color: #4a3f44;
		font-weight: 500;
	}
	
	.badge-dot {
		position: absolute;
		top: 0;
		right: 8rpx;
		min-width: 32rpx;
		height: 32rpx;
		line-height: 32rpx;
		text-align: center;
		background: var(--primary-color);
		color: white;
		font-size: 20rpx;
		font-weight: bold;
		border-radius: 16rpx;
		padding: 0 8rpx;
	}
}

/* ===== 工具网格 ===== */
.tools-grid {
	display: grid;
	grid-template-columns: repeat(4, 1fr);
	gap: 24rpx;
}

.tool-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	
	&:active {
		opacity: 0.7;
	}
	
	.tool-icon-wrapper {
		width: 96rpx;
		height: 96rpx;
		border-radius: 24rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 12rpx;
		box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.08);
		position: relative;

		.tool-icon {
			font-size: 44rpx;
		}

		.badge {
			position: absolute;
			top: -8rpx;
			right: -8rpx;
			min-width: 36rpx;
			height: 36rpx;
			line-height: 36rpx;
			text-align: center;
			background-color: #f29c9f;
			color: #fff;
			font-size: 20rpx;
			border-radius: 18rpx;
			padding: 0 8rpx;
			border: 2rpx solid #fff;
		}
	}
	
	.tool-name {
		font-size: 24rpx;
		color: #4a3f44;
		font-weight: 500;
	}
}

/* ===== 服务列表 ===== */
.service-list {
	.service-item {
		display: flex;
		align-items: center;
		padding: 28rpx 0;
		border-bottom: 1rpx solid #f5ece8;
		
		&:last-child {
			border-bottom: none;
		}
		
		&:active {
			background: #fdf6f0;
			margin: 0 -24rpx;
			padding-left: 24rpx;
			padding-right: 24rpx;
		}
		
		.service-icon-wrapper {
			width: 80rpx;
			height: 80rpx;
			border-radius: 20rpx;
			background: linear-gradient(135deg, #fdf6f0 0%, #f5ece8 100%);
			display: flex;
			align-items: center;
			justify-content: center;
			margin-right: 20rpx;
			
			.service-icon {
				font-size: 36rpx;
			}
		}
		
		.service-name {
			flex: 1;
			font-size: 30rpx;
			color: #4a3f44;
			font-weight: 500;
		}
		
		.service-right {
			display: flex;
			align-items: center;
			gap: 8rpx;
			
			.service-desc {
				font-size: 24rpx;
				color: #b8a9ae;
			}
			
			.service-arrow {
				font-size: 32rpx;
				color: #d4c8cc;
			}
		}
	}
}

/* ===== 推荐商品 ===== */
.product-scroll {
	white-space: nowrap;
	margin: 0 -24rpx;
	padding: 0 24rpx;
}

.product-list {
	display: inline-flex;
	gap: 20rpx;
}

.product-card {
	width: 240rpx;
	background: #fdf6f0;
	border-radius: 20rpx;
	overflow: hidden;
	
	.product-img {
		width: 100%;
		height: 220rpx;
	}
	
	.product-info {
		padding: 16rpx;
		
		.product-name {
			display: block;
			font-size: 26rpx;
			color: #4a3f44;
			margin-bottom: 8rpx;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		
		.product-price {
			font-size: 30rpx;
			color: var(--primary-color);
			font-weight: bold;
		}
	}
}

/* ===== 底部信息 ===== */
.footer-info {
	text-align: center;
	padding: 40rpx 0 20rpx;
	
	.app-name {
		display: block;
		font-size: 28rpx;
		color: #b8a9ae;
		margin-bottom: 8rpx;
	}
	
	.version {
		font-size: 24rpx;
		color: #ccc;
	}
}

/* ===== 会员等级进度卡片 ===== */
.level-card {
	background: rgba(255, 255, 255, 0.15);
	backdrop-filter: blur(10px);
	border-radius: var(--card-radius);
	padding: 24rpx;
	margin-top: 16rpx;
}

.level-card-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 16rpx;
}

.level-badge {
	display: flex;
	align-items: center;
	gap: 16rpx;

	.level-icon {
		font-size: 56rpx;
	}

	.level-info {
		.level-name {
			display: block;
			font-size: 30rpx;
			color: white;
			font-weight: 600;
		}

		.level-points {
			display: block;
			font-size: 22rpx;
			color: rgba(255, 255, 255, 0.75);
			margin-top: 4rpx;
		}
	}
}

.next-level {
	display: flex;
	align-items: center;
	gap: 8rpx;

	.next-label {
		font-size: 22rpx;
		color: rgba(255, 255, 255, 0.7);
		background: rgba(255, 255, 255, 0.15);
		padding: 6rpx 16rpx;
		border-radius: 20rpx;
	}

	.arrow {
		font-size: 28rpx;
		color: rgba(255, 255, 255, 0.5);
	}
}

.level-progress {
	margin-bottom: 12rpx;

	.progress-bar {
		height: 12rpx;
		background: rgba(255, 255, 255, 0.2);
		border-radius: 6rpx;
		overflow: hidden;
		margin-bottom: 8rpx;

		.progress-fill {
			height: 100%;
			background: linear-gradient(90deg, #ffd700, #ffb347);
			border-radius: 6rpx;
			transition: width 0.3s ease;
		}
	}

	.progress-text {
		text-align: right;
		font-size: 20rpx;
		color: rgba(255, 255, 255, 0.65);
	}
}

.level-benefits {
	display: flex;
	align-items: flex-start;
	gap: 6rpx;
	padding: 12rpx;
	background: rgba(255, 255, 255, 0.1);
	border-radius: 12rpx;
	flex-wrap: wrap;

	.benefits-label {
		font-size: 22rpx;
		color: rgba(255, 255, 255, 0.8);
		flex-shrink: 0;
	}

	.benefits-text {
		font-size: 22rpx;
		color: rgba(255, 255, 255, 0.7);
		flex: 1;
	}
}

.safe-bottom {
	height: 60rpx;
}

@keyframes skeleton-loading {
	0% { background-position: 200% 0; }
	100% { background-position: -200% 0; }
}

@keyframes pulse {
	0%, 100% { opacity: 1; }
	50% { opacity: 0.5; }
}
</style>

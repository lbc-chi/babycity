<template>
	<view class="order-list-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">‹</view>
			<view class="nav-title">我的订单</view>
			<view class="nav-right"></view>
		</view>

		<!-- 状态标签 -->
		<view class="status-tabs">
			<view
				v-for="(tab, index) in orderTabs"
				:key="'tab-' + tab.key + '-' + index"
				class="status-tab"
				:class="[currentStatus === tab.key ? 'active' : '']"
				@click="changeStatus(tab.key)"
			>
				<text :class="[currentStatus === tab.key ? 'tab-text-active' : 'tab-text']">{{ tab.name }}</text>
				<view
					v-if="getTabCount(tab.key) > 0"
					class="tab-badge"
					:class="[countAnimating[tab.key] ? 'badge-pulse' : '']"
				>
					<text class="badge-count">{{ getTabCount(tab.key) > 99 ? '99+' : getTabCount(tab.key) }}</text>
				</view>
			</view>
		</view>

		<!-- 加载状态 -->
		<view class="loading-state" v-if="loading">
			<text>加载中...</text>
		</view>

		<!-- 空订单状态 -->
		<view class="empty-state" v-else-if="orderList.length === 0">
			<image class="empty-icon" src="https://picsum.photos/id/28/200/200" mode="aspectFill"></image>
			<text class="empty-text">暂无订单</text>
		</view>

		<!-- 订单列表 -->
		<view class="order-list" v-else>
			<view class="order-item" v-for="(order, index) in orderList" :key="order.id">
				<!-- 订单头部 -->
				<view class="order-header">
					<text class="order-no">订单号：{{ order.orderNo }}</text>
					<view class="order-status-wrap">
						<view class="refund-tag" v-if="order.status === 'refunding'">退款中</view>
						<view class="refund-tag refunded" v-else-if="order.status === 'refunded'">已退款</view>
						<view class="order-status" :class="order.status">{{ getStatusText(order.status) }}</view>
					</view>
				</view>

				<!-- 商品列表 -->
				<view class="goods-list">
					<view class="goods-item" v-for="(goods, gIndex) in order.goodsList" :key="gIndex" @click="viewOrderDetail(order)">
						<image class="goods-image" :src="goods.image || '/static/logo.png'" mode="aspectFill"></image>
						<view class="goods-info">
							<text class="goods-name">{{ goods.name }}</text>
							<text class="goods-spec">{{ goods.spec || '默认规格' }}</text>
							<view class="goods-price-row">
								<text class="goods-price">¥{{ goods.price }}</text>
								<text class="goods-quantity">x{{ goods.quantity }}</text>
							</view>
						</view>
					</view>
				</view>

				<!-- 订单底部 -->
				<view class="order-footer">
					<view class="order-info">
						<text class="order-time">{{ formatDate(order.createdAt) }}</text>
						<text class="order-total">共{{ order.totalQuantity }}件商品，实付款：¥{{ order.totalAmount }}</text>
					</view>
					<view class="order-actions">
					<!-- 待付款订单操作 -->
					<template v-if="order.status === 'pending_payment'">
						<view class="action-btn cancel" @click="cancelOrder(order)">取消订单</view>
						<view class="action-btn pay" @click="payOrder(order)">去付款</view>
					</template>
					<!-- 待发货订单操作 (已付款/已确认付款，等待商家发货) -->
					<template v-else-if="['payment_confirmed', 'pending_shipment'].includes(order.status)">
						<view class="action-btn cancel" @click="cancelOrder(order)">取消订单</view>
						<view class="action-btn remind" @click="remindShip(order)">提醒发货</view>
					</template>
					<!-- 待收货订单操作 (已发货，等待收货) -->
					<template v-else-if="order.status === 'shipped'">
						<view class="action-btn logistics" @click="viewLogistics(order)">查看物流</view>
						<view class="action-btn confirm" @click="confirmReceive(order)">确认收货</view>
					</template>
					<!-- 已完成订单操作 (已收货/已完成) -->
					<template v-else-if="order.status === 'completed'">
						<view class="action-btn review" @click="reviewOrder(order)">去评价</view>
						<view class="action-btn refund" @click="applyRefund(order)">申请退款</view>
						<view class="action-btn rebuy" @click="rebuyOrder(order)">再次购买</view>
					</template>
					<!-- 退款中/已退款订单操作 -->
					<template v-else-if="['refunding', 'refunded'].includes(order.status)">
						<view class="action-btn refund-progress" @click="viewOrderDetail(order)">
							{{ order.status === 'refunding' ? '查看进度' : '退款详情' }}
						</view>
					</template>
					<!-- 其他可退款状态（待发货/已发货） -->
					<template v-else-if="['payment_confirmed', 'pending_shipment', 'shipped', 'delivered'].includes(order.status)">
						<view class="action-btn refund" @click="applyRefund(order)">申请退款</view>
					</template>
					<!-- 已取消订单操作 -->
					<template v-else-if="order.status === 'cancelled'">
						<view class="action-btn delete" @click="deleteOrder(order)">删除订单</view>
					</template>
				</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, onMounted, reactive, onUnmounted } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { getOrdersApi, deleteOrderApi, getOrderStatusCountsApi, requestRefundApi, confirmReceiveApi, cancelOrderApi } from '@/api/index.js'
import { getImageUrl } from '@/utils/imageUrl.js'
import configManager from '@/utils/config.js'

// 轮询间隔（毫秒）
const POLL_INTERVAL = 30000

// 轮询定时器
let statusPollTimer = null
let retryCount = 0
const MAX_RETRY = 3

// 订单状态数量（包含所有可能的状态）
const statusCounts = ref({
	all: 0,
	pending_payment: 0,
	payment_confirmed: 0,
	pending_shipment: 0,
	shipped: 0,
	delivered: 0,
	completed: 0,
	cancelled: 0,
	refunding: 0,
	refunded: 0
})

// 数量变化动画状态
const countAnimating = ref({})

// 当前状态筛选
const currentStatus = ref('')

// 动态Tab配置（从configManager获取）
const orderTabs = reactive([
	{ key: '', name: '全部' },
	{ key: 'pending_payment', name: '待付款' },
	{ key: 'pending_shipment', name: '待发货' },
	{ key: 'shipped', name: '待收货' },
	{ key: 'completed', name: '已完成' },
	{ key: 'after_sale', name: '售后' }
])

// Tab 状态映射（前端显示名称 -> 后端查询状态）
const tabStatusMap = {
	'': [],
	'pending_payment': ['pending_payment'],
	'pending_shipment': ['payment_confirmed', 'pending_shipment'],
	'shipped': ['shipped'],
	'completed': ['completed'],
	'after_sale': ['refunding', 'refunded']
}

// 加载状态
const loading = ref(true)

// 订单列表
const orderList = ref([])

// 获取状态文本（使用动态配置）
const getStatusText = (status) => {
	try {
		const statusConfig = configManager.getOrderStatus(status)
		return statusConfig?.text || status || '未知状态'
	} catch (e) {
		return status || '未知状态'
	}
}

// 获取状态颜色
const getStatusColor = (status) => {
	try {
		const statusConfig = configManager.getOrderStatus(status)
		return statusConfig?.color || 'default'
	} catch (e) {
		return 'default'
	}
}

// 格式化日期
const formatDate = (dateString) => {
	if (!dateString) return ''
	const date = new Date(dateString)
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

// 获取订单状态数量
const fetchStatusCounts = async (isManual = false) => {
	try {
		const res = await getOrderStatusCountsApi()
		if (res.code === 200 && res.data) {
			const newCounts = res.data
			Object.keys(newCounts).forEach(key => {
				if (statusCounts.value[key] !== newCounts[key]) {
					countAnimating.value[key] = true
					setTimeout(() => {
						countAnimating.value[key] = false
					}, 300)
				}
			})
			statusCounts.value = newCounts
			retryCount = 0
			console.log('[StatusCounts] ✅ 订单状态数量已更新:', newCounts)
			console.log('[StatusCounts] 各Tab数量:', {
				'全部': getTabCount(''),
				'待付款': getTabCount('pending_payment'),
				'待发货': getTabCount('pending_shipment'),
				'待收货': getTabCount('shipped'),
				'已完成': getTabCount('completed')
			})
		} else if (!isManual) {
			handleFetchError('获取订单状态数量失败')
		}
	} catch (error) {
		console.error('[StatusCounts] ❌ 获取订单状态数量失败:', error)
		if (!isManual) {
			handleFetchError('网络错误')
		}
	}
}

// 处理获取失败
const handleFetchError = (message) => {
	retryCount++
	if (retryCount < MAX_RETRY) {
		console.warn(`[StatusCounts] 重试 (${retryCount}/${MAX_RETRY})`)
		setTimeout(() => {
			fetchStatusCounts()
		}, 2000 * retryCount)
	} else {
		console.error('[StatusCounts] 重试次数已用完，显示错误提示')
		retryCount = 0
	}
}

// 启动轮询
const startStatusPoll = () => {
	// 先重置状态，避免残留旧数据
	resetStatusCounts()
	// 停止现有的轮询
	stopStatusPoll()
	// 立即获取一次
	fetchStatusCounts()
	// 启动新的轮询
	statusPollTimer = setInterval(() => {
		fetchStatusCounts()
	}, POLL_INTERVAL)
	console.log(`[StatusCounts] 轮询已启动，间隔 ${POLL_INTERVAL / 1000} 秒`)
}

// 停止轮询
const stopStatusPoll = () => {
	if (statusPollTimer) {
		clearInterval(statusPollTimer)
		statusPollTimer = null
		console.log('[StatusCounts] 轮询已停止')
	}
}

// 获取Tab对应的数量
const getTabCount = (key) => {
	switch (key) {
		case '': // 全部
			return statusCounts.value.all || 0
		case 'pending_payment': // 待付款
			return statusCounts.value.pending_payment || 0
		case 'pending_shipment': // 待发货（需要合并 payment_confirmed + pending_shipment）
			return (statusCounts.value.payment_confirmed || 0) + (statusCounts.value.pending_shipment || 0)
		case 'shipped': // 待收货
			return statusCounts.value.shipped || 0
		case 'completed': // 已完成
			return statusCounts.value.completed || 0
		case 'after_sale': // 售后（退款中+已退款）
			return (statusCounts.value.refunding || 0) + (statusCounts.value.refunded || 0)
		default:
			return statusCounts.value[key] || 0
	}
}

// 重置状态数量（用于切换用户或页面重新加载时）
const resetStatusCounts = () => {
	console.log('[StatusCounts] 重置状态数量')
	statusCounts.value = {
		all: 0,
		pending_payment: 0,
		payment_confirmed: 0,
		pending_shipment: 0,
		shipped: 0,
		delivered: 0,
		completed: 0,
		cancelled: 0,
		refunding: 0,
		refunded: 0
	}
	retryCount = 0
}

// 加载订单列表
const loadOrderList = async () => {
	try {
		loading.value = true
		const params = {
			currentPage: 1,
			pageSize: 20
		}

		// 根据当前tab获取对应的后端状态列表
		const statuses = tabStatusMap[currentStatus.value] || []
		if (statuses.length > 0) {
			// 如果有多个状态，用逗号分隔传递
			params.statuses = statuses.join(',')
			params.status = statuses[0]
		}

		console.log('========== 订单列表请求开始 ==========')
		console.log('[DEBUG] currentStatus.value (tab):', currentStatus.value)
		console.log('[DEBUG] 映射的后端状态:', statuses)
		console.log('[DEBUG] 请求参数:', JSON.stringify(params))
		console.log('[DEBUG] 期望筛选状态:', currentStatus.value || '全部')

		const res = await getOrdersApi(params)

		console.log('[DEBUG] 后端完整响应:', JSON.stringify(res, null, 2))

		if (res.code === 200 && res.data) {
			let rawOrders = res.data.list || []
			console.log('[DEBUG] 后端返回订单数量:', rawOrders.length)
			console.log('[DEBUG] 各订单状态详情:')
			rawOrders.forEach((order, index) => {
				console.log(`  [${index + 1}] orderNo: ${order.orderNo}, status: ${order.status}, goodsList: ${order.goodsList ? order.goodsList.length + ' items' : 'undefined'}`)
				if (order.goodsList && order.goodsList.length > 0) {
					console.log(`  [${index + 1}] 商品示例:`, JSON.stringify(order.goodsList[0]))
				}
			})

			// ✅ 数据归一化处理：兼容不同后端返回的字段名
			const normalizedOrders = rawOrders.map(order => {
				// 后端返回的 goodsList 项结构: { id, name, price, quantity, image }
				// image 字段是相对路径如 "/uploads/xxx.jpg"，需要转换为完整URL
				const items = order.goodsList || order.items || []
				return {
					...order,
					goodsList: items.map(item => ({
						name: item.name || '商品',
						spec: item.spec || item.skuSpec || '默认规格',
						price: item.price || 0,
						quantity: item.quantity || 1,
						image: item.image ? getImageUrl(item.image) : ''
					}))
				}
			})

			// ✅ 调试日志：打印图片加载信息
			normalizedOrders.forEach((order, oIndex) => {
				if (order.goodsList && order.goodsList.length > 0) {
					order.goodsList.forEach((goods, gIndex) => {
						console.log(`[IMAGE] 订单${oIndex + 1} 商品${gIndex + 1}:`, {
							name: goods.name,
							originalImage: order.goodsList[gIndex]?.image, // 原始路径（需要查看后端数据）
							loadedImage: goods.image // 加载的完整URL
						})
					})
				}
			})

			// ✅ 前端本地二次过滤（双重保障）
			// 即使后端返回了不符合当前tab状态的订单，前端也会过滤掉
			if (statuses.length > 0 && currentStatus.value !== '') {
				const filteredOrders = normalizedOrders.filter(order => statuses.includes(order.status))

				// 记录被过滤掉的订单（用于调试）
				const filteredOutOrders = normalizedOrders.filter(order => !statuses.includes(order.status))
				if (filteredOutOrders.length > 0) {
					console.warn(`[FILTER] ⚠️ 前端过滤掉了 ${filteredOutOrders.length} 个不符合当前tab的订单`)
					console.warn(`[FILTER] 当前tab: "${currentStatus.value}", 允许的状态: [${statuses.join(', ')}]`)
					filteredOutOrders.forEach(order => {
						console.warn(`  ❌ 过滤掉: orderNo=${order.orderNo}, status="${order.status}"`)
					})
				} else {
					console.log('[FILTER] ✅ 后端返回数据正确，无需前端过滤')
				}

				orderList.value = filteredOrders
			} else {
				// "全部" tab 不过滤，显示所有订单
				orderList.value = normalizedOrders
			}

			console.log(`[RESULT] 最终显示订单数量: ${orderList.value.length}`)
		} else {
			console.warn('[WARN] 后端返回异常:', res)
			orderList.value = []
		}
		console.log('========== 订单列表请求结束 ==========')
	} catch (error) {
		console.error('[ERROR] 加载订单列表失败:', error)
		orderList.value = []
	} finally {
		loading.value = false
	}
}

// 切换状态
const changeStatus = (status) => {
	console.log('[Tab] 切换Tab:', {
		from: currentStatus.value,
		to: status,
		tabs: orderTabs.map(t => t.key)
	})

	// 如果点击的是当前已选中的tab，不做任何操作
	if (currentStatus.value === status) {
		console.log('[Tab] 已是当前选中tab，跳过')
		return
	}

	currentStatus.value = status
	fetchStatusCounts()
	loadOrderList()
}

// 返回上一页
const goBack = () => {
	uni.navigateBack()
}

// 查看订单详情
const viewOrderDetail = (order) => {
	uni.navigateTo({ url: `/pages/order/detail?id=${order.id}` })
}

// 取消订单
const cancelOrder = (order) => {
	uni.showModal({
		title: '提示',
		content: '确定要取消该订单吗？',
		success: async (res) => {
			if (res.confirm) {
				try {
					const apiRes = await cancelOrderApi(order.id)
					if (apiRes.code === 200) {
						uni.showToast({ title: '订单已取消', icon: 'success' })
						loadOrderList()
					} else {
						uni.showToast({ title: apiRes.message || '取消失败', icon: 'none' })
					}
				} catch (error) {
					console.error('取消订单失败:', error)
					uni.showToast({ title: '取消订单失败', icon: 'none' })
				}
			}
		}
	})
}

// 去付款
const payOrder = (order) => {
	uni.navigateTo({ url: `/pages/order/payment?id=${order.id}` })
}

// 提醒发货
const remindShip = (order) => {
	uni.showToast({ title: '已提醒商家发货', icon: 'success' })
}

// 查看物流
const viewLogistics = (order) => {
	uni.showToast({ title: '查看物流信息', icon: 'none' })
}

// 确认收货
const confirmReceive = async (order) => {
	console.log('[OrderList:confirmReceive] 🚀 开始确认收货流程', {
		orderId: order.id,
		orderNo: order.orderNo,
		currentStatus: order.status
	})
	
	uni.showModal({
		title: '提示',
		content: '确认收到货物了吗？',
		success: async (res) => {
			if (res.confirm) {
				try {
					console.log('[OrderList:confirmReceive] 📡 调用API:', `POST /orders/${order.id}/confirm`)
					
					const apiRes = await confirmReceiveApi(order.id)
					
					console.log('[OrderList:confirmReceive] 📊 API返回结果:', {
						code: apiRes?.code,
						message: apiRes?.message,
						data: apiRes?.data
					})
					
					if (apiRes.code === 200) {
						uni.showToast({ title: '已确认收货', icon: 'success' })
						loadOrderList()
						console.log('[OrderList:confirmReceive] ✅ 确认收货成功')
					} else {
						uni.showToast({ title: apiRes.message || '操作失败', icon: 'none' })
						console.error('[OrderList:confirmReceive] ❌ 确认收货失败:', apiRes.message)
					}
				} catch (error) {
					console.error('[OrderList:confirmReceive] 💥 异常:', error)
					uni.showToast({ title: '操作失败', icon: 'none' })
				}
			} else {
				console.log('[OrderList:confirmReceive] ⚠️ 用户取消操作')
			}
		}
	})
}

// 评价订单
const reviewOrder = (order) => {
	uni.navigateTo({ url: `/pages/review/add?orderId=${order.id}` })
}

// 再次购买
const rebuyOrder = (order) => {
	uni.showToast({ title: '商品已加入购物车', icon: 'success' })
}

// 申请退款（从列表页直接跳转到详情页的退款弹窗）
const applyRefund = (order) => {
	uni.navigateTo({ url: `/pages/order/detail?id=${order.id}&action=refund`})
}

// 删除订单
const deleteOrder = async (order) => {
	// 只允许删除已取消或已完成的订单
	if (!['cancelled', 'completed'].includes(order.status)) {
		uni.showToast({ title: '只能删除已取消或已完成的订单', icon: 'none' })
		return
	}
	
	uni.showModal({
		title: '提示',
		content: '确定要删除该订单吗？删除后不可恢复',
		success: async (res) => {
			if (res.confirm) {
				try {
					const apiRes = await deleteOrderApi(order.id)
					if (apiRes.code === 200) {
						uni.showToast({ title: '订单已删除', icon: 'success' })
						loadOrderList()
					} else {
						uni.showToast({ title: apiRes.message || '删除失败', icon: 'none' })
					}
				} catch (error) {
					console.error('删除订单失败:', error)
					uni.showToast({ title: '删除订单失败', icon: 'none' })
				}
			}
		}
	})
}

// ===== 登录状态验证工具函数 =====

/**
 * 检查用户是否已登录
 * @returns {boolean} 是否已登录
 */
const checkLoginStatus = () => {
	const user = uni.getStorageSync('user') || uni.getStorageSync('userInfo')
	const token = uni.getStorageSync('token')
	const isLoggedIn = !!user && !!token

	console.log('[Order List] 登录状态检查:', {
		hasUser: !!user,
		hasToken: !!token,
		isLoggedIn: isLoggedIn
	})

	return isLoggedIn
}

/**
 * 未登录时跳转到登录页
 */
const redirectToLogin = () => {
	console.warn('[Order List] 用户未登录，跳转到登录页')

	uni.showModal({
		title: '提示',
		content: '请先登录后再查看订单',
		confirmText: '去登录',
		cancelText: '取消',
		success: (res) => {
			if (res.confirm) {
				uni.navigateTo({
					url: '/pages/login/login'
				})
			} else {
				uni.navigateBack()
			}
		}
	})
}

// 页面加载
onLoad((options) => {
	console.log('[Order List] 页面加载开始')

	// ✅ 第一道防线：登录状态预检
	if (!checkLoginStatus()) {
		redirectToLogin()
		return
	}

	// 从configManager动态加载Tab配置
	const tabs = configManager.getOrderTabs()
	if (tabs && tabs.length > 0) {
		orderTabs.splice(0, orderTabs.length, ...tabs)
	}

	if (options.status) {
		currentStatus.value = options.status
	}

	// 启动订单状态数量轮询
	startStatusPoll()

	loadOrderList()
})

// ✅ 第二道防线：每次页面显示时检查登录状态（防止小程序页面缓存导致onLoad不执行）
onShow(() => {
	console.log('[Order List] onShow 触发 - 重新验证登录状态')

	// 每次显示页面都检查登录状态（小程序中页面可能被缓存）
	if (!checkLoginStatus()) {
		redirectToLogin()
		return
	}

	// 页面可见时刷新订单状态数量
	fetchStatusCounts()

	// 如果订单列表为空，重新加载
	if (orderList.value.length === 0 && !loading.value) {
		loadOrderList()
	}
})

// 页面卸载时停止轮询
onUnmounted(() => {
	stopStatusPoll()
})

</script>

<style lang="scss" scoped>
.order-list-page {
	min-height: 100vh;
	background-color: #f5f5f5;
}

/* 顶部导航 */
.nav-bar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx 30rpx;
	background-color: #fff;
	border-bottom: 1rpx solid #eee;

	.back-btn {
		font-size: 48rpx;
		color: #4a3f44;
	}

	.nav-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #4a3f44;
	}

	.nav-right {
		width: 60rpx;
	}
}

/* 状态标签 */
.status-tabs {
	display: flex;
	background-color: #fff;
	padding: 0 20rpx;
	position: sticky;
	top: 0;
	z-index: 10;

	.status-tab {
		flex: 1;
		text-align: center;
		padding: 24rpx 0;
		font-size: 28rpx;
		position: relative;

		text {
			color: #666666;
			font-size: 28rpx;
			transition: color 200ms ease;
		}

		.tab-text-active {
			color: #ff4757 !important;
			font-weight: bold;
		}

		&.active {
			text {
				color: #ff4757;
				font-weight: bold;
			}

			&::after {
				content: '';
				position: absolute;
				bottom: 0;
				left: 50%;
				transform: translateX(-50%);
				width: 60rpx;
				height: 6rpx;
				background-color: #ff4757;
				border-radius: 3rpx;
			}
		}
	}
}

/* Tab徽章 */
.tab-badge {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-width: 32rpx;
	height: 32rpx;
	padding: 0 8rpx;
	margin-left: 6rpx;
	background-color: #ff4757;
	border-radius: 16rpx;
	vertical-align: middle;

	.badge-count {
		color: #fff;
		font-size: 20rpx;
		font-weight: bold;
		line-height: 1;
	}
}

/* 徽章脉冲动画 */
.badge-pulse {
	animation: badgePulse 300ms ease-out;
}

@keyframes badgePulse {
	0% {
		transform: scale(1);
	}
	50% {
		transform: scale(1.3);
	}
	100% {
		transform: scale(1);
	}
}

/* 加载状态 */
.loading-state {
	display: flex;
	justify-content: center;
	align-items: center;
	height: 400rpx;
	font-size: 28rpx;
	color: #b8a9ae;
}

/* 空订单状态 */
.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	height: 600rpx;

	.empty-icon {
		width: 200rpx;
		height: 200rpx;
		border-radius: 50%;
		margin-bottom: 30rpx;
	}

	.empty-text {
		font-size: 28rpx;
		color: #b8a9ae;
	}
}

/* 订单列表 */
.order-list {
	padding: 20rpx 24rpx;

	.order-item {
		background-color: #fff;
		border-radius: 20rpx;
		margin-bottom: 20rpx;
		overflow: hidden;

		.order-header {
			display: flex;
			justify-content: space-between;
			align-items: center;
			padding: 20rpx 24rpx;
			border-bottom: 1rpx solid #f0f0f0;

			.order-no {
				font-size: 24rpx;
				color: #666;
				flex: 1;
			}

			.order-status-wrap {
				display: flex;
				align-items: center;
				gap: 10rpx;
			}

			.refund-tag {
				font-size: 20rpx;
				padding: 2rpx 12rpx;
				border-radius: 20rpx;
				background-color: #fff7e6;
				color: #fa8c16;
				font-weight: 500;

				&.refunded {
					background-color: #f6ffed;
					color: #52c41a;
				}
			}

			.order-status {
				font-size: 26rpx;
				color: #f29c9f;
				font-weight: bold;
			}
		}

		.goods-list {
			.goods-item {
				display: flex;
				padding: 20rpx 24rpx;
				border-bottom: 1rpx solid #f0f0f0;

				&:last-child {
					border-bottom: none;
				}

				.goods-image {
					width: 160rpx;
					height: 160rpx;
					border-radius: 12rpx;
					margin-right: 20rpx;
				}

				.goods-info {
					flex: 1;
					display: flex;
					flex-direction: column;

					.goods-name {
						font-size: 28rpx;
						color: #4a3f44;
						line-height: 1.4;
						margin-bottom: 8rpx;
						display: -webkit-box;
						-webkit-line-clamp: 2;
						-webkit-box-orient: vertical;
						overflow: hidden;
					}

					.goods-spec {
						font-size: 24rpx;
						color: #b8a9ae;
						margin-bottom: 12rpx;
					}

					.goods-price-row {
						display: flex;
						justify-content: space-between;
						align-items: center;

						.goods-price {
							font-size: 30rpx;
							color: #4a3f44;
							font-weight: bold;
						}

						.goods-quantity {
							font-size: 26rpx;
							color: #b8a9ae;
						}
					}
				}
			}
		}

		.order-footer {
			padding: 20rpx 24rpx;
			background-color: #fafafa;

			.order-info {
				display: flex;
				justify-content: space-between;
				align-items: center;
				margin-bottom: 16rpx;

				.order-time {
					font-size: 24rpx;
					color: #b8a9ae;
				}

				.order-total {
					font-size: 26rpx;
					color: #4a3f44;
				}
			}

			.order-actions {
				display: flex;
				justify-content: flex-end;
				gap: 16rpx;

				.action-btn {
					padding: 12rpx 28rpx;
					border-radius: 30rpx;
					font-size: 24rpx;
					border: 1rpx solid #ddd;
					color: #666;

					&.cancel {
						border-color: #ddd;
						color: #666;
					}

					&.pay {
						background-color: #f29c9f;
						color: #fff;
						border: none;
					}

					&.remind {
						border-color: #f29c9f;
						color: #f29c9f;
					}

					&.logistics {
						border-color: #ddd;
						color: #666;
					}

					&.confirm {
						background-color: #f29c9f;
						color: #fff;
						border: none;
					}

					&.review {
						border-color: #f29c9f;
						color: #f29c9f;
					}

					&.rebuy {
					background-color: #f29c9f;
					color: #fff;
					border: none;
				}

				&.refund {
					border-color: #ff9500;
					color: #ff9500;
				}

				&.refund-progress {
					border-color: #52c41a;
					color: #52c41a;
				}

					&.delete {
						border-color: #ddd;
						color: #b8a9ae;
					}
				}
			}
		}
	}
}
</style>
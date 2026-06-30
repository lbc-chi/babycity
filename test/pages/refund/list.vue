<template>
	<view class="refund-page">
		<!-- 顶部统计 -->
		<view class="stats-bar">
			<view class="stat-item" :class="{ active: currentTab === 'all' }" @click="switchTab('all')">
				<text class="stat-num">{{ stats.all }}</text>
				<text class="stat-label">全部</text>
			</view>
			<view class="stat-item" :class="{ active: currentTab === 'refunding' }" @click="switchTab('refunding')">
				<text class="stat-num">{{ stats.refunding }}</text>
				<text class="stat-label">退款中</text>
			</view>
			<view class="stat-item" :class="{ active: currentTab === 'refunded' }" @click="switchTab('refunded')">
				<text class="stat-num">{{ stats.refunded }}</text>
				<text class="stat-label">已完成</text>
			</view>
			<view class="stat-item" :class="{ active: currentTab === 'rejected' }" @click="switchTab('rejected')">
				<text class="stat-num">{{ stats.rejected }}</text>
				<text class="stat-label">已拒绝</text>
			</view>
		</view>

		<!-- 退款列表 -->
		<scroll-view scroll-y class="refund-list" @scrolltolower="loadMore">
			<view v-if="loading && !refreshing" class="loading-state">
				<text>加载中...</text>
			</view>

			<view v-else-if="!loading && refundList.length === 0" class="empty-state">
				<image src="/static/empty-refund.png" mode="aspectFit" class="empty-img"></image>
				<text class="empty-text">暂无{{ tabLabel }}订单</text>
				<navigator url="/pages/order/list" open-type="navigateTo" class="go-order-btn">
					去查看订单
				</navigator>
			</view>

			<view v-else>
				<view class="refund-card" v-for="item in refundList" :key="item.id">
					<!-- 卡片头部 -->
					<view class="card-header">
						<text class="order-no">订单号：{{ item.orderNo }}</text>
						<view class="status-tag" :class="item.status">
							{{ statusText(item.status) }}
						</view>
					</view>

					<!-- 商品信息 -->
					<view class="product-info" @click="goOrderDetail(item)">
						<image class="product-image" :src="getImageUrl(item.items?.[0]?.image)" mode="aspectFill"></image>
						<view class="product-detail">
							<text class="product-name">{{ item.productName || (item.items?.[0]?.productName || '商品') }}</text>
							<text class="product-count">共{{ item.itemCount || 1 }}件商品</text>
							<text class="refund-amount">退款金额：<text class="amount">¥{{ item.totalAmount }}</text></text>
						</view>
					</view>

					<!-- 进度条 -->
					<view class="progress-section" v-if="item.status === 'refunding'">
						<view class="progress-steps">
							<view class="step done">
								<view class="step-dot"></view>
								<text class="step-text">提交申请</text>
							</view>
							<view class="step-line"></view>
							<view class="step active">
								<view class="step-dot pulse"></view>
								<text class="step-text">商家审核中</text>
							</view>
							<view class="step-line pending"></view>
							<view class="step">
								<view class="step-dot"></view>
								<text class="step-text">退款完成</text>
							</view>
						</view>
					</view>

					<!-- 操作按钮 -->
					<view class="card-actions">
						<view class="action-btn detail" @click="goOrderDetail(item)">查看详情</view>
						<view class="action-btn cancel" v-if="item.status === 'refunding'" @click="cancelRefund(item)">撤销申请</view>
						<view class="action-btn reapply" v-if="item.status === 'refunded' || item.status === 'rejected'" @click="reapplyRefund(item)">再次申请</view>
					</view>
				</view>

				<view v-if="hasMore" class="load-more">
					<text>{{ loadingMore ? '加载中...' : '上拉加载更多' }}</text>
				</view>
			</view>
		</scroll-view>
	</view>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getOrdersApi, requestRefundApi, cancelRefundApi } from '@/api/index.js'

const loading = ref(false)
const refreshing = ref(false)
const loadingMore = ref(false)
const hasMore = ref(true)
const page = ref(1)
const pageSize = 10

const currentTab = ref('all')
const refundList = ref([])

const stats = reactive({
	all: 0,
	refunding: 0,
	refunded: 0,
	rejected: 0
})

const tabLabel = computed(() => {
	const map = { all: '', refunding: '退款中的', refunded: '已退款的', rejected: '被拒绝的' }
	return map[currentTab.value] || ''
})

const statusText = (status) => {
	const map = { refunding: '退款中', refunded: '已退款', rejected: '已拒绝' }
	return map[status] || status
}

const getImageUrl = (url) => {
	if (!url) return '/static/default-product.png'
	if (!url.startsWith('http')) return 'http://10.192.178.196:3000/' + url.replace(/^\/+/, '')
	return url
}

const switchTab = (tab) => {
	currentTab.value = tab
	page.value = 1
	hasMore.value = true
	refundList.value = []
	loadRefundList()
}

const loadRefundList = async () => {
	const statuses = currentTab.value === 'all' ? ['refunding', 'refunded'] : [currentTab.value]
	
	try {
		if (page.value === 1) loading.value = true
		
		const res = await getOrdersApi({
			page: page.value,
			pageSize: pageSize,
			statuses: statuses.join(',')
		})
		
		if (res.code === 200 && res.data) {
			const newList = res.data.list || []
			
			if (page.value === 1) {
				refundList.value = newList
			} else {
				refundList.value = [...refundList.value, ...newList]
			}
			
			hasMore.value = newList.length >= pageSize
			
			if (page.value === 1) {
				stats.all = res.data.pagination?.total || 0
				stats.refunding = res.data.statusCounts?.refunding || 0
				stats.refunded = res.data.statusCounts?.refunded || 0
				stats.rejected = res.data.statusCounts?.rejected || 0
			}
		}
	} catch (e) {
		console.error('[Refund] 加载失败:', e)
	} finally {
		loading.value = false
		loadingMore.value = false
		refreshing.value = false
	}
}

const loadMore = () => {
	if (loadingMore.value || !hasMore.value) return
	loadingMore.value = true
	page.value++
	loadRefundList()
}

const goOrderDetail = (item) => {
	uni.navigateTo({ url: `/pages/order/detail?id=${item.id}` })
}

const cancelRefund = async (item) => {
	uni.showModal({
		title: '确认撤销',
		content: '确定要撤销该退款申请吗？撤销后订单将回到之前的状态。',
		success: async (res) => {
			if (res.confirm) {
				try {
					uni.showLoading({ title: '撤销中...' })
					const result = await cancelRefundApi(item.id)
					if (result.code === 200) {
						uni.showToast({ title: '退款申请已撤销', icon: 'success' })
						// 刷新列表（撤销后订单不再显示在退款列表中）
						setTimeout(() => {
							page.value = 1
							switchTab(currentTab.value)
						}, 800)
					} else {
						uni.showToast({ title: result.message || '撤销失败', icon: 'none' })
					}
				} catch (error) {
					uni.showToast({ title: '撤销失败: ' + (error.message || '网络错误'), icon: 'none' })
				} finally {
					uni.hideLoading()
				}
			}
		}
	})
}

const reapplyRefund = (item) => {
	uni.navigateTo({ url: `/pages/order/detail?id=${item.id}&action=refund` })
}

onShow(() => {
	switchTab(currentTab.value)
})
</script>

<style lang="scss" scoped>
.refund-page {
	min-height: 100vh;
	background-color: #f5f5f5;
	display: flex;
	flex-direction: column;
}

.stats-bar {
	display: flex;
	background-color: #fff;
	padding: 20rpx 10rpx;
	position: sticky;
	top: 0;
	z-index: 10;

	.stat-item {
		flex: 1;
		text-align: center;
		padding: 16rpx 0;
		border-bottom: 4rpx solid transparent;

		&.active {
			border-bottom-color: #f29c9f;

			.stat-num { color: #f29c9f; font-weight: bold; }
		}

		.stat-num {
			font-size: 36rpx;
			color: #4a3f44;
			font-weight: bold;
			display: block;
		}

		.stat-label {
			font-size: 22rpx;
			color: #b8a9ae;
			margin-top: 4rpx;
			display: block;
		}
	}
}

.refund-list {
	flex: 1;
	padding: 16rpx;
}

.loading-state, .empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 120rpx 40rpx;

	.empty-img {
		width: 240rpx;
		height: 240rpx;
		opacity: 0.5;
	}

	.empty-text {
		font-size: 28rpx;
		color: #b8a9ae;
		margin-top: 30rpx;
	}

	.go-order-btn {
		margin-top: 30rpx;
		padding: 16rpx 60rpx;
		background-color: #f29c9f;
		color: #fff;
		border-radius: 40rpx;
		font-size: 26rpx;
	}
}

.refund-card {
	background-color: #fff;
	border-radius: 16rpx;
	margin-bottom: 20rpx;
	overflow: hidden;

	.card-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 24rpx;
		border-bottom: 1rpx solid #f5f5f5;

		.order-no {
			font-size: 24rpx;
			color: #666;
		}

		.status-tag {
			font-size: 24rpx;
			padding: 4rpx 16rpx;
			border-radius: 20rpx;

			&.refunding { background: #fff7e6; color: #fa8c16; }
			&.refunded { background: #f6ffed; color: #52c41a; }
			&.rejected { background: #fff2f0; color: #ff4d4f; }
		}
	}

	.product-info {
		display: flex;
		padding: 24rpx;

		.product-image {
			width: 160rpx;
			height: 160rpx;
			border-radius: 12rpx;
			flex-shrink: 0;
			background-color: #f5f5f5;
		}

		.product-detail {
			flex: 1;
			margin-left: 20rpx;
			display: flex;
			flex-direction: column;
			justify-content: space-between;

			.product-name {
				font-size: 28rpx;
				color: #4a3f44;
				line-height: 1.4;
				display: -webkit-box;
				-webkit-box-orient: vertical;
				-webkit-line-clamp: 2;
				overflow: hidden;
			}

			.product-count {
				font-size: 24rpx;
				color: #b8a9ae;
			}

			.refund-amount {
				font-size: 26rpx;
				color: #666;

				.amount {
					color: #f29c9f;
					font-weight: bold;
					font-size: 32rpx;
				}
			}
		}
	}

	.progress-section {
		padding: 20rpx 24rpx;
		background-color: #fafafa;
		border-top: 1rpx solid #f0f0f0;

		.progress-steps {
			display: flex;
			align-items: flex-start;

			.step {
				display: flex;
				flex-direction: column;
				align-items: center;
				flex: 1;

				.step-dot {
					width: 28rpx;
					height: 28rpx;
					border-radius: 50%;
					background-color: #ddd;
					border: 3rpx solid #fff;
				}

				&.done .step-dot { background-color: #52c41a; }

				&.active .step-dot {
					background-color: #faad14;
					animation: pulse 1.5s infinite;
				}

				@keyframes pulse {
					0%, 100% { transform: scale(1); opacity: 1; }
					50% { transform: scale(1.15); opacity: 0.7; }
				}

				.step-text {
					font-size: 20rpx;
					color: #b8a9ae;
					margin-top: 8rpx;
					white-space: nowrap;
				}

				&.active .step-text { color: #faad14; font-weight: 500; }
				&.done .step-text { color: #52c41a; }
			}

			.step-line {
				flex: 1;
				height: 3rpx;
				background-color: #ddd;
				margin-top: 14rpx;

				&.pending { background-color: #eee; }
			}
		}
	}

	.card-actions {
		display: flex;
		justify-content: flex-end;
		gap: 16rpx;
		padding: 20rpx 24rpx;
		border-top: 1rpx solid #f5f5f5;

		.action-btn {
			padding: 12rpx 32rpx;
			border-radius: 30rpx;
			font-size: 26rpx;
			border: 1rpx solid #ddd;
			color: #666;

			&.detail { border-color: #007AFF; color: #007AFF; }
			&.cancel { border-color: #b8a9ae; color: #b8a9ae; }
			&.reapply { border-color: #f29c9f; color: #f29c9f; }
		}
	}
}

.load-more {
	text-align: center;
	padding: 20rpx;
	font-size: 24rpx;
	color: #bbb;
}
</style>
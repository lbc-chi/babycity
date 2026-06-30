<template>
	<view class="history-page">
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">&lt;</view>
			<view class="nav-title">浏览记录</view>
			<view class="nav-action" @click="handleClearAll" v-if="historyList.length > 0">清空</view>
			<view class="nav-placeholder" v-else></view>
		</view>

		<scroll-view scroll-y class="history-list" v-if="historyList.length > 0">
			<view
				class="history-item"
				v-for="item in historyList"
				:key="item.id"
				@click="goProductDetail(item.productId)"
			>
				<image
					class="product-image"
					:src="item.productImage"
					mode="aspectFill"
					v-if="item.productImage"
				/>
				<view class="product-image-placeholder" v-else>
					<text class="placeholder-icon">📦</text>
				</view>
				<view class="product-info">
					<text class="product-name">{{ item.productName || '商品' }}</text>
					<text class="product-price">¥{{ item.productPrice || 0 }}</text>
					<text class="browse-time">{{ formatTime(item.created_at) }}</text>
				</view>
				<view class="delete-btn" @click.stop="handleDelete(item.id)">
					<text>×</text>
				</view>
			</view>

			<view class="load-more" v-if="hasMore">
				<text @click="loadMore">加载更多</text>
			</view>
		</scroll-view>

		<view class="empty-state" v-else>
			<text class="empty-icon">📋</text>
			<text class="empty-text">暂无浏览记录</text>
			<text class="empty-hint">快去逛逛挑选好物吧</text>
			<view class="go-shopping-btn" @click="goShopping">去逛逛</view>
		</view>
	</view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getBrowsingHistoryApi, deleteBrowsingHistoryApi, clearBrowsingHistoryApi } from '@/api/index.js'

const historyList = ref([])
const page = ref(1)
const pageSize = 20
const total = ref(0)
const hasMore = ref(false)

const goBack = () => {
	uni.navigateBack()
}

const formatTime = (timeStr) => {
	if (!timeStr) return ''
	const date = new Date(timeStr)
	const now = new Date()
	const diff = now - date

	if (diff < 60000) return '刚刚'
	if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
	if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
	if (diff < 172800000) return '昨天'

	const month = date.getMonth() + 1
	const day = date.getDate()
	return `${month}月${day}日`
}

const loadHistory = async (isLoadMore = false) => {
	try {
		if (!isLoadMore) {
			page.value = 1
		}

		const res = await getBrowsingHistoryApi({
			page: page.value,
			pageSize
		})

		if (res.code === 200 && res.data) {
			const list = res.data.list || res.data.rows || []
			if (isLoadMore) {
				historyList.value = [...historyList.value, ...list]
			} else {
				historyList.value = list
			}
			total.value = res.data.total || 0
			hasMore.value = historyList.value.length < total.value
		}
	} catch (error) {
		console.error('[History] 加载失败:', error)
	}
}

const loadMore = () => {
	page.value++
	loadHistory(true)
}

const handleDelete = (id) => {
	uni.showModal({
		title: '删除记录',
		content: '确定删除这条浏览记录吗？',
		success: async (res) => {
			if (!res.confirm) return

			const result = await deleteBrowsingHistoryApi(id)
			if (result.code === 200) {
				historyList.value = historyList.value.filter(item => item.id !== id)
				total.value--
				uni.showToast({ title: '已删除', icon: 'success' })
			}
		}
	})
}

const handleClearAll = () => {
	uni.showModal({
		title: '清空记录',
		content: '确定清空全部浏览记录吗？此操作不可撤销。',
		success: async (res) => {
			if (!res.confirm) return

			const result = await clearBrowsingHistoryApi()
			if (result.code === 200) {
				historyList.value = []
				total.value = 0
				uni.showToast({ title: '已清空', icon: 'success' })
			}
		}
	})
}

const goProductDetail = (productId) => {
	uni.navigateTo({
		url: `/pages/product/detail?id=${productId}`
	})
}

const goShopping = () => {
	uni.switchTab({
		url: '/pages/index/index'
	})
}

onShow(() => {
	loadHistory()
})
</script>

<style scoped>
.history-page {
	min-height: 100vh;
	background: #f5f5f5;
}

.nav-bar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 88rpx;
	padding: 0 30rpx;
	background: #fff;
	position: sticky;
	top: 0;
	z-index: 10;
	border-bottom: 1px solid #eee;
}

.back-btn {
	width: 60rpx;
	font-size: 40rpx;
	color: #4a3f44;
}

.nav-title {
	font-size: 34rpx;
	font-weight: 600;
	color: #4a3f44;
}

.nav-action {
	font-size: 28rpx;
	color: #ff4d4f;
	width: 60rpx;
	text-align: right;
}

.nav-placeholder {
	width: 60rpx;
}

.history-list {
	padding: 20rpx;
}

.history-item {
	display: flex;
	align-items: center;
	background: #fff;
	border-radius: 16rpx;
	padding: 20rpx;
	margin-bottom: 16rpx;
	position: relative;
}

.product-image {
	width: 140rpx;
	height: 140rpx;
	border-radius: 12rpx;
	flex-shrink: 0;
	background: #f0f0f0;
}

.product-image-placeholder {
	width: 140rpx;
	height: 140rpx;
	border-radius: 12rpx;
	flex-shrink: 0;
	background: #f0f0f0;
	display: flex;
	align-items: center;
	justify-content: center;
}

.placeholder-icon {
	font-size: 48rpx;
}

.product-info {
	flex: 1;
	margin-left: 20rpx;
	display: flex;
	flex-direction: column;
	overflow: hidden;
}

.product-name {
	font-size: 28rpx;
	color: #4a3f44;
	font-weight: 500;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.product-price {
	font-size: 32rpx;
	color: #ff4d4f;
	font-weight: 600;
	margin-top: 8rpx;
}

.browse-time {
	font-size: 24rpx;
	color: #b8a9ae;
	margin-top: 6rpx;
}

.delete-btn {
	width: 50rpx;
	height: 50rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	margin-left: 10rpx;
}

.delete-btn text {
	font-size: 36rpx;
	color: #ccc;
}

.load-more {
	text-align: center;
	padding: 30rpx;
}

.load-more text {
	font-size: 26rpx;
	color: #007AFF;
}

.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding-top: 200rpx;
}

.empty-icon {
	font-size: 100rpx;
	margin-bottom: 30rpx;
}

.empty-text {
	font-size: 32rpx;
	color: #666;
	margin-bottom: 12rpx;
}

.empty-hint {
	font-size: 26rpx;
	color: #b8a9ae;
	margin-bottom: 50rpx;
}

.go-shopping-btn {
	padding: 16rpx 60rpx;
	background: #007AFF;
	color: #fff;
	border-radius: 40rpx;
	font-size: 28rpx;
}
</style>

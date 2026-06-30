<template>
	<view class="coupon-page">
		<view class="tab-bar">
			<view
				class="tab-item"
				:class="{ active: currentTab === 'available' }"
				@click="switchTab('available')"
			>
				<text class="tab-text">可领取</text>
			</view>
			<view
				class="tab-item"
				:class="{ active: currentTab === 'my' }"
				@click="switchTab('my')"
			>
				<text class="tab-text">我的</text>
			</view>
		</view>

		<!-- 可领取的优惠券 -->
		<scroll-view v-if="currentTab === 'available'" scroll-y class="coupon-list" @scrolltolower="loadMore">
			<view v-if="availableCoupons.length === 0 && !loading" class="empty-state">
				<text class="empty-icon">🎫</text>
				<text class="empty-text">暂无可领取的优惠券</text>
			</view>
			<view
				class="coupon-card available"
				v-for="(item, index) in availableCoupons"
				:key="'a' + index"
			>
				<view class="coupon-left">
					<view class="coupon-amount">
						<text v-if="item.type === '折扣券'" class="amount-value">{{ item.discount }}</text>
						<text v-else class="amount-value">{{ item.amount }}</text>
						<text class="amount-unit">{{ item.type === '折扣券' ? '折' : '元' }}</text>
					</view>
					<view class="coupon-condition">
						<text>{{ item.minSpend > 0 ? `满${item.minSpend}可用` : '无门槛' }}</text>
					</view>
				</view>
				<view class="coupon-right">
					<text class="coupon-name">{{ item.name }}</text>
					<text class="coupon-scope">{{ item.scope || '全场通用' }}</text>
					<text class="coupon-time">{{ formatTime(item.startTime) }} - {{ formatTime(item.endTime) }}</text>
					<view v-if="item.claimed" class="claim-btn claimed">已领取</view>
					<view v-else class="claim-btn" @click="handleClaim(item)">立即领取</view>
				</view>
				<view :class="['coupon-tag', item.claimed ? 'tag-claimed' : '']">{{ item.claimed ? '已领' : '可领' }}</view>
			</view>
		</scroll-view>

		<!-- 我的优惠券（子标签） -->
		<view v-if="currentTab === 'my'" class="my-coupon-tabs">
			<view class="sub-tab-bar">
				<view
					class="sub-tab"
					:class="{ active: subTab === 'unused' }"
					@click="switchSubTab('unused')"
				>
					<text>未使用 ({{ countUnused }})</text>
				</view>
				<view
					class="sub-tab"
					:class="{ active: subTab === 'used' }"
					@click="switchSubTab('used')"
				>
					<text>已使用 ({{ countUsed }})</text>
				</view>
				<view
					class="sub-tab"
					:class="{ active: subTab === 'expired' }"
					@click="switchSubTab('expired')"
				>
					<text>已过期 ({{ countExpired }})</text>
				</view>
			</view>

			<scroll-view scroll-y class="coupon-list">
				<view v-if="myCoupons.length === 0 && !loading" class="empty-state">
					<text class="empty-icon">🎫</text>
					<text class="empty-text">暂无优惠券</text>
				</view>
				<view
					class="coupon-card"
					:class="getCouponClass(item)"
					v-for="(item, index) in myCoupons"
					:key="'m' + index"
				>
					<view class="coupon-left">
						<view class="coupon-amount">
							<text v-if="item.type === '折扣券'" class="amount-value">{{ item.discount }}</text>
							<text v-else class="amount-value">{{ item.amount }}</text>
							<text class="amount-unit">{{ item.type === '折扣券' ? '折' : '元' }}</text>
						</view>
						<view class="coupon-condition">
							<text>{{ item.minSpend > 0 ? `满${item.minSpend}可用` : '无门槛' }}</text>
						</view>
					</view>
					<view class="coupon-right">
						<text class="coupon-name">{{ item.name }}</text>
						<text class="coupon-scope">{{ item.scope || '全场通用' }}</text>
						<text class="coupon-time">有效期至 {{ formatTime(item.endTime) }}</text>
						<text v-if="item.userStatus === 'used'" class="use-info">已用于订单 {{ item.orderNo }}</text>
						<view v-if="item.userStatus === 'unused'" class="use-btn" @click="handleUse(item)">
							去使用
						</view>
					</view>
					<view class="coupon-tag" :class="item.userStatus">
						{{ statusText(item.userStatus) }}
					</view>
				</view>
			</scroll-view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import {
	getAvailableCouponsApi,
	claimCouponApi,
	getMyCouponsApi,
	getOrderAvailableCouponsApi
} from '@/api/index.js'

const currentTab = ref('available')
const subTab = ref('unused')
const loading = ref(false)
const availableCoupons = ref([])
const myCoupons = ref([])

const countUnused = computed(() => myCoupons.value.filter(c => c.userStatus === 'unused').length)
const countUsed = computed(() => myCoupons.value.filter(c => c.userStatus === 'used').length)
const countExpired = computed(() => myCoupons.value.filter(c => c.userStatus === 'expired').length)

const switchTab = (tab) => {
	currentTab.value = tab
	if (tab === 'available') loadAvailable()
	else if (tab === 'my') loadMyCoupons()
}

const switchSubTab = (tab) => {
	subTab.value = tab
	loadMyCoupons()
}

const loadAvailable = async () => {
	loading.value = true
	try {
		const res = await getAvailableCouponsApi()
		if (res.code === 200) {
			availableCoupons.value = res.data || []
		}
	} catch (e) {
		console.error('获取可用优惠券失败:', e)
	}
	loading.value = false
}

const loadMyCoupons = async () => {
	loading.value = true
	try {
		const res = await getMyCouponsApi(subTab.value !== 'expired' ? subTab.value : undefined)
		if (res.code === 200) {
			myCoupons.value = res.data || []
		}
	} catch (e) {
		console.error('获取我的优惠券失败:', e)
	}
	loading.value = false
}

const handleClaim = async (item) => {
	console.log('[Coupon] 开始领取优惠券, id:', item.id, 'name:', item.name)
	try {
		const res = await claimCouponApi(item.id)
		console.log('[Coupon] 领取结果:', JSON.stringify(res))
		if (res.code === 200) {
			uni.showToast({ title: '领取成功', icon: 'success' })
			const coupon = availableCoupons.value.find(c => c.id === item.id)
			if (coupon) coupon.claimed = true
		} else {
			console.error('[Coupon] 领取失败:', res.message)
			uni.showToast({ title: res.message || '领取失败', icon: 'none', duration: 2500 })
		}
	} catch (e) {
		console.error('[Coupon] 领取异常:', e)
		uni.showToast({ title: '网络错误，请重试', icon: 'none' })
	}
}

const handleUse = (item) => {
	uni.switchTab({ url: '/pages/index/index' })
}

const getCouponClass = (item) => {
	switch (item.userStatus) {
		case 'unused': return 'usable'
		case 'used': return 'used'
		case 'expired': return 'expired'
		default: return ''
	}
}

const statusText = (status) => {
	switch (status) {
		case 'unused': return '未使用'
		case 'used': return '已使用'
		case 'expired': return '已过期'
		default: return ''
	}
}

const formatTime = (timeStr) => {
	if (!timeStr) return ''
	const d = new Date(timeStr)
	return `${d.getMonth() + 1}.${d.getDate()}`
}

const loadMore = () => {}

onLoad((options) => {
	if (options.tab) {
		currentTab.value = options.tab
	}
	if (options.status) {
		subTab.value = options.status
	}
	if (currentTab.value === 'my') {
		loadMyCoupons()
	} else {
		loadAvailable()
	}
})
</script>

<style lang="scss" scoped>
.coupon-page {
	min-height: 100vh;
	background-color: #f5f5f5;
}

.tab-bar {
	display: flex;
	background-color: #fff;
	position: sticky;
	top: 0;
	z-index: 10;

	.tab-item {
		flex: 1;
		text-align: center;
		padding: 24rpx 0;
		position: relative;

		&.active .tab-text {
			color: #ff3b3b;
			font-weight: bold;
		}

		&.active::after {
			content: '';
			position: absolute;
			bottom: 0;
			left: 50%;
			transform: translateX(-50%);
			width: 80rpx;
			height: 4rpx;
			background-color: #ff3b3b;
			border-radius: 2rpx;
		}

		.tab-text {
			font-size: 30rpx;
			color: #666;
		}
	}
}

.my-coupon-tabs {
	.sub-tab-bar {
		display: flex;
		background-color: #fff;
		padding: 16rpx 20rpx;

		.sub-tab {
			flex: 1;
			text-align: center;
			padding: 12rpx 0;
			margin: 0 10rpx;
			border-radius: 30rpx;
			font-size: 26rpx;
			color: #666;
			background-color: #f5f5f5;

			&.active {
				background-color: #fff0f0;
				color: #ff3b3b;
				font-weight: bold;
			}
		}
	}
}

.coupon-list {
	height: calc(100vh - 100rpx);
	padding: 20rpx;
}

.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding-top: 200rpx;

	.empty-icon {
		font-size: 80rpx;
		margin-bottom: 20rpx;
	}

	.empty-text {
		font-size: 28rpx;
		color: #b8a9ae;
	}
}

.coupon-card {
	display: flex;
	margin-bottom: 20rpx;
	border-radius: 16rpx;
	overflow: hidden;
	position: relative;

	&.available {
		background: linear-gradient(135deg, #f29c9f, #e88488);
	}

	&.usable {
		background: linear-gradient(135deg, #ff9500, #ff6b00);
	}

	&.used {
		background: linear-gradient(135deg, #ccc, #999);
	}

	&.expired {
		background: linear-gradient(135ddd, #bbb, #888);
	}

	.coupon-left {
		width: 200rpx;
		padding: 30rpx 20rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		border-right: 1rpx dashed rgba(255,255,255,0.4);

		.coupon-amount {
			.amount-value {
				font-size: 56rpx;
				font-weight: bold;
				color: #fff;
			}

			.amount-unit {
				font-size: 24rpx;
				color: rgba(255,255,255,0.8);
			}
		}

		.coupon-condition {
			margin-top: 8rpx;
			font-size: 22rpx;
			color: rgba(255,255,255,0.7);
		}
	}

	.coupon-right {
		flex: 1;
		padding: 24rpx;
		background-color: #fff;
		display: flex;
		flex-direction: column;
		justify-content: space-between;

		.coupon-name {
			font-size: 28rpx;
			font-weight: bold;
			color: #4a3f44;
		}

		.coupon-scope {
			font-size: 22rpx;
			color: #b8a9ae;
			margin-top: 6rpx;
		}

		.coupon-time {
			font-size: 22rpx;
			color: #bbb;
			margin-top: 4rpx;
		}

		.use-info {
			font-size: 22rpx;
			color: #b8a9ae;
			margin-top: 6rpx;
		}

		.claim-btn {
			align-self: flex-start;
			padding: 8rpx 24rpx;
			background: linear-gradient(135deg, #f29c9f, #e88488);
			color: #fff;
			border-radius: 20rpx;
			font-size: 24rpx;
			margin-top: 10rpx;

			&.claimed {
				background: linear-gradient(135deg, #b8a9ae, #999);
				color: #fff;
				pointer-events: none;
			}
		}

		.use-btn {
			align-self: flex-start;
			padding: 8rpx 24rpx;
			background: linear-gradient(135deg, #ff9500, #ff6b00);
			color: #fff;
			border-radius: 20rpx;
			font-size: 24rpx;
			margin-top: 10rpx;
		}
	}

	.coupon-tag {
		position: absolute;
		top: 0;
		right: 30rpx;
		font-size: 20rpx;
		color: #fff;
		padding: 4rpx 14rpx;
		border-radius: 0 0 16rpx 16rpx;

		&.unused { background-color: #ff9500; }
		&.used { background-color: #b8a9ae; }
		&.expired { background-color: #b8a9ae; }
		&.tag-claimed { background-color: #b8a9ae; }
	}
}
</style>
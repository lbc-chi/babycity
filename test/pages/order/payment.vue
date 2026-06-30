<template>
	<view class="payment-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">‹</view>
			<view class="nav-title">订单支付</view>
			<view class="nav-right"></view>
		</view>

		<!-- 加载状态 -->
		<view class="loading-state" v-if="loading">
			<text>加载中...</text>
		</view>

		<!-- 支付内容 -->
		<view class="payment-content" v-else-if="orderInfo">
			<!-- 订单信息 -->
			<view class="order-info-card">
				<view class="card-title">订单信息</view>
				<view class="info-row">
					<text class="info-label">订单编号</text>
					<text class="info-value">{{ orderInfo.orderNo }}</text>
				</view>
				<view class="info-row">
					<text class="info-label">创建时间</text>
					<text class="info-value">{{ orderInfo.createdAt }}</text>
				</view>
			</view>

			<!-- 商品列表 -->
			<view class="goods-card">
				<view class="card-title">商品信息</view>
				<view class="goods-list">
					<view class="goods-item" v-for="(item, index) in orderInfo.items" :key="index">
						<image class="goods-image" :src="item.image || 'https://picsum.photos/id/1/200/200'" mode="aspectFill"></image>
						<view class="goods-detail">
							<text class="goods-name">{{ item.name }}</text>
							<text class="goods-spec">规格：{{ item.spec || '默认' }}</text>
							<view class="goods-bottom">
								<text class="goods-price">¥{{ item.price }}</text>
								<text class="goods-quantity">x{{ item.quantity }}</text>
							</view>
						</view>
					</view>
				</view>
			</view>

			<!-- 支付方式 -->
			<view class="payment-method-card">
				<view class="card-title">选择支付方式</view>
				<view class="payment-options">
					<view class="payment-option" :class="{ selected: selectedMethod === 'wechat' }" @click="selectedMethod = 'wechat'">
						<view class="option-left">
							<view class="option-icon wechat-icon">💚</view>
							<text class="option-name">微信支付</text>
						</view>
						<view class="option-check" v-if="selectedMethod === 'wechat'">✓</view>
					</view>
					<view class="payment-option" :class="{ selected: selectedMethod === 'alipay' }" @click="selectedMethod = 'alipay'">
						<view class="option-left">
							<view class="option-icon alipay-icon">💙</view>
							<text class="option-name">支付宝</text>
						</view>
						<view class="option-check" v-if="selectedMethod === 'alipay'">✓</view>
					</view>
					<view class="payment-option" :class="{ selected: selectedMethod === 'balance' }" @click="selectedMethod = 'balance'">
						<view class="option-left">
							<view class="option-icon balance-icon">💳</view>
							<text class="option-name">余额支付</text>
						</view>
						<view class="option-check" v-if="selectedMethod === 'balance'">✓</view>
					</view>
				</view>
			</view>

			<!-- 支付金额 -->
			<view class="amount-card">
				<view class="amount-row">
					<text class="amount-label">商品金额</text>
					<text class="amount-value">¥{{ goodsAmount }}</text>
				</view>
				<view class="amount-row">
					<text class="amount-label">运费</text>
					<text class="amount-value">¥{{ orderInfo.freightAmount || 0 }}</text>
				</view>
				<view class="amount-row total">
					<text class="amount-label">应付金额</text>
					<text class="amount-value highlight">¥{{ orderInfo.totalAmount }}</text>
				</view>
			</view>
		</view>

		<!-- 底部支付按钮 -->
		<view class="bottom-bar" v-if="orderInfo">
			<view class="total-info">
				<text class="total-label">实付：</text>
				<text class="total-price">¥{{ orderInfo.totalAmount }}</text>
			</view>
			<view class="pay-btn" @click="handlePay" :class="{ disabled: paying }">
				{{ paying ? '支付中...' : '立即支付' }}
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getOrderDetailApi, payOrderApi } from '@/api/index.js'
import { getImageUrl } from '@/utils/imageUrl.js'

// 订单信息
const orderInfo = ref(null)
const loading = ref(true)
const selectedMethod = ref('wechat')
const paying = ref(false)

// 商品金额
const goodsAmount = computed(() => {
	if (!orderInfo.value || !orderInfo.value.items || orderInfo.value.items.length === 0) return '0.00'
	const total = orderInfo.value.items.reduce((sum, item) => {
		const price = parseFloat(item.price) || 0
		const qty = parseInt(item.quantity) || 1
		return sum + price * qty
	}, 0)
	return total.toFixed(2)
})

// 加载订单详情
const loadOrderDetail = async (orderId) => {
	try {
		loading.value = true
		const res = await getOrderDetailApi(orderId)
		if (res.code === 200 && res.data) {
			const data = res.data
			if (data.items && data.items.length > 0) {
				data.items = data.items.map(item => ({
					...item,
					image: getImageUrl(item.image)
				}))
			}
			orderInfo.value = data
		} else {
			uni.showToast({ title: res.message || '订单不存在', icon: 'none' })
			setTimeout(() => uni.navigateBack(), 1500)
		}
	} catch (error) {
		console.error('加载订单详情失败:', error)
		uni.showToast({ title: '加载失败', icon: 'none' })
	} finally {
		loading.value = false
	}
}

// 发起支付
const handlePay = async () => {
	if (paying.value) return
	
	paying.value = true
	
	try {
		const res = await payOrderApi(orderInfo.value.id, selectedMethod.value)
		if (res.code === 200) {
			uni.showToast({ title: '支付成功', icon: 'success' })
			setTimeout(() => {
				uni.redirectTo({ url: '/pages/order/list' })
			}, 1500)
		} else {
			uni.showToast({ title: res.message || '支付失败', icon: 'none' })
		}
	} catch (error) {
		console.error('支付失败:', error)
		uni.showToast({ title: error.message || '支付失败', icon: 'none' })
	} finally {
		paying.value = false
	}
}

// 返回上一页
const goBack = () => {
	uni.navigateBack()
}

// 页面加载
onLoad((options) => {
	const orderId = options.id
	if (orderId) {
		loadOrderDetail(orderId)
	} else {
		uni.showToast({ title: '缺少订单ID', icon: 'none' })
		setTimeout(() => uni.navigateBack(), 1500)
	}
})
</script>

<style lang="scss" scoped>
.payment-page {
	min-height: 100vh;
	background-color: #f5f5f5;
	padding-bottom: 140rpx;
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

/* 加载状态 */
.loading-state {
	display: flex;
	justify-content: center;
	align-items: center;
	height: 500rpx;
	font-size: 28rpx;
	color: #b8a9ae;
}

/* 支付内容 */
.payment-content {
	padding: 20rpx;

	.card-title {
		font-size: 28rpx;
		font-weight: bold;
		color: #4a3f44;
		margin-bottom: 20rpx;
	}
}

/* 订单信息卡片 */
.order-info-card {
	background-color: #fff;
	border-radius: 16rpx;
	padding: 30rpx;
	margin-bottom: 20rpx;

	.info-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 12rpx 0;

		.info-label {
			font-size: 26rpx;
			color: #b8a9ae;
		}

		.info-value {
			font-size: 26rpx;
			color: #4a3f44;
		}
	}
}

/* 商品信息卡片 */
.goods-card {
	background-color: #fff;
	border-radius: 16rpx;
	padding: 30rpx;
	margin-bottom: 20rpx;

	.goods-list {
		.goods-item {
			display: flex;
			padding: 16rpx 0;
			border-bottom: 1rpx solid #f0f0f0;

			&:last-child {
				border-bottom: none;
			}

			.goods-image {
				width: 120rpx;
				height: 120rpx;
				border-radius: 12rpx;
				margin-right: 16rpx;
				flex-shrink: 0;
			}

			.goods-detail {
				flex: 1;
				display: flex;
				flex-direction: column;
				justify-content: space-between;

				.goods-name {
					font-size: 26rpx;
					color: #4a3f44;
					line-height: 1.4;
				}

				.goods-spec {
					font-size: 22rpx;
					color: #b8a9ae;
				}

				.goods-bottom {
					display: flex;
					justify-content: space-between;
					align-items: center;

					.goods-price {
						font-size: 28rpx;
						color: #ff3b3b;
						font-weight: bold;
					}

					.goods-quantity {
						font-size: 24rpx;
						color: #b8a9ae;
					}
				}
			}
		}
	}
}

/* 支付方式卡片 */
.payment-method-card {
	background-color: #fff;
	border-radius: 16rpx;
	padding: 30rpx;
	margin-bottom: 20rpx;

	.payment-options {
		.payment-option {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 24rpx;
			background-color: #f5f5f5;
			border-radius: 12rpx;
			margin-bottom: 16rpx;

			&:last-child {
				margin-bottom: 0;
			}

			&.selected {
				background-color: #fff0f0;
				border: 1rpx solid #f29c9f;
			}

			.option-left {
				display: flex;
				align-items: center;
			}

			.option-icon {
				font-size: 40rpx;
				margin-right: 16rpx;
			}

			.option-name {
				font-size: 28rpx;
				color: #4a3f44;
			}

			.option-check {
				width: 36rpx;
				height: 36rpx;
				line-height: 36rpx;
				text-align: center;
				background-color: #f29c9f;
				color: #fff;
				border-radius: 50%;
				font-size: 24rpx;
			}
		}
	}
}

/* 金额卡片 */
.amount-card {
	background-color: #fff;
	border-radius: 16rpx;
	padding: 30rpx;
	margin-bottom: 20rpx;

	.amount-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 12rpx 0;

		.amount-label {
			font-size: 26rpx;
			color: #666;
		}

		.amount-value {
			font-size: 26rpx;
			color: #4a3f44;
		}

		&.total {
			padding-top: 20rpx;
			border-top: 1rpx solid #f0f0f0;

			.amount-label {
				font-size: 28rpx;
				font-weight: bold;
				color: #4a3f44;
			}

			.amount-value.highlight {
				font-size: 36rpx;
				font-weight: bold;
				color: #ff3b3b;
			}
		}
	}
}

/* 底部支付栏 */
.bottom-bar {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx 30rpx;
	background-color: #fff;
	border-top: 1rpx solid #eee;
	z-index: 100;

	.total-info {
		display: flex;
		align-items: baseline;

		.total-label {
			font-size: 28rpx;
			color: #4a3f44;
		}

		.total-price {
			font-size: 40rpx;
			font-weight: bold;
			color: #ff3b3b;
		}
	}

	.pay-btn {
		padding: 24rpx 80rpx;
		background-color: #ff3b3b;
		color: #fff;
		border-radius: 50rpx;
		font-size: 30rpx;
		font-weight: bold;

		&.disabled {
			background-color: #ccc;
		}
	}
}
</style>

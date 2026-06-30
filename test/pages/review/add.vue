<template>
	<view class="review-add-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">‹</view>
			<view class="nav-title">商品评价</view>
			<view class="nav-right"></view>
		</view>

		<!-- 加载状态 -->
		<view class="loading-state" v-if="loading">
			<text>加载中...</text>
		</view>

		<!-- 评价内容 -->
		<view class="review-content" v-else-if="orderDetail">
			<!-- 选择商品 -->
			<view class="section">
				<view class="section-title">选择商品</view>
				<view class="goods-list">
					<view
						class="goods-item"
						v-for="(item, index) in orderDetail.items"
						:key="index"
						:class="{ selected: selectedItemIndex === index, reviewed: isItemReviewed(item) }"
						@click="selectItem(index, item)"
					>
						<image class="goods-image" :src="item.image || 'https://picsum.photos/id/1/200/200'" mode="aspectFill"></image>
						<view class="goods-info">
							<text class="goods-name">{{ item.name }}</text>
							<view class="goods-price-row">
								<text class="goods-price">¥{{ item.price }}</text>
								<text class="goods-quantity">x{{ item.quantity }}</text>
							</view>
						</view>
						<view class="select-indicator" v-if="isItemReviewed(item)">
							<text class="reviewed-text">已评价</text>
						</view>
						<view class="select-indicator" v-else-if="selectedItemIndex === index">
							<text class="selected-text">✓</text>
						</view>
					</view>
				</view>
			</view>

			<!-- 评分 -->
			<view class="section" v-if="selectedItem">
				<view class="section-title">商品评分</view>
				<view class="rating-container">
					<view class="star-row">
						<view
							class="star"
							v-for="i in 5"
							:key="i"
							:class="{ active: i <= rating }"
							@click="setRating(i)"
						>
							<text class="star-icon">{{ i <= rating ? '★' : '☆' }}</text>
						</view>
					</view>
					<view class="rating-text">
						<text>{{ ratingText }}</text>
					</view>
				</view>
			</view>

			<!-- 评价内容 -->
			<view class="section" v-if="selectedItem">
				<view class="section-title">评价内容</view>
				<view class="textarea-container">
					<textarea
						class="review-textarea"
						v-model="reviewContent"
						placeholder="请分享您的购物体验~"
						maxlength="500"
					/>
					<view class="word-count">{{ reviewContent.length }}/500</view>
				</view>
			</view>

			<!-- 上传图片 -->
			<view class="section" v-if="selectedItem">
				<view class="section-title">上传图片（选填，最多5张）</view>
				<view class="upload-container">
					<view class="upload-list">
						<view class="upload-item" v-for="(img, index) in images" :key="index">
							<image :src="img" mode="aspectFill" class="upload-image"></image>
							<view class="upload-delete" @click="removeImage(index)">×</view>
						</view>
						<view class="upload-btn" v-if="images.length < 5" @click="chooseImage">
							<text class="upload-icon">+</text>
							<text class="upload-text">添加图片</text>
						</view>
					</view>
				</view>
			</view>

			<!-- 提交按钮 -->
			<view class="submit-container" v-if="selectedItem && !isItemReviewed(selectedItem)">
				<view class="submit-btn" :class="{ disabled: !canSubmit }" @click="submitReview">提交评价</view>
			</view>

			<!-- 已有评价提示 -->
			<view class="reviewed-notice" v-if="allItemsReviewed">
				<text>所有商品已评价完毕，感谢您的反馈！</text>
			</view>
		</view>

		<!-- 错误状态 -->
		<view class="error-state" v-else>
			<text>订单不存在或加载失败</text>
			<view class="back-btn-text" @click="goBack">返回上一页</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getOrderDetailApi, getOrderCommentsApi, submitReviewApi, uploadImageApi } from '@/api/index.js'
import { getImageUrl } from '@/utils/imageUrl.js'

const orderId = ref(null)
const loading = ref(true)
const orderDetail = ref(null)
const orderComments = ref([])
const selectedItemIndex = ref(-1)
const selectedItem = ref(null)
const rating = ref(5)
const reviewContent = ref('')
const images = ref([])
const submitting = ref(false)

const ratingText = computed(() => {
	const texts = ['', '很差', '较差', '一般', '满意', '非常满意']
	return texts[rating.value] || ''
})

const canSubmit = computed(() => {
	return rating.value > 0 && reviewContent.value.trim().length > 0 && !submitting.value
})

const isItemReviewed = (item) => {
	return orderComments.value.some(c => c.orderItemId === item.orderItemId)
}

const allItemsReviewed = computed(() => {
	if (!orderDetail.value || !orderDetail.value.items) return false
	return orderDetail.value.items.every(item => isItemReviewed(item))
})

const selectItem = (index, item) => {
	if (isItemReviewed(item)) return
	selectedItemIndex.value = index
	selectedItem.value = item
	rating.value = 5
	reviewContent.value = ''
	images.value = []
}

const setRating = (star) => {
	rating.value = star
}

const chooseImage = () => {
	if (images.value.length >= 5) {
		uni.showToast({ title: '最多上传5张图片', icon: 'none' })
		return
	}
	uni.chooseImage({
		count: 5 - images.value.length,
		sizeType: ['compressed'],
		sourceType: ['album', 'camera'],
		success: async (res) => {
			for (const tempPath of res.tempFilePaths) {
				try {
					uni.showLoading({ title: '上传中...' })
					const result = await uploadImageApi(tempPath)
					uni.hideLoading()
					if (result.code === 200 && result.data && result.data.url) {
						images.value.push(getImageUrl(result.data.url))
					} else {
						console.warn('上传返回数据异常:', result)
					}
				} catch (error) {
					uni.hideLoading()
					console.error('上传图片失败:', error)
				}
			}
		},
		fail: (err) => {
			console.error('选择图片失败:', err)
		}
	})
}

const removeImage = (index) => {
	images.value.splice(index, 1)
}

const loadOrderDetail = async () => {
	if (!orderId.value) {
		uni.showToast({ title: '订单ID不存在', icon: 'none' })
		return
	}

	try {
		loading.value = true
		const res = await getOrderDetailApi(orderId.value)
		if (res.code === 200 && res.data) {
			const data = res.data
			if (data.items && data.items.length > 0) {
				data.items = data.items.map(item => ({
					...item,
					image: getImageUrl(item.image)
				}))
			}
			orderDetail.value = data
		} else {
			uni.showToast({ title: res.message || '加载失败', icon: 'none' })
		}
	} catch (error) {
		console.error('加载订单详情失败:', error)
		uni.showToast({ title: '加载订单详情失败', icon: 'none' })
	} finally {
		loading.value = false
	}
}

const loadOrderComments = async () => {
	if (!orderId.value) return

	try {
		const res = await getOrderCommentsApi(orderId.value)
		if (res.code === 200 && res.data) {
			orderComments.value = Array.isArray(res.data) ? res.data : []
		}
	} catch (error) {
		console.error('加载订单评论失败:', error)
	}
}

const submitReview = async () => {
	if (!canSubmit.value) return
	if (!selectedItem.value) {
		uni.showToast({ title: '请选择要评价的商品', icon: 'none' })
		return
	}

	submitting.value = true
	try {
		const data = {
			orderId: orderId.value,
			orderItemId: selectedItem.value.orderItemId,
			productId: selectedItem.value.productId,
			rating: rating.value,
			content: reviewContent.value.trim(),
			images: images.value
		}

		const res = await submitReviewApi(data)
		if (res.code === 200) {
			uni.showToast({ title: '评价提交成功', icon: 'success' })
			await loadOrderComments()
			selectedItemIndex.value = -1
			selectedItem.value = null
			rating.value = 5
			reviewContent.value = ''
			images.value = []
		} else {
			uni.showToast({ title: res.message || '提交失败', icon: 'none' })
		}
	} catch (error) {
		console.error('提交评价失败:', error)
		uni.showToast({ title: '提交评价失败', icon: 'none' })
	} finally {
		submitting.value = false
	}
}

const goBack = () => {
	uni.navigateBack()
}

onLoad((options) => {
	if (options.orderId) {
		orderId.value = parseInt(options.orderId)
	}
})

onMounted(() => {
	loadOrderDetail()
	loadOrderComments()
})
</script>

<style lang="scss" scoped>
.review-add-page {
	min-height: 100vh;
	background-color: #f5f5f5;
	padding-bottom: 120rpx;
}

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

.loading-state,
.error-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding-top: 200rpx;

	text {
		font-size: 28rpx;
		color: #b8a9ae;
	}

	.back-btn-text {
		margin-top: 30rpx;
		padding: 16rpx 40rpx;
		background-color: #f29c9f;
		color: #fff;
		border-radius: 30rpx;
		font-size: 26rpx;
	}
}

.review-content {
	padding: 20rpx;
}

.section {
	background-color: #fff;
	border-radius: 16rpx;
	padding: 24rpx;
	margin-bottom: 20rpx;

	.section-title {
		font-size: 28rpx;
		font-weight: bold;
		color: #4a3f44;
		margin-bottom: 20rpx;
	}
}

.goods-list {
	.goods-item {
		display: flex;
		align-items: center;
		padding: 20rpx;
		border: 2rpx solid #eee;
		border-radius: 12rpx;
		margin-bottom: 16rpx;
		position: relative;
		transition: all 0.2s;

		&.selected {
			border-color: #f29c9f;
			background-color: #fff5f5;
		}

		&.reviewed {
			opacity: 0.6;
		}

		.goods-image {
			width: 120rpx;
			height: 120rpx;
			border-radius: 8rpx;
			margin-right: 20rpx;
		}

		.goods-info {
			flex: 1;

			.goods-name {
				font-size: 26rpx;
				color: #4a3f44;
				display: -webkit-box;
				-webkit-line-clamp: 2;
				-webkit-box-orient: vertical;
				overflow: hidden;
			}

			.goods-price-row {
				display: flex;
				align-items: center;
				margin-top: 10rpx;

				.goods-price {
					font-size: 26rpx;
					color: #f29c9f;
					margin-right: 20rpx;
				}

				.goods-quantity {
					font-size: 24rpx;
					color: #b8a9ae;
				}
			}
		}

		.select-indicator {
			width: 50rpx;
			height: 50rpx;
			display: flex;
			align-items: center;
			justify-content: center;

			.selected-text {
				font-size: 36rpx;
				color: #f29c9f;
				font-weight: bold;
			}

			.reviewed-text {
				font-size: 22rpx;
				color: #b8a9ae;
			}
		}
	}
}

.rating-container {
	.star-row {
		display: flex;
		align-items: center;
		margin-bottom: 16rpx;

		.star {
			margin-right: 16rpx;

			.star-icon {
				font-size: 48rpx;
				color: #ddd;
			}

			&.active .star-icon {
				color: #f29c9f;
			}
		}
	}

	.rating-text text {
		font-size: 26rpx;
		color: #666;
	}
}

.textarea-container {
	position: relative;

	.review-textarea {
		width: 100%;
		height: 240rpx;
		padding: 20rpx;
		border: 1rpx solid #eee;
		border-radius: 12rpx;
		font-size: 26rpx;
		color: #4a3f44;
		box-sizing: border-box;
		line-height: 1.6;
	}

	.word-count {
		position: absolute;
		bottom: 16rpx;
		right: 16rpx;
		font-size: 22rpx;
		color: #b8a9ae;
	}
}

.upload-container {
	.upload-list {
		display: flex;
		flex-wrap: wrap;
		gap: 20rpx;

		.upload-item {
			position: relative;
			width: 180rpx;
			height: 180rpx;

			.upload-image {
				width: 100%;
				height: 100%;
				border-radius: 12rpx;
			}

			.upload-delete {
				position: absolute;
				top: -16rpx;
				right: -16rpx;
				width: 40rpx;
				height: 40rpx;
				background-color: rgba(0, 0, 0, 0.6);
				color: #fff;
				border-radius: 50%;
				display: flex;
				align-items: center;
				justify-content: center;
				font-size: 28rpx;
			}
		}

		.upload-btn {
			width: 180rpx;
			height: 180rpx;
			border: 2rpx dashed #ddd;
			border-radius: 12rpx;
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;

			.upload-icon {
				font-size: 60rpx;
				color: #ddd;
				line-height: 1;
			}

			.upload-text {
				font-size: 22rpx;
				color: #b8a9ae;
				margin-top: 8rpx;
			}
		}
	}
}

.submit-container {
	padding: 30rpx 20rpx;

	.submit-btn {
		width: 100%;
		height: 88rpx;
		background-color: #f29c9f;
		color: #fff;
		border-radius: 44rpx;
		font-size: 30rpx;
		font-weight: bold;
		display: flex;
		align-items: center;
		justify-content: center;

		&.disabled {
			background-color: #ccc;
		}
	}
}

.reviewed-notice {
	text-align: center;
	padding: 40rpx;
	font-size: 26rpx;
	color: #666;
}
</style>

<template>
	<view class="review-list-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">‹</view>
			<view class="nav-title">我的评价</view>
			<view class="nav-right"></view>
		</view>

		<!-- 加载状态 -->
		<view class="loading-state" v-if="loading">
			<text>加载中...</text>
		</view>

		<!-- 评价列表 -->
		<view class="review-content" v-else>
			<view class="review-list" v-if="reviews.length > 0">
				<view class="review-item" v-for="(review, index) in reviews" :key="index">
					<view class="review-header">
						<image
							class="product-image"
							:src="review.product?.image || 'https://picsum.photos/id/1/200/200'"
							mode="aspectFill"
						></image>
						<view class="product-info">
							<text class="product-name">{{ review.product?.name || '商品' }}</text>
							<view class="review-rating">
								<text class="star" v-for="i in 5" :key="i">{{ i <= review.rating ? '★' : '☆' }}</text>
							</view>
						</view>
						<view class="review-status" :class="review.status">
							{{ review.statusText }}
						</view>
					</view>
					<view class="review-content-text">{{ review.content }}</view>
					<view class="review-images" v-if="review.images && review.images.length > 0">
						<image
							v-for="(img, imgIndex) in review.images"
							:key="imgIndex"
							:src="getImageUrl(img)"
							mode="aspectFill"
							class="review-image"
							@click="previewImage(img, review.images)"
						></image>
					</view>
					<view class="review-footer">
						<text class="review-time">{{ formatDate(review.createdAt) }}</text>
						<view class="order-link" @click="viewOrder(review.orderId)">
							查看订单 ›
						</view>
					</view>
				</view>
			</view>

			<!-- 空状态 -->
			<view class="empty-state" v-else>
				<text class="empty-icon">⭐</text>
				<text class="empty-text">暂无评价记录</text>
				<view class="empty-btn" @click="goShopping">去购物</view>
			</view>

			<!-- 加载更多 -->
			<view class="load-more" v-if="hasMore && reviews.length > 0" @click="loadMore">
				<text>{{ loadingMore ? '加载中...' : '加载更多' }}</text>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import request from '@/utils/request.js'
import { getImageUrl } from '@/utils/imageUrl.js'

const loading = ref(true)
const loadingMore = ref(false)
const reviews = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const hasMore = ref(false)

const loadReviews = async (page = 1) => {
	try {
		if (page === 1) {
			loading.value = true
		} else {
			loadingMore.value = true
		}

		const res = await request({
			url: '/comments/my',
			method: 'GET',
			params: {
				page: page,
				pageSize: pageSize.value
			}
		})

		if (res.code === 200 && res.data) {
			const list = res.data.list || []
			const processedList = list.map(review => ({
				...review,
				product: review.product ? {
					...review.product,
					image: getImageUrl(review.product.image)
				} : null
			}))
			if (page === 1) {
				reviews.value = processedList
			} else {
				reviews.value = [...reviews.value, ...processedList]
			}
			hasMore.value = list.length >= pageSize.value
			currentPage.value = page
		}
	} catch (error) {
		console.error('加载评价列表失败:', error)
	} finally {
		loading.value = false
		loadingMore.value = false
	}
}

const loadMore = () => {
	if (hasMore.value && !loadingMore.value) {
		loadReviews(currentPage.value + 1)
	}
}

const formatDate = (dateString) => {
	if (!dateString) return ''
	const date = new Date(dateString)
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

const previewImage = (current, images) => {
	uni.previewImage({
		current: current,
		urls: images
	})
}

const viewOrder = (orderId) => {
	if (orderId) {
		uni.navigateTo({ url: `/pages/order/detail?id=${orderId}` })
	}
}

const goShopping = () => {
	uni.switchTab({ url: '/pages/index/index' })
}

const goBack = () => {
	uni.navigateBack()
}

onMounted(() => {
	loadReviews()
})

onShow(() => {
})
</script>

<style lang="scss" scoped>
.review-list-page {
	min-height: 100vh;
	background-color: #f5f5f5;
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

.loading-state {
	display: flex;
	align-items: center;
	justify-content: center;
	padding-top: 200rpx;

	text {
		font-size: 28rpx;
		color: #b8a9ae;
	}
}

.review-content {
	padding: 20rpx;
}

.review-list {
	.review-item {
		background-color: #fff;
		border-radius: 16rpx;
		padding: 24rpx;
		margin-bottom: 20rpx;

		.review-header {
			display: flex;
			align-items: flex-start;
			margin-bottom: 16rpx;

			.product-image {
				width: 100rpx;
				height: 100rpx;
				border-radius: 8rpx;
				margin-right: 16rpx;
			}

			.product-info {
				flex: 1;

				.product-name {
					font-size: 26rpx;
					color: #4a3f44;
					font-weight: 500;
					display: -webkit-box;
					-webkit-line-clamp: 2;
					-webkit-box-orient: vertical;
					overflow: hidden;
				}

				.review-rating {
					margin-top: 8rpx;

					.star {
						color: #f29c9f;
						font-size: 24rpx;
					}
				}
			}

			.review-status {
				font-size: 22rpx;
				padding: 4rpx 12rpx;
				border-radius: 4rpx;

				&.pending {
					background-color: #fff7e6;
					color: #fa8c16;
				}

				&.approved {
					background-color: #f6ffed;
					color: #52c41a;
				}

				&.rejected {
					background-color: #fff1f0;
					color: #ff4d4f;
				}
			}
		}

		.review-content-text {
			font-size: 26rpx;
			color: #666;
			line-height: 1.6;
			margin-bottom: 16rpx;
		}

		.review-images {
			display: flex;
			flex-wrap: wrap;
			gap: 12rpx;
			margin-bottom: 16rpx;

			.review-image {
				width: 150rpx;
				height: 150rpx;
				border-radius: 8rpx;
			}
		}

		.review-footer {
			display: flex;
			justify-content: space-between;
			align-items: center;

			.review-time {
				font-size: 22rpx;
				color: #b8a9ae;
			}

			.order-link {
				font-size: 24rpx;
				color: #007aff;
			}
		}
	}
}

.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding-top: 150rpx;

	.empty-icon {
		font-size: 100rpx;
		margin-bottom: 30rpx;
	}

	.empty-text {
		font-size: 28rpx;
		color: #b8a9ae;
		margin-bottom: 40rpx;
	}

	.empty-btn {
		padding: 20rpx 60rpx;
		background-color: #f29c9f;
		color: #fff;
		border-radius: 30rpx;
		font-size: 26rpx;
	}
}

.load-more {
	text-align: center;
	padding: 30rpx;
	font-size: 26rpx;
	color: #b8a9ae;
}
</style>

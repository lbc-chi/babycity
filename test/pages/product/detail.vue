<template>
	<view class="product-detail-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">‹</view>
			<view class="nav-title">商品详情</view>
			<view class="share-btn">分享</view>
		</view>

		<!-- 商品图片轮播 -->
		<view class="image-section">
			<swiper class="product-swiper" :indicator-dots="true" :autoplay="true" :interval="3000" :duration="500">
				<swiper-item v-for="(img, index) in productImages" :key="index">
					<image class="product-image" :src="img" mode="aspectFill"></image>
				</swiper-item>
			</swiper>
			<view class="image-count">{{ currentImageIndex + 1 }}/{{ productImages.length }}</view>
		</view>

		<!-- 商品价格和标题 -->
		<view class="info-section">
			<view class="price-row">
				<text class="current-price">¥{{ product.flashSalePrice || product.price }}</text>
				<text class="original-price" v-if="product.flashSalePrice">¥{{ product.price }}</text>
				<text class="original-price" v-else-if="product.originalPrice">¥{{ product.originalPrice }}</text>
			</view>
			<view class="title-row">
				<text class="product-title">{{ product.name }}</text>
			</view>
			<view class="tags-row" v-if="product.tags && product.tags.length > 0">
				<text class="tag" v-for="(tag, index) in product.tags" :key="index">{{ tag }}</text>
			</view>
		</view>

		<!-- 配送信息 -->
		<view class="delivery-section">
			<view class="delivery-item">
				<text class="delivery-icon">📦</text>
				<text class="delivery-text">由 {{ product.delivery || '平台' }} 发货</text>
			</view>
			<view class="delivery-item">
				<text class="delivery-icon">🛡️</text>
				<text class="delivery-text">7天无理由退换</text>
			</view>
			<view class="delivery-item">
				<text class="delivery-icon">✅</text>
				<text class="delivery-text">正品保证</text>
			</view>
		</view>

		<!-- 商品评价 -->
		<view class="comment-section" v-if="comments.length > 0">
			<view class="section-header">
				<text class="section-title">商品评价</text>
				<text class="section-more" @click="viewAllComments">查看全部 ›</text>
			</view>
			<view class="comment-item" v-for="(comment, index) in comments.slice(0, 2)" :key="index">
				<view class="comment-header">
					<image class="comment-avatar" :src="comment.userAvatar || '/static/avatar.png'" mode="aspectFill"></image>
					<text class="comment-username">{{ comment.user?.userName || '匿名用户' }}</text>
					<view class="comment-rating">
						<text v-for="i in 5" :key="i" :class="i <= getValidRating(comment.rating) ? 'star filled' : 'star'">★</text>
					</view>
				</view>
				<text class="comment-content">{{ comment.content }}</text>
				<view class="comment-images" v-if="comment.images && comment.images.length > 0">
					<image v-for="(img, imgIdx) in comment.images.slice(0, 3)" :key="imgIdx" :src="getImageUrl(img)" mode="aspectFill" class="comment-img"></image>
					<view class="comment-img-more" v-if="comment.images.length > 3">+{{ comment.images.length - 3 }}</view>
				</view>
				<text class="comment-date">{{ formatDate(comment.createdAt) }}</text>
			</view>
		</view>

		<!-- 商品详情 -->
		<view class="detail-section">
			<view class="section-header">
				<text class="section-title">商品详情</text>
			</view>
			<view class="detail-content" v-html="product.description"></view>
		</view>

		<!-- 底部操作栏 -->
		<view class="bottom-bar">
			<view class="action-icons">
				<view class="action-item" @click="goToCart">
					<text class="action-icon">🛒</text>
					<text class="action-text">购物车</text>
				</view>
				<view class="action-item" @click="toggleFavorite">
					<text class="action-icon">{{ isFavorite ? '❤️' : '🤍' }}</text>
					<text class="action-text">收藏</text>
				</view>
			</view>
			<view class="action-buttons">
				<view class="add-cart-btn" @click="handleAddToCart">加入购物车</view>
				<view class="buy-now-btn" @click="handleBuyNow">立即购买</view>
			</view>
		</view>

		<!-- SKU选择弹窗 -->
		<view class="sku-popup" v-if="showSkuPopup" @click="closeSkuPopup">
			<view class="sku-content" @click.stop>
				<view class="sku-header">
					<image class="sku-image" :src="selectedImage || productImages[0]" mode="aspectFill"></image>
					<view class="sku-info">
						<text class="sku-price">¥{{ product.flashSalePrice || product.price }}</text>
						<text class="sku-stock">库存: {{ product.flashSaleStock || product.stock || 999 }}件</text>
						<text class="sku-selected" v-if="selectedSpec">已选: {{ selectedSpec }}</text>
					</view>
					<view class="sku-close" @click="closeSkuPopup">×</view>
				</view>
				<view class="sku-body">
					<view class="spec-group">
						<text class="spec-label">规格</text>
						<view class="spec-options">
							<view
								class="spec-option"
								:class="{ selected: selectedSpec === spec }"
								v-for="(spec, index) in product.specs || ['默认']"
								:key="index"
								@click="selectSpec(spec)"
							>
								{{ spec }}
							</view>
						</view>
					</view>
					<view class="quantity-group">
						<text class="quantity-label">数量</text>
						<view class="quantity-control">
							<view class="quantity-btn" @click="decreaseQuantity">-</view>
							<view class="quantity-value">{{ quantity }}</view>
							<view class="quantity-btn" @click="increaseQuantity">+</view>
						</view>
					</view>
				</view>
				<view class="sku-footer">
					<view class="confirm-btn" @click="confirmSku">确定</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getProductDetailApi, getProductCommentsApi, addToCartApi } from '@/api/index.js'
import { getImageUrl } from '@/utils/imageUrl.js'

// 商品数据
const product = ref({
	id: 0,
	name: '',
	price: 0,
	originalPrice: 0,
	stock: 999,
	images: [],
	tags: [],
	delivery: '',
	description: '',
	specs: []
})

const productImages = ref([])
const currentImageIndex = ref(0)
const isFavorite = ref(false)
const showSkuPopup = ref(false)
const selectedSpec = ref('')
const selectedImage = ref('')
const quantity = ref(1)
const actionType = ref('cart') // 'cart' = 加入购物车, 'buyNow' = 立即购买
const comments = ref([])

// 加载商品详情
const loadProductDetail = async (productId) => {
	try {
		console.log('[Detail] 开始加载商品详情, productId:', productId)
		const res = await getProductDetailApi(productId)
		console.log('[Detail] API返回:', JSON.stringify(res))
		if (res.code === 200 && res.data) {
			product.value = res.data
			console.log('[Detail] 商品数据:', {
				id: res.data.id,
				name: res.data.name,
				price: res.data.price,
				flashSalePrice: res.data.flashSalePrice,
				images: res.data.images,
				description: res.data.description ? '有内容' : '空'
			})
			const rawImages = res.data.images || []
			console.log('[Detail] 原始图片数据:', rawImages)
			if (rawImages.length > 0) {
				productImages.value = rawImages.map(img => {
					if (typeof img === 'string') {
						return img
					}
					return getImageUrl(img.url || '')
				}).filter(url => url && url !== '')
			} else {
				productImages.value = ['https://picsum.photos/id/1/750/750']
			}
			console.log('[Detail] 处理后的图片:', productImages.value)
			selectedImage.value = productImages.value[0]

			// 检查是否已收藏
			isFavorite.value = checkIsFavorite(productId)
			console.log('[Detail] 收藏状态:', isFavorite.value)
		} else {
			console.error('[Detail] API返回异常:', res)
			uni.showToast({ title: res.message || '商品不存在', icon: 'none' })
		}
	} catch (error) {
		console.error('[Detail] 加载商品详情失败:', error)
		uni.showToast({ title: '加载失败', icon: 'none' })
	}
}

// 加载商品评价
const loadProductComments = async (productId) => {
	try {
		const res = await getProductCommentsApi(productId, { page: 1, pageSize: 5 })
		if (res.code === 200) {
			comments.value = res.data.list || []
		}
	} catch (error) {
		console.error('加载商品评价失败:', error)
	}
}

// 获取有效评分
const getValidRating = (rating) => {
	if (rating === null || rating === undefined || rating === 'NULL' || rating === '') {
		return 0
	}
	if (typeof rating === 'string') {
		const match = rating.match(/\d+/)
		if (match) {
			return Number(match[0])
		}
		return 0
	}
	const numRating = Number(rating)
	return isNaN(numRating) ? 0 : numRating
}

// 格式化日期
const formatDate = (dateString) => {
	if (!dateString) return ''
	const date = new Date(dateString)
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// 返回上一页
const goBack = () => {
	uni.navigateBack()
}

// 查看全部评价
const viewAllComments = () => {
	uni.showToast({ title: '查看全部评价', icon: 'none' })
}

// 跳转购物车
const goToCart = () => {
	uni.switchTab({ url: '/pages/cart/cart' })
}

// 检查当前商品是否已收藏
const checkIsFavorite = (productId) => {
	const favorites = uni.getStorageSync('favorites') || []
	return favorites.some(fav => (fav.productId || fav.id) === Number(productId))
}

// 切换收藏
const toggleFavorite = () => {
	const productId = product.value.id
	if (!productId) return

	let favorites = uni.getStorageSync('favorites') || []

	if (isFavorite.value) {
		// 取消收藏：从列表中移除
		favorites = favorites.filter(fav => (fav.productId || fav.id) !== Number(productId))
		isFavorite.value = false
		uni.showToast({ title: '已取消收藏', icon: 'none' })
	} else {
		// 添加收藏：保存完整商品信息
		const favoriteItem = {
			productId: product.value.id,
			name: product.value.name,
			image: productImages.value[0] || '',
			price: product.value.flashSalePrice || product.value.price,
			originalPrice: product.value.originalPrice || product.value.price,
			brand: product.value.brand || '',
			salesCount: product.value.salesCount || 0,
			addedAt: new Date().toISOString()
		}
		favorites.unshift(favoriteItem)
		isFavorite.value = true
		uni.showToast({ title: '收藏成功', icon: 'success' })
	}

	// 保存到本地存储
	uni.setStorageSync('favorites', favorites)

	console.log('[Detail] 收藏状态更新:', { isFavorite: isFavorite.value, totalFavorites: favorites.length })
}

// 打开SKU弹窗
const openSkuPopup = (type = 'cart') => {
	actionType.value = type
	selectedSpec.value = product.value.specs && product.value.specs.length > 0 ? product.value.specs[0] : '默认'
	quantity.value = 1
	showSkuPopup.value = true
}

// 打开立即购买 SKU 弹出层
const openBuyNowPopup = () => {
	openSkuPopup('buyNow')
}

// 关闭SKU弹窗
const closeSkuPopup = () => {
	showSkuPopup.value = false
}

// 选择规格
const selectSpec = (spec) => {
	selectedSpec.value = spec
}

// 减少数量
const decreaseQuantity = () => {
	if (quantity.value > 1) {
		quantity.value--
	}
}

// 增加数量
const increaseQuantity = () => {
	if (quantity.value < (product.value.stock || 999)) {
		quantity.value++
	}
}

// 确认SKU选择
const confirmSku = async () => {
	try {
		if (!selectedSpec.value) {
			uni.showToast({ title: '请选择规格', icon: 'none' })
			return
		}
		
		const skuData = {
			productId: product.value.id,
			spec: selectedSpec.value,
			quantity: quantity.value
		}
		
		if (actionType.value === 'buyNow') {
			// 立即购买：跳转到订单确认页
			showSkuPopup.value = false
			const price = product.value.flashSalePrice || product.value.price
			const image = (product.value.images && product.value.images[0]) ? product.value.images[0] : ''
			uni.navigateTo({
				url: `/pages/order/confirm?productId=${skuData.productId}&spec=${encodeURIComponent(skuData.spec)}&quantity=${skuData.quantity}&price=${price}&name=${encodeURIComponent(product.value.name)}&image=${encodeURIComponent(image)}`
			})
		} else {
			// 加入购物车
			const res = await addToCartApi(skuData)
			showSkuPopup.value = false
			if (res.code === 200) {
				uni.showToast({ title: '添加购物车成功', icon: 'success' })
				// 刷新购物车数量
				refreshCartCount()
			} else {
				uni.showToast({ title: res.message || '添加购物车失败', icon: 'none' })
			}
		}
	} catch (error) {
		showSkuPopup.value = false
		console.error('操作失败:', error)
		uni.showToast({ title: '操作失败', icon: 'none' })
	}
}

// 刷新购物车数量
const refreshCartCount = async () => {
	try {
		const { getCartListApi } = require('@/api/index.js')
		const res = await getCartListApi()
		if (res.code === 200 && res.data) {
			const count = res.data.reduce((sum, item) => sum + item.quantity, 0)
			// 更新底部导航栏购物车数量（通过全局事件）
			uni.$emit('cartCountUpdated', count)
		}
	} catch (error) {
		console.error('刷新购物车数量失败:', error)
	}
}

// 加入购物车
const handleAddToCart = () => {
	openSkuPopup('cart')
}

// 立即购买
const handleBuyNow = () => {
	openSkuPopup('buyNow')
}

// 页面加载
onLoad((options) => {
	const productId = options.id || 1
	loadProductDetail(productId)
	loadProductComments(productId)
})
</script>

<style lang="scss" scoped>
.product-detail-page {
	min-height: 100vh;
	background-color: #f5f5f5;
	padding-bottom: 120rpx;
}

/* 顶部导航 */
.nav-bar {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx 30rpx;
	background-color: #fff;
	z-index: 100;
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

	.share-btn {
		font-size: 28rpx;
		color: #666;
	}
}

/* 图片轮播 */
.image-section {
	position: relative;
	padding-top: 100rpx;

	.product-swiper {
		width: 100%;
		height: 750rpx;

		.product-image {
			width: 100%;
			height: 100%;
		}
	}

	.image-count {
		position: absolute;
		bottom: 30rpx;
		right: 30rpx;
		background-color: rgba(0, 0, 0, 0.5);
		color: #fff;
		font-size: 24rpx;
		padding: 8rpx 20rpx;
		border-radius: 30rpx;
	}
}

/* 商品信息 */
.info-section {
	background-color: #fff;
	padding: 30rpx;
	margin-bottom: 20rpx;

	.price-row {
		display: flex;
		align-items: baseline;
		margin-bottom: 20rpx;

		.current-price {
			font-size: 48rpx;
			color: #ff3b3b;
			font-weight: bold;
			margin-right: 20rpx;
		}

		.original-price {
			font-size: 28rpx;
			color: #b8a9ae;
			text-decoration: line-through;
		}
	}

	.title-row {
		.product-title {
			font-size: 32rpx;
			color: #222;
			line-height: 1.5;
		}
	}

	.tags-row {
		display: flex;
		flex-wrap: wrap;
		gap: 16rpx;
		margin-top: 20rpx;

		.tag {
			background-color: #fff0f0;
			color: #f29c9f;
			font-size: 22rpx;
			padding: 6rpx 16rpx;
			border-radius: 30rpx;
		}
	}
}

/* 配送信息 */
.delivery-section {
	background-color: #fff;
	padding: 20rpx 30rpx;
	display: flex;
	gap: 40rpx;
	margin-bottom: 20rpx;

	.delivery-item {
		display: flex;
		align-items: center;

		.delivery-icon {
			margin-right: 8rpx;
		}

		.delivery-text {
			font-size: 24rpx;
			color: #666;
		}
	}
}

/* 评价区域 */
.comment-section {
	background-color: #fff;
	padding: 30rpx;
	margin-bottom: 20rpx;

	.section-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 20rpx;

		.section-title {
			font-size: 32rpx;
			font-weight: bold;
			color: #222;
		}

		.section-more {
			font-size: 26rpx;
			color: #b8a9ae;
		}
	}

	.comment-item {
		padding-bottom: 20rpx;
		border-bottom: 1rpx solid #f0f0f0;

		.comment-header {
			display: flex;
			align-items: center;
			margin-bottom: 12rpx;

			.comment-avatar {
				width: 60rpx;
				height: 60rpx;
				border-radius: 50%;
				margin-right: 16rpx;
			}

			.comment-username {
				font-size: 28rpx;
				color: #4a3f44;
				margin-right: 16rpx;
			}

			.comment-rating {
				.star {
					color: #ddd;
					margin-right: 4rpx;

					&.filled {
						color: #ffc107;
					}
				}
			}
		}

		.comment-content {
			font-size: 28rpx;
			color: #4a3f44;
			line-height: 1.5;
			display: block;
			margin-bottom: 12rpx;
		}

		.comment-images {
			display: flex;
			gap: 12rpx;
			margin-bottom: 12rpx;

			.comment-img {
				width: 160rpx;
				height: 160rpx;
				border-radius: 8rpx;
			}

			.comment-img-more {
				width: 160rpx;
				height: 160rpx;
				border-radius: 8rpx;
				background-color: rgba(0, 0, 0, 0.5);
				color: #fff;
				font-size: 28rpx;
				display: flex;
				align-items: center;
				justify-content: center;
			}
		}

		.comment-date {
			font-size: 24rpx;
			color: #b8a9ae;
		}
	}
}

/* 商品详情 */
.detail-section {
	background-color: #fff;
	padding: 30rpx;
	margin-bottom: 20rpx;

	.section-header {
		margin-bottom: 20rpx;

		.section-title {
			font-size: 32rpx;
			font-weight: bold;
			color: #222;
		}
	}

	.detail-content {
		font-size: 28rpx;
		color: #4a3f44;
		line-height: 1.6;

		::v-deep image {
			max-width: 100%;
			height: auto;
		}
	}
}

/* 底部操作栏 */
.bottom-bar {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	display: flex;
	align-items: center;
	padding: 20rpx 30rpx;
	background-color: #fff;
	border-top: 1rpx solid #eee;
	z-index: 100;

	.action-icons {
		display: flex;
		gap: 30rpx;

		.action-item {
			display: flex;
			flex-direction: column;
			align-items: center;

			.action-icon {
				font-size: 40rpx;
				margin-bottom: 6rpx;
			}

			.action-text {
				font-size: 22rpx;
				color: #666;
			}
		}
	}

	.action-buttons {
		flex: 1;
		display: flex;
		justify-content: flex-end;
		gap: 20rpx;
		margin-left: 30rpx;

		.add-cart-btn {
			padding: 20rpx 40rpx;
			background-color: #ff9500;
			color: #fff;
			border-radius: 50rpx;
			font-size: 28rpx;
			font-weight: bold;
		}

		.buy-now-btn {
			padding: 20rpx 40rpx;
			background-color: #ff3b3b;
			color: #fff;
			border-radius: 50rpx;
			font-size: 28rpx;
			font-weight: bold;
		}
	}
}

/* SKU弹窗 */
.sku-popup {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	z-index: 200;
	display: flex;
	align-items: flex-end;

	.sku-content {
		width: 100%;
		background-color: #fff;
		border-radius: 24rpx 24rpx 0 0;
		max-height: 70vh;

		.sku-header {
			display: flex;
			padding: 30rpx;
			border-bottom: 1rpx solid #f0f0f0;
			position: relative;

			.sku-image {
				width: 180rpx;
				height: 180rpx;
				border-radius: 12rpx;
				margin-right: 20rpx;
			}

			.sku-info {
				flex: 1;
				display: flex;
				flex-direction: column;

				.sku-price {
					font-size: 36rpx;
					color: #ff3b3b;
					font-weight: bold;
					margin-bottom: 10rpx;
				}

				.sku-stock {
					font-size: 24rpx;
					color: #b8a9ae;
					margin-bottom: 10rpx;
				}

				.sku-selected {
					font-size: 24rpx;
					color: #4a3f44;
				}
			}

			.sku-close {
				position: absolute;
				top: 20rpx;
				right: 20rpx;
				font-size: 48rpx;
				color: #b8a9ae;
			}
		}

		.sku-body {
			padding: 30rpx;
			max-height: 40vh;
			overflow-y: auto;

			.spec-group {
				margin-bottom: 30rpx;

				.spec-label {
					font-size: 28rpx;
					color: #4a3f44;
					margin-bottom: 16rpx;
					display: block;
				}

				.spec-options {
					display: flex;
					flex-wrap: wrap;
					gap: 20rpx;

					.spec-option {
						padding: 16rpx 30rpx;
						background-color: #f5f5f5;
						border-radius: 8rpx;
						font-size: 26rpx;
						color: #4a3f44;

						&.selected {
							background-color: #fff0f0;
							color: #f29c9f;
							border: 1rpx solid #f29c9f;
						}
					}
				}
			}

			.quantity-group {
				display: flex;
				align-items: center;
				justify-content: space-between;

				.quantity-label {
					font-size: 28rpx;
					color: #4a3f44;
				}

				.quantity-control {
					display: flex;
					align-items: center;

					.quantity-btn {
						width: 56rpx;
						height: 56rpx;
						line-height: 56rpx;
						text-align: center;
						background-color: #f5f5f5;
						border-radius: 8rpx;
						font-size: 32rpx;
						color: #4a3f44;
					}

					.quantity-value {
						width: 80rpx;
						text-align: center;
						font-size: 28rpx;
						color: #4a3f44;
					}
				}
			}
		}

		.sku-footer {
			padding: 20rpx 30rpx;

			.confirm-btn {
				width: 100%;
				height: 80rpx;
				line-height: 80rpx;
				text-align: center;
				background-color: #ff3b3b;
				color: #fff;
				border-radius: 50rpx;
				font-size: 30rpx;
				font-weight: bold;
			}
		}
	}
}
</style>
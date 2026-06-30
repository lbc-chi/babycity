<template>
	<view class="favorite-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">‹</view>
			<view class="nav-title">我的收藏</view>
			<view class="edit-btn" v-if="favoriteList.length > 0" @click="toggleEditMode">
				{{ isEditMode ? '完成' : '管理' }}
			</view>
		</view>

		<!-- 加载状态 -->
		<view class="loading-state" v-if="loading">
			<text>加载中...</text>
		</view>

		<!-- 空收藏状态 -->
		<view class="empty-state" v-else-if="favoriteList.length === 0">
			<text class="empty-icon">❤️</text>
			<text class="empty-text">暂无收藏商品</text>
			<text class="empty-subtext">去逛逛，发现心仪好物吧</text>
			<button class="go-shopping-btn" @click="goShopping">去逛逛</button>
		</view>

		<!-- 收藏列表 -->
		<scroll-view
			class="favorite-list"
			scroll-y
			v-else
			:show-scrollbar="false"
		>
			<view class="favorite-item" v-for="(item, index) in favoriteList" :key="item.id">
				<!-- 选择框（编辑模式） -->
				<view class="checkbox-wrap" v-if="isEditMode">
					<checkbox
						:checked="selectedIds.includes(item.id)"
						@change="toggleSelect(item.id)"
						color="#f29c9f"
					/>
				</view>

				<!-- 商品信息 -->
				<view class="product-info" @click="goProductDetail(item)">
					<image
						class="product-image"
						:src="item.image || 'https://picsum.photos/id/77/200/200'"
						mode="aspectFill"
						@error="(e) => handleImageError(e, item)"
					/>
					<view class="product-detail">
						<text class="product-name">{{ item.name || item.title }}</text>
						<view class="product-tags">
							<text class="tag brand" v-if="item.brand">{{ item.brand }}</text>
							<text class="tag sales" v-if="item.salesCount > 0">已售{{ item.salesCount }}</text>
						</view>
						<view class="price-row">
							<text class="current-price">¥{{ item.price || 0 }}</text>
							<text class="original-price" v-if="item.originalPrice && item.originalPrice > item.price">
								¥{{ item.originalPrice }}
							</text>
						</view>
					</view>
				</view>

				<!-- 操作按钮 -->
				<view class="action-buttons">
					<button class="action-btn add-cart" @click.stop="addToCart(item)" size="mini">
						加入购物车
					</button>
					<button class="action-btn delete" @click.stop="removeFavorite(item)" size="mini">
						删除
					</button>
				</view>
			</view>
		</scroll-view>

		<!-- 底部操作栏（编辑模式） -->
		<view class="bottom-bar" v-if="isEditMode && favoriteList.length > 0">
			<checkbox-group @change="toggleSelectAll">
				<label class="select-all-label">
					<checkbox :checked="isAllSelected" color="#f29c9f" />
					<text>全选</text>
				</label>
			</checkbox-group>
			<view class="batch-delete-btn" @click="batchDelete">
				删除 ({{ selectedIds.length }})
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { addToCartFromCart } from '@/api/index.js'
import { getImageUrl } from '@/utils/imageUrl.js'
import { getProductDetailApi } from '@/api/product.js'

// 收藏列表
const favoriteList = ref([])
const loading = ref(true)
const isEditMode = ref(false)
const selectedIds = ref([])

// 是否全选
const isAllSelected = computed(() => {
	return favoriteList.value.length > 0 &&
		selectedIds.value.length === favoriteList.value.length
})

// 从API获取商品图片
const fetchProductImage = async (productId) => {
	try {
		const res = await getProductDetailApi(productId)
		if (res.code === 200 && res.data?.images?.length > 0) {
			const rawImg = res.data.images[0]
			const imgUrl = typeof rawImg === 'string' ? rawImg : (rawImg.url || '')
			return getImageUrl(imgUrl)
		}
	} catch (e) {
		console.warn('[Favorite] 获取商品图片失败:', productId, e.message)
	}
	return ''
}

// 加载收藏列表
const loadFavoriteList = async () => {
	loading.value = true

	try {
		const storedFavorites = uni.getStorageSync('favorites') || []
		console.log('[Favorite] 原始存储数据:', storedFavorites.length, '条')

		const processedList = storedFavorites.map(item => {
			let imageUrl = item.image || item.imageUrl || ''

			if (imageUrl && typeof imageUrl === 'object' && imageUrl.url) {
				imageUrl = imageUrl.url
			}

			imageUrl = getImageUrl(imageUrl)

			return {
				id: item.productId || item.id,
				name: item.name || item.productName || '未知商品',
				image: imageUrl,
				price: item.price || 0,
				originalPrice: item.originalPrice || 0,
				brand: item.brand || '',
				salesCount: item.salesCount || 0,
				addedAt: item.addedAt || new Date().toISOString()
			}
		})

		// 对没有有效图片的商品，从API获取最新图片
		const needImageRefresh = processedList.filter(item => !item.image)
		if (needImageRefresh.length > 0) {
			console.log('[Favorite] 需要刷新图片的商品:', needImageRefresh.length, '件')
			for (const item of needImageRefresh) {
				const freshImage = await fetchProductImage(item.id)
				if (freshImage) {
					item.image = freshImage
					console.log('[Favorite] 已刷新图片:', item.name)
				}
			}
			// 刷新后更新本地存储
			uni.setStorageSync('favorites', processedList.map(item => ({
				productId: item.id,
				name: item.name,
				image: item.image,
				price: item.price,
				originalPrice: item.originalPrice,
				brand: item.brand,
				salesCount: item.salesCount,
				addedAt: item.addedAt
			})))
		}

		favoriteList.value = processedList

		console.log('[Favorite] 加载收藏成功:', favoriteList.value.length, '条')
		if (favoriteList.value.length > 0) {
			console.log('[Favorite] 首条商品image:', favoriteList.value[0].image)
		}
	} catch (error) {
		console.error('[Favorite] 加载收藏失败:', error)
		favoriteList.value = []
	} finally {
		loading.value = false
	}
}

// 切换编辑模式
const toggleEditMode = () => {
	isEditMode.value = !isEditMode.value
	if (!isEditMode.value) {
		selectedIds.value = []
	}
}

// 切换选择
const toggleSelect = (id) => {
	const index = selectedIds.value.indexOf(id)
	if (index > -1) {
		selectedIds.value.splice(index, 1)
	} else {
		selectedIds.value.push(id)
	}
}

// 全选/取消全选
const toggleSelectAll = (e) => {
	const checked = e.detail.value[0]
	if (checked) {
		selectedIds.value = favoriteList.value.map(item => item.id)
	} else {
		selectedIds.value = []
	}
}

// 跳转商品详情
const goProductDetail = (item) => {
	uni.navigateTo({ url: `/pages/product/detail?id=${item.id}` })
}

// 图片加载失败处理
const handleImageError = async (e, item) => {
	console.warn('[Favorite] 图片加载失败:', item.name, '尝试从API获取')
	const freshImage = await fetchProductImage(item.id)
	if (freshImage) {
		item.image = freshImage
		// 同步更新本地存储
		const stored = uni.getStorageSync('favorites') || []
		const idx = stored.findIndex(f => (f.productId || f.id) === item.id)
		if (idx > -1) {
			stored[idx].image = freshImage
			uni.setStorageSync('favorites', stored)
		}
	} else {
		item.image = 'https://picsum.photos/id/77/200/200'
	}
}

// 加入购物车
const addToCart = async (item) => {
	try {
		uni.showLoading({ title: '加入中...' })

		// 调用后端API将商品加入购物车
		const res = await addToCartFromCart({
			productId: item.id,
			spec: '默认',
			quantity: 1
		})

		if (res.code === 200) {
			uni.showToast({ title: '已加入购物车', icon: 'success' })
			console.log('[Favorite] 加入购物车成功:', item.name)
		} else {
			uni.showToast({ title: res.message || '添加失败', icon: 'none' })
		}
	} catch (error) {
		console.error('[Favorite] 加入购物车失败:', error)
		uni.showToast({ title: '添加失败，请重试', icon: 'none' })
	} finally {
		uni.hideLoading()
	}
}

// 移除单个收藏
const removeFavorite = (item) => {
	uni.showModal({
		title: '提示',
		content: '确定要取消收藏该商品吗？',
		success: (res) => {
			if (res.confirm) {
				favoriteList.value = favoriteList.value.filter(fav => fav.id !== item.id)
				saveFavorites()
				uni.showToast({ title: '已取消收藏', icon: 'success' })
			}
		}
	})
}

// 批量删除
const batchDelete = () => {
	if (selectedIds.value.length === 0) {
		uni.showToast({ title: '请先选择商品', icon: 'none' })
		return
	}

	uni.showModal({
		title: '提示',
		content: `确定要删除选中的 ${selectedIds.value.length} 个商品吗？`,
		success: (res) => {
			if (res.confirm) {
				favoriteList.value = favoriteList.value.filter(
					item => !selectedIds.value.includes(item.id)
				)
				saveFavorites()
				selectedIds.value = []
				isEditMode.value = false
				uni.showToast({ title: '删除成功', icon: 'success' })
			}
		}
	})
}

// 保存收藏到本地存储
const saveFavorites = () => {
	const favoritesToSave = favoriteList.value.map(item => {
		// 确保图片字段保存原始值，避免重复处理URL
		let imageToSave = item.image
		
		return {
			productId: item.id,
			name: item.name,
			image: imageToSave,
			price: item.price,
			originalPrice: item.originalPrice,
			brand: item.brand,
			salesCount: item.salesCount,
			addedAt: item.addedAt
		}
	})
	uni.setStorageSync('favorites', favoritesToSave)
	console.log('[Favorite] 保存收藏成功:', favoritesToSave.length, '条')
}

// 返回上一页
const goBack = () => {
	uni.navigateBack()
}

// 去购物
const goShopping = () => {
	uni.switchTab({ url: '/pages/index/index' })
}

// 页面显示时加载数据
onShow(() => {
	loadFavoriteList()
})
</script>

<style lang="scss" scoped>
.favorite-page {
	min-height: 100vh;
	background-color: #f5f5f5;
	padding-bottom: 120rpx;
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

	.edit-btn {
		font-size: 28rpx;
		color: #f29c9f;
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

/* 空收藏状态 */
.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	height: 600rpx;

	.empty-icon {
		font-size: 80rpx;
		margin-bottom: 24rpx;
	}

	.empty-text {
		font-size: 32rpx;
		font-weight: bold;
		color: #4a3f44;
		margin-bottom: 12rpx;
	}

	.empty-subtext {
		font-size: 26rpx;
		color: #b8a9ae;
		margin-bottom: 40rpx;
	}

	.go-shopping-btn {
		width: 240rpx;
		height: 72rpx;
		line-height: 72rpx;
		background-color: #f29c9f;
		color: #fff;
		border: none;
		border-radius: 36rpx;
		font-size: 28rpx;
		font-weight: bold;
	}
}

/* 收藏列表 */
.favorite-list {
	height: calc(100vh - 200rpx);
	padding: 20rpx 24rpx;
}

.favorite-item {
	display: flex;
	flex-direction: column;
	background-color: #fff;
	border-radius: 16rpx;
	padding: 24rpx;
	margin-bottom: 20rpx;

	.checkbox-wrap {
		margin-bottom: 16rpx;
	}

	.product-info {
		display: flex;
		gap: 24rpx;

		.product-image {
			width: 180rpx;
			height: 180rpx;
			border-radius: 12rpx;
			flex-shrink: 0;
		}

		.product-detail {
			flex: 1;
			display: flex;
			flex-direction: column;
			justify-content: space-between;

			.product-name {
				font-size: 28rpx;
				color: #4a3f44;
				font-weight: 500;
				display: -webkit-box;
				-webkit-line-clamp: 2;
				-webkit-box-orient: vertical;
				overflow: hidden;
				line-height: 1.4;
			}

			.product-tags {
				display: flex;
				gap: 12rpx;
				margin-top: 8rpx;

				.tag {
					font-size: 20rpx;
					padding: 2rpx 10rpx;
					border-radius: 8rpx;

					&.brand {
						background-color: #fff3e0;
						color: #ff9800;
					}

					&.sales {
						background-color: #f5f5f5;
						color: #b8a9ae;
					}
				}
			}

			.price-row {
				display: flex;
				align-items: baseline;
				gap: 12rpx;
				margin-top: 8rpx;

				.current-price {
					font-size: 36rpx;
					font-weight: bold;
					color: #f29c9f;
				}

				.original-price {
					font-size: 24rpx;
					color: #b8a9ae;
					text-decoration: line-through;
				}
			}
		}
	}

	.action-buttons {
		display: flex;
		justify-content: flex-end;
		gap: 16rpx;
		margin-top: 20rpx;
		padding-top: 16rpx;
		border-top: 1rpx solid #f5f5f5;

		.action-btn {
			font-size: 24rpx;
			padding: 0 24rpx;
			height: 56rpx;
			line-height: 56rpx;
			border-radius: 28rpx;
			border: 1rpx solid #ddd;

			&.add-cart {
				color: #f29c9f;
				border-color: #f29c9f;
				background-color: #fff5f5;
			}

			&.delete {
				color: #b8a9ae;
			}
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
	justify-content: space-between;
	padding: 20rpx 30rpx;
	background-color: #fff;
	box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);

	.select-all-label {
		display: flex;
		align-items: center;
		gap: 12rpx;
		font-size: 28rpx;
		color: #4a3f44;
	}

	.batch-delete-btn {
		padding: 16rpx 40rpx;
		background-color: #f29c9f;
		color: #fff;
		font-size: 28rpx;
		border-radius: 30rpx;
	}
}
</style>

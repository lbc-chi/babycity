<template>
	<view class="category-page">
		<!-- 顶部 Tab 切换 -->
		<view class="tabs">
			<view 
				class="tab-item" 
				:class="{ active: currentTab === 'category' }"
				@click="currentTab = 'category'"
			>
				<text class="tab-text">分类</text>
			</view>
			<view 
				class="tab-item" 
				:class="{ active: currentTab === 'brand' }"
				@click="switchToBrand"
			>
				<text class="tab-text">品牌</text>
			</view>
		</view>

		<!-- 搜索栏 -->
		<view class="search-bar">
			<view class="search-input-box">
				<text class="search-icon">🔍</text>
				<input 
					class="search-input" 
					v-model="searchKeyword"
					placeholder="搜索商品"
					placeholder-class="search-placeholder"
					@confirm="handleSearch"
				/>
				<text class="search-clear" v-if="searchKeyword" @click="clearSearch">✕</text>
			</view>
			<view class="search-btn" @click="handleSearch">搜索</view>
		</view>

		<!-- 搜索结果提示 -->
		<view class="search-result-tip" v-if="isSearchMode">
			<text class="search-result-text">搜索"{{ searchKeyword }}"找到 {{ currentProducts.length }} 个商品</text>
			<text class="search-back" @click="exitSearch">返回分类</text>
		</view>

		<!-- 分类视图 -->
		<view v-if="currentTab === 'category'" class="category-view">
			<!-- 加载状态 -->
			<view v-if="loading" class="loading-state">
				<text>加载中...</text>
			</view>
			
			<!-- 空分类状态 -->
			<view v-else-if="leftCategories.length === 0" class="empty-state">
				<text class="empty-text">暂无分类数据</text>
			</view>
			
			<!-- 正常分类状态 - 左右布局 -->
			<view v-else class="category-layout">
				<!-- 左侧一级分类 -->
				<scroll-view class="left-menu" scroll-y :show-scrollbar="false">
					<view 
						v-for="(item, index) in leftCategories" 
						:key="item.id"
						class="menu-item"
						:class="{ active: selectedLeftIndex === index }"
						@click="selectLeftCategory(index, item.id)"
					>
						<text class="menu-text">{{ item.name }}</text>
					</view>
				</scroll-view>

				<!-- 右侧内容区域 -->
				<scroll-view class="right-content" scroll-y :show-scrollbar="false">
					<!-- 加载商品状态 -->
					<view v-if="productsLoading" class="products-loading">
						<text>加载中...</text>
					</view>
					
					<!-- 空商品状态 -->
					<view v-else-if="currentProducts.length === 0" class="products-empty">
						<text class="products-empty-text">该分类暂无商品</text>
					</view>
					
					<!-- 正常商品展示 -->
					<view v-else class="right-products">
						<!-- Banner 广告位 -->
						<view class="banner-section">
							<image class="banner-img" src="https://picsum.photos/id/100/600/200" mode="aspectFill"></image>
						</view>
						
						<!-- 当前分类名称 -->
						<view class="category-name-section" v-if="leftCategories.length > 0">
							<text class="category-name">{{ leftCategories[selectedLeftIndex].name }}</text>
						</view>
						
						<!-- 商品网格 -->
						<view class="products-grid">
							<view 
								v-for="product in currentProducts" 
								:key="product.id"
								class="product-item"
								@click="handleProduct(product)"
							>
								<image class="product-img" :src="product.image || (product.images && product.images[0] && product.images[0].url) || 'https://picsum.photos/id/1/300/300'" mode="aspectFill"></image>
								<text class="product-name">{{ product.name }}</text>
							</view>
						</view>
						
						<!-- 底部占位 -->
						<view class="bottom-placeholder"></view>
					</view>
				</scroll-view>
			</view>
		</view>

		<!-- 品牌视图 -->
		<view v-if="currentTab === 'brand'" class="brand-view">
			<scroll-view class="brand-scroll" scroll-y :show-scrollbar="false">
				<!-- 加载状态 -->
				<view v-if="brandLoading" class="brand-loading">
					<text class="loading-text">加载中...</text>
				</view>

				<!-- 空品牌状态 -->
				<view v-else-if="brandList.length === 0" class="brand-empty">
					<text class="empty-icon">🏷️</text>
					<text class="empty-text">暂无品牌数据</text>
					<text class="empty-hint">商品正在上架中，敬请期待</text>
				</view>

				<!-- 品牌列表 -->
				<view v-else class="brand-list">
					<view
						v-for="brand in brandList"
						:key="brand.id"
						class="brand-item"
						@click="handleBrand(brand)"
					>
						<view class="brand-logo">
							<text class="brand-initial">{{ brand.initial }}</text>
						</view>
						<view class="brand-info">
							<text class="brand-name">{{ brand.name }}</text>
							<text class="brand-count">{{ brand.productCount || 0 }} 款商品</text>
						</view>
						<text class="brand-arrow">›</text>
					</view>
				</view>

				<!-- 底部占位 -->
				<view class="bottom-placeholder"></view>
			</scroll-view>
		</view>

		
	</view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getProductsApi, getCategoriesApi, searchProductsApi, getBrandsApi } from '@/api/index.js'
import { getImageUrl } from '@/utils/imageUrl.js'

// 当前选中的 Tab
const currentTab = ref('category')

// 左侧分类数据 (一级)
const leftCategories = ref([])
const selectedLeftIndex = ref(0)
const loading = ref(true)

// 当前分类的商品数据
const currentProducts = ref([])
const productsLoading = ref(false)

// 搜索相关
const searchKeyword = ref('')
const isSearchMode = ref(false)

// 品牌数据
const brandList = ref([])
const brandLoading = ref(true)
const selectedBrand = ref(null)

// 加载分类数据
const loadCategories = async () => {
	try {
		loading.value = true
		const res = await getCategoriesApi()
		if (res.code === 200) {
			leftCategories.value = res.data.list.map(category => ({
				id: category.id,
				name: category.name
			}))

			// 加载第一个分类的商品
			if (leftCategories.value.length > 0) {
				await loadProductsForCategory(leftCategories.value[0].id)
			}
		}
	} catch (error) {
		console.error('加载分类失败:', error)
		leftCategories.value = []
	} finally {
		loading.value = false
	}
}

// 加载品牌数据
const loadBrands = async () => {
	try {
		brandLoading.value = true
		const res = await getBrandsApi()
		if (res.code === 200 && res.data) {
			brandList.value = Array.isArray(res.data) ? res.data : (res.data.list || [])
		}
	} catch (error) {
		console.error('加载品牌失败:', error)
		brandList.value = []
	} finally {
		brandLoading.value = false
	}
}

// 切换到品牌Tab时加载品牌数据
const switchToBrand = async () => {
	currentTab.value = 'brand'
	if (brandList.value.length === 0) {
		await loadBrands()
	}
}

// 加载指定分类的商品
const loadProductsForCategory = async (categoryId) => {
	try {
		productsLoading.value = true
		const res = await getProductsApi({ page: 1, pageSize: 20, protype_id: categoryId, isup: true })
		if (res.code === 200) {
			currentProducts.value = res.data.list.map(item => ({
				...item,
				image: getImageUrl(item.image || (item.images && item.images[0] && item.images[0].url))
			}))
		} else {
			currentProducts.value = []
		}
	} catch (error) {
		console.error('加载商品失败:', error)
		currentProducts.value = []
	} finally {
		productsLoading.value = false
	}
}

// 搜索商品
const handleSearch = async () => {
	if (!searchKeyword.value || !searchKeyword.value.trim()) {
		uni.showToast({ title: '请输入搜索关键词', icon: 'none' })
		return
	}
	
	try {
		productsLoading.value = true
		isSearchMode.value = true
		const res = await searchProductsApi({ keyword: searchKeyword.value.trim(), page: 1, pageSize: 50 })
		if (res.code === 200) {
			currentProducts.value = res.data.list.map(item => ({
				...item,
				image: getImageUrl(item.image || (item.images && item.images[0] && item.images[0].url))
			}))
		} else {
			currentProducts.value = []
		}
	} catch (error) {
		console.error('搜索商品失败:', error)
		currentProducts.value = []
	} finally {
		productsLoading.value = false
	}
}

// 清空搜索
const clearSearch = () => {
	searchKeyword.value = ''
	isSearchMode.value = false
	// 恢复到分类视图
	if (leftCategories.value.length > 0) {
		loadProductsForCategory(leftCategories.value[0].id)
	}
}

// 退出搜索模式
const exitSearch = () => {
	searchKeyword.value = ''
	isSearchMode.value = false
	// 恢复到分类视图
	if (leftCategories.value.length > 0) {
		loadProductsForCategory(leftCategories.value[0].id)
	}
}

// 选中左侧分类
const selectLeftCategory = async (index, id) => {
	// 退出搜索模式
	isSearchMode.value = false
	searchKeyword.value = ''
	
	selectedLeftIndex.value = index
	await loadProductsForCategory(id)
}

// 页面显示时加载数据
onShow(() => {
	loadCategories()
})

// 点击商品跳转详情
const handleProduct = (product) => {
	uni.navigateTo({
		url: `/pages/product/detail?id=${product.id}`
	})
}

// 点击品牌
const handleBrand = async (brand) => {
	// 切换到分类Tab并搜索该品牌的商品
	currentTab.value = 'category'
	isSearchMode.value = true
	searchKeyword.value = brand.name

	try {
		productsLoading.value = true
		const res = await searchProductsApi({ keyword: brand.name, page: 1, pageSize: 50 })
		if (res.code === 200) {
			currentProducts.value = res.data.list.map(item => ({
				...item,
				image: getImageUrl(item.image || (item.images && item.images[0] && item.images[0].url))
			}))
		} else {
			currentProducts.value = []
		}
	} catch (error) {
		console.error('搜索品牌商品失败:', error)
		currentProducts.value = []
	} finally {
		productsLoading.value = false
	}
}

// 滚动到对应字母的品牌分组
const scrollToLetter = (letter) => {
	uni.showToast({ title: `跳转到 ${letter} 开头的品牌`, icon: 'none' })
}
</script>

<style lang="scss" scoped>
.category-page {
	background-color: #f5f5f5;
	min-height: 100vh;
}

/* 顶部 Tabs */
.tabs {
	display: flex;
	background-color: #fff;
	padding: 20rpx 0;
	border-bottom: 1rpx solid #eee;
	position: sticky;
	top: 0;
	z-index: 10;
	
	.tab-item {
		flex: 1;
		text-align: center;
		font-size: 32rpx;
		font-weight: 500;
		color: #666;
		position: relative;
		
		&.active {
			color: #f29c9f;
			&::after {
				content: '';
				position: absolute;
				bottom: -20rpx;
				left: 50%;
				transform: translateX(-50%);
				width: 60rpx;
				height: 4rpx;
				background-color: #f29c9f;
				border-radius: 4rpx;
			}
		}
	}
}

/* 搜索栏 */
.search-bar {
	display: flex;
	align-items: center;
	padding: 20rpx 24rpx;
	background-color: #fff;
	gap: 16rpx;
	
	.search-input-box {
		flex: 1;
		display: flex;
		align-items: center;
		background-color: #f5f5f5;
		border-radius: 40rpx;
		padding: 16rpx 24rpx;
		
		.search-icon {
			font-size: 28rpx;
			margin-right: 12rpx;
		}
		
		.search-input {
			flex: 1;
			font-size: 28rpx;
			color: #4a3f44;
			height: 40rpx;
			line-height: 40rpx;
		}
		
		.search-placeholder {
			color: #b8a9ae;
			font-size: 28rpx;
		}
		
		.search-clear {
			font-size: 24rpx;
			color: #b8a9ae;
			margin-left: 12rpx;
			padding: 4rpx;
		}
	}
	
	.search-btn {
		flex-shrink: 0;
		padding: 12rpx 24rpx;
		background-color: #f29c9f;
		color: #fff;
		border-radius: 40rpx;
		font-size: 26rpx;
	}
}

/* 搜索结果提示 */
.search-result-tip {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 16rpx 24rpx;
	background-color: #fff8f0;
	border-bottom: 1rpx solid #ffe8cc;
	
	.search-result-text {
		font-size: 24rpx;
		color: #b8a9ae;
	}
	
	.search-back {
		font-size: 24rpx;
		color: #f29c9f;
	}
}

/* 分类视图 - 左右布局 */
.category-view {
	display: flex;
	flex-direction: column;
	height: calc(100vh - 180rpx);
}

.category-layout {
	display: flex;
	flex: 1;
	height: 100%;
}

.left-menu {
	width: 200rpx;
	background-color: #f8f8f8;
	height: 100%;
	
	.menu-item {
		padding: 36rpx 0;
		text-align: center;
		font-size: 28rpx;
		color: #4a3f44;
		position: relative;
		
		.menu-text {
			font-size: 26rpx;
		}
		
		&.active {
			color: #f29c9f;
			background-color: #fff;
			font-weight: 500;
			
			.menu-text {
				color: #f29c9f;
			}
			
			&::before {
				content: '';
				position: absolute;
				left: 0;
				top: 50%;
				transform: translateY(-50%);
				width: 6rpx;
				height: 40rpx;
				background-color: #f29c9f;
				border-radius: 0 6rpx 6rpx 0;
			}
		}
	}
}

.right-content {
	flex: 1;
	background-color: #f5f5f5;
	height: 100%;
}

.right-products {
	padding: 0 20rpx;
}

/* Banner 广告位 */
.banner-section {
	margin: 20rpx 0;
	
	.banner-img {
		width: 100%;
		height: 200rpx;
		border-radius: 16rpx;
	}
}

/* 分类名称 */
.category-name-section {
	padding: 20rpx 0;
	
	.category-name {
		font-size: 32rpx;
		font-weight: bold;
		color: #4a3f44;
	}
}

/* 商品网格 - 3列布局 */
.products-grid {
	display: flex;
	flex-wrap: wrap;
	justify-content: space-between;
	
	.product-item {
		width: calc(33.33% - 10rpx);
		background-color: #fff;
		border-radius: 12rpx;
		padding: 16rpx;
		margin-bottom: 20rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		
		.product-img {
			width: 100%;
			height: 180rpx;
			border-radius: 8rpx;
			background-color: #f0f0f0;
			margin-bottom: 12rpx;
		}
		
		.product-name {
			font-size: 24rpx;
			color: #4a3f44;
			text-align: center;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			display: block;
			width: 100%;
		}
	}
}

.products-loading, .products-empty {
	display: flex;
	justify-content: center;
	align-items: center;
	height: 400rpx;
	
	.products-empty-text {
		font-size: 28rpx;
		color: #b8a9ae;
	}
}

.flash-card {
	background: linear-gradient(135deg, #fff5e8, #ffe0b5);
	border-radius: 24rpx;
	display: flex;
	align-items: center;
	padding: 20rpx;
	margin-bottom: 20rpx;
	
	.flash-img {
		width: 160rpx;
		height: 160rpx;
		border-radius: 16rpx;
		margin-right: 24rpx;
	}
	
	.flash-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		
		.flash-title {
			font-size: 32rpx;
			font-weight: bold;
			color: #e4393c;
		}
		
		.flash-price {
			font-size: 36rpx;
			color: #ff3b3b;
			font-weight: bold;
			margin: 8rpx 0;
		}
		
		.flash-tag {
			background-color: #f29c9f;
			color: #fff;
			padding: 4rpx 16rpx;
			border-radius: 30rpx;
			font-size: 22rpx;
			align-self: flex-start;
		}
	}
}

.promo-banner {
	background-color: #f29c9f;
	border-radius: 24rpx;
	padding: 28rpx 24rpx;
	margin-bottom: 24rpx;
	text-align: center;
	
	.promo-text {
		font-size: 34rpx;
		font-weight: bold;
		color: #fff;
		display: block;
		margin-bottom: 8rpx;
	}
	
	.promo-sub {
		font-size: 24rpx;
		color: #fff0e6;
	}
}

.subcategory-section, .recommend-section {
	margin-bottom: 32rpx;
	
	.section-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #222;
		margin-bottom: 24rpx;
		padding-left: 12rpx;
		border-left: 6rpx solid #f29c9f;
	}
}

.sub-grid {
	display: flex;
	flex-wrap: wrap;
	background-color: #fff;
	border-radius: 24rpx;
	padding: 16rpx 0;
	
	.sub-item {
		width: 25%;
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-bottom: 24rpx;
		
		.sub-icon {
			width: 80rpx;
			height: 80rpx;
			border-radius: 50%;
			background-color: #f0f0f0;
			margin-bottom: 12rpx;
		}
		
		.sub-name {
			font-size: 24rpx;
			color: #4a3f44;
		}
	}
}

.product-list {
	display: flex;
	flex-wrap: wrap;
	justify-content: space-between;
	
	.product-card {
		width: calc(50% - 16rpx);
		background-color: #fff;
		border-radius: 20rpx;
		padding: 16rpx;
		margin-bottom: 20rpx;
		box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04);
		
		.product-img {
			width: 100%;
			height: 280rpx;
			border-radius: 16rpx;
			background-color: #f5f5f5;
		}
		
		.product-name {
						font-size: 28rpx;
						color: #222;
						margin: 16rpx 0 8rpx;
						display: block;
						white-space: nowrap;
						overflow: hidden;
						text-overflow: ellipsis;
					}
					
					.product-price {
						display: flex;
						align-items: center;
						margin-bottom: 8rpx;
						
						.price {
							font-size: 32rpx;
							color: #ff3b3b;
							font-weight: bold;
							margin-right: 12rpx;
						}
						
						.original-price {
							font-size: 24rpx;
							color: #b8a9ae;
							text-decoration: line-through;
						}
					}
					
					.sales-volume {
						font-size: 20rpx;
						color: #b8a9ae;
					}
	}
}

/* 品牌视图 */
.brand-view {
	background-color: #f5f5f5;
	min-height: calc(100vh - 200rpx);
}

.brand-scroll {
	height: calc(100vh - 200rpx);
	padding: 20rpx 24rpx;
}

.brand-loading {
	display: flex;
	justify-content: center;
	align-items: center;
	height: 400rpx;

	.loading-text {
		font-size: 28rpx;
		color: #b8a9ae;
	}
}

.brand-empty {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	height: 600rpx;
	text-align: center;

	.empty-icon {
		font-size: 80rpx;
		margin-bottom: 24rpx;
	}

	.empty-text {
		font-size: 32rpx;
		color: #666;
		font-weight: 500;
		margin-bottom: 12rpx;
	}

	.empty-hint {
		font-size: 26rpx;
		color: #b8a9ae;
	}
}

/* 品牌列表 */
.brand-list {
	background-color: #fff;
	border-radius: 16rpx;
	overflow: hidden;
}

.brand-item {
	display: flex;
	align-items: center;
	padding: 28rpx 24rpx;
	border-bottom: 1rpx solid #f5f5f5;

	&:last-child {
		border-bottom: none;
	}

	&:active {
		background-color: #fafafa;
	}
}

.brand-logo {
	width: 80rpx;
	height: 80rpx;
	border-radius: 50%;
	background: linear-gradient(135deg, #f29c9f, #f8b8a0);
	display: flex;
	align-items: center;
	justify-content: center;
	margin-right: 24rpx;

	.brand-initial {
		font-size: 36rpx;
		color: #fff;
		font-weight: bold;
	}
}

.brand-info {
	flex: 1;

	.brand-name {
		font-size: 30rpx;
		color: #4a3f44;
		font-weight: 500;
		display: block;
		margin-bottom: 6rpx;
	}

	.brand-count {
		font-size: 24rpx;
		color: #b8a9ae;
	}
}

.brand-arrow {
	font-size: 36rpx;
	color: #ccc;
	margin-left: 16rpx;
}

.bottom-placeholder {
	height: 20rpx;
}

/* 底部导航栏 */
.bottom-nav {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	display: flex;
	background-color: #fff;
	border-top: 1rpx solid #eee;
	padding: 16rpx 0;
	z-index: 100;
	
	.nav-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		
		.nav-icon {
			font-size: 40rpx;
			margin-bottom: 8rpx;
		}
		
		.nav-text {
			font-size: 24rpx;
			color: #666;
		}
		
		&.active {
			.nav-text {
				color: #f29c9f;
			}
		}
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

/* 空状态 */
.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	height: 500rpx;
	padding: 0 40rpx;
	text-align: center;

	.empty-icon {
		width: 160rpx;
		height: 160rpx;
		border-radius: 50%;
		margin-bottom: 24rpx;
	}

	.empty-text {
		font-size: 28rpx;
		color: #b8a9ae;
	}
}

/* 空子分类状态 */
.empty-subcategory {
	display: flex;
	justify-content: center;
	align-items: center;
	height: 200rpx;
	background-color: #fff;
	border-radius: 24rpx;
	font-size: 24rpx;
	color: #b8a9ae;
}

/* 空推荐商品状态 */
.empty-recommend {
	display: flex;
	justify-content: center;
	align-items: center;
	height: 300rpx;
	font-size: 24rpx;
	color: #b8a9ae;
}
</style>

<style lang="scss">

</style>
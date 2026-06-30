<template>
	<view class="home-page">
		<!-- 搜索栏 + 顶部固定区 -->
		<view class="fixed-header" :class="{ 'scrolled': isScrolled }">
			<!-- 状态栏占位 -->
			<view class="status-bar" :style="{ height: statusBarHeight + 'px' }"></view>
			
			<!-- 搜索栏 -->
			<view class="search-bar">
				<view class="search-box" :class="{ 'active': isSearchFocused }">
					<image class="search-icon" src="/static/icons/search.png" mode="aspectFit"></image>

					<!-- 真正的input组件 -->
					<input
						class="search-input"
						type="text"
						v-model="homeSearchKeyword"
						:placeholder="searchPlaceholder"
						placeholder-class="search-input-placeholder"
						confirm-type="search"
						:focus="isSearchFocused"
						:adjust-position="false"
						:cursor-spacing="10"
						hold-keyboard="{{true}}"
						@focus="handleHomeSearchFocus"
						@blur="handleHomeSearchBlur"
						@input="handleHomeSearchInput"
						@confirm="handleHomeSearchConfirm"
					/>

					<view class="clear-btn" v-if="homeSearchKeyword" @click.stop="clearHomeSearch">
						<text class="icon-clear">✕</text>
					</view>
				</view>
				<view class="header-actions">
					<view class="action-item" @click="goMessage">
						<image class="action-icon" src="/static/icons/message.png" mode="aspectFit"></image>
						<view class="message-badge" v-if="unreadCount > 0">{{ unreadCount > 99 ? '99+' : unreadCount }}</view>
					</view>
				</view>
			</view>

			<!-- 搜索建议下拉（首页实时搜索） -->
			<view 
				class="search-suggestions" 
				v-if="showSearchSuggestions && (homeSearchSuggestions.length > 0 || homeSearchKeyword)"
				@click.stop
			>
				<scroll-view scroll-y class="suggestions-list" :show-scrollbar="false">
					<!-- 动态搜索建议（有输入时显示） -->
					<view
						class="suggestion-item"
						v-for="(item, index) in homeSearchSuggestions"
						:key="'dynamic-' + index"
						@click="goSearchWithKeyword(item)"
					>
						<text class="suggestion-icon">🔍</text>
						<text class="suggestion-text">{{ item }}</text>
					</view>

					<!-- 快捷操作提示（有输入时） -->
					<view 
						class="suggestion-action" 
						v-if="homeSearchKeyword"
						@click="goToFullSearch(homeSearchKeyword)"
					>
						<text class="action-text">搜索 "{{ homeSearchKeyword }}" 相关商品</text>
						<text class="action-arrow">→</text>
					</view>
				</scroll-view>
			</view>
		</view>

		<!-- 占位高度（防止内容被固定头部遮挡） -->
		<view :style="{ height: (statusBarHeight + 88) + 'px' }"></view>

		<!-- 主内容区域（支持下拉刷新） -->
		<scroll-view 
			class="main-scroll"
			scroll-y 
			:refresher-enabled="true" 
			:refresher-triggered="isRefreshing"
			@refresherrefresh="onPullDownRefresh"
			@scrolltolower="loadMoreProducts"
			:lower-threshold="100"
			show-scrollbar="false"
		>
			<!-- 轮播图/Banner 区域 -->
			<view class="banner-section">
				<swiper 
					class="banner-swiper" 
					:indicator-dots="true" 
					:autoplay="true" 
					:interval="3000" 
					:circular="true"
					indicator-color="rgba(255,255,255,0.4)"
					indicator-active-color="#ffffff"
				>
					<swiper-item v-for="(banner, index) in bannerList" :key="index">
						<view class="banner-item" @click="handleBannerClick(banner)">
							<image class="banner-image" :src="banner.image" mode="aspectFill"></image>
							<view class="banner-content" v-if="banner.title">
								<text class="banner-title">{{ banner.title }}</text>
								<text class="banner-desc" v-if="banner.desc">{{ banner.desc }}</text>
							</view>
						</view>
					</swiper-item>
				</swiper>
				
				<!-- 快捷功能入口 -->
				<view class="quick-entry">
					<view class="entry-grid">
						<view 
							class="entry-item" 
							v-for="(entry, idx) in quickEntries" 
							:key="idx" 
							@click="handleEntryClick(entry)"
						>
							<view class="entry-icon-wrapper" :style="{ background: entry.bgColor }">
								<text class="entry-icon-text">{{ entry.icon }}</text>
							</view>
							<text class="entry-name">{{ entry.name }}</text>
						</view>
					</view>
				</view>
			</view>

			<!-- 公告栏 -->
			<view class="notice-bar" v-if="noticeList.length > 0">
				<view class="notice-icon">📢</view>
				<swiper class="notice-swiper" vertical :autoplay="true" :interval="3000" circular>
					<swiper-item v-for="(notice, idx) in noticeList" :key="idx">
						<text class="notice-text" @click="handleNoticeClick(notice)">{{ notice.title }}</text>
					</swiper-item>
				</swiper>
				<text class="notice-more" @click="goNoticeList">更多 ></text>
			</view>

			<!-- 限时特惠 / 秒杀专区 -->
			<view class="section flash-sale-section">
				<view class="section-header">
					<view class="header-left">
						<view class="section-icon">⚡</view>
						<text class="section-title">限时特惠</text>
						<view class="flash-badge">抢购中</view>
					</view>
					<view class="countdown-wrap">
						<text class="countdown-label">距结束</text>
						<view class="countdown-box">
							<text class="countdown-num">{{ countdown.hours }}</text>
							<text class="countdown-sep">:</text>
							<text class="countdown-num">{{ countdown.minutes }}</text>
							<text class="countdown-sep">:</text>
							<text class="countdown-num">{{ countdown.seconds }}</text>
						</view>
					</view>
				</view>
				
				<scroll-view scroll-x class="flash-products" show-scrollbar="false">
					<view class="flash-product-list">
						<view 
							class="flash-product-card" 
							v-for="product in flashSaleProducts" 
							:key="product.id"
							@click="goProductDetail(product)"
						>
							<view class="flash-img-wrap">
								<image class="flash-img" :src="product.imgUrl" mode="aspectFill"></image>
								<view class="discount-tag" v-if="product.discount">-{{ product.discount }}%</view>
							</view>
							<view class="flash-info">
								<text class="flash-name">{{ product.name }}</text>
								<view class="flash-price-row">
									<text class="flash-price">¥{{ product.price }}</text>
									<text class="flash-old-price">¥{{ product.oldPrice }}</text>
								</view>
								<view class="progress-bar">
									<view class="progress-inner" :style="{ width: product.soldPercent + '%' }"></view>
									<text class="sold-text">已抢{{ product.soldPercent }}%</text>
								</view>
							</view>
							<view class="buy-btn">马上抢</view>
						</view>
					</view>
				</scroll-view>
			</view>

			<!-- 热门推荐（横向滚动） -->
			<view class="section hot-section">
				<view class="section-header">
					<view class="header-left">
						<view class="section-icon">🔥</view>
						<text class="section-title">热门推荐</text>
					</view>
					<view class="header-right" @click="goCategory('hot')">
						<text class="more-text">查看全部</text>
						<text class="more-arrow">></text>
					</view>
				</view>
				
				<scroll-view scroll-x class="hot-products" show-scrollbar="false">
					<view class="hot-product-list">
						<view 
							class="hot-product-card" 
							v-for="product in hotProducts" 
							:key="product.id"
							@click="goProductDetail(product)"
						>
							<image class="hot-img" :src="product.imgUrl" mode="aspectFill"></image>
							<view class="hot-info">
								<text class="hot-name">{{ product.name }}</text>
								<view class="hot-tags" v-if="product.tags && product.tags.length > 0">
									<text class="hot-tag" v-for="(tag, tIdx) in product.tags.slice(0, 2)" :key="tIdx">{{ tag }}</text>
								</view>
								<text class="hot-price">¥{{ product.price }}</text>
							</view>
						</view>
					</view>
				</scroll-view>
			</view>

			<!-- 新品上架（双列瀑布流） -->
			<view class="section new-section">
				<view class="section-header">
					<view class="header-left">
						<view class="section-icon">✨</view>
						<text class="section-title">新品上架</text>
						<view class="new-tag">NEW</view>
					</view>
					</view>
				
				<view class="new-products-grid">
					<view 
						class="new-product-card" 
						v-for="product in newProducts" 
						:key="product.id"
						@click="goProductDetail(product)"
					>
						<view class="new-img-wrap">
							<image class="new-img" :src="product.imgUrl" mode="aspectFill"></image>
							<view class="new-badge" v-if="product.isNew">新品</view>
						</view>
						<view class="new-info">
							<text class="new-name">{{ product.name }}</text>
							<text class="new-desc" v-if="product.desc">{{ product.desc }}</text>
							<view class="new-bottom">
								<text class="new-price">¥{{ product.price }}</text>
								<view class="add-cart-btn" @click.stop="addToCart(product)">
									<text class="cart-icon">+</text>
								</view>
							</view>
						</view>
					</view>
				</view>
				
				<!-- 加载更多提示 -->
				<view class="load-more-tip" v-if="!noMoreData && newProducts.length > 0">
					<text class="tip-text">上拉加载更多...</text>
				</view>
				<view class="load-more-tip no-more" v-else-if="noMoreData && newProducts.length > 0">
					<text class="tip-text">— 已经到底啦 —</text>
				</view>
			</view>

			<!-- 品牌专区 -->
			<view class="section brand-section">
				<view class="section-header">
					<view class="header-left">
						<view class="section-icon">🏷️</view>
						<text class="section-title">品牌精选</text>
					</view>
					<view class="header-right" @click="goBrandList">
						<text class="more-text">全部品牌</text>
						<text class="more-arrow">></text>
					</view>
				</view>
				
				<scroll-view scroll-x class="brand-list" show-scrollbar="false">
					<view class="brand-items">
						<view 
							class="brand-item" 
							v-for="brand in brandList" 
							:key="brand.id"
							@click="goBrand(brand)"
						>
							<image class="brand-logo" :src="brand.logo" mode="aspectFit"></image>
							<text class="brand-name">{{ brand.name }}</text>
						</view>
					</view>
				</scroll-view>
			</view>

			<!-- 底部安全提示 -->
			<view class="safety-section">
				<view class="safety-icons">
					<view class="safety-item">
						<text class="safety-icon">✅</text>
						<text class="safety-text">正品保证</text>
					</view>
					<view class="safety-item">
						<text class="safety-icon">🔒</text>
						<text class="safety-text">隐私保护</text>
					</view>
					<view class="safety-item">
						<text class="safety-icon">💰</text>
						<text class="safety-text">7天无理由</text>
					</view>
					<view class="safety-item">
						<text class="safety-icon">🚚</text>
						<text class="safety-text">极速发货</text>
					</view>
				</view>
			</view>

			<!-- 底部留白 -->
			<view class="bottom-space"></view>
		</scroll-view>

		<!-- 骨架屏（首次加载时显示） -->
		<view class="skeleton-screen" v-if="showSkeleton">
			<view class="sk-banner"></view>
			<view class="sk-entries">
				<view class="sk-entry" v-for="i in 5" :key="i"></view>
			</view>
			<view class="sk-section" v-for="i in 3" :key="'sec'+i">
				<view class="sk-header"></view>
				<view class="sk-products">
					<view class="sk-product" v-for="j in 2" :key="j"></view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { onLoad, onShow, onHide } from '@dcloudio/uni-app'
import { getProductsApi, getCategoriesApi, getHomeConfigApi, recordBannerClickApi, addToCartApi } from '@/api/index.js'
import { getImageUrl } from '@/utils/imageUrl.js'

const uniqueById = (arr) => {
	const seen = new Set()
	return arr.filter(item => {
		if (!item || item.id == null) return true
		if (seen.has(item.id)) return false
		seen.add(item.id)
		return true
	})
}

// 系统信息
const systemInfo = uni.getSystemInfoSync()
const statusBarHeight = ref(systemInfo.statusBarHeight || 44)

// 页面状态
const isScrolled = ref(false)
const isRefreshing = ref(false)
const showSkeleton = ref(true)
const loading = ref(false)
const noMoreData = ref(false)
const currentPage = ref(1)
const pageSize = 10

// 搜索功能相关
const searchPlaceholder = ref('搜索商品、品牌')
const showSearchSuggestions = ref(false)
const homeSearchSuggestions = ref([])
const homeSearchKeyword = ref('')  // 首页搜索关键词
const isSearchFocused = ref(false)  // 搜索框是否聚焦
let searchDebounceTimer = null

// 热门搜索关键词（首页展示）
const hotSearchKeywords = ref([
	'婴儿奶粉',
	'纸尿裤',
	'奶瓶',
	'童装',
	'玩具'
])

// 随机切换搜索占位符
const rotateSearchPlaceholder = () => {
	const placeholders = [
		'搜索商品、品牌',
		'婴儿奶粉',
		'纸尿裤',
		'婴儿推车',
		'宝宝玩具'
	]
	let index = 0
	setInterval(() => {
		index = (index + 1) % placeholders.length
		searchPlaceholder.value = placeholders[index]
	}, 3000)
}

// 未读消息数
const unreadCount = ref(3)

// 轮播图数据
const bannerList = ref([
	{
		id: 1,
		image: 'https://picsum.photos/id/20/750/360',
		title: '春季新品上市',
		desc: '全场满199减30',
		link: '/pages/activity/spring'
	},
	{
		id: 2,
		image: 'https://picsum.photos/id/26/750/360',
		title: '母婴好物节',
		desc: '爆款直降5折起',
		link: '/pages/activity/maternal'
	},
	{
		id: 3,
		image: 'https://picsum.photos/id/33/750/360',
		title: '新人专享礼包',
	_desc: '注册即送50元优惠券',
		link: '/pages/activity/newcomer'
	}
])

// 快捷入口
const defaultQuickEntries = [
	{ name: '每日签到', icon: '📅', bgColor: 'linear-gradient(135deg, #f8b8a0 0%, #f29c9f 100%)', link: '/pages/checkin/index' },
	{ name: '限时秒杀', icon: '⚡', bgColor: 'linear-gradient(135deg, #f29c9f 0%, #e88488 100%)', link: '/pages/flashsale/index' },
	{ name: '品牌团购', icon: '🏷️', bgColor: 'linear-gradient(135deg, #89c4e8 0%, #a8d8f0 100%)', link: '/pages/groupbuy/index' },
	{ name: '优惠券', icon: '🎫', bgColor: 'linear-gradient(135deg, #8dd4b0 0%, #a8e6cf 100%)', link: '/pages/coupon/list' },
	{ name: 'AI助手', icon: '🤖', bgColor: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)', link: '/pages/ai-assistant/index' },
	{ name: '积分商城', icon: '⭐', bgColor: 'linear-gradient(135deg, #f29c9f 0%, #f5c77e 100%)', link: '/pages/points/mall' },
	{ name: '直播', icon: '📺', bgColor: 'linear-gradient(135deg, #c4a8e0 0%, #f7c4de 100%)', link: '/pages/live/list' },
	{ name: '海外购', icon: '🌍', bgColor: 'linear-gradient(135deg, #f5c77e 0%, #c4a8e0 100%)', link: '/pages/overseas/index' },
	{ name: '全部服务', icon: '☰', bgColor: 'linear-gradient(135deg, #b3daf0 0%, #89c4e8 100%)', link: '/pages/services/all' }
]
const quickEntries = ref([...defaultQuickEntries])

// 公告列表
const noticeList = ref([
	{ id: 1, title: '【重要】关于春节期间物流安排的通知', type: 'important' },
	{ id: 2, title: '新品上市：2024春季童装系列抢先看！', type: 'new' },
	{ id: 3, title: '会员日福利：每周三会员双倍积分', type: 'benefit' }
])

// 倒计时数据
const countdown = reactive({
	hours: '00',
	minutes: '00',
	seconds: '00'
})
let countdownTimer = null

// 商品数据
const flashSaleProducts = ref([])
const hotProducts = ref([])
const newProducts = ref([])
const brandList = ref([
	{ id: 1, name: '可么多么', logo: 'https://picsum.photos/id/1/120/60' },
	{ id: 2, name: '贝亲', logo: 'https://picsum.photos/id/13/120/60' },
	{ id: 3, name: '好孩子', logo: 'https://picsum.photos/id/26/120/60' },
	{ id: 4, name: 'babycare', logo: 'https://picsum.photos/id/33/120/60' },
	{ id: 5, name: '全棉时代', logo: 'https://picsum.photos/id/44/120/60' },
	{ id: 6, name: '英氏', logo: 'https://picsum.photos/id/55/120/60' }
])

// 加载首页数据（优先从CMS API获取，失败则使用降级方案）
const loadHomeData = async (showLoading = true) => {
	try {
		if (showLoading) {
			showSkeleton.value = true
		}
		console.log('[Home] 开始加载首页配置...')
		
		// 优先尝试从CMS API获取完整首页配置
		const cmsRes = await getHomeConfigApi()
		console.log('[Home] CMS API响应:', cmsRes)
		
		if (cmsRes.code === 200 && cmsRes.data) {
			console.log('[Home] ✅ 使用后端动态数据')
			applyCmsData(cmsRes.data)
		} else {
			console.warn('[Home] ⚠️ CMS返回异常或无数据')
		}
		
		// 模拟延迟展示骨架屏效果（提升用户体验）
		setTimeout(() => {
			showSkeleton.value = false
		}, 400)
		
	} catch (error) {
		console.error('[Home] ❌ 加载首页数据失败:', error)
		showSkeleton.value = false
	}
}

/**
 * 应用CMS动态数据到页面
 */
const applyCmsData = (data) => {
	console.log('[Home] 应用CMS数据:', JSON.stringify(data, null, 2))

	// 1. 应用轮播图
	if (data.banners && data.banners.length > 0) {
		bannerList.value = data.banners.map(b => ({
			id: b.id,
			image: getImageUrl(b.image),
			title: b.title || '',
			desc: b.description || '',
			linkType: b.linkType,
			linkValue: b.linkValue || ''
		}))
	}
	
	// 2. 应用快捷入口 - CMS数据直接覆盖（后台启用/禁用精确控制）
	if (data.quickEntries && data.quickEntries.length > 0) {
		quickEntries.value = data.quickEntries.map(e => ({
				name: e.name,
				icon: e.icon || '📦',
				bgColor: e.bgColor || 'linear-gradient(135deg, #f29c9f, #f8b8a0)',
				link: e.linkValue || '',
				linkType: e.linkType || 'page'
			}))
	} else {
		quickEntries.value = [...defaultQuickEntries]
	}
	
	// 3. 应用公告
	if (data.notices && data.notices.length > 0) {
		noticeList.value = data.notices.map(n => ({
			id: n.id,
			title: n.title,
			type: n.type || 'info'
		}))
	}
	
	// 4. 应用限时特惠
	console.log('[Home] 限时特惠数据:', data.flashSale)
	if (data.flashSale && data.flashSale.products && data.flashSale.products.length > 0) {
		flashSaleProducts.value = uniqueById(data.flashSale.products).map(p => {
			const oldPrice = parseFloat(p.oldPrice) || 0
			const salePrice = parseFloat(p.price) || 0
			const discountVal = oldPrice > 0 ? Math.round((1 - salePrice / oldPrice) * 100) : 0
			console.log('[Home] 限时商品:', p)
			return {
				id: p.id,
				productId: p.productId,
				name: p.name,
				price: p.price,
				oldPrice: p.oldPrice,
				imgUrl: getImageUrl(p.image) || 'https://picsum.photos/id/1/300/300',
				discount: p.discount || discountVal,
				soldPercent: p.soldPercent || 50,
				stock: (p.stockTotal || 0) - (p.stockSold || 0) || 99
			}
		})
	} else {
		console.log('[Home] 无限时特惠商品')
	}

	// 5. 应用热门推荐
	console.log('[Home] 热门推荐数据:', data.hotProducts)
	if (data.hotProducts && data.hotProducts.length > 0) {
		hotProducts.value = uniqueById(data.hotProducts).map(p => ({
			id: p.id,
			name: p.name,
			price: p.price,
			imgUrl: getImageUrl(p.image) || 'https://picsum.photos/id/33/280/350',
			tags: p.tagName ? [p.tagName] : ['热销'],
			sales: p.sales || 0
		}))
	}
	
	// 6. 应用新品上架
	if (data.newProducts && data.newProducts.length > 0) {
		newProducts.value = uniqueById(data.newProducts).map(p => ({
			id: p.id,
			name: p.name,
			desc: '',
			price: p.price,
			imgUrl: getImageUrl(p.image) || 'https://picsum.photos/id/77/345/400',
			isNew: true
		}))
	}
	
	// 7. 应用品牌专区
	if (data.brands && data.brands.length > 0) {
		brandList.value = data.brands.map(b => ({
			id: b.id,
			name: b.name,
			logo: getImageUrl(b.logo) || 'https://picsum.photos/id/1/120/60'
		}))
	}
	
	// 8. 应用全局配置（如轮播图自动播放设置）
	if (data.bannerSettings) {
		// 可以在这里根据配置调整轮播图行为
		console.log('[Home] Banner设置:', data.bannerSettings)
	}

	// 确保有商品数据：如果热门推荐和新品都为空且无限时优惠（或限时优惠无效），不显示
	const hasHotProducts = data.hotProducts && data.hotProducts.length > 0
	const hasNewProducts = data.newProducts && data.newProducts.length > 0
	const hasFlashSaleProducts = data.flashSale && data.flashSale.products && data.flashSale.products.length > 0

	console.log('[Home] 商品数据检查:', { hasHotProducts, hasNewProducts, hasFlashSaleProducts })

	// 如果热门推荐为空但限时优惠有数据，把限时优惠复制给热门推荐
	if ((!hasHotProducts) && hasFlashSaleProducts) {
		console.log('[Home] 热门推荐为空，使用限时优惠数据补充')
		hotProducts.value = data.flashSale.products.slice(0, 4).map(p => ({
			id: p.id,
			name: p.name,
			price: p.price,
			imgUrl: getImageUrl(p.image) || 'https://picsum.photos/id/33/280/350',
			tags: ['热卖'],
			sales: p.stockSold || 0
		}))
	}

	// 如果新品为空但限时优惠有数据，把限时优惠复制给新品
	if ((!hasNewProducts) && hasFlashSaleProducts) {
		newProducts.value = data.flashSale.products.slice(0, 4).map(p => ({
			id: p.id,
			name: p.name,
			desc: '',
			price: p.price,
			imgUrl: getImageUrl(p.image) || 'https://picsum.photos/id/77/345/400',
			isNew: true
		}))
	}

	console.log('[Home] ✅ CMS数据应用完成')
	console.log('[Home] 最终商品数据:', { hotProducts: hotProducts.value.length, newProducts: newProducts.value.length, flashSaleProducts: flashSaleProducts.value.length })
}

// 加载更多商品
const loadMoreProducts = async () => {
	if (loading.value || noMoreData.value) return
	
	try {
		loading.value = true
		currentPage.value++
		
		const res = await getProductsApi({ page: currentPage.value, pageSize: pageSize, isup: true })
		if (res.code === 200 && res.data) {
			const moreProducts = res.data.list || []
			if (moreProducts.length > 0) {
				const formatted = moreProducts.map(p => ({
					id: p.id,
					name: p.name,
					desc: p.description ? p.description.substring(0, 30) + '...' : '',
					price: p.price,
					imgUrl: getImageUrl(p.image || (p.images && p.images[0] && p.images[0].url)),
					isNew: true
				}))
				newProducts.value.push(...formatted)
			} else {
				noMoreData.value = true
			}
		} else {
			noMoreData.value = true
		}
	} catch (error) {
		console.error('加载更多失败:', error)
		currentPage.value--
	} finally {
		loading.value = false
	}
}

// 下拉刷新
const onPullDownRefresh = async () => {
	isRefreshing.value = true
	currentPage.value = 1
	noMoreData.value = false
	
	await loadHomeData()
	
	setTimeout(() => {
		isRefreshing.value = false
	}, 500)
}

// 倒计时逻辑
const startCountdown = () => {
	const updateCountdown = () => {
		const now = new Date()
		const target = new Date()
		target.setHours(20, 0, 0, 0)
		if (now >= target) {
			target.setDate(target.getDate() + 1)
		}
		
		let diff = target - now
		if (diff < 0) diff = 0
		
		const hours = Math.floor(diff / (1000 * 60 * 60))
		const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
		const seconds = Math.floor((diff % (1000 * 60)) / 1000)
		
		countdown.hours = String(hours).padStart(2, '0')
		countdown.minutes = String(minutes).padStart(2, '0')
		countdown.seconds = String(seconds).padStart(2, '0')
	}
	
	updateCountdown()
	countdownTimer = setInterval(updateCountdown, 1000)
}

// 事件处理函数
const handleSearchBoxClick = () => {
	// 显示搜索建议或直接跳转
	if (hotSearchKeywords.value.length > 0) {
		showHomeSearchSuggestions()
	} else {
		goSearch()
	}
}

// 首页搜索框获得焦点
const handleHomeSearchFocus = () => {
	console.log('[Home Search] 搜索框获得焦点')
	isSearchFocused.value = true
	showHomeSearchSuggestions()
}

// 首页搜索框失去焦点
const handleHomeSearchBlur = () => {
	console.log('[Home Search] 搜索框失去焦点')
	// 延迟隐藏建议，允许点击建议项
	setTimeout(() => {
		isSearchFocused.value = false
		if (!homeSearchKeyword.value) {
			showSearchSuggestions.value = false
		}
	}, 200)
}

// 首页搜索框输入
const handleHomeSearchInput = (e) => {
	const value = e.detail.value || ''
	homeSearchKeyword.value = value
	console.log('[Home Search] 输入内容:', value)

	if (value.trim()) {
		showSearchSuggestions.value = true

		// 防抖获取搜索建议
		if (searchDebounceTimer) clearTimeout(searchDebounceTimer)
		searchDebounceTimer = setTimeout(() => {
			getHomeSearchSuggestions(value)
		}, 300)
	} else {
		// 输入为空时显示热门搜索
		showSearchSuggestions.value = true
		homeSearchSuggestions.value = hotSearchKeywords.value
	}
}

// 首页搜索框确认（按回车或搜索按钮）
const handleHomeSearchConfirm = () => {
	console.log('[Home Search] 确认搜索:', homeSearchKeyword.value)
	if (homeSearchKeyword.value.trim()) {
		goToFullSearch(homeSearchKeyword.value)
	} else {
		goSearch()
	}
}

// 获取首页搜索建议（可调用后端API）
const getHomeSearchSuggestions = async (keyword) => {
	try {
		// 这里可以调用后端API获取实时建议
		// const res = await searchProductsApi({ keyword: keyword, size: 5 })
		// if (res.code === 200 && res.data?.list) {
		//     homeSearchSuggestions.value = res.data.list.slice(0, 5).map(p => p.name)
		//     return
		// }

		// 当前使用本地过滤热门词作为演示
		const filtered = hotSearchKeywords.value.filter(item =>
			item.toLowerCase().includes(keyword.toLowerCase())
		)

		homeSearchSuggestions.value = filtered.length > 0 ? filtered : hotSearchKeywords.value
	} catch (error) {
		console.error('[Home Search] 获取建议失败:', error)
		homeSearchSuggestions.value = hotSearchKeywords.value
	}
}

// 清除首页搜索内容
const clearHomeSearch = () => {
	homeSearchKeyword.value = ''
	showSearchSuggestions.value = false
	homeSearchSuggestions.value = []
	isSearchFocused.value = true  // 保持聚焦状态
}

// 跳转到完整搜索页面（带关键词）
const goToFullSearch = (keyword) => {
	console.log('[Home Search] 跳转到完整搜索:', keyword)
	showSearchSuggestions.value = false
	uni.hideKeyboard()  // 先收起键盘

	if (keyword && keyword.trim()) {
		uni.navigateTo({
			url: `/pages/search/index?keyword=${encodeURIComponent(keyword)}`
		})
	} else {
		goSearch()
	}
}

const goSearch = () => {
	uni.navigateTo({ url: '/pages/search/index' })
}

// 带关键词跳转搜索页
const goSearchWithKeyword = (keyword) => {
	showSearchSuggestions.value = false
	uni.navigateTo({ url: `/pages/search/index?keyword=${encodeURIComponent(keyword)}` })
}

// 显示搜索建议（首页快捷搜索）
const showHomeSearchSuggestions = () => {
	showSearchSuggestions.value = true
	// 使用热门搜索词作为建议
	homeSearchSuggestions.value = hotSearchKeywords.value
}

// 隐藏搜索建议
const hideHomeSearchSuggestions = () => {
	setTimeout(() => {
		showSearchSuggestions.value = false
	}, 200)
}

const goMessage = () => {
	uni.showToast({ title: '消息中心开发中', icon: 'none' })
}

const handleBannerClick = async (banner) => {
	// 记录Banner点击（用于统计分析）
	if (banner.id) {
		try {
			await recordBannerClickApi(banner.id)
		} catch (e) {
			console.warn('[Home] 记录Banner点击失败:', e)
		}
	}
	
	// 根据linkType进行不同跳转
	const linkValue = banner.linkValue || banner.link || ''
	
	if (!linkValue) {
		console.warn('[Home] Banner没有配置链接')
		return
	}
	
	switch (banner.linkType) {
		case 'page':
			if (linkValue.startsWith('/pages')) {
				uni.navigateTo({ url: linkValue })
			} else {
				uni.switchTab({ url: linkValue })
			}
			break
		case 'product':
			uni.navigateTo({ url: `/pages/product/detail?id=${linkValue}` })
			break
		case 'activity':
			uni.navigateTo({ url: linkValue })
			break
		case 'category':
			uni.navigateTo({ url: `/pages/cate/cate?categoryId=${linkValue}` })
			break
		case 'external':
			// #ifdef H5
			window.open(linkValue, '_blank')
			// #endif
			// #ifdef MP-WEIXIN
			uni.setClipboardData({
				data: linkValue,
				success() {
					uni.showToast({ title: '链接已复制', icon: 'none' })
				}
			})
			// #endif
			break
		default:
			// 兼容旧的link字段
			if (linkValue.startsWith('/')) {
				uni.navigateTo({ url: linkValue })
			}
	}
}

const handleEntryClick = (entry) => {
	const linkValue = entry.link || ''
	if (!linkValue && entry.linkType !== 'action') {
		uni.showToast({ title: `${entry.name}暂未开放`, icon: 'none' })
		return
	}
	switch (entry.linkType) {
		case 'page':
			if (linkValue.startsWith('/pages')) {
				uni.navigateTo({ url: linkValue })
			} else {
				uni.switchTab({ url: linkValue })
			}
			break
		case 'tab':
			uni.switchTab({ url: linkValue })
			break
		case 'mini_program':
			uni.navigateTo({ url: linkValue })
			break
		case 'external':
			// #ifdef H5
			window.open(linkValue, '_blank')
			// #endif
			// #ifdef MP-WEIXIN
			uni.setClipboardData({
				data: linkValue,
				success() {
					uni.showToast({ title: '链接已复制', icon: 'none' })
				}
			})
			// #endif
			break
		case 'action':
			uni.$emit('app-entry-action', { name: entry.name, action: linkValue })
			break
		default:
			if (linkValue.startsWith('/pages')) {
				uni.navigateTo({ url: linkValue })
			} else if (linkValue.startsWith('/')) {
				uni.switchTab({ url: linkValue })
			} else if (linkValue) {
				uni.showToast({ title: `${entry.name}暂未开放`, icon: 'none' })
			}
	}
}

const handleNoticeClick = (notice) => {
	uni.showModal({
		title: '公告详情',
		content: notice.title,
		showCancel: false
	})
}

const goNoticeList = () => {
	uni.showToast({ title: '公告列表开发中', icon: 'none' })
}

const goProductDetail = (product) => {
	const productId = product.productId || product.id
	console.log('[Home] 跳转商品详情, id:', productId, '原始:', product)
	uni.navigateTo({ url: `/pages/product/detail?id=${productId}` })
}

const addToCart = async (product) => {
	try {
		const res = await addToCartApi({
			productId: product.id,
			quantity: 1
		})
		if (res.code === 200) {
			uni.showToast({ title: '已加入购物车', icon: 'success' })
			uni.$emit('cartCountUpdated')
		} else {
			uni.showToast({ title: res.message || '添加失败', icon: 'none' })
		}
	} catch (error) {
		console.error('添加到购物车失败:', error)
		uni.showToast({ title: '添加失败', icon: 'none' })
	}
}

const goCategory = (type) => {
	uni.switchTab({ url: '/pages/cate/cate' })
}

const goBrandList = () => {
	uni.showToast({ title: '品牌列表开发中', icon: 'none' })
}

const goBrand = (brand) => {
	uni.showToast({ title: `进入${brand.name}店铺`, icon: 'none' })
}

// 监听滚动
const handleScroll = (e) => {
	isScrolled.value = e.detail.scrollTop > 50
}

// 生命周期
onLoad(() => {
	startCountdown()
	loadHomeData()
	rotateSearchPlaceholder()  // 启动搜索占位符轮播
})

onShow(() => {
	loadHomeData(false)
})

onUnmounted(() => {
	if (countdownTimer) {
		clearInterval(countdownTimer)
	}
})
</script>

<style lang="scss" scoped>
/* ===== CSS 变量定义 ===== */
.home-page {
	--primary-color: #f29c9f;
	--primary-dark: #e88488;
	--secondary-color: #89c4e8;
	--accent-color: #f5c77e;
	--green-color: #8dd4b0;
	--bg-color: #fdf6f0;
	--card-bg: #ffffff;
	--text-primary: #4a3f44;
	--text-secondary: #8c7d82;
	--text-light: #b8a9ae;
	--border-radius: 24rpx;
	--shadow-sm: 0 4rpx 16rpx rgba(180, 140, 130, 0.08);
	--shadow-md: 0 8rpx 28rpx rgba(180, 140, 130, 0.10);

	background-color: var(--bg-color);
	min-height: 100vh;
}

/* ===== 固定顶部搜索栏 ===== */
.fixed-header {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	z-index: 999;
	background-color: transparent;
	transition: all 0.3s ease;

	&.scrolled {
		background-color: rgba(255, 255, 255, 0.98);
		box-shadow: 0 2rpx 16rpx rgba(180, 140, 130, 0.10);
		backdrop-filter: blur(10rpx);
	}
}

/* ===== 搜索建议下拉（首页）===== */
.search-suggestions {
	position: absolute;
	top: calc(100% + 8rpx);
	left: 24rpx;
	right: 140rpx;
	background-color: #fff;
	border-radius: 20rpx;
	box-shadow: 0 8rpx 32rpx rgba(180, 140, 130, 0.14);
	z-index: 1000;
	max-height: 600rpx;
	overflow: hidden;

	.suggestions-list {
		max-height: 600rpx;

		.suggestion-item {
			display: flex;
			align-items: center;
			padding: 24rpx 28rpx;
			border-bottom: 1rpx solid #f5ece8;
			gap: 16rpx;
			transition: background-color 0.2s;

			&:last-child {
				border-bottom: none;
			}

			&:active {
				background-color: #fdf6f0;
			}

			.suggestion-icon {
				font-size: 28rpx;
				opacity: 0.5;
			}

			.suggestion-text {
				font-size: 28rpx;
				color: var(--text-primary);
				flex: 1;
			}
		}

		/* 搜索操作提示 */
		.suggestion-action {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 24rpx 28rpx;
			background-color: #fff8f5;
			border-top: 2rpx solid #f5ece8;
			gap: 12rpx;

			&:active {
				background-color: #f5ece8;
			}

			.action-text {
				flex: 1;
				font-size: 26rpx;
				color: var(--primary-color);
				font-weight: 500;
			}

			.action-arrow {
				font-size: 32rpx;
				color: var(--primary-color);
				font-weight: bold;
			}
		}
	}
}

.search-bar {
	display: flex;
	align-items: center;
	padding: 16rpx 24rpx;
	gap: 20rpx;
}

.search-box {
	flex: 1;
	display: flex;
	align-items: center;
	background-color: #faf5f2;
	border-radius: 40rpx;
	padding: 18rpx 28rpx;
	gap: 16rpx;
	transition: all 0.3s;

	&.active {
		background-color: #fff;
		box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.1);
		border: 2rpx solid var(--primary-color);
	}

	&:active {
		background-color: #f0e4e0;
		transform: scale(0.98);
	}
}

.search-icon {
	width: 36rpx;
	height: 36rpx;
	opacity: 0.5;
	flex-shrink: 0;
}

/* 首页搜索input样式 */
.search-input {
	flex: 1;
	font-size: 28rpx;
	color: var(--text-primary);
	height: 40rpx;
	line-height: 40rpx;
	background: transparent;
	border: none;
	outline: none;
	width: 100%;
}

/* placeholder样式 */
.search-input-placeholder {
	color: var(--text-light);
	font-size: 28rpx;
}

/* 旧版placeholder（兼容） */
.search-placeholder {
	font-size: 28rpx;
	color: var(--text-light);
	display: none; /* 有input时隐藏 */
}

/* 搜索框清除按钮 */
.clear-btn {
	padding: 8rpx;
	flex-shrink: 0;

	.icon-clear {
		font-size: 28rpx;
		color: #999;
		background-color: #f0e4e0;
		border-radius: 50%;
		width: 36rpx;
		height: 36rpx;
		display: flex;
		align-items: center;
		justify-content: center;

		&:active {
			background-color: #d4c8cc;
		}
	}
}

.header-actions {
	display: flex;
	align-items: center;
	gap: 24rpx;
}

.action-item {
	position: relative;
	
	.action-icon {
		width: 48rpx;
		height: 48rpx;
	}
	
	.message-badge {
		position: absolute;
		top: -8rpx;
		right: -12rpx;
		background-color: var(--primary-color);
		color: white;
		font-size: 20rpx;
		padding: 2rpx 10rpx;
		border-radius: 20rpx;
		min-width: 32rpx;
		text-align: center;
	}
}

/* ===== 主滚动区域 ===== */
.main-scroll {
	height: calc(100vh - 100rpx);
}

/* ===== 轮播图区域 ===== */
.banner-section {
	margin: 0 24rpx 20rpx;
	border-radius: var(--border-radius);
	overflow: hidden;
	background: var(--card-bg);
	box-shadow: var(--shadow-sm);
}

.banner-swiper {
	height: 340rpx;
	border-radius: var(--border-radius);
	overflow: hidden;
}

.banner-item {
	position: relative;
	width: 100%;
	height: 100%;
}

.banner-image {
	width: 100%;
	height: 100%;
}

.banner-content {
	position: absolute;
	left: 32rpx;
	bottom: 32rpx;
	color: white;
	
	.banner-title {
		font-size: 40rpx;
		font-weight: bold;
		display: block;
		margin-bottom: 8rpx;
		text-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.2);
	}
	
	.banner-desc {
		font-size: 26rpx;
		opacity: 0.95;
		text-shadow: 0 1rpx 4rpx rgba(0, 0, 0, 0.2);
	}
}

/* ===== 快捷入口 ===== */
.quick-entry {
	background: var(--card-bg);
	padding: 28rpx 16rpx;
}

.entry-grid {
	display: flex;
	justify-content: space-around;
	flex-wrap: wrap;
}

.entry-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	width: 25%;
	margin-bottom: 16rpx;
	
	&:active {
		transform: scale(0.95);
		opacity: 0.8;
	}
}

.entry-icon-wrapper {
	width: 96rpx;
	height: 96rpx;
	border-radius: 24rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	margin-bottom: 12rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
	
	.entry-icon-text {
		font-size: 44rpx;
	}
}

.entry-name {
	font-size: 24rpx;
	color: var(--text-primary);
	font-weight: 500;
}

/* ===== 公告栏 ===== */
.notice-bar {
	display: flex;
	align-items: center;
	margin: 0 24rpx 20rpx;
	padding: 20rpx 24rpx;
	background: linear-gradient(135deg, #fff9e6 0%, #fff3cd 100%);
	border-radius: 48rpx;
	gap: 16rpx;
	
	.notice-icon {
		font-size: 32rpx;
		animation: bounce 1s infinite;
	}
}

@keyframes bounce {
	0%, 100% { transform: translateY(0); }
	50% { transform: translateY(-4rpx); }
}

.notice-swiper {
	flex: 1;
	height: 36rpx;
}

.notice-text {
	font-size: 26rpx;
	color: #856404;
	line-height: 36rpx;
}

.notice-more {
	font-size: 24rpx;
	color: var(--primary-color);
	font-weight: 500;
	flex-shrink: 0;
}

/* ===== 通用区块样式 ===== */
.section {
	margin: 0 24rpx 24rpx;
	background: var(--card-bg);
	border-radius: var(--border-radius);
	padding: 28rpx 24rpx;
	box-shadow: var(--shadow-sm);
}

.section-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 24rpx;
}

.header-left {
	display: flex;
	align-items: center;
	gap: 12rpx;
}

.section-icon {
	font-size: 36rpx;
}

.section-title {
	font-size: 34rpx;
	font-weight: bold;
	color: var(--text-primary);
}

.flash-badge, .new-tag {
	background: linear-gradient(135deg, #f29c9f 0%, #f8b8a0 100%);
	color: white;
	font-size: 22rpx;
	padding: 4rpx 14rpx;
	border-radius: 20rpx;
	font-weight: 500;
}

.header-right {
	display: flex;
	align-items: center;
	gap: 4rpx;
	
	&:active {
		opacity: 0.7;
	}
}

.more-text {
	font-size: 26rpx;
	color: var(--text-secondary);
}

.more-arrow {
	font-size: 26rpx;
	color: var(--text-secondary);
}

/* ===== 限时特惠/秒杀 ===== */
.countdown-wrap {
	display: flex;
	align-items: center;
	gap: 12rpx;
	
	.countdown-label {
		font-size: 24rpx;
		color: var(--text-secondary);
	}
	
	.countdown-box {
		display: flex;
		align-items: center;
		gap: 6rpx;
		background: #5a4a4f;
		padding: 8rpx 14rpx;
		border-radius: 12rpx;
		
		.countdown-num {
			background: var(--primary-color);
			color: white;
			font-size: 24rpx;
			font-weight: bold;
			padding: 4rpx 8rpx;
			border-radius: 6rpx;
			min-width: 36rpx;
			text-align: center;
		}
		
		.countdown-sep {
			color: white;
			font-size: 24rpx;
			font-weight: bold;
		}
	}
}

.flash-products {
	white-space: nowrap;
}

.flash-product-list {
	display: inline-flex;
	gap: 20rpx;
	padding-right: 24rpx;
}

.flash-product-card {
	width: 260rpx;
	background: linear-gradient(180deg, #fff8f5 0%, #ffffff 100%);
	border-radius: 20rpx;
	overflow: hidden;
	border: 2rpx solid #f5ece8;
	
	.flash-img-wrap {
		position: relative;
		width: 100%;
		height: 220rpx;
		
		.flash-img {
			width: 100%;
			height: 100%;
		}
		
		.discount-tag {
			position: absolute;
			top: 12rpx;
			left: 12rpx;
			background: var(--primary-color);
			color: white;
			font-size: 22rpx;
			font-weight: bold;
			padding: 6rpx 14rpx;
			border-radius: 20rpx;
		}
	}
	
	.flash-info {
		padding: 16rpx;
		
		.flash-name {
			font-size: 26rpx;
			color: var(--text-primary);
			font-weight: 500;
			display: block;
			line-height: 1.3;
			margin-bottom: 10rpx;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		
		.flash-price-row {
			display: flex;
			align-items: baseline;
			gap: 10rpx;
			margin-bottom: 10rpx;
			
			.flash-price {
				font-size: 32rpx;
				color: var(--primary-color);
				font-weight: bold;
			}
			
			.flash-old-price {
				font-size: 22rpx;
				color: var(--text-light);
				text-decoration: line-through;
			}
		}
		
		.progress-bar {
			display: flex;
			align-items: center;
			gap: 8rpx;
			background: #ffeeee;
			border-radius: 20rpx;
			padding: 6rpx 10rpx;
			
			.progress-inner {
				flex: 1;
				height: 12rpx;
				background: linear-gradient(90deg, #f29c9f, #f8b8a0);
				border-radius: 10rpx;
				transition: width 0.3s;
			}
			
			.sold-text {
				font-size: 20rpx;
				color: var(--primary-color);
				font-weight: 500;
				flex-shrink: 0;
			}
		}
	}
	
	.buy-btn {
		background: linear-gradient(135deg, #f29c9f 0%, #f8b8a0 100%);
		color: white;
		text-align: center;
		padding: 14rpx 0;
		font-size: 28rpx;
		font-weight: bold;
		margin: 0 16rpx 16rpx;
		border-radius: 30rpx;
		
		&:active {
			transform: scale(0.95);
			opacity: 0.9;
		}
	}
}

/* ===== 热门推荐 ===== */
.hot-products {
	white-space: nowrap;
}

.hot-product-list {
	display: inline-flex;
	gap: 20rpx;
	padding-right: 24rpx;
}

.hot-product-card {
	width: 260rpx;
	background: var(--card-bg);
	border-radius: 20rpx;
	overflow: hidden;
	box-shadow: var(--shadow-sm);
	
	&:active {
		transform: translateY(-4rpx);
		box-shadow: var(--shadow-md);
	}
	
	.hot-img {
		width: 100%;
		height: 260rpx;
		background: #f5f5f5;
	}
	
	.hot-info {
		padding: 16rpx;
		
		.hot-name {
			font-size: 27rpx;
			color: var(--text-primary);
			font-weight: 500;
			display: block;
			line-height: 1.3;
			margin-bottom: 10rpx;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		
		.hot-tags {
			display: flex;
			gap: 8rpx;
			margin-bottom: 10rpx;
			
			.hot-tag {
				font-size: 20rpx;
				color: var(--primary-color);
				background: #fff5f0;
				padding: 4rpx 12rpx;
				border-radius: 16rpx;
			}
		}
		
		.hot-price {
			font-size: 32rpx;
			color: var(--primary-color);
			font-weight: bold;
		}
	}
}

/* ===== 新品上架（双列网格）===== */
.new-products-grid {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 20rpx;
}

.new-product-card {
	background: var(--card-bg);
	border-radius: 20rpx;
	overflow: hidden;
	box-shadow: var(--shadow-sm);
	transition: all 0.3s ease;
	
	&:active {
		transform: translateY(-4rpx);
		box-shadow: var(--shadow-md);
	}
	
	.new-img-wrap {
		position: relative;
		width: 100%;
		height: 320rpx;
		background: #f8f9fa;
		
		.new-img {
			width: 100%;
			height: 100%;
		}
		
		.new-badge {
			position: absolute;
			top: 16rpx;
			left: 16rpx;
			background: linear-gradient(135deg, #89c4e8 0%, #a8d8f0 100%);
			color: white;
			font-size: 22rpx;
			font-weight: bold;
			padding: 6rpx 16rpx;
			border-radius: 20rpx;
		}
	}
	
	.new-info {
		padding: 20rpx 16rpx;
		
		.new-name {
			font-size: 28rpx;
			color: var(--text-primary);
			font-weight: 600;
			display: block;
			line-height: 1.4;
			margin-bottom: 8rpx;
			display: -webkit-box;
			-webkit-line-clamp: 2;
			-webkit-box-orient: vertical;
			overflow: hidden;
		}
		
		.new-desc {
			font-size: 24rpx;
			color: var(--text-secondary);
			line-height: 1.3;
			margin-bottom: 12rpx;
			display: block;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		
		.new-bottom {
			display: flex;
			justify-content: space-between;
			align-items: center;
			
			.new-price {
				font-size: 34rpx;
				color: var(--primary-color);
				font-weight: bold;
			}
			
			.add-cart-btn {
				width: 56rpx;
				height: 56rpx;
				background: linear-gradient(135deg, #f29c9f 0%, #f8b8a0 100%);
				border-radius: 50%;
				display: flex;
				align-items: center;
				justify-content: center;
				box-shadow: 0 4rpx 12rpx rgba(242, 156, 159, 0.3);
				
				&:active {
					transform: scale(0.9);
				}
				
				.cart-icon {
					color: white;
					font-size: 36rpx;
					font-weight: bold;
					margin-top: -4rpx;
				}
			}
		}
	}
}

/* ===== 加载更多提示 ===== */
.load-more-tip {
	text-align: center;
	padding: 30rpx 0;
	
	.tip-text {
		font-size: 26rpx;
		color: var(--text-light);
	}
	
	&.no-more .tip-text {
		color: var(--text-light);
	}
}

/* ===== 品牌专区 ===== */
.brand-list {
	white-space: nowrap;
}

.brand-items {
	display: inline-flex;
	gap: 24rpx;
	padding-right: 24rpx;
}

.brand-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 12rpx;
	width: 140rpx;
	
	&:active {
		opacity: 0.7;
	}
	
	.brand-logo {
		width: 120rpx;
		height: 60rpx;
		background: #f8f9fa;
		border-radius: 12rpx;
		border: 2rpx solid #eee;
	}
	
	.brand-name {
		font-size: 24rpx;
		color: var(--text-primary);
		font-weight: 500;
	}
}

/* ===== 安全提示 ===== */
.safety-section {
	margin: 0 24rpx 24rpx;
	background: var(--card-bg);
	border-radius: var(--border-radius);
	padding: 28rpx 24rpx;
	box-shadow: var(--shadow-sm);
}

.safety-icons {
	display: flex;
	justify-content: space-around;
}

.safety-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 8rpx;
	
	.safety-icon {
		font-size: 36rpx;
	}
	
	.safety-text {
		font-size: 24rpx;
		color: var(--text-secondary);
	}
}

/* ===== 底部留白 ===== */
.bottom-space {
	height: 30rpx;
}

/* ===== 骨架屏 ===== */
.skeleton-screen {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: var(--bg-color);
	z-index: 1000;
	padding-top: calc(var(--statusBar-height, 44px) + 88px);
	
	.sk-banner {
		height: 340rpx;
		margin: 0 24rpx 20rpx;
		background: linear-gradient(90deg, #f5ece8 25%, #efe3df 50%, #f5ece8 75%);
		background-size: 200% 100%;
		animation: shimmer 1.5s infinite;
		border-radius: var(--border-radius);
	}
	
	.sk-entries {
		display: flex;
		justify-content: space-around;
		margin: 0 24rpx 20rpx;
		padding: 28rpx 16rpx;
		background: var(--card-bg);
		border-radius: var(--border-radius);
		
		.sk-entry {
			width: 96rpx;
			height: 96rpx;
			border-radius: 24rpx;
			background: linear-gradient(90deg, #f5ece8 25%, #efe3df 50%, #f5ece8 75%);
			background-size: 200% 100%;
			animation: shimmer 1.5s infinite;
		}
	}
	
	.sk-section {
		margin: 0 24rpx 20rpx;
		padding: 28rpx 24rpx;
		background: var(--card-bg);
		border-radius: var(--border-radius);
		
		.sk-header {
			width: 200rpx;
			height: 36rpx;
			background: linear-gradient(90deg, #f5ece8 25%, #efe3df 50%, #f5ece8 75%);
			background-size: 200% 100%;
			animation: shimmer 1.5s infinite;
			border-radius: 8rpx;
			margin-bottom: 24rpx;
		}
		
		.sk-products {
			display: flex;
			gap: 20rpx;
			
			.sk-product {
				flex: 1;
				height: 420rpx;
				background: linear-gradient(90deg, #f5ece8 25%, #efe3df 50%, #f5ece8 75%);
				background-size: 200% 100%;
				animation: shimmer 1.5s infinite;
				border-radius: 20rpx;
			}
		}
	}
}

@keyframes shimmer {
	0% { background-position: -200% 0; }
	100% { background-position: 200% 0; }
}
</style>

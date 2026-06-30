<template>
	<view class="search-page">
		<!-- 搜索头部（针对微信小程序优化） -->
		<view class="search-header" :class="{ 'mp-fixed': isMPWeixin }">
			<view class="search-input-wrapper" @tap="handleInputWrapperTap">
				<view class="search-icon-box">
					<text class="icon-search">🔍</text>
				</view>
				<!-- #ifdef MP-WEIXIN -->
				<input
					class="search-input mp-input"
					type="text"
					v-model="searchKeyword"
					:placeholder="placeholderText"
					:placeholder-style="placeholderStyle"
					:cursor-spacing="cursorSpacing"
					confirm-type="search"
					:focus="autoFocus"
					:adjust-position="true"
					hold-keyboard="{{false}}"
					:selection-start="-1"
					:selection-end="-1"
					:auto-blur="false"
					@input="handleInput"
					@confirm="handleSearch"
					@focus="handleInputFocus"
					@blur="handleInputBlur"
					@keyboardheightchange="handleKeyboardChange"
				/>
				<!-- #endif -->

				<!-- #ifndef MP-WEIXIN -->
				<input
					class="search-input"
					type="text"
					v-model="searchKeyword"
					:placeholder="placeholderText"
					confirm-type="search"
					:focus="autoFocus"
					:adjust-position="true"
					:cursor-spacing="20"
					hold-keyboard="false"
					@input="handleInput"
					@confirm="handleSearch"
				/>
				<!-- #endif -->

				<view class="clear-btn" v-if="searchKeyword" @click.stop="clearSearch">
					<text class="icon-clear">✕</text>
				</view>
			</view>
			<text class="cancel-btn" @click="goBack">取消</text>
		</view>

		<!-- 键盘占位区域（微信小程序专用） -->
		<view class="keyboard-placeholder" v-if="isMPWeixin && keyboardHeight > 0" :style="{ height: keyboardHeight + 'px' }"></view>

		<!-- 搜索内容区域 -->
		<scroll-view
			class="search-content"
			scroll-y
			:show-scrollbar="false"
			:style="{ height: contentHeight }"
			:scroll-top="scrollTop"
			@scroll="handleScroll"
		>
			<!-- 自动补全建议（输入时显示） -->
			<view class="autocomplete-section" v-if="showAutocomplete && suggestions.length > 0">
				<view class="section-title">
					<text class="title-text">搜索建议</text>
				</view>
				<view class="suggestion-list">
					<view
						class="suggestion-item"
						v-for="(item, index) in suggestions"
						:key="index"
						@click="selectSuggestion(item)"
					>
						<text class="suggestion-icon">🔍</text>
						<text class="suggestion-text">{{ item }}</text>
					</view>
				</view>
			</view>

			<!-- 搜索历史（未输入或为空时显示） -->
			<view class="history-section" v-if="!searchKeyword && searchHistory.length > 0">
				<view class="section-header">
					<text class="section-title">搜索历史</text>
					<text class="clear-history" @click="clearHistory">清空</text>
				</view>
				<view class="history-tags">
					<view
						class="history-tag"
						v-for="(keyword, index) in searchHistory"
						:key="index"
						@click="searchByHistory(keyword)"
					>
						<text class="tag-text">{{ keyword }}</text>
					</view>
				</view>
			</view>

			<!-- 热门搜索（未输入时显示） -->
			<view class="hot-section" v-if="!searchKeyword">
				<view class="section-header">
					<text class="section-title">🔥 热门搜索</text>
				</view>
				<view class="hot-keywords">
					<view
						class="hot-item"
						v-for="(item, index) in hotKeywords"
						:key="index"
						@click="searchByHot(item.keyword)"
					>
						<text class="hot-rank" :class="{ 'top-three': index < 3 }">{{ index + 1 }}</text>
						<text class="hot-keyword">{{ item.keyword }}</text>
						<text class="hot-tag" v-if="item.isHot">HOT</text>
					</view>
				</view>
			</view>

			<!-- 搜索结果列表 -->
			<view class="search-results" v-if="hasSearched && searchResults.length > 0">
				<!-- 结果统计和排序栏（固定在顶部） -->
				<view class="results-header">
					<view class="results-info">
						<text class="results-count">找到 <text class="count-num">{{ total }}</text> 个相关商品</text>
					</view>
					<scroll-view scroll-x class="sort-scroll" :show-scrollbar="false">
						<view class="sort-options">
							<view
								class="sort-item"
								:class="{ active: sortBy === 'default' }"
								@click="changeSort('default')"
							>
								<text class="sort-text">综合</text>
							</view>
							<view class="sort-divider"></view>
							<view
								class="sort-item"
								:class="{ active: sortBy === 'sales' }"
								@click="changeSort('sales')"
							>
								<text class="sort-text">销量</text>
							</view>
							<view class="sort-divider"></view>
							<view
								class="sort-item"
								:class="{ active: sortBy === 'price_asc' }"
								@click="changeSort('price_asc')"
							>
								<text class="sort-text">价格</text>
								<text class="sort-arrow up" :class="{ active: sortBy === 'price_asc' }">↑</text>
							</view>
							<view class="sort-divider"></view>
							<view
								class="sort-item"
								:class="{ active: sortBy === 'price_desc' }"
								@click="changeSort('price_desc')"
							>
								<text class="sort-text">价格</text>
								<text class="sort-arrow down" :class="{ active: sortBy === 'price_desc' }">↓</text>
							</view>
						</view>
					</scroll-view>
				</view>

				<!-- 商品列表 -->
				<view class="product-list">
					<view
						class="product-card"
						v-for="(product, index) in searchResults"
						:key="product.id"
						@click="goProductDetail(product)"
					>
						<!-- 商品图片容器 -->
						<view class="product-image-wrapper">
							<image 
								class="product-image" 
								:src="getProductImage(product)" 
								mode="aspectFill"
								lazy-load
							></image>
							<!-- 商品标签角标 -->
							<view class="product-badge" v-if="product.tags && product.tags.length > 0">
								<text class="badge-text">{{ product.tags[0] }}</text>
							</view>
						</view>

						<!-- 商品信息 -->
						<view class="product-info">
							<!-- 商品名称 -->
							<text class="product-name" :lines="2">{{ product.name }}</text>

							<!-- 商品描述（可选） -->
							<text class="product-desc" v-if="product.description" :lines="1">
								{{ product.description.substring(0, 40) }}
							</text>

							<!-- 标签列表 -->
							<view class="product-tags" v-if="product.tags && product.tags.length > 1">
								<text class="product-tag" v-for="(tag, idx) in product.tags.slice(1, 3)" :key="idx">
									{{ tag }}
								</text>
							</view>

							<!-- 底部价格和销量 -->
							<view class="product-bottom">
								<view class="price-wrapper">
									<text class="price-symbol">¥</text>
									<text class="price-integer">{{ formatPriceInteger(product.price) }}</text>
									<text class="price-decimal" v-if="formatPriceDecimal(product.price)">
										.{{ formatPriceDecimal(product.price) }}
									</text>
								</view>
								<view class="sales-wrapper" v-if="product.sales">
									<text class="sales-icon">▪</text>
									<text class="sales-text">{{ formatSales(product.sales) }}人付款</text>
								</view>
							</view>
						</view>
					</view>
				</view>

				<!-- 加载状态 -->
				<view class="load-more" v-if="hasMore && !loading" @click="loadMore">
					<view class="load-more-content">
						<text class="load-more-line"></text>
						<text class="load-more-text">点击加载更多</text>
						<text class="load-more-line"></text>
					</view>
				</view>

				<!-- 加载中动画 -->
				<view class="loading-tip" v-if="loading">
					<view class="loading-dots">
						<view class="dot"></view>
						<view class="dot"></view>
						<view class="dot"></view>
					</view>
					<text class="loading-text">正在加载...</text>
				</view>

				<!-- 底部提示 -->
				<view class="no-more" v-if="!hasMore && searchResults.length > 0">
					<view class="no-more-content">
						<text class="no-more-line"></text>
						<text class="no-more-text">我是有底线的</text>
						<text class="no-more-line"></text>
					</view>
				</view>
			</view>

			<!-- 空状态 -->
			<view class="empty-state" v-if="hasSearched && searchResults.length === 0 && !loading">
				<text class="empty-icon">😢</text>
				<text class="empty-text">未找到相关商品</text>
				<text class="empty-hint">换个关键词试试吧</text>
			</view>
		</scroll-view>
	</view>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { onLoad, onReady } from '@dcloudio/uni-app'
import { searchProductsApi } from '@/api/index.js'
import { getImageUrl } from '@/utils/imageUrl.js'

// 平台检测
const isMPWeixin = ref(false)
// #ifdef MP-WEIXIN
isMPWeixin.value = true
// #endif

// 图片URL处理辅助函数
const getProductImage = (product) => {
  if (!product) return '/static/placeholder.png'
  if (product.image) return getImageUrl(product.image)
  if (product.imgUrl) return getImageUrl(product.imgUrl)
  if (product.images && product.images.length > 0) {
    const firstImg = product.images[0]
    return getImageUrl(typeof firstImg === 'string' ? firstImg : firstImg.url)
  }
  return '/static/placeholder.png'
}

// 搜索关键词
const searchKeyword = ref('')
const placeholderText = ref('搜索商品、品牌')
const hasSearched = ref(false)

// 微信小程序专用：placeholder样式
const placeholderStyle = 'color: #999; font-size: 28rpx;'
// 微信小程序专用：光标间距（动态计算）
const cursorSpacing = ref(20)

// 自动聚焦（仅首次进入页面时）
const autoFocus = ref(true)

// 键盘高度（微信小程序专用）
const keyboardHeight = ref(0)

// 动态内容区域高度
const contentHeight = ref('100vh')

// 滚动位置
const scrollTop = ref(0)

// 自动补全
const showAutocomplete = ref(false)
const suggestions = ref([])
let debounceTimer = null

// 搜索历史
const searchHistory = ref([])
const MAX_HISTORY = 10

// 热门搜索
const hotKeywords = ref([
	{ keyword: '婴儿奶粉', isHot: true },
	{ keyword: '纸尿裤', isHot: true },
	{ keyword: '婴儿车', isHot: false },
	{ keyword: '奶瓶', isHot: true },
	{ keyword: '童装', isHot: false },
	{ keyword: '玩具', isHot: false },
	{ keyword: '辅食', isHot: true },
	{ keyword: '安全座椅', isHot: false },
	{ keyword: '湿巾', isHot: true },
	{ keyword: '睡袋', isHot: false }
])

// 搜索结果
const searchResults = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = 10
const loading = ref(false)
const hasMore = ref(true)
const sortBy = ref('default')

// 页面加载
onLoad((options) => {
	console.log('[Search] 页面加载，当前平台:', isMPWeixin.value ? '微信小程序' : '其他平台')

	// 计算内容区域高度
	const systemInfo = uni.getSystemInfoSync()
	const headerHeight = isMPWeixin.value ? 60 : 60  // 微信小程序可能需要调整
	contentHeight.value = (systemInfo.windowHeight - headerHeight) + 'px'

	// 微信小程序：设置光标间距
	if (isMPWeixin.value) {
		cursorSpacing.value = Math.max(20, systemInfo.statusBarHeight + 44)
	}

	if (options.keyword) {
		// 安全解码URL参数（防止中文被编码）
		const decodedKeyword = safeDecodeURIComponent(options.keyword)
		searchKeyword.value = decodedKeyword
		autoFocus.value = false  // 有关键词时不自动聚焦，直接搜索
		handleSearch()
	}
	loadSearchHistory()

	// 首次加载后关闭自动聚焦（避免每次操作都聚焦）
	setTimeout(() => {
		autoFocus.value = false
	}, 500)
})

// 页面准备就绪（微信小程序专用）
onReady(() => {
	console.log('[Search] 页面准备就绪')
	if (isMPWeixin.value) {
		// 微信小程序：确保input可以正常工作
		setTimeout(() => {
			autoFocus.value = true
			// 短暂聚焦后释放，让用户自己控制
			setTimeout(() => {
				autoFocus.value = false
			}, 800)
		}, 300)
	}
})

// 监听搜索关键词变化
watch(searchKeyword, (newVal) => {
	if (newVal.trim()) {
		showAutocomplete.value = true
		debounceGetSuggestions(newVal)
	} else {
		showAutocomplete.value = false
		suggestions.value = []
		hasSearched.value = false
	}
})

// 输入处理
const handleInput = (e) => {
	searchKeyword.value = e.detail.value
}

// 获取自动补全建议（防抖）
const debounceGetSuggestions = (keyword) => {
	if (debounceTimer) clearTimeout(debounceTimer)
	debounceTimer = setTimeout(() => {
		getSuggestions(keyword)
	}, 300)
}

// 获取建议
const getSuggestions = async (keyword) => {
	try {
		const res = await searchProductsApi({ keyword: keyword, size: 5 })
		if (res.code === 200 && res.data && res.data.list) {
			suggestions.value = res.data.list.slice(0, 5).map(p => p.name)
		}
	} catch (error) {
		console.error('[Search] 获取搜索建议失败:', error)
		// 使用本地模拟数据作为降级方案
		suggestions.value = generateMockSuggestions(keyword)
	}
}

// 生成模拟建议（降级方案）
const generateMockSuggestions = (keyword) => {
	const mockProducts = [
		'婴儿奶粉一段',
		'婴儿奶粉二段',
		'纸尿裤L号',
		'纸尿裤XL号',
		'婴儿推车轻便'
	]
	return mockProducts.filter(item => item.includes(keyword))
}

// 选择建议
const selectSuggestion = (item) => {
	searchKeyword.value = item
	showAutocomplete.value = false
	handleSearch()
}

// 执行搜索
const handleSearch = async () => {
	const keyword = searchKeyword.value.trim()
	if (!keyword) {
		uni.showToast({ title: '请输入搜索关键词', icon: 'none' })
		return
	}

	console.log('[Search] 开始搜索:', keyword)

	// 保存到搜索历史
	saveSearchHistory(keyword)

	// 重置状态
	hasSearched.value = true
	showAutocomplete.value = false
	currentPage.value = 1
	hasMore.value = true
	searchResults.value = []
	loading.value = true

	try {
		const params = {
			keyword: keyword,
			page: currentPage.value,
			size: pageSize,
			sortBy: sortBy.value
		}

		console.log('[Search] 请求参数:', params)

		const res = await searchProductsApi(params)
		console.log('[Search] 响应结果:', res)

		if (res.code === 200 && res.data) {
			const data = res.data
			searchResults.value = data.list || []
			total.value = data.total || data.list?.length || 0
			hasMore.value = data.list?.length >= pageSize

			console.log('[Search] 搜索成功，找到', total.value, '个商品')

			if (searchResults.value.length === 0) {
				console.log('[Search] 未找到匹配商品')
			}
		} else {
			console.warn('[Search] 搜索返回异常:', res)
			// 使用模拟数据作为演示
			useMockData(keyword)
		}
	} catch (error) {
		console.error('[Search] 搜索失败:', error)
		// 使用模拟数据作为降级方案
		useMockData(keyword)
	} finally {
		loading.value = false
		// 隐藏键盘
		uni.hideKeyboard()
	}
}

// 使用模拟数据（降级方案）
const useMockData = (keyword) => {
	console.log('[Search] 使用模拟数据')
	const mockResults = [
		{
			id: 1,
			name: `${keyword}相关商品1`,
			price: 99.00,
			image: 'https://picsum.photos/id/1/300/300',
			description: `这是关于${keyword}的商品描述`,
			sales: 1234,
			tags: ['热销']
		},
		{
			id: 2,
			name: `${keyword}相关商品2`,
			price: 159.00,
			image: 'https://picsum.photos/id/13/300/300',
			description: `高品质${keyword}商品`,
			sales: 856,
			tags: ['新品']
		},
		{
			id: 3,
			name: `${keyword}精选款`,
			price: 199.00,
			image: 'https://picsum.photos/id/26/300/300',
			description: `热销${keyword}`,
			sales: 2341,
			tags: ['热销', '推荐']
		}
	]

	searchResults.value = mockResults
	total.value = mockResults.length
	hasMore.value = false
}

// 加载更多
const loadMore = async () => {
	if (loading.value || !hasMore.value) return

	loading.value = true
	currentPage.value++

	try {
		const params = {
			keyword: searchKeyword.value.trim(),
			page: currentPage.value,
			size: pageSize,
			sortBy: sortBy.value
		}

		const res = await searchProductsApi(params)
		if (res.code === 200 && res.data) {
			const moreResults = res.data.list || []
			searchResults.value.push(...moreResults)
			hasMore.value = moreResults.length >= pageSize
		}
	} catch (error) {
		console.error('[Search] 加载更多失败:', error)
		currentPage.value--
	} finally {
		loading.value = false
	}
}

// 排序切换
const changeSort = (sort) => {
	sortBy.value = sort
	if (hasSearched.value) {
		handleSearch()
	}
}

// 清除搜索
const clearSearch = () => {
	searchKeyword.value = ''
	showAutocomplete.value = false
	suggestions.value = []
	hasSearched.value = false
	searchResults.value = []

	// 微信小程序：清除后重新聚焦
	if (isMPWeixin.value) {
		setTimeout(() => {
			autoFocus.value = true
		}, 100)
	}
}

// ===== 微信小程序专用事件处理 =====

// 点击输入框包装器（微信小程序：确保点击能触发input聚焦）
const handleInputWrapperTap = (e) => {
	console.log('[Search MP] 输入框区域被点击')
	if (isMPWeixin.value) {
		// 延迟触发聚焦，避免事件冲突
		setTimeout(() => {
			autoFocus.value = true
		}, 50)
	}
}

// input获得焦点（微信小程序）
const handleInputFocus = (e) => {
	console.log('[Search MP] input获得焦点', e)
	if (isMPWeixin.value) {
		// 可以在这里添加焦点相关的逻辑
	}
}

// input失去焦点（微信小程序）
const handleInputBlur = (e) => {
	console.log('[Search MP] input失去焦点', e)
	if (isMPWeixin.value) {
		// 失焦后重置autoFocus，避免下次无法聚焦
		setTimeout(() => {
			autoFocus.value = false
		}, 100)
	}
}

// 键盘高度变化（微信小程序专用）
const handleKeyboardChange = (e) => {
	console.log('[Search MP] 键盘高度变化:', e.detail.height)
	if (isMPWeixin.value && e.detail) {
		keyboardHeight.value = e.detail.height || 0

		// 调整内容区域高度以适应键盘
		if (keyboardHeight.value > 0) {
			const systemInfo = uni.getSystemInfoSync()
			contentHeight.value = (systemInfo.windowHeight - 60 - keyboardHeight.value) + 'px'
		} else {
			const systemInfo = uni.getSystemInfoSync()
			contentHeight.value = (systemInfo.windowHeight - 60) + 'px'
		}
	}
}

// 滚动处理（用于在输入时调整视图）
const handleScroll = (e) => {
	scrollTop.value = e.detail.scrollTop
}

// 返回上一页
const goBack = () => {
	// 微信小程序：先收起键盘再返回
	if (isMPWeixin.value && keyboardHeight.value > 0) {
		uni.hideKeyboard()
		setTimeout(() => {
			uni.navigateBack()
		}, 150)
	} else {
		uni.navigateBack()
	}
}

// 通过历史记录搜索
const searchByHistory = (keyword) => {
	searchKeyword.value = keyword
	handleSearch()
}

// 通过热门关键词搜索
const searchByHot = (keyword) => {
	searchKeyword.value = keyword
	handleSearch()
}

// 跳转商品详情
const goProductDetail = (product) => {
	uni.navigateTo({
		url: `/pages/product/detail?id=${product.id}`
	})
}

// 格式化销量
const formatSales = (sales) => {
	if (sales >= 10000) {
		return (sales / 10000).toFixed(1) + '万'
	}
	return sales + ''
}

// 格式化价格（整数部分）
const formatPriceInteger = (price) => {
	if (!price && price !== 0) return '0'
	const priceStr = price.toString()
	const parts = priceStr.split('.')
	return parts[0] || '0'
}

// 格式化价格（小数部分）
const formatPriceDecimal = (price) => {
	if (!price && price !== 0) return ''
	const priceStr = price.toString()
	const parts = priceStr.split('.')
	// 最多保留2位小数
	const decimal = parts[1] ? parts[1].substring(0, 2) : ''
	return decimal || ''
}

// ===== URL编解码安全处理工具函数 =====

/**
 * 安全的URL解码函数
 * 处理URL编码的中文字符，防止显示乱码
 */
const safeDecodeURIComponent = (str) => {
	if (!str) return ''

	try {
		// 检测是否是URL编码格式（包含%XX）
		const isEncoded = /%[0-9A-Fa-f]{2}/.test(str)

		if (isEncoded) {
			// 尝试解码
			const decoded = decodeURIComponent(str)
			console.log('[Search] URL解码成功:', str, '->', decoded)
			return decoded
		}

		// 如果不是编码格式，直接返回
		return str
	} catch (error) {
		console.warn('[Search] URL解码失败，返回原始值:', error)
		return str
	}
}

/**
 * 安全的URL编码函数（用于保存或传递参数）
 */
const safeEncodeURIComponent = (str) => {
	if (!str) return ''

	try {
		return encodeURIComponent(str)
	} catch (error) {
		console.warn('[Search] URL编码失败:', error)
		return str
	}
}

// ===== 搜索历史管理 =====

// 加载搜索历史
const loadSearchHistory = () => {
	try {
		const history = uni.getStorageSync('search_history') || []

		// 对每条历史记录进行安全解码（修复已存储的编码数据）
		const decodedHistory = history.map(item => safeDecodeURIComponent(item))

		searchHistory.value = decodedHistory.slice(0, MAX_HISTORY)
		console.log('[Search] 加载搜索历史:', searchHistory.value.length, '条', searchHistory.value)
	} catch (error) {
		console.error('[Search] 加载搜索历史失败:', error)
		searchHistory.value = []
	}
}

// 保存搜索历史
const saveSearchHistory = (keyword) => {
	try {
		// 确保关键词是解码后的状态
		const decodedKeyword = safeDecodeURIComponent(keyword)

		let history = uni.getStorageSync('search_history') || []

		// 移除已存在的相同关键词（同时比较编码和解码格式）
		history = history.filter(item => {
			const decodedItem = safeDecodeURIComponent(item)
			return decodedItem !== decodedKeyword
		})

		// 添加到最前面（保存解码后的文本）
		history.unshift(decodedKeyword)

		// 限制数量
		if (history.length > MAX_HISTORY) {
			history = history.slice(0, MAX_HISTORY)
		}

		// 保存到本地存储
		uni.setStorageSync('search_history', history)
		searchHistory.value = history

		console.log('[Search] 保存搜索历史成功:', decodedKeyword)
	} catch (error) {
		console.error('[Search] 保存搜索历史失败:', error)
	}
}

// 清空搜索历史
const clearHistory = () => {
	uni.showModal({
		title: '提示',
		content: '确定要清空搜索历史吗？',
		success: (res) => {
			if (res.confirm) {
				uni.removeStorageSync('search_history')
				searchHistory.value = []
				uni.showToast({ title: '已清空', icon: 'success' })
			}
		}
	})
}
</script>

<style lang="scss" scoped>
/* ===== 微信小程序设计规范变量 ===== */
:root {
	/* 微信标准色彩 */
	--wx-primary: #07C160;
	--wx-primary-light: #E8F8EE;
	--wx-warning: #FA9D3B;
	--wx-error: #FA5151;

	/* 背景色系 */
	--bg-primary: #F7F7F7;
	--bg-secondary: #FFFFFF;
	--bg-tertiary: #F5F5F5;

	/* 文字色系 */
	--text-primary: #1A1A1A;
	--text-secondary: #576B95;
	--text-placeholder: #B2B2B2;
	--text-disabled: #CCCCCC;

	/* 边框与分割线 */
	--border-color: #EDEDED;
	--divider-color: #F0F0F0;

	/* 圆角规范 */
	--radius-sm: 8rpx;
	--radius-md: 12rpx;
	--radius-lg: 16rpx;
	--radius-xl: 24rpx;
	--radius-full: 50%;

	/* 阴影规范 */
	--shadow-sm: 0 1rpx 4rpx rgba(0, 0, 0, 0.04);
	--shadow-md: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);
	--shadow-lg: 0 4rpx 16rpx rgba(0, 0, 0, 0.08);

	/* 间距规范 (基于8rpx) */
	--spacing-xs: 8rpx;
	--spacing-sm: 16rpx;
	--spacing-md: 24rpx;
	--spacing-lg: 32rpx;
	--spacing-xl: 48rpx;
}

.search-page {
	min-height: 100vh;
	background-color: var(--bg-primary);
	display: flex;
	flex-direction: column;
	position: relative;
	font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'PingFang SC',
		'Microsoft YaHei', 'Source Han Sans SC', 'Noto Sans CJK SC', 'WenQuanYi Micro Hei', sans-serif;
}

/* ===== 搜索头部（符合微信视觉规范） ===== */
.search-header {
	display: flex;
	align-items: center;
	padding: var(--spacing-sm) var(--spacing-md);
	background-color: var(--bg-secondary);
	gap: var(--spacing-sm);
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	z-index: 1000;
	box-shadow: var(--shadow-sm);

	/* iOS安全区域适配 */
	padding-top: calc(var(--spacing-sm) + env(safe-area-inset-top));
}

/* 微信小程序：fixed定位的额外处理 */
.mp-fixed {
	-webkit-transform: translateZ(0);
	transform: translateZ(0);
	-webkit-backface-visibility: hidden;
	backface-visibility: hidden;
}

.search-input-wrapper {
	flex: 1;
	display: flex;
	align-items: center;
	background-color: var(--bg-tertiary);
	border-radius: var(--radius-lg);
	padding: 18rpx 24rpx;
	gap: var(--spacing-xs);

	/* 触摸目标最小尺寸 */
	min-height: 72rpx;

	position: relative;
	z-index: 10;

	/* 移除点击高亮 */
	tap-highlight-color: transparent;
	-webkit-tap-highlight-color: transparent;

	/* 过渡动画 */
	transition: background-color 200ms ease, box-shadow 200ms ease;

	&:active {
		background-color: #EEEEEE;
	}
}

.search-icon-box {
	.icon-search {
		font-size: 32rpx;
		color: var(--text-placeholder);
		flex-shrink: 0;
		line-height: 1;
	}
}

.search-input {
	flex: 1;
	font-size: 30rpx;
	color: var(--text-primary);
	height: 40rpx;
	line-height: 40rpx;
	background: transparent;
	border: none;
	outline: none;
	width: 100%;
	font-family: inherit;
	letter-spacing: 0.5rpx;
}

/* 微信小程序：input专用样式优化 */
/* #ifdef MP-WEIXIN */
.mp-input {
	line-height: 1.4;
	display: flex;
	align-items: center;
	-webkit-transform: translateZ(0);
	transform: translateZ(0);
	pointer-events: auto;
}
/* #endif */

.clear-btn {
	padding: var(--spacing-xs);
	display: flex;
	align-items: center;
	justify-content: center;

	.icon-clear {
		font-size: 26rpx;
		color: var(--text-disabled);
		background-color: #DDDDDD;
		border-radius: var(--radius-full);
		width: 36rpx;
		height: 36rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		line-height: 1;
		transition: background-color 150ms ease;

		&:active {
			background-color: #CCCCCC;
		}
	}
}

.cancel-btn {
	font-size: 30rpx;
	color: var(--text-secondary);
	padding: var(--spacing-xs) var(--spacing-sm);
	line-height: 1.4;

	&:active {
		opacity: 0.6;
	}
}

/* ===== 搜索内容区域 ===== */
.search-content {
	flex: 1;
	padding: calc(112rpx + env(safe-area-inset-top)) var(--spacing-md) var(--spacing-md);
	background-color: var(--bg-primary);
}

/* ===== 键盘占位区域（微信小程序专用） ===== */
/* #ifdef MP-WEIXIN */
.keyboard-placeholder {
	background-color: transparent;
	transition: height 0.25s ease-out;
}
/* #endif */

/* ===== 通用区块样式（微信卡片风格） ===== */
.section-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: var(--spacing-sm);
	padding: 0 var(--spacing-xs);
}

.section-title {
	font-size: 30rpx;
	font-weight: 600;
	color: var(--text-primary);
	line-height: 1.4;
}

.clear-history {
	font-size: 26rpx;
	color: var(--text-secondary);
	line-height: 1.4;

	&:active {
		color: var(--wx-error);
	}
}

/* ===== 自动补全建议 ===== */
.autocomplete-section {
	background-color: var(--bg-secondary);
	border-radius: var(--radius-lg);
	padding: var(--spacing-md);
	margin-bottom: var(--spacing-sm);
	box-shadow: var(--shadow-sm);

	.suggestion-list {
		.suggestion-item {
			display: flex;
			align-items: center;
			padding: var(--spacing-sm) 0;
			border-bottom: 1rpx solid var(--divider-color);
			gap: var(--spacing-sm);

			&:last-child {
				border-bottom: none;
			}

			&:active {
				background-color: var(--bg-primary);
				margin: 0 calc(-1 * var(--spacing-md));
				padding-left: var(--spacing-md);
				padding-right: var(--spacing-md);
				border-radius: var(--radius-sm);
			}

			.suggestion-icon {
				font-size: 28rpx;
				color: var(--text-placeholder);
				flex-shrink: 0;
			}

			.suggestion-text {
				font-size: 28rpx;
				color: var(--text-primary);
				flex: 1;
				line-height: 1.4;
			}
		}
	}
}

/* ===== 搜索历史（微信标签风格） ===== */
.history-section {
	background-color: var(--bg-secondary);
	border-radius: var(--radius-lg);
	padding: var(--spacing-md);
	margin-bottom: var(--spacing-sm);
	box-shadow: var(--shadow-sm);

	.history-tags {
		display: flex;
		flex-wrap: wrap;
		gap: var(--spacing-sm);

		.history-tag {
			background-color: var(--bg-tertiary);
			padding: 14rpx var(--spacing-md);
			border-radius: var(--radius-xl);
			transition: background-color 150ms ease;

			&:active {
				background-color: #EEEEEE;
				transform: scale(0.97);
			}

			.tag-text {
				font-size: 26rpx;
				color: var(--text-primary);
				line-height: 1.4;
			}
		}
	}
}

/* ===== 热门搜索（微信列表风格） ===== */
.hot-section {
	background-color: var(--bg-secondary);
	border-radius: var(--radius-lg);
	padding: var(--spacing-md);
	margin-bottom: var(--spacing-sm);
	box-shadow: var(--shadow-sm);

	.hot-keywords {
		.hot-item {
			display: flex;
			align-items: center;
			padding: var(--spacing-sm) 0;
			border-bottom: 1rpx solid var(--divider-color);
			gap: var(--spacing-sm);
			min-height: 88rpx; /* 触摸目标最小高度 */

			&:last-child {
				border-bottom: none;
			}

			&:active {
				background-color: var(--bg-primary);
				margin: 0 calc(-1 * var(--spacing-md));
				padding-left: var(--spacing-md);
				padding-right: var(--spacing-md);
				border-radius: var(--radius-sm);
			}

			.hot-rank {
				font-size: 28rpx;
				font-weight: 600;
				color: var(--text-disabled);
				width: 44rpx;
				text-align: center;
				flex-shrink: 0;
				line-height: 1.2;

				&.top-three {
					color: var(--wx-error);
					font-weight: 700;
				}
			}

			.hot-keyword {
				flex: 1;
				font-size: 28rpx;
				color: var(--text-primary);
				line-height: 1.4;
			}

			.hot-tag {
				font-size: 20rpx;
				color: var(--wx-error);
				background-color: #FFF0F0;
				padding: 4rpx 12rpx;
				border-radius: var(--radius-sm);
				font-weight: 600;
				line-height: 1.2;
				flex-shrink: 0;
			}
		}
	}
}

/* ===== 搜索结果（现代化电商风格） ===== */
.search-results {
	background-color: var(--bg-primary);
	border-radius: 0;
	padding: 0;
	box-shadow: none;

	.results-header {
		background-color: var(--bg-secondary);
		padding: var(--spacing-md);
		margin-bottom: var(--spacing-sm);
		position: sticky;
		top: 0;
		z-index: 10;

		.results-info {
			margin-bottom: var(--spacing-sm);

			.results-count {
				font-size: 26rpx;
				color: var(--text-disabled);
				line-height: 1.4;

				.count-num {
					color: var(--wx-error);
					font-weight: 700;
					font-size: 30rpx;
					margin: 0 4rpx;
				}
			}
		}

		.sort-scroll {
			width: 100%;
			white-space: nowrap;
		}

		.sort-options {
			display: inline-flex;
			align-items: center;
			gap: 0;
			background-color: var(--bg-tertiary);
			border-radius: var(--radius-xl);
			padding: 6rpx;

			.sort-item {
				display: flex;
				align-items: center;
				gap: 4rpx;
				padding: 14rpx var(--spacing-md);
				border-radius: calc(var(--radius-xl) - 6rpx);
				transition: all 200ms ease;
				position: relative;

				.sort-text {
					font-size: 26rpx;
					color: var(--text-primary);
					font-weight: 500;
					line-height: 1.2;
				}

				.sort-arrow {
					font-size: 20rpx;
					color: var(--text-disabled);
					font-weight: 600;
					transition: color 200ms ease;

					&.active {
						color: var(--wx-error);
					}

					&.up {
						font-size: 18rpx;
					}

					&.down {
						font-size: 18rpx;
					}
				}

				&.active {
					background-color: var(--bg-secondary);
					box-shadow: var(--shadow-sm);

					.sort-text {
						color: var(--wx-error);
						font-weight: 600;
					}

					.sort-arrow {
						color: var(--wx-error);
					}
				}

				&:active {
					transform: scale(0.96);
				}
			}

			.sort-divider {
				width: 1rpx;
				height: 28rpx;
				background-color: var(--border-color);
				flex-shrink: 0;
			}
		}
	}

	.product-list {
		padding: 0 var(--spacing-sm);

		.product-card {
			display: flex;
			flex-direction: row;
			background-color: var(--bg-secondary);
			border-radius: var(--radius-lg);
			padding: var(--spacing-sm);
			margin-bottom: var(--spacing-sm);
			gap: var(--spacing-sm);
			min-height: 240rpx;
			position: relative;
			overflow: hidden;
			box-shadow: var(--shadow-sm);
			transition: transform 200ms ease, box-shadow 200ms ease;

			&:last-child {
				margin-bottom: 0;
			}

			&:active {
				transform: scale(0.98);
				box-shadow: var(--shadow-md);
			}

			.product-image-wrapper {
				position: relative;
				width: 220rpx;
				height: 220rpx;
				flex-shrink: 0;
				border-radius: var(--radius-md);
				overflow: hidden;
				background-color: var(--bg-tertiary);

				.product-image {
					width: 100%;
					height: 100%;
					border-radius: var(--radius-md);
				}

				.product-badge {
					position: absolute;
					top: 0;
					left: 0;
					background: linear-gradient(135deg, var(--wx-error) 0%, #FF8A80 100%);
					padding: 4rpx 12rpx;
					border-radius: 0 0 var(--radius-sm) 0;
					z-index: 2;

					.badge-text {
						font-size: 20rpx;
						color: #FFFFFF;
						font-weight: 600;
						line-height: 1.2;
					}
				}
			}

			.product-info {
				flex: 1;
				display: flex;
				flex-direction: column;
				justify-content: space-between;
				padding: 4rpx 0;
				overflow: hidden;

				.product-name {
					font-size: 28rpx;
					color: var(--text-primary);
					font-weight: 500;
					line-height: 1.5;
					display: -webkit-box;
					-webkit-line-clamp: 2;
					-webkit-box-orient: vertical;
					overflow: hidden;
					word-break: break-all;
				}

				.product-desc {
					font-size: 24rpx;
					color: var(--text-disabled);
					line-height: 1.4;
					margin-top: 8rpx;
					display: -webkit-box;
					-webkit-line-clamp: 1;
					-webkit-box-orient: vertical;
					overflow: hidden;
				}

				.product-tags {
					display: flex;
					gap: var(--spacing-xs);
					margin-top: auto;
					padding-top: 8rpx;

					.product-tag {
						font-size: 20rpx;
						color: var(--wx-primary);
						background-color: var(--wx-primary-light);
						padding: 4rpx 12rpx;
						border-radius: var(--radius-sm);
						font-weight: 600;
						line-height: 1.3;
					}
				}

				.product-bottom {
					display: flex;
					justify-content: space-between;
					align-items: flex-end;
					margin-top: var(--spacing-sm);
					padding-top: var(--spacing-xs);
					border-top: 1rpx solid var(--divider-color);

					.price-wrapper {
						display: flex;
						align-items: baseline;
						gap: 2rpx;

						.price-symbol {
							font-size: 26rpx;
							color: var(--wx-error);
							font-weight: 600;
							line-height: 1;
						}

						.price-integer {
							font-size: 40rpx;
							color: var(--wx-error);
							font-weight: 700;
							line-height: 1;
							font-family: 'DIN Alternate', 'Helvetica Neue', sans-serif;
						}

						.price-decimal {
							font-size: 28rpx;
							color: var(--wx-error);
							font-weight: 600;
							line-height: 1;
						}
					}

					.sales-wrapper {
						display: flex;
						align-items: center;
						gap: 6rpx;

						.sales-icon {
							font-size: 16rpx;
							color: var(--text-placeholder);
							line-height: 1;
						}

						.sales-text {
							font-size: 22rpx;
							color: var(--text-disabled);
							line-height: 1.2;
						}
					}
				}
			}
		}
	}
}

/* ===== 加载更多 / 空状态（现代化设计） ===== */
.load-more,
.loading-tip,
.no-more {
	text-align: center;
	padding: var(--spacing-lg) var(--spacing-md);

	.load-more-text,
	.loading-text,
	.no-more-text {
		font-size: 26rpx;
		color: var(--text-disabled);
		line-height: 1.4;
	}
}

.load-more {
	background-color: transparent;
	padding: var(--spacing-lg) var(--spacing-md);

	.load-more-content {
		display: flex;
		align-items: center;
		gap: var(--spacing-md);

		.load-more-line {
			flex: 1;
			height: 1rpx;
			background-color: var(--divider-color);
		}

		.load-more-text {
			color: var(--text-secondary);
			font-size: 26rpx;
			font-weight: 500;
			white-space: nowrap;
			padding: 12rpx var(--spacing-lg);
			border-radius: var(--radius-xl);
			background-color: var(--bg-secondary);
			box-shadow: var(--shadow-sm);
			transition: all 200ms ease;

			&:active {
				transform: scale(0.96);
				color: var(--wx-error);
				box-shadow: var(--shadow-md);
			}
		}
	}
}

.loading-tip {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: var(--spacing-sm);
	padding: calc(var(--spacing-xl) * 1.5) var(--spacing-md);

	.loading-dots {
		display: flex;
		align-items: center;
		gap: 12rpx;

		.dot {
			width: 16rpx;
			height: 16rpx;
			border-radius: var(--radius-full);
			background-color: var(--wx-primary);
			animation: dotPulse 1.4s ease-in-out infinite;

			&:nth-child(2) {
				animation-delay: 0.2s;
				background-color: var(--wx-warning);
			}

			&:nth-child(3) {
				animation-delay: 0.4s;
				background-color: var(--wx-error);
			}
		}
	}

	@keyframes dotPulse {
		0%, 80%, 100% {
			transform: scale(0.6);
			opacity: 0.5;
		}
		40% {
			transform: scale(1);
			opacity: 1;
		}
	}

	.loading-text {
		font-size: 24rpx;
		color: var(--text-disabled);
	}
}

.no-more {
	background-color: transparent;
	padding: calc(var(--spacing-xl) * 1.5) var(--spacing-md);

	.no-more-content {
		display: flex;
		align-items: center;
		gap: var(--spacing-md);

		.no-more-line {
			flex: 1;
			height: 1rpx;
			background: linear-gradient(90deg, transparent, var(--border-color), transparent);
		}

		.no-more-text {
			font-size: 24rpx;
			color: var(--text-placeholder);
			white-space: nowrap;
			position: relative;
			padding: 0 var(--spacing-xs);

			&::before,
			&::after {
				content: '';
				position: absolute;
				top: 50%;
				width: 8rpx;
				height: 1rpx;
				background-color: var(--text-placeholder);
			}

			&::before {
				left: -16rpx;
			}

			&::after {
				right: -16rpx;
			}
		}
	}
}

.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: calc(var(--spacing-xl) * 3) var(--spacing-md);
	background-color: var(--bg-secondary);
	border-radius: var(--radius-lg);
	box-shadow: var(--shadow-sm);
	margin: var(--spacing-md);

	.empty-icon {
		width: 200rpx;
		height: 200rpx;
		margin-bottom: var(--spacing-lg);
		background: linear-gradient(135deg, #F5F5F5 0%, #E8E8E8 100%);
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 80rpx;
		line-height: 1;
		position: relative;

		&::after {
			content: '';
			position: absolute;
			inset: -4rpx;
			border-radius: 50%;
			border: 2rpx dashed var(--border-color);
			animation: emptyRotate 20s linear infinite;
		}
	}

	@keyframes emptyRotate {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}

	.empty-text {
		font-size: 32rpx;
		color: var(--text-primary);
		font-weight: 600;
		margin-bottom: var(--spacing-xs);
		line-height: 1.4;
	}

	.empty-hint {
		font-size: 26rpx;
		color: var(--text-disabled);
		line-height: 1.4;
		max-width: 400rpx;
		text-align: center;
	}
}
</style>

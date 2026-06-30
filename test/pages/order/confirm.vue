<template>
	<view class="order-confirm-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">‹</view>
			<view class="nav-title">{{ isBuyNow ? uiCopy.buyNowTitle : uiCopy.title }}</view>
			<view class="nav-right"></view>
		</view>

		<!-- 收货地址 -->
		<view class="address-section" @click="selectAddress">
			<view class="address-icon">📍</view>
			<view class="address-content" v-if="selectedAddress">
				<view class="address-header">
					<text class="address-name">{{ selectedAddress.name }}</text>
					<text class="address-phone">{{ selectedAddress.phone }}</text>
				</view>
				<text class="address-detail">{{ selectedAddress.fullAddress }}</text>
			</view>
			<view class="address-content" v-else>
				<text class="address-empty">请添加收货地址</text>
			</view>
			<view class="address-arrow">›</view>
		</view>

		<!-- 商品列表 -->
		<view class="goods-section">
			<view class="shop-header">
				<text class="shop-name">商城自营</text>
			</view>
			<view class="goods-list">
				<view class="goods-item" v-for="(item, index) in orderGoods" :key="index">
					<image class="goods-image" :src="item.image" mode="aspectFill"></image>
					<view class="goods-info">
						<text class="goods-name">{{ item.name }}</text>
						<text class="goods-spec">规格：{{ item.spec }}</text>
						<view class="goods-price-row">
							<text class="goods-price">¥{{ item.price }}</text>
							<text class="goods-quantity">x{{ item.quantity }}</text>
						</view>
					</view>
				</view>
			</view>
		</view>

		<!-- 配送方式 -->
		<view class="delivery-section">
			<view class="section-title">配送方式</view>
			<view class="delivery-options">
				<view
					class="delivery-option"
					:class="{ selected: deliveryType === 'express' }"
					@click="selectDelivery('express')"
				>
					<text class="option-name">快递配送</text>
					<text class="option-price">¥{{ expressFee }}</text>
				</view>
				<view
					class="delivery-option"
					:class="{ selected: deliveryType === 'self' }"
					@click="selectDelivery('self')"
				>
					<text class="option-name">上门自提</text>
					<text class="option-price">免费</text>
				</view>
			</view>
		</view>

		<!-- 支付方式 -->
		<view class="payment-section">
			<view class="section-title">支付方式</view>
			<view class="payment-options">
				<view
					class="payment-option"
					:class="{ selected: paymentMethod === 'wechat' }"
					@click="selectPayment('wechat')"
				>
					<text class="option-icon">💳</text>
					<text class="option-name">微信支付</text>
					<view class="option-check" v-if="paymentMethod === 'wechat'">✓</view>
				</view>
				<view
					class="payment-option"
					:class="{ selected: paymentMethod === 'alipay' }"
					@click="selectPayment('alipay')"
				>
					<text class="option-icon">💰</text>
					<text class="option-name">支付宝</text>
					<view class="option-check" v-if="paymentMethod === 'alipay'">✓</view>
				</view>
				<view
					class="payment-option"
					:class="{ selected: paymentMethod === 'balance' }"
					@click="selectPayment('balance')"
				>
					<text class="option-icon">💳</text>
					<text class="option-name">余额支付</text>
					<view class="option-check" v-if="paymentMethod === 'balance'">✓</view>
				</view>
			</view>
		</view>

		<!-- 备注 -->
		<view class="remark-section">
			<view class="section-title">订单备注</view>
			<input
				class="remark-input"
				v-model="remark"
				placeholder="选填，可备注特殊需求"
				maxlength="100"
			/>
		</view>

		<!-- 优惠券 -->
		<view class="coupon-section" @click="openCouponPopup">
			<view class="section-title">优惠券</view>
			<view class="coupon-selected">
				<text v-if="selectedCoupon" class="coupon-info">
					{{ selectedCoupon.name }} -¥{{ couponDiscount }}
				</text>
				<text v-else class="coupon-placeholder">
					{{ availableCoupons.length > 0 ? `${availableCoupons.length}张可用` : '暂无可用优惠券' }}
				</text>
				<text class="arrow">›</text>
			</view>
		</view>

		<!-- 价格明细 -->
		<view class="price-section">
			<view class="price-row">
				<text class="price-label">商品金额</text>
				<text class="price-value">¥{{ goodsAmount }}</text>
			</view>
			<view class="price-row" v-if="parseFloat(memberDiscount) > 0">
				<text class="price-label">🥈 {{ memberLevelName }}折扣 ({{ memberDiscountRate }}折)</text>
				<text class="price-value discount">-¥{{ memberDiscount }}</text>
			</view>
			<view class="price-row">
				<text class="price-label">运费</text>
				<text class="price-value">¥{{ deliveryFee }}</text>
			</view>
			<view class="price-row">
				<text class="price-label">优惠</text>
				<text class="price-value discount">-¥{{ discountAmount }}</text>
			</view>
			<view class="price-row total">
				<text class="price-label">合计</text>
				<text class="price-value">¥{{ totalAmount }}</text>
			</view>
		</view>

		<!-- 底部提交栏 -->
		<view class="bottom-bar">
			<view class="total-info">
				<text class="total-label">实付款：</text>
				<text class="total-price">¥{{ totalAmount }}</text>
			</view>
			<view class="submit-btn" @click="submitOrder">{{ uiCopy.submitBtn }}</view>
		</view>

		<!-- 优惠券选择弹窗 -->
		<view class="coupon-popup" v-if="showCouponPopup" @click="closeCouponPopup">
			<view class="popup-content" @click.stop>
				<view class="popup-header">
					<text class="popup-title">选择优惠券</text>
					<text class="popup-close" @click="closeCouponPopup">×</text>
				</view>
				<scroll-view scroll-y class="coupon-list-popup">
					<view v-if="availableCoupons.length === 0" class="no-coupon">
						<text>暂无可用优惠券</text>
					</view>
					<view
						class="coupon-option"
						v-for="(item, index) in availableCoupons"
						:key="index"
						:class="{ selected: selectedCoupon && selectedCoupon.id === item.id }"
						@click="selectCoupon(item)"
					>
						<view class="option-left">
							<text class="opt-amount">¥{{ item.type === '折扣券' ? item.discount + '折' : item.amount }}</text>
							<text class="opt-condition">{{ item.minSpend > 0 ? `满${item.minSpend}` : '无门槛' }}</text>
						</view>
						<view class="option-right">
							<text class="opt-name">{{ item.name }}</text>
							<text class="opt-time">{{ formatCouponTime(item.endTime) }}到期</text>
						</view>
						<view class="check-icon" v-if="selectedCoupon && selectedCoupon.id === item.id">✓</view>
					</view>
				</scroll-view>
				<view class="popup-footer">
					<view class="no-coupon-btn" @click="clearCoupon">不使用优惠券</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import { getUserAddressesApi, addOrderApi, getCartListApi, getProductDetailApi, getOrderAvailableCouponsApi, getMemberLevelsApi } from '@/api/index.js'
import { getImageUrl } from '@/utils/imageUrl.js'
import configManager from '@/utils/config.js'
import levelSyncService from '@/utils/levelSyncService.js'

// 动态UI文案
const uiCopy = ref({
	title: '确认订单',
	buyNowTitle: '立即购买',
	submitBtn: '提交订单',
	addressLabel: '收货地址',
	goodsLabel: '商品信息',
	remarkLabel: '备注',
	totalLabel: '合计'
})

// 从配置管理器加载UI文案
const loadUiCopy = () => {
	uiCopy.value = {
		title: configManager.getUiCopy('order', 'confirm_title', '确认订单'),
		buyNowTitle: configManager.getUiCopy('order', 'buy_now_title', '立即购买'),
		submitBtn: configManager.getUiCopy('order', 'submit_btn', '提交订单'),
		addressLabel: configManager.getUiCopy('order', 'address_label', '收货地址'),
		goodsLabel: configManager.getUiCopy('order', 'goods_label', '商品信息'),
		remarkLabel: configManager.getUiCopy('order', 'remark_label', '备注'),
		totalLabel: configManager.getUiCopy('cart', 'total_label', '合计：')
	}
}

// 收货地址
const selectedAddress = ref(null)
const addressList = ref([])

// 订单商品
const orderGoods = ref([])

// 是否立即购买模式（从商品详情页直接购买）
const isBuyNow = ref(false)
const buyNowParams = ref({
	productId: null,
	spec: '',
	quantity: 1
})

// 配送方式
const deliveryType = ref('express')
const expressFee = ref(10)

// 支付方式
const paymentMethod = ref('wechat')

// 备注
const remark = ref('')

// 防重复提交锁
const submitting = ref(false)

// 优惠券
const showCouponPopup = ref(false)
const availableCoupons = ref([])
const selectedCoupon = ref(null)
const couponDiscount = computed(() => {
	if (!selectedCoupon.value) return '0.00'
	const c = selectedCoupon.value
	if (c.type === '折扣券') {
		const rate = parseFloat(c.discount) || 10
		return (parseFloat(goodsAmount.value) * (1 - rate / 10)).toFixed(2)
	}
	return (parseFloat(c.amount) || 0).toFixed(2)
})

// 会员等级折扣
const memberLevels = ref([])
const memberDiscount = computed(() => {
	if (!memberLevels.value || memberLevels.value.length === 0) return '0.00'
	const userInfo = uni.getStorageSync('userInfo')
	if (!userInfo || userInfo.level === undefined) return '0.00'
	const userLevel = userInfo.level
	const currentLevel = memberLevels.value.find(l => l.level === userLevel)
	if (!currentLevel || !currentLevel.discountRate || currentLevel.discountRate >= 100) return '0.00'
	const rate = currentLevel.discountRate
	const discount = parseFloat(goodsAmount.value) * (100 - rate) / 100
	return discount.toFixed(2)
})
const memberDiscountRate = computed(() => {
	if (!memberLevels.value || memberLevels.value.length === 0) return 100
	const userInfo = uni.getStorageSync('userInfo')
	if (!userInfo || userInfo.level === undefined) return 100
	const userLevel = userInfo.level
	const currentLevel = memberLevels.value.find(l => l.level === userLevel)
	return (currentLevel && currentLevel.discountRate) ? currentLevel.discountRate : 100
})
const memberLevelName = computed(() => {
	if (!memberLevels.value || memberLevels.value.length === 0) return ''
	const userInfo = uni.getStorageSync('userInfo')
	if (!userInfo || userInfo.level === undefined) return ''
	const userLevel = userInfo.level
	const currentLevel = memberLevels.value.find(l => l.level === userLevel)
	return currentLevel ? currentLevel.name : ''
})

const loadMemberLevels = async () => {
	try {
		const res = await getMemberLevelsApi()
		if (res.code === 200 && res.data && res.data.length > 0) {
			memberLevels.value = res.data
			console.log('[Confirm] ✅ 会员等级列表:', res.data.map(l => ({ level: l.level, name: l.name, rate: l.discountRate })))
		}
	} catch (e) {
		console.error('[Confirm] ⚠️ 获取会员等级失败:', e)
	}
}

// 加载地址列表
const loadAddressList = async () => {
	try {
		const userInfo = uni.getStorageSync('userInfo')
		if (!userInfo || !userInfo.id) return
		
		const res = await getUserAddressesApi(userInfo.id)
		if (res.code === 200 && res.data && res.data.length > 0) {
			addressList.value = res.data
			// 优先选择默认地址
			selectedAddress.value = res.data.find(addr => addr.isDefault) || res.data[0]
		}
	} catch (error) {
		console.error('加载地址列表失败:', error)
	}
}

// 加载购物车中已选中的商品
	const loadSelectedCartItems = async () => {
		try {
			const res = await getCartListApi()
			console.log('[Confirm] 购物车API响应:', res.code, '数据量:', res.data?.length)
			if (res.code === 200 && res.data) {

				// 优先从本地存储获取结算时选中的商品ID列表（来自购物车页）
				const checkoutCartIds = uni.getStorageSync('checkoutCartIds')
				let selectedItems

				if (checkoutCartIds && Array.isArray(checkoutCartIds) && checkoutCartIds.length > 0) {
					// 方式1：按购物车项ID精确过滤（最可靠）
					selectedItems = res.data.filter(item => checkoutCartIds.includes(item.id))
					console.log('[Confirm] 按存储ID过滤, IDs:', checkoutCartIds, '匹配数:', selectedItems.length)
					// 用完即清除，避免下次进入时使用旧数据
					uni.removeStorageSync('checkoutCartIds')
				} else {
					// 方式2：回退到selected字段过滤（兼容直接进入确认页的场景）
					selectedItems = res.data.filter(item => {
						const val = item.selected
						return val === true || val === 1 || val === 'true' || val === '1'
					})
					console.log('[Confirm] 按selected字段过滤, 选中数:', selectedItems.length)
				}

				console.log('[Confirm] 最终选中商品数:', selectedItems.length)

				if (selectedItems.length === 0) {
					console.warn('[Confirm] 没有选中的商品!')
					orderGoods.value = []
					return
				}

				const getImage = (imgData) => {
					if (!imgData) return ''
					if (typeof imgData === 'string') return getImageUrl(imgData)
					if (Array.isArray(imgData) && imgData.length > 0) {
						const first = imgData[0]
						return typeof first === 'string' ? getImageUrl(first) : getImageUrl(first.url || '')
					}
					return ''
				}

				const safePrice = (val, fallback = 0) => {
					const n = parseFloat(val)
					return (isNaN(n) || !isFinite(n)) ? fallback : n
				}

				orderGoods.value = selectedItems.map((item, idx) => {
					const prod = item.product || {}
					console.log(`[Confirm] 商品${idx}: id=${item.productId}, name=${prod.name}, price=${prod.price}, originalPrice=${prod.originalPrice}`)

					return {
						id: item.productId,
						name: prod.name || '未知商品',
						price: safePrice(prod.price),
						originalPrice: safePrice(prod.originalPrice),
						hasFlashSale: !!prod.hasFlashSale,
						quantity: safePrice(item.quantity, 1),
						image: getImage(prod.images)
					}
				})

				console.log('[Confirm] orderGoods已设置:', JSON.stringify(orderGoods.value))
			}
		} catch (error) {
			console.error('加载购物车选中商品失败:', error)
		}
	}

// 立即购买：使用URL参数直接构建（不再调API，后端会做最终价格验证）
const loadBuyNowProduct = () => {
	if (!isBuyNow.value) return
	const { productId, spec, quantity, price, name, image } = buyNowParams.value
	if (!productId) {
		console.warn('[Confirm] buyNow:缺少productId')
		orderGoods.value = []
		return
	}
	const finalQuantity = parseInt(quantity || 1)
	const finalPrice = parseFloat(price || 0)
	const finalName = name ? decodeURIComponent(name) : ''
	const finalImage = image ? decodeURIComponent(image) : ''
	const finalSpec = spec ? decodeURIComponent(spec) : '默认'
	
	if (!finalPrice || !finalName) {
		console.warn('[Confirm] buyNow:缺少关键信息，回退到API加载')
		loadBuyNowFromApi(productId, finalSpec, finalQuantity)
		return
	}
	
	orderGoods.value = [{
		id: parseInt(productId),
		name: finalName,
		price: finalPrice,
		quantity: finalQuantity,
		spec: finalSpec,
		image: finalImage
	}]
	console.log('[Confirm] ✅ buyNow商品已构建:', orderGoods.value[0])
}

// 兼容旧版URL（无price/name参数时回退API加载）
const loadBuyNowFromApi = async (productId, spec, quantity) => {
	try {
		const res = await getProductDetailApi(productId)
		if (res.code === 200 && res.data) {
			const p = res.data
			orderGoods.value = [{
				id: p.id,
				name: p.name,
				price: parseFloat(p.flashSalePrice || p.price),
				quantity: quantity || 1,
				spec: spec || '默认',
				image: (p.images && p.images[0]) ? p.images[0] : ''
			}]
			console.log('[Confirm] buyNow(API回退)商品已加载:', orderGoods.value[0])
		}
	} catch (e) {
		console.error('[Confirm] buyNow API回退也失败:', e)
		orderGoods.value = []
	}
}

// 提交前二次验证价格（仅立即购买模式）
const validatePriceBeforeSubmit = () => {
	return new Promise(async (resolve) => {
		if (!isBuyNow.value || !orderGoods.value.length) return resolve(true)
		const goods = orderGoods.value[0]
		try {
			const res = await getProductDetailApi(goods.id)
			if (res.code === 200 && res.data) {
				const latestPrice = parseFloat(res.data.flashSalePrice || res.data.price)
				if (Math.abs(latestPrice - goods.price) > 0.01) {
					uni.hideLoading()
					uni.showModal({
						title: '价格已变动',
						content: `商品价格已更新为¥${latestPrice.toFixed(2)}，是否继续？`,
						success: (r) => {
							if (r.confirm) {
								orderGoods.value[0].price = latestPrice
								resolve(true)
							} else {
								resolve(false)
							}
						}
					})
				} else {
					resolve(true)
				}
			} else {
				resolve(true)
			}
		} catch (e) {
			console.warn('[Confirm] 价格二次验证失败，跳过:', e.message)
			resolve(true)
		}
	})
}

// 选择地址
const selectAddress = () => {
	// 跳转到地址选择页面，选择后返回当前页面
	uni.navigateTo({ url: '/pages/address/list?select=true' })
}

// 选择配送方式
const selectDelivery = (type) => {
	deliveryType.value = type
}

// 选择支付方式
const selectPayment = (method) => {
	paymentMethod.value = method
}

// 计算商品金额
	const goodsAmount = computed(() => {
		if (!orderGoods.value || orderGoods.value.length === 0) return '0.00'
		const total = orderGoods.value.reduce((sum, item) => {
			const price = parseFloat(item.price) || 0
			const qty = parseInt(item.quantity) || 1
			return sum + price * qty
		}, 0)
		if (isNaN(total) || !isFinite(total)) return '0.00'
		return total.toFixed(2)
	})

// 计算运费
const deliveryFee = computed(() => {
	return deliveryType.value === 'express' ? expressFee.value : 0
})

// 计算优惠金额（优惠券 + 会员折扣）
const discountAmount = computed(() => {
	const coupon = parseFloat(couponDiscount.value) || 0
	const member = parseFloat(memberDiscount.value) || 0
	return (coupon + member).toFixed(2)
})

// 计算总金额
	const totalAmount = computed(() => {
		const ga = parseFloat(goodsAmount.value) || 0
		const df = parseFloat(deliveryFee.value) || 0
		const da = parseFloat(discountAmount.value) || 0
		const total = ga + df - da
		if (isNaN(total) || !isFinite(total)) return '0.00'
		return total.toFixed(2)
	})

// 返回上一页
const goBack = () => {
	uni.navigateBack()
}

// 优惠券相关方法
const loadAvailableCoupons = async () => {
	try {
		const amount = goodsAmount.value
		const res = await getOrderAvailableCouponsApi(amount)
		if (res.code === 200) {
			availableCoupons.value = res.data || []
		}
	} catch (error) {
		console.error('加载可用优惠券失败:', error)
	}
}

const openCouponPopup = () => {
	loadAvailableCoupons()
	showCouponPopup.value = true
}

const closeCouponPopup = () => {
	showCouponPopup.value = false
}

const selectCoupon = (coupon) => {
	selectedCoupon.value = coupon
	showCouponPopup.value = false
}

const clearCoupon = () => {
	selectedCoupon.value = null
	showCouponPopup.value = false
}

const formatCouponTime = (timeStr) => {
	if (!timeStr) return ''
	const d = new Date(timeStr)
	return `${d.getMonth() + 1}.${d.getDate()}`
}

// 提交订单
const submitOrder = async () => {
	if (submitting.value) return
	if (!selectedAddress.value) {
		uni.showToast({ title: '请选择收货地址', icon: 'none' })
		return
	}

	if (!orderGoods.value || orderGoods.value.length === 0) {
		uni.showToast({ title: '购物车中没有商品', icon: 'none' })
		return
	}

	submitting.value = true
	try {
		// 立即购买：提交前二次验证价格
		if (isBuyNow.value) {
			const priceOk = await validatePriceBeforeSubmit()
			if (!priceOk) {
				submitting.value = false
				return
			}
		}
		
		uni.showLoading({ title: '提交中...' })
		
		const userInfo = uni.getStorageSync('userInfo')
		
		// 构建后端期望的数据格式：{ orderData: {...}, items: [...] }
		const orderData = {
			userId: userInfo?.id || 0,
			userName: selectedAddress.value.name,
			userPhone: selectedAddress.value.phone,
			shippingAddress: `${selectedAddress.value.province}${selectedAddress.value.city}${selectedAddress.value.district}${selectedAddress.value.detail}`,
			deliveryType: deliveryType.value,
			paymentMethod: paymentMethod.value,
			remark: remark.value,
			totalAmount: totalAmount.value,
			freightAmount: deliveryFee.value,
			discountAmount: discountAmount.value,
			memberDiscount: memberDiscount.value,
			memberDiscountRate: memberDiscountRate.value,
			orderSource: isBuyNow.value ? 'buyNow' : 'cart'
		}
		
		const items = orderGoods.value.map(item => {
			const safeNum = (val, fallback) => {
				const n = parseFloat(val)
				return (isNaN(n) || !isFinite(n)) ? (fallback || 0) : n
			}
			const result = {
				id: item.id,
				name: item.name || '未知商品',
				price: safeNum(item.price),
				quantity: safeNum(item.quantity, 1),
				image: item.image || '',
				spec: item.spec || '默认'
			}
			if (!result.id || !result.name || result.price <= 0) {
				console.warn('[Confirm] ⚠️ 商品数据异常:', JSON.stringify(item), '→', JSON.stringify(result))
			}
			return result
		})

		console.log('[Confirm] 提交订单 items:', JSON.stringify(items))
		console.log('[Confirm] 提交订单 totalAmount:', totalAmount.value, 'orderGoods原始:', JSON.stringify(orderGoods.value))

		const couponData = selectedCoupon.value ? {
			couponId: selectedCoupon.value.id,
			couponName: selectedCoupon.value.name,
			couponDiscount: parseFloat(couponDiscount.value)
		} : null

		const res = await addOrderApi({ orderData, items, couponData })
		
		uni.hideLoading()
		
		if (res.code === 200) {
			const orderId = res.data?.id
			uni.showToast({ title: '下单成功，即将支付', icon: 'success' })
			// 下单后刷新用户等级信息（积分可能变化）
			levelSyncService.clearCache()
			levelSyncService.verifyAndFix(userInfo?.id)
			setTimeout(() => {
				if (orderId) {
					uni.redirectTo({ url: `/pages/order/payment?id=${orderId}` })
				} else {
					uni.redirectTo({ url: '/pages/order/list' })
				}
			}, 1500)
		} else {
			uni.showToast({ title: res.message || '订单提交失败', icon: 'none' })
		}
	} catch (error) {
		uni.hideLoading()
		console.error('提交订单失败:', error)
		uni.showToast({ title: error.message || '提交订单失败', icon: 'none' })
	} finally {
		submitting.value = false
	}
}

// 页面加载
onLoad((options) => {
	loadUiCopy()
	loadAddressList()
	loadMemberLevels()
	uni.$on('addressSelected', handleAddressSelected)
	uni.$on('userLevelUpdated', handleUserLevelUpdated)
	
	// 判断是否为立即购买模式
	if (options.productId && options.spec && options.quantity) {
		isBuyNow.value = true
		buyNowParams.value = {
			productId: parseInt(options.productId),
			spec: decodeURIComponent(options.spec || ''),
			quantity: parseInt(options.quantity || 1)
		}
		// 立即购买：加载商品详情
		loadBuyNowProduct()
	} else {
		// 购物车结算：加载选中商品
		loadSelectedCartItems()
	}
})

// 页面卸载时移除事件监听
onUnmounted(() => {
	uni.$off('addressSelected', handleAddressSelected)
	uni.$off('userLevelUpdated', handleUserLevelUpdated)
})

// 页面每次显示时，重新加载地址列表（从地址列表返回时触发）
onShow(() => {
	loadAddressList()
	// 立即购买模式下不刷新商品列表
	if (!isBuyNow.value) {
		loadSelectedCartItems()
	}
})

// 监听地址选择事件
const handleAddressSelected = (address) => {
	selectedAddress.value = address
}

// 监听等级更新事件（来自其他页面）
const handleUserLevelUpdated = (updatedUserInfo) => {
	console.log('[Confirm] 📢 收到等级更新事件:', updatedUserInfo?.level)
	// 重新加载会员等级配置以更新折扣信息
	loadMemberLevels()
}
</script>

<style lang="scss" scoped>
.order-confirm-page {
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

	.nav-right {
		width: 60rpx;
	}
}

/* 收货地址 */
.address-section {
	display: flex;
	align-items: center;
	padding: 30rpx;
	background-color: #fff;
	margin-bottom: 20rpx;

	.address-icon {
		font-size: 40rpx;
		margin-right: 20rpx;
	}

	.address-content {
		flex: 1;

		.address-header {
			display: flex;
			align-items: center;
			margin-bottom: 10rpx;

			.address-name {
				font-size: 32rpx;
				font-weight: bold;
				color: #4a3f44;
				margin-right: 20rpx;
			}

			.address-phone {
				font-size: 28rpx;
				color: #666;
			}
		}

		.address-detail {
			font-size: 28rpx;
			color: #666;
			line-height: 1.4;
		}

		.address-empty {
			font-size: 28rpx;
			color: #b8a9ae;
		}
	}

	.address-arrow {
		font-size: 40rpx;
		color: #b8a9ae;
	}
}

/* 商品列表 */
.goods-section {
	background-color: #fff;
	margin-bottom: 20rpx;

	.shop-header {
		padding: 20rpx 30rpx;
		border-bottom: 1rpx solid #f0f0f0;

		.shop-name {
			font-size: 28rpx;
			font-weight: bold;
			color: #4a3f44;
		}
	}

	.goods-list {
		.goods-item {
			display: flex;
			padding: 20rpx 30rpx;
			border-bottom: 1rpx solid #f0f0f0;

			&:last-child {
				border-bottom: none;
			}

			.goods-image {
				width: 160rpx;
				height: 160rpx;
				border-radius: 12rpx;
				margin-right: 20rpx;
			}

			.goods-info {
				flex: 1;
				display: flex;
				flex-direction: column;

				.goods-name {
					font-size: 28rpx;
					color: #4a3f44;
					line-height: 1.4;
					margin-bottom: 8rpx;
				}

				.goods-spec {
					font-size: 24rpx;
					color: #b8a9ae;
					margin-bottom: 12rpx;
				}

				.goods-price-row {
					display: flex;
					justify-content: space-between;
					align-items: center;

					.goods-price {
						font-size: 32rpx;
						color: #ff3b3b;
						font-weight: bold;
					}

					.goods-quantity {
						font-size: 26rpx;
						color: #b8a9ae;
					}
				}
			}
		}
	}
}

/* 配送和支付方式 */
.delivery-section,
.payment-section {
	background-color: #fff;
	padding: 30rpx;
	margin-bottom: 20rpx;

	.section-title {
		font-size: 28rpx;
		font-weight: bold;
		color: #4a3f44;
		margin-bottom: 20rpx;
	}
}

.delivery-options,
.payment-options {
	.delivery-option,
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

		.option-name {
			font-size: 28rpx;
			color: #4a3f44;
		}

		.option-price {
			font-size: 28rpx;
			color: #666;
		}

		.option-icon {
			font-size: 40rpx;
			margin-right: 16rpx;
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

/* 备注 */
.remark-section {
	background-color: #fff;
	padding: 30rpx;
	margin-bottom: 20rpx;

	.section-title {
		font-size: 28rpx;
		font-weight: bold;
		color: #4a3f44;
		margin-bottom: 20rpx;
	}

	.remark-input {
		width: 100%;
		height: 80rpx;
		padding: 0 20rpx;
		background-color: #f5f5f5;
		border-radius: 12rpx;
		font-size: 28rpx;
		color: #4a3f44;
	}
}

/* 价格明细 */
.price-section {
	background-color: #fff;
	padding: 30rpx;
	margin-bottom: 20rpx;

	.price-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 20rpx;

		&:last-child {
			margin-bottom: 0;
		}

		&.total {
			padding-top: 20rpx;
			border-top: 1rpx solid #f0f0f0;

			.price-label {
				font-size: 32rpx;
				font-weight: bold;
				color: #4a3f44;
			}

			.price-value {
				font-size: 36rpx;
				font-weight: bold;
				color: #ff3b3b;
			}
		}

		.price-label {
			font-size: 28rpx;
			color: #666;
		}

		.price-value {
			font-size: 28rpx;
			color: #4a3f44;
		}

		.discount {
			color: #f29c9f;
		}
	}
}

/* 底部提交栏 */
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

	.submit-btn {
		padding: 24rpx 60rpx;
		background-color: #ff3b3b;
		color: #fff;
		border-radius: 50rpx;
		font-size: 30rpx;
		font-weight: bold;
	}
}

/* 配送和支付方式 */
.coupon-section {
	background-color: #fff;
	padding: 30rpx;
	margin-bottom: 20rpx;

	.section-title {
		font-size: 28rpx;
		font-weight: bold;
		color: #4a3f44;
		margin-bottom: 16rpx;
	}

	.coupon-selected {
		display: flex;
		align-items: center;
		justify-content: space-between;

		.coupon-info {
			font-size: 28rpx;
			color: #f29c9f;
			font-weight: bold;
		}

		.coupon-placeholder {
			font-size: 26rpx;
			color: #b8a9ae;
		}

		.arrow {
			font-size: 32rpx;
			color: #ccc;
		}
	}
}

/* 优惠券弹窗 */
.coupon-popup {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	z-index: 300;
	display: flex;
	align-items: flex-end;

	.popup-content {
		width: 100%;
		background-color: #fff;
		border-radius: 24rpx 24rpx 0 0;
		max-height: 70vh;
		display: flex;
		flex-direction: column;

		.popup-header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 30rpx;
			border-bottom: 1rpx solid #f0f0f0;

			.popup-title {
				font-size: 32rpx;
				font-weight: bold;
				color: #4a3f44;
			}

			.popup-close {
				font-size: 48rpx;
				color: #b8a9ae;
				padding: 0 10rpx;
			}
		}

		.coupon-list-popup {
			flex: 1;
			padding: 20rpx;
			max-height: 50vh;

			.no-coupon {
				text-align: center;
				padding: 80rpx 0;
				color: #b8a9ae;
				font-size: 28rpx;
			}

			.coupon-option {
				display: flex;
				padding: 24rpx;
				margin-bottom: 16rpx;
				background-color: #f9f9f9;
				border-radius: 12rpx;
				position: relative;
				border: 2rpx solid transparent;

				&.selected {
					border-color: #f29c9f;
					background-color: #fff5f5;
				}

				.option-left {
					width: 160rpx;
					text-align: center;
					padding-right: 20rpx;
					border-right: 1rpx dashed #ddd;

					.opt-amount {
						font-size: 36rpx;
						font-weight: bold;
						color: #ff3b3b;
						display: block;
					}

					.opt-condition {
						font-size: 22rpx;
						color: #b8a9ae;
						display: block;
						margin-top: 4rpx;
					}
				}

				.option-right {
					flex: 1;
					padding-left: 20rpx;
					display: flex;
					flex-direction: column;
					justify-content: center;

					.opt-name {
						font-size: 28rpx;
						color: #4a3f44;
					}

					.opt-time {
						font-size: 22rpx;
						color: #bbb;
						margin-top: 4rpx;
					}
				}

				.check-icon {
					position: absolute;
					top: 16rpx;
					right: 16rpx;
					width: 40rpx;
					height: 40rpx;
					line-height: 40rpx;
					text-align: center;
					background-color: #ff3b3b;
					color: #fff;
					border-radius: 50%;
					font-size: 24rpx;
				}
			}
		}

		.popup-footer {
			padding: 20rpx 30rpx;
			border-top: 1rpx solid #f0f0f0;

			.no-coupon-btn {
				width: 100%;
				height: 72rpx;
				line-height: 72rpx;
				text-align: center;
				background-color: #f5f5f5;
				color: #666;
				border-radius: 36rpx;
				font-size: 28rpx;
			}
		}
	}
}
</style>
<template>
	<view class="address-edit-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">‹</view>
			<view class="nav-title">{{ isEdit ? '编辑地址' : '新增地址' }}</view>
			<view class="save-btn" @click="saveAddress">保存</view>
		</view>

		<!-- 地址表单 -->
		<view class="form-section">
			<view class="form-item">
				<view class="form-label">收货人</view>
				<input
					class="form-input"
					v-model="formData.name"
					placeholder="请输入收货人姓名"
					maxlength="20"
				/>
			</view>
			<view class="form-item">
				<view class="form-label">手机号码</view>
				<input
					class="form-input"
					v-model="formData.phone"
					placeholder="请输入手机号码"
					type="number"
					maxlength="11"
				/>
			</view>
			<view class="form-item">
				<view class="form-label">所在地区</view>
				<view class="form-picker" @click="openRegionPicker">
					<text v-if="formData.region">{{ formData.region }}</text>
					<text v-else class="placeholder">请选择省市区</text>
					<text class="arrow">›</text>
				</view>
			</view>
			<view class="form-item">
				<view class="form-label">详细地址</view>
				<textarea
					class="form-textarea"
					v-model="formData.detail"
					placeholder="请输入详细地址"
					maxlength="100"
					rows="3"
				/>
			</view>
			<view class="form-item switch-item">
				<view class="form-label">设为默认地址</view>
				<switch
					:checked="formData.isDefault"
					@change="toggleDefault"
					color="#f29c9f"
				/>
			</view>
		</view>

		<!-- 删除按钮 -->
		<view class="delete-section" v-if="isEdit">
			<view class="delete-btn" @click="deleteAddress">删除收货地址</view>
		</view>

		<!-- 地区选择器弹窗 -->
		<view class="region-popup" v-if="showRegionPicker" @click="closeRegionPicker">
			<view class="region-content" @click.stop>
				<view class="region-header">
					<text class="region-cancel" @click="closeRegionPicker">取消</text>
					<text class="region-title">选择地区</text>
					<text class="region-confirm" @click="confirmRegion">确定</text>
				</view>
				<picker-view
					class="region-picker"
					:value="regionIndex"
					@change="onRegionChange"
				>
					<picker-view-column>
						<view class="picker-item" v-for="(province, pIndex) in regions" :key="pIndex">
							{{ province.name }}
						</view>
					</picker-view-column>
					<picker-view-column>
						<view class="picker-item" v-for="(city, cIndex) in currentCities" :key="cIndex">
							{{ city.name }}
						</view>
					</picker-view-column>
					<picker-view-column>
						<view class="picker-item" v-for="(district, dIndex) in currentDistricts" :key="dIndex">
							{{ district.name }}
						</view>
					</picker-view-column>
				</picker-view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getAddressByIdApi, addAddressApi, updateAddressApi, deleteAddressApi } from '@/api/index.js'

// 是否编辑模式
const isEdit = ref(false)
const addressId = ref(null)

// 表单数据
const formData = ref({
	name: '',
	phone: '',
	region: '',
	province: '',
	city: '',
	district: '',
	detail: '',
	isDefault: false
})

// 地区选择器
const showRegionPicker = ref(false)
const regionIndex = ref([0, 0, 0])
const regions = ref([
	{
		name: '北京市',
		cities: [
			{
				name: '北京市',
				districts: [
					{ name: '朝阳区' },
					{ name: '海淀区' },
					{ name: '东城区' },
					{ name: '西城区' },
					{ name: '丰台区' }
				]
			}
		]
	},
	{
		name: '上海市',
		cities: [
			{
				name: '上海市',
				districts: [
					{ name: '浦东新区' },
					{ name: '徐汇区' },
					{ name: '黄浦区' },
					{ name: '静安区' },
					{ name: '长宁区' }
				]
			}
		]
	},
	{
		name: '广东省',
		cities: [
			{
				name: '广州市',
				districts: [
					{ name: '天河区' },
					{ name: '越秀区' },
					{ name: '海珠区' },
					{ name: '白云区' },
					{ name: '番禺区' }
				]
			},
			{
				name: '深圳市',
				districts: [
					{ name: '南山区' },
					{ name: '福田区' },
					{ name: '罗湖区' },
					{ name: '宝安区' },
					{ name: '龙岗区' }
				]
			}
		]
	},
	{
		name: '浙江省',
		cities: [
			{
				name: '杭州市',
				districts: [
					{ name: '西湖区' },
					{ name: '上城区' },
					{ name: '下城区' },
					{ name: '拱墅区' },
					{ name: '江干区' }
				]
			}
		]
	}
])

// 当前选中的城市列表
const currentCities = computed(() => {
	return regions.value[regionIndex.value[0]]?.cities || []
})

// 当前选中的区县列表
const currentDistricts = computed(() => {
	return currentCities.value[regionIndex.value[1]]?.districts || []
})

// 加载地址详情
const loadAddressDetail = async (id) => {
	try {
		const res = await getAddressByIdApi(id)
		if (res.code === 200) {
			const addr = res.data
			formData.value = {
				name: addr.name,
				phone: addr.phone,
				region: addr.province + addr.city + addr.district,
				province: addr.province,
				city: addr.city,
				district: addr.district,
				detail: addr.detail,
				isDefault: addr.isDefault
			}
		}
	} catch (error) {
		console.error('加载地址详情失败:', error)
	}
}

// 打开地区选择器
const openRegionPicker = () => {
	showRegionPicker.value = true
}

// 关闭地区选择器
const closeRegionPicker = () => {
	showRegionPicker.value = false
}

// 地区选择变化
const onRegionChange = (e) => {
	regionIndex.value = e.detail.value
}

// 确认地区选择
const confirmRegion = () => {
	const province = regions.value[regionIndex.value[0]]
	const city = province?.cities[regionIndex.value[1]]
	const district = city?.districts[regionIndex.value[2]]

	if (province && city && district) {
		formData.value.region = province.name + city.name + district.name
		formData.value.province = province.name
		formData.value.city = city.name
		formData.value.district = district.name
	}
	closeRegionPicker()
}

// 切换默认地址
const toggleDefault = (e) => {
	formData.value.isDefault = e.detail.value
}

// 返回上一页
const goBack = () => {
	uni.navigateBack()
}

// 保存地址
const saveAddress = async () => {
	// 表单验证
	if (!formData.value.name) {
		uni.showToast({ title: '请输入收货人姓名', icon: 'none' })
		return
	}
	if (!formData.value.phone) {
		uni.showToast({ title: '请输入手机号码', icon: 'none' })
		return
	}
	if (!formData.value.region) {
		uni.showToast({ title: '请选择所在地区', icon: 'none' })
		return
	}
	if (!formData.value.detail) {
		uni.showToast({ title: '请输入详细地址', icon: 'none' })
		return
	}

	try {
		const data = {
			userId: uni.getStorageSync('userInfo')?.id || 1,
			name: formData.value.name,
			phone: formData.value.phone,
			province: formData.value.province,
			city: formData.value.city,
			district: formData.value.district,
			detail: formData.value.detail,
			isDefault: formData.value.isDefault
		}

		console.log('[Address] 保存地址数据:', data)

		if (isEdit.value) {
			await updateAddressApi(addressId.value, data)
		} else {
			await addAddressApi(data)
		}
		uni.showToast({ title: '保存成功', icon: 'success' })
		setTimeout(() => {
			uni.navigateBack()
		}, 1500)
	} catch (error) {
		console.error('保存地址失败:', error)
		// ✅ 显示真实错误信息，而不是假成功
		uni.showToast({ title: '保存失败，请重试', icon: 'none' })
	}
}

// 删除地址
const deleteAddress = () => {
	uni.showModal({
		title: '提示',
		content: '确定要删除该地址吗？',
		success: async (res) => {
			if (res.confirm) {
				try {
					await deleteAddressApi(addressId.value)
					uni.showToast({ title: '删除成功', icon: 'success' })
					setTimeout(() => {
						uni.navigateBack()
					}, 1500)
				} catch (error) {
					console.error('删除地址失败:', error)
					uni.showToast({ title: '删除失败，请重试', icon: 'none' })
				}
			}
		}
	})
}

// 页面加载
onLoad((options) => {
	if (options.id) {
		isEdit.value = true
		addressId.value = parseInt(options.id)
		loadAddressDetail(addressId.value)
	}
})
</script>

<style lang="scss" scoped>
.address-edit-page {
	min-height: 100vh;
	background-color: #f5f5f5;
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

	.save-btn {
		font-size: 28rpx;
		color: #f29c9f;
	}
}

/* 表单 */
.form-section {
	background-color: #fff;
	margin-top: 20rpx;

	.form-item {
		display: flex;
		align-items: flex-start;
		padding: 30rpx;
		border-bottom: 1rpx solid #f0f0f0;

		&:last-child {
			border-bottom: none;
		}

		&.switch-item {
			align-items: center;
			justify-content: space-between;
		}

		.form-label {
			width: 160rpx;
			font-size: 28rpx;
			color: #4a3f44;
			flex-shrink: 0;
		}

		.form-input {
			flex: 1;
			font-size: 28rpx;
			color: #4a3f44;
		}

		.form-picker {
			flex: 1;
			display: flex;
			justify-content: space-between;
			align-items: center;
			font-size: 28rpx;
			color: #4a3f44;

			.placeholder {
				color: #b8a9ae;
			}

			.arrow {
				font-size: 32rpx;
				color: #b8a9ae;
			}
		}

		.form-textarea {
			flex: 1;
			font-size: 28rpx;
			color: #4a3f44;
			line-height: 1.5;
		}
	}
}

/* 删除按钮 */
.delete-section {
	margin-top: 40rpx;
	padding: 0 30rpx;

	.delete-btn {
		width: 100%;
		height: 88rpx;
		line-height: 88rpx;
		text-align: center;
		background-color: #fff;
		color: #ff3b3b;
		font-size: 28rpx;
		border-radius: 20rpx;
	}
}

/* 地区选择器 */
.region-popup {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	z-index: 200;
	display: flex;
	align-items: flex-end;

	.region-content {
		width: 100%;
		background-color: #fff;
		border-radius: 24rpx 24rpx 0 0;

		.region-header {
			display: flex;
			justify-content: space-between;
			align-items: center;
			padding: 30rpx;
			border-bottom: 1rpx solid #f0f0f0;

			.region-cancel,
			.region-confirm {
				font-size: 28rpx;
				color: #666;
			}

			.region-confirm {
				color: #f29c9f;
			}

			.region-title {
				font-size: 32rpx;
				font-weight: bold;
				color: #4a3f44;
			}
		}

		.region-picker {
			height: 400rpx;

			.picker-item {
				display: flex;
				justify-content: center;
				align-items: center;
				font-size: 28rpx;
				color: #4a3f44;
			}
		}
	}
}
</style>
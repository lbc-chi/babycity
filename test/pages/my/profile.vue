<template>
	<view class="profile-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">&lt;</view>
			<view class="nav-title">个人资料</view>
			<view class="save-btn" @click="saveProfile">保存</view>
		</view>

		<!-- 头像区域 -->
		<view class="avatar-section">
			<view class="avatar-wrapper" @click="changeAvatar">
				<image
					class="avatar"
					:src="formData.avatar || 'https://picsum.photos/id/64/200/200'"
					mode="aspectFill"
				/>
				<view class="avatar-badge">
					<text>📷</text>
				</view>
			</view>
			<text class="avatar-tip">点击更换头像</text>
		</view>

		<!-- 表单区域 -->
		<view class="form-section">
			<view class="form-item">
				<view class="form-label">用户名</view>
				<input
					class="form-input"
					v-model="formData.username"
					placeholder="请输入用户名"
					maxlength="20"
				/>
			</view>
			<view class="form-item">
				<view class="form-label">昵称</view>
				<input
					class="form-input"
					v-model="formData.nickname"
					placeholder="请输入昵称"
					maxlength="20"
				/>
			</view>
			<view class="form-item">
				<view class="form-label">手机号</view>
				<input
					class="form-input"
					v-model="formData.phone"
					placeholder="请输入手机号"
					type="number"
					maxlength="11"
					disabled
				/>
				<text class="form-disabled-tip">不可修改</text>
			</view>
			<view class="form-item">
				<view class="form-label">邮箱</view>
				<input
					class="form-input"
					v-model="formData.email"
					placeholder="请输入邮箱地址"
					type="email"
				/>
			</view>
			<view class="form-item">
				<view class="form-label">性别</view>
				<picker :range="genderOptions" @change="onGenderChange">
					<view class="form-picker">
						<text v-if="formData.gender">{{ genderOptions[formData.gender] }}</text>
						<text v-else class="placeholder">请选择性别</text>
						<text class="arrow">&gt;</text>
					</view>
				</picker>
			</view>
			<view class="form-item">
				<view class="form-label">生日</view>
				<picker mode="date" :value="formData.birthday" @change="onBirthdayChange" :start="'1950-01-01'" :end="today">
					<view class="form-picker">
						<text v-if="formData.birthday">{{ formData.birthday }}</text>
						<text v-else class="placeholder">请选择生日</text>
						<text class="arrow">&gt;</text>
					</view>
				</picker>
			</view>
			<view class="form-item">
				<view class="form-label">个性签名</view>
				<textarea
					class="form-textarea"
					v-model="formData.signature"
					placeholder="写点什么介绍自己..."
					maxlength="100"
				/>
			</view>
		</view>

		<!-- 会员信息（只读） -->
		<view class="member-info" v-if="userInfo">
			<view class="info-row">
				<text class="label">会员等级</text>
				<text class="value level-tag">{{ getLevelText(userInfo.level) }}</text>
			</view>
			<view class="info-row">
				<text class="label">注册时间</text>
				<text class="value">{{ formatDate(userInfo.createdAt) }}</text>
			</view>
			<view class="info-row">
				<text class="label">用户ID</text>
				<text class="value">#{{ userInfo.id }}</text>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { updateUserInfoApi } from '@/api/index.js'
import { getMemberLevelsApi } from '@/api/member.js'

const userInfo = ref(null)
const memberLevels = ref([])  // 动态会员等级列表

const formData = ref({
	username: '',
	nickname: '',
	phone: '',
	email: '',
	gender: '',
	birthday: '',
	signature: '',
	avatar: ''
})

const today = computed(() => {
	const d = new Date()
	return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
})

const genderOptions = ['保密', '男', '女']

const getLevelText = (level) => {
	if (memberLevels.value && memberLevels.value.length > 0) {
		const found = memberLevels.value.find(l => l.level === level)
		if (found && found.name) return found.name
	}
	const levels = { 0: '普通会员', 1: '铜牌会员', 2: '银牌会员', 3: '金牌会员', 4: '钻石会员' }
	return levels[level] || '普通会员'
}

const fetchMemberLevels = async () => {
	try {
		const res = await getMemberLevelsApi()
		if (res.code === 200 && res.data && res.data.length > 0) {
			memberLevels.value = res.data
			console.log('[Profile] ✅ 获取会员等级列表成功:', res.data.map(l => ({ level: l.level, name: l.name })))
		}
	} catch (e) {
		console.error('[Profile] ⚠️ 获取会员等级列表失败，使用兜底配置:', e)
	}
}

const formatDate = (dateStr) => {
	if (!dateStr) return '-'
	const d = new Date(dateStr)
	return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

const goBack = () => {
	uni.navigateBack()
}

const changeAvatar = () => {
	uni.chooseImage({
		count: 1,
		sizeType: ['compressed'],
		sourceType: ['album', 'camera'],
		success: (res) => {
			const tempPath = res.tempFilePaths[0]
			formData.value.avatar = tempPath

			uni.showLoading({ title: '上传中...' })
			uni.uploadFile({
				url: 'http://10.192.178.196:3000/products/upload',
				filePath: tempPath,
				name: 'file',
				header: {
					Authorization: uni.getStorageSync('token') ? 'Bearer ' + uni.getStorageSync('token') : ''
				},
				success: (uploadRes) => {
					try {
						const data = JSON.parse(uploadRes.data)
						if (data.code === 200 && data.data) {
							formData.value.avatar = data.data.url || data.data
							uni.showToast({ title: '头像更新成功', icon: 'success' })
						}
					} catch (e) {
						console.error('解析上传结果失败:', e)
					}
				},
				fail: () => {
					uni.showToast({ title: '上传失败', icon: 'none' })
				},
				complete: () => {
					uni.hideLoading()
				}
			})
		}
	})
}

const onGenderChange = (e) => {
	formData.value.gender = e.detail.value
}

const onBirthdayChange = (e) => {
	formData.value.birthday = e.detail.value
}

const saveProfile = async () => {
	if (!formData.value.username) {
		uni.showToast({ title: '请输入用户名', icon: 'none' })
		return
	}

	try {
		uni.showLoading({ title: '保存中...' })

		const res = await updateUserInfoApi({
			id: userInfo.value.id,
			username: formData.value.username,
			email: formData.value.email,
			avatar: formData.value.avatar
		})

		if (res.code === 200) {
			uni.setStorageSync('userInfo', res.data)
			userInfo.value = res.data

			uni.hideLoading()
			uni.showToast({ title: '保存成功', icon: 'success' })

			setTimeout(() => {
				uni.navigateBack()
			}, 1500)
		} else {
			uni.hideLoading()
			uni.showToast({ title: res.message || '保存失败', icon: 'none' })
		}
	} catch (error) {
		uni.hideLoading()
		console.error('保存失败:', error)
		uni.showToast({ title: '保存失败，请重试', icon: 'none' })
	}
}

onLoad(() => {
	const storedUserInfo = uni.getStorageSync('userInfo') || uni.getStorageSync('user')
	if (storedUserInfo) {
		if (typeof storedUserInfo === 'string') {
			try { userInfo.value = JSON.parse(storedUserInfo) } catch (e) { userInfo.value = storedUserInfo }
		} else {
			userInfo.value = storedUserInfo
		}

		formData.value = {
			username: userInfo.value.username || '',
			nickname: userInfo.value.nickname || '',
			phone: userInfo.value.phone || '',
			email: userInfo.value.email || '',
			gender: userInfo.value.gender !== undefined ? String(userInfo.value.gender) : '0',
			birthday: userInfo.value.birthday || '',
			signature: userInfo.value.signature || '',
			avatar: userInfo.value.avatar || ''
		}
	}

	fetchMemberLevels()  // 获取动态会员等级配置
})
</script>

<style lang="scss" scoped>
.profile-page {
	min-height: 100vh;
	background-color: #f5f7fa;
}

.nav-bar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx 30rpx;
	background-color: #fff;

	.back-btn {
		font-size: 48rpx;
		color: #4a3f44;
		width: 60rpx;
	}

	.nav-title {
		font-size: 34rpx;
		font-weight: bold;
		color: #4a3f44;
	}

	.save-btn {
		font-size: 28rpx;
		color: #f29c9f;
		font-weight: bold;
		width: 60rpx;
		text-align: right;
	}
}

.avatar-section {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 50rpx 30rpx 40rpx;
	background-color: #fff;

	.avatar-wrapper {
		position: relative;

		.avatar {
			width: 160rpx;
			height: 160rpx;
			border-radius: 50%;
			border: 4rpx solid #f29c9f;
		}

		.avatar-badge {
			position: absolute;
			right: 0;
			bottom: 0;
			width: 48rpx;
			height: 48rpx;
			border-radius: 50%;
			background-color: #f29c9f;
			display: flex;
			align-items: center;
			justify-content: center;
			border: 3rpx solid #fff;

			text {
				font-size: 22rpx;
			}
		}
	}

	.avatar-tip {
		margin-top: 16rpx;
		font-size: 24rpx;
		color: #b8a9ae;
	}
}

.form-section {
	background-color: #fff;
	margin-top: 20rpx;

	.form-item {
		display: flex;
		align-items: center;
		padding: 28rpx 30rpx;
		border-bottom: 1rpx solid #f5f5f5;
		position: relative;

		&:last-child {
			border-bottom: none;
		}

		.form-label {
			width: 140rpx;
			font-size: 28rpx;
			color: #666;
			flex-shrink: 0;
		}

		.form-input {
			flex: 1;
			font-size: 28rpx;
			color: #4a3f44;
			text-align: right;
		}

		.form-input[disabled] {
			color: #b8a9ae;
			background-color: transparent;
		}

		.form-picker {
			flex: 1;
			display: flex;
			justify-content: flex-end;
			align-items: center;
			font-size: 28rpx;
			color: #4a3f44;

			.placeholder {
				color: #c0c4cc;
			}

			.arrow {
				margin-left: 8rpx;
				color: #ccc;
				font-size: 28rpx;
			}
		}

		.form-textarea {
			flex: 1;
			font-size: 28rpx;
			color: #4a3f44;
			height: 120rpx;
			text-align: left;
			margin-left: 20rpx;
		}

		.form-disabled-tip {
			position: absolute;
			right: 30rpx;
			top: 50%;
			transform: translateY(-50%);
			font-size: 22rpx;
			color: #ddd;
		}
	}
}

.member-info {
	background-color: #fff;
	margin-top: 20rpx;
	padding: 10rpx 30rpx;

	.info-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 20rpx 0;
		border-bottom: 1rpx solid #f5f5f5;

		&:last-child {
			border-bottom: none;
		}

		.label {
			font-size: 28rpx;
			color: #666;
		}

		.value {
			font-size: 28rpx;
			color: #4a3f44;

			&.level-tag {
				color: #ff9800;
				font-weight: bold;
			}
		}
	}
}
</style>

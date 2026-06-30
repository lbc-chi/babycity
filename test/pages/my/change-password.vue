<template>
	<view class="change-password-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">&lt;</view>
			<view class="nav-title">修改密码</view>
			<view class="nav-placeholder"></view>
		</view>

		<!-- 表单区域 -->
		<view class="form-section">
			<view class="form-item">
				<view class="form-label">当前密码</view>
				<input
					class="form-input"
					v-model="formData.oldPassword"
					placeholder="请输入当前密码"
					:password="!showOldPassword"
				/>
				<text class="eye-btn" @click="showOldPassword = !showOldPassword">
					{{ showOldPassword ? '🙈' : '👁️' }}
				</text>
			</view>

			<view class="form-divider"></view>

			<view class="form-item">
				<view class="form-label">新密码</view>
				<input
					class="form-input"
					v-model="formData.newPassword"
					placeholder="请输入新密码（6-20位）"
					:password="!showNewPassword"
					maxlength="20"
				/>
				<text class="eye-btn" @click="showNewPassword = !showNewPassword">
					{{ showNewPassword ? '🙈' : '👁️' }}
				</text>
			</view>

			<!-- 密码强度指示器 -->
			<view class="password-strength" v-if="formData.newPassword">
				<view class="strength-bar">
					<view
						class="strength-segment"
						:class="{ active: passwordStrength >= 1, weak: passwordStrength === 1 }"
					></view>
					<view
						class="strength-segment"
						:class="{ active: passwordStrength >= 2, medium: passwordStrength === 2 }"
					></view>
					<view
						class="strength-segment"
						:class="{ active: passwordStrength === 3, strong: passwordStrength === 3 }"
					></view>
				</view>
				<text class="strength-text" :class="'level-' + passwordStrength">
					{{ strengthText }}
				</text>
			</view>

			<view class="form-divider"></view>

			<view class="form-item">
				<view class="form-label">确认新密码</view>
				<input
					class="form-input"
					v-model="formData.confirmPassword"
					placeholder="请再次输入新密码"
					:password="!showConfirmPassword"
					maxlength="20"
				/>
				<text class="eye-btn" @click="showConfirmPassword = !showConfirmPassword">
					{{ showConfirmPassword ? '🙈' : '👁️' }}
				</text>
			</view>
		</view>

		<!-- 提示信息 -->
		<view class="tips-section">
			<view class="tip-item">
				<text class="tip-icon">💡</text>
				<text class="tip-text">密码长度为6-20个字符</text>
			</view>
			<view class="tip-item">
				<text class="tip-icon">💡</text>
				<text class="tip-text">建议使用字母、数字、符号组合</text>
			</view>
			<view class="tip-item">
				<text class="tip-icon">⚠️</text>
				<text class="tip-text">修改密码后需要重新登录</text>
			</view>
		</view>

		<!-- 提交按钮 -->
		<view class="submit-section">
			<button class="submit-btn" @click="handleSubmit" :disabled="isSubmitting">
				{{ isSubmitting ? '提交中...' : '确认修改' }}
			</button>
		</view>
	</view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { changePasswordApi } from '@/api/index.js'

const formData = ref({
	oldPassword: '',
	newPassword: '',
	confirmPassword: ''
})

const showOldPassword = ref(false)
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)
const isSubmitting = ref(false)

const passwordStrength = computed(() => {
	const pwd = formData.value.newPassword
	if (!pwd) return 0

	let strength = 0

	if (pwd.length >= 6) strength++
	if (/[a-zA-Z]/.test(pwd) && /[0-9]/.test(pwd)) strength++
	if (/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) strength++

	return strength
})

const strengthText = computed(() => {
	const texts = ['', '弱', '中', '强']
	return texts[passwordStrength.value]
})

const goBack = () => {
	uni.navigateBack()
}

const validateForm = () => {
	const { oldPassword, newPassword, confirmPassword } = formData.value

	if (!oldPassword) {
		uni.showToast({ title: '请输入当前密码', icon: 'none' })
		return false
	}

	if (!newPassword) {
		uni.showToast({ title: '请输入新密码', icon: 'none' })
		return false
	}

	if (newPassword.length < 6) {
		uni.showToast({ title: '密码至少6位', icon: 'none' })
		return false
	}

	if (newPassword.length > 20) {
		uni.showToast({ title: '密码最多20位', icon: 'none' })
		return false
	}

	if (newPassword !== confirmPassword) {
		uni.showToast({ title: '两次密码不一致', icon: 'none' })
		return false
	}

	if (oldPassword === newPassword) {
		uni.showToast({ title: '新旧密码不能相同', icon: 'none' })
		return false
	}

	return true
}

const handleSubmit = async () => {
	if (!validateForm()) return

	isSubmitting.value = true

	try {
		const userInfo = uni.getStorageSync('userInfo') || uni.getStorageSync('user')
		const userId = typeof userInfo === 'string' ? JSON.parse(userInfo).id : userInfo?.id

		const res = await changePasswordApi({
			id: userId,
			oldPassword: formData.value.oldPassword,
			newPassword: formData.value.newPassword
		})

		if (res.code === 200) {
			uni.showModal({
				title: '成功',
				content: '密码修改成功，请重新登录',
				showCancel: false,
				success: () => {
					uni.removeStorageSync('token')
					uni.removeStorageSync('userInfo')
					uni.removeStorageSync('user')

					setTimeout(() => {
						uni.reLaunch({ url: '/pages/auth/login' })
					}, 500)
				}
			})
		} else {
			uni.showToast({ title: res.message || '修改失败', icon: 'none' })
		}
	} catch (error) {
		console.error('修改密码失败:', error)
		uni.showToast({ title: '网络错误，请重试', icon: 'none' })
	} finally {
		isSubmitting.value = false
	}
}
</script>

<style lang="scss" scoped>
.change-password-page {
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

	.nav-placeholder {
		width: 60rpx;
	}
}

.form-section {
	background-color: #fff;
	margin-top: 20rpx;

	.form-item {
		display: flex;
		align-items: center;
		padding: 28rpx 30rpx;
		position: relative;

		.form-label {
			width: 160rpx;
			font-size: 28rpx;
			color: #666;
			flex-shrink: 0;
		}

		.form-input {
			flex: 1;
			font-size: 28rpx;
			color: #4a3f44;
		}

		.eye-btn {
			font-size: 36rpx;
			margin-left: 16rpx;
		}
	}

	.form-divider {
		height: 1rpx;
		background-color: #f5f5f5;
		margin-left: 190rpx;
	}
}

.password-strength {
	display: flex;
	align-items: center;
	padding: 16rpx 30rpx 16rpx 190rpx;

	.strength-bar {
		display: flex;
		gap: 12rpx;
		flex: 1;

		.strength-segment {
			height: 8rpx;
			flex: 1;
			border-radius: 4rpx;
			background-color: #e8e8e8;

			&.active {
				&.weak { background-color: #ff4d4f; }
				&.medium { background-color: #faad14; }
				&.strong { background-color: #52c41a; }
			}
		}
	}

	.strength-text {
		font-size: 24rpx;
		margin-left: 16rpx;

		&.level-1 { color: #ff4d4f; }
		&.level-2 { color: #faad14; }
		&.level-3 { color: #52c41a; }
	}
}

.tips-section {
	padding: 30rpx;

	.tip-item {
		display: flex;
		align-items: center;
		padding: 10rpx 0;

		.tip-icon {
			margin-right: 12rpx;
			font-size: 26rpx;
		}

		.tip-text {
			font-size: 26rpx;
			color: #b8a9ae;
		}
	}
}

.submit-section {
	padding: 50rpx 30rpx;

	.submit-btn {
		width: 100%;
		height: 88rpx;
		line-height: 88rpx;
		text-align: center;
		background-color: #f29c9f;
		color: #fff;
		font-size: 32rpx;
		font-weight: bold;
		border-radius: 44rpx;
		border: none;

		&[disabled] {
			background-color: #ccc;
		}
	}
}
</style>

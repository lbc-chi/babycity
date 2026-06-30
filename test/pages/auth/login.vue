<template>
	<view class="login-page">
		<view class="login-container">
			<view class="login-header">
				<text class="login-title">{{ uiCopy.title }}</text>
				<text class="login-subtitle">{{ uiCopy.subtitle }}</text>
			</view>

			<view class="login-form">
				<view class="form-item">
					<view class="form-label">用户名</view>
					<input 
						class="form-input" 
						v-model="loginForm.username" 
						placeholder="请输入用户名" 
						placeholder-class="placeholder-style"
					/>
				</view>

				<view class="form-item">
					<view class="form-label">密码</view>
					<input 
						class="form-input" 
						v-model="loginForm.password" 
						type="password" 
						placeholder="请输入密码" 
						placeholder-class="placeholder-style"
					/>
				</view>

				<view class="form-actions">
					<text class="forgot-password" @click="handleForgotPassword">忘记密码？</text>
				</view>

				<button 
					class="login-button" 
					@click="handleLogin"
					:loading="loading"
					:disabled="loading"
				>
					{{ uiCopy.btnLogin }}
				</button>

				<view class="register-link">
					<text>还没有账号？</text>
					<text class="register-text" @click="navigateToRegister">{{ uiCopy.btnRegister }}</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { loginApi } from '@/api/index.js'
import configManager from '@/utils/config.js'

const loginForm = ref({
	username: '',
	password: ''
})

const loading = ref(false)
const uiCopy = ref({
	title: '用户登录',
	subtitle: '欢迎回到宝宝城',
	btnLogin: '登录',
	btnRegister: '立即注册'
})

onMounted(() => {
	uiCopy.value = {
		title: configManager.getUiCopy('login', 'title', '用户登录'),
		subtitle: configManager.getUiCopy('login', 'subtitle', '欢迎回到宝宝城'),
		btnLogin: configManager.getUiCopy('login', 'btn_login', '登录'),
		btnRegister: configManager.getUiCopy('login', 'btn_register', '立即注册')
	}
})

// 登录
const handleLogin = async () => {
	// 表单验证
	if (!loginForm.value.username) {
		uni.showToast({ title: '请输入用户名', icon: 'none' })
		return
	}
	
	if (!loginForm.value.password) {
		uni.showToast({ title: '请输入密码', icon: 'none' })
		return
	}

	try {
		loading.value = true
		const res = await loginApi(loginForm.value)
		if (res.code === 200) {
			// 登录成功，存储token和用户信息
			uni.setStorageSync('token', res.data.token)
			uni.setStorageSync('userInfo', res.data)
			uni.showToast({ title: '登录成功', icon: 'success' })
			// 跳转到首页（使用reLaunch替换整个页面栈）
			setTimeout(() => {
				uni.reLaunch({ url: '/pages/index/index' })
			}, 1500)
		} else {
			uni.showToast({ title: res.message || '登录失败', icon: 'none' })
		}
	} catch (error) {
		console.error('登录错误:', error)
		uni.showToast({ title: '登录失败，请稍后重试', icon: 'none' })
	} finally {
		loading.value = false
	}
}

// 忘记密码
const handleForgotPassword = () => {
	uni.showToast({ title: '忘记密码功能暂未实现', icon: 'none' })
}

// 跳转到注册页面
const navigateToRegister = () => {
	uni.navigateTo({ url: '/pages/auth/register' })
}
</script>

<style lang="scss" scoped>
.login-page {
	background-color: #f5f5f5;
	min-height: 100vh;
	padding: 40rpx 30rpx;

	.login-container {
		background-color: #fff;
		border-radius: 20rpx;
		padding: 40rpx 30rpx;
		box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);

		.login-header {
			text-align: center;
			margin-bottom: 40rpx;

			.login-title {
				display: block;
				font-size: 36rpx;
				font-weight: bold;
				color: #4a3f44;
				margin-bottom: 12rpx;
			}

			.login-subtitle {
				display: block;
				font-size: 24rpx;
				color: #b8a9ae;
			}
		}

		.login-form {
			.form-item {
				margin-bottom: 30rpx;

				.form-label {
					font-size: 28rpx;
					color: #4a3f44;
					margin-bottom: 12rpx;
				}

				.form-input {
					width: 100%;
					height: 80rpx;
					border: 1rpx solid #eee;
					border-radius: 10rpx;
					padding: 0 20rpx;
					font-size: 28rpx;
					color: #4a3f44;
				}
			}

			.form-actions {
				display: flex;
				justify-content: flex-end;
				margin-bottom: 40rpx;

				.forgot-password {
					font-size: 24rpx;
					color: #f29c9f;
				}
			}

			.login-button {
				width: 100%;
				height: 80rpx;
				background-color: #f29c9f;
				color: #fff;
				font-size: 32rpx;
				font-weight: bold;
				border: none;
				border-radius: 10rpx;
				margin-bottom: 30rpx;
			}

			.register-link {
				text-align: center;
				font-size: 24rpx;
				color: #b8a9ae;

				.register-text {
					color: #f29c9f;
					margin-left: 8rpx;
				}
			}
		}
	}
}
</style>

<style>
.placeholder-style {
	color: #b8a9ae;
}
</style>

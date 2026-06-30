<script>
	import configManager from './utils/config.js'
	
	export default {
		onLaunch: async function() {
			console.log('App Launch')
			
			await configManager.init()
			
			if (configManager.isMaintenanceMode()) {
				uni.showModal({
					title: '系统维护',
					content: configManager.getMaintenanceMessage(),
					showCancel: false,
					confirmText: '我知道了'
				})
			}
			
			const token = uni.getStorageSync('token')
			const userInfo = uni.getStorageSync('userInfo')
			if (!token || !userInfo) {
				uni.clearStorageSync()
				uni.reLaunch({ url: '/pages/auth/login' })
			}
		},
		onShow: function() {
			console.log('App Show')
		},
		onHide: function() {
			console.log('App Hide')
		}
	}
</script>

<style>
	/*每个页面公共css */
</style>

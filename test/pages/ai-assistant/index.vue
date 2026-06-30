<template>
	<view class="ai-assistant-page">
		<!-- 顶部导航栏 -->
		<view class="nav-bar">
			<view class="nav-left" @click="goBack">
				<text class="nav-back">←</text>
			</view>
			<view class="nav-center">
				<text class="nav-title">AI助手·小城</text>
				<text class="nav-subtitle" v-if="!isOnline">离线模式</text>
			</view>
			<view class="nav-right" @click="showSessions = true">
				<text class="nav-icon">💬</text>
			</view>
		</view>

		<!-- 聊天消息区域 -->
		<scroll-view class="chat-area" scroll-y :scroll-top="scrollTop" :scroll-with-animation="true" @scrolltoupper="loadMoreHistory">
			<!-- 欢迎信息 -->
			<view class="welcome-section" v-if="messages.length === 0 && !isLoading">
				<view class="welcome-avatar">🤖</view>
				<view class="welcome-text">你好呀～我是你的AI育儿助手<text class="highlight">小城</text></view>
				<view class="welcome-desc">关于育儿、选品、购物，随时问我！</view>
			</view>

			<!-- 加载更多 -->
			<view class="load-more" v-if="hasMoreHistory">
				<text class="load-more-text" @click="loadMoreHistory">查看更早的消息</text>
			</view>

			<!-- 消息列表 -->
			<view class="message-list">
				<view v-for="(msg, index) in messages" :key="msg._id || index" :class="['message-item', msg.role === 'user' ? 'message-user' : 'message-ai']">
					<view class="msg-avatar" v-if="msg.role === 'assistant'">🤖</view>
					<view class="msg-bubble-wrapper">
						<view :class="['msg-bubble', msg.role === 'user' ? 'bubble-user' : 'bubble-ai']">
							<text class="msg-content">{{ msg.content }}</text>
						</view>
						<view class="msg-time">{{ formatTime(msg.createdAt || msg._time) }}</view>
					</view>
					<view class="msg-avatar" v-if="msg.role === 'user'">😊</view>
				</view>

				<!-- AI正在输入 -->
				<view class="message-item message-ai" v-if="isTyping">
					<view class="msg-avatar">🤖</view>
					<view class="msg-bubble bubble-ai typing-bubble">
						<view class="typing-dots">
							<view class="dot"></view>
							<view class="dot"></view>
							<view class="dot"></view>
						</view>
					</view>
				</view>
			</view>

			<!-- 推荐商品卡片（AI回复后显示） -->
			<view class="recommend-section" v-if="showRecommendations && recommendations.length > 0">
				<view class="recommend-header">
					<text class="recommend-title">🎯 {{ recommendReason }}</text>
				</view>
				<scroll-view class="recommend-list" scroll-x :show-scrollbar="false">
					<view class="recommend-item" v-for="item in recommendations" :key="item.id" @click="goToProduct(item.id)">
						<image class="recommend-image" :src="item.image || '/static/logo.png'" mode="aspectFill" />
						<view class="recommend-name">{{ item.name }}</view>
						<view class="recommend-price">¥{{ item.price }}</view>
					</view>
				</scroll-view>
			</view>

			<!-- 推荐问题 -->
			<view class="suggestions-section" v-if="suggestions.length > 0 && messages.length <= 2">
				<view class="suggestions-title">💡 你可以这样问我</view>
				<view class="suggestions-list">
					<view class="suggestion-item" v-for="item in suggestions" :key="item.id" @click="sendSuggestion(item.text)">
						<text class="suggestion-icon">{{ item.icon }}</text>
						<text class="suggestion-text">{{ item.text }}</text>
					</view>
				</view>
			</view>
		</scroll-view>

		<!-- 底部输入区域 -->
		<view class="input-area safe-area-bottom">
			<view class="input-row">
				<view class="input-voice-btn" @click="toggleVoiceMode">
					<text>{{ isVoiceMode ? '⌨️' : '🎤' }}</text>
				</view>
				<view class="input-wrapper" v-if="!isVoiceMode">
					<input class="chat-input" v-model="inputText" placeholder="输入你的问题..." :disabled="isTyping" confirm-type="send" @confirm="sendMessage" maxlength="500" />
				</view>
				<view class="voice-wrapper" v-else @touchstart="startVoice" @touchend="stopVoice">
					<text class="voice-btn-text">{{ isRecording ? '正在聆听...' : '按住说话' }}</text>
				</view>
				<view class="input-send-btn" @click="sendMessage" v-if="inputText.trim() && !isVoiceMode">
					<text class="send-icon">↑</text>
				</view>
			</view>
		</view>

		<!-- 会话列表弹窗 -->
		<view class="sessions-overlay" v-if="showSessions" @click="showSessions = false">
			<view class="sessions-panel" @click.stop>
				<view class="sessions-header">
					<text class="sessions-title">对话记录</text>
					<text class="sessions-close" @click="showSessions = false">✕</text>
				</view>
				<view class="sessions-new" @click="startNewSession">
					<text>＋ 新建对话</text>
				</view>
				<scroll-view class="sessions-list" scroll-y>
					<view class="session-item" v-for="s in sessionList" :key="s.sessionId" @click="switchSession(s.sessionId)">
						<view class="session-content">
							<text class="session-title">{{ s.title || '新对话' }}</text>
							<text class="session-count">{{ s.messageCount }}条消息</text>
						</view>
						<text class="session-delete" @click.stop="deleteSession(s.sessionId)">🗑</text>
					</view>
					<view class="sessions-empty" v-if="sessionList.length === 0">
						<text>暂无对话记录</text>
					</view>
				</scroll-view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, nextTick, onUnmounted } from 'vue'
import { onShow, onHide } from '@dcloudio/uni-app'
import {
	sendAiMessageApi,
	getAiHistoryApi,
	getAiSessionsApi,
	createAiSessionApi,
	deleteAiSessionApi,
	getAiRecommendationsApi,
	getAiSuggestionsApi
} from '@/api/index.js'

const messages = ref([])
const inputText = ref('')
const isTyping = ref(false)
const isLoading = ref(false)
const scrollTop = ref(0)
const isVoiceMode = ref(false)
const isRecording = ref(false)
const isOnline = ref(true)
const hasMoreHistory = ref(false)

const currentSessionId = ref('')
const sessionList = ref([])
const showSessions = ref(false)

const suggestions = ref([])
const recommendations = ref([])
const recommendReason = ref('为你推荐')
const showRecommendations = ref(false)

let lastBeforeId = null

const scrollToBottom = () => {
	nextTick(() => {
		scrollTop.value = scrollTop.value + 1
		setTimeout(() => {
			scrollTop.value = 99999
		}, 100)
	})
}

const formatTime = (time) => {
	if (!time) return ''
	const d = new Date(time)
	const h = String(d.getHours()).padStart(2, '0')
	const m = String(d.getMinutes()).padStart(2, '0')
	return `${h}:${m}`
}

const addMessage = (role, content, time) => {
	messages.value.push({
		_id: Date.now() + Math.random(),
		role,
		content,
		_time: time || new Date().toISOString()
	})
	scrollToBottom()
}

const getGreeting = () => {
	const hour = new Date().getHours()
	if (hour < 9) return '早上好呀～有什么需要帮你的？☀️'
	if (hour < 12) return '上午好！今天想给宝宝买点什么？🛒'
	if (hour < 14) return '中午好～别忘了休息一下哦 😊'
	if (hour < 18) return '下午好！有什么育儿问题都可以问我 👶'
	return '晚上好～辛苦一天的妈妈最棒了 💕'
}

const initChat = async () => {
	try {
		uni.getNetworkType({
			success: (res) => {
				isOnline.value = res.networkType !== 'none'
			}
		})

		try {
			const sessionsRes = await getAiSessionsApi()
			if (sessionsRes.code === 200) {
				sessionList.value = sessionsRes.data?.sessions || []
			}
		} catch (e) {
			console.log('[AI] 获取会话列表失败:', e)
		}

		try {
			const sugRes = await getAiSuggestionsApi()
			if (sugRes.code === 200) {
				const seen = new Set()
				suggestions.value = (sugRes.data?.questions || []).filter(q => {
					if (!q || q.id == null) return true
					if (seen.has(q.id)) return false
					seen.add(q.id)
					return true
				})
			}
		} catch (e) {
			suggestions.value = [
				{ id: 1, text: '有什么适合新生儿的商品推荐？', icon: '👶' },
				{ id: 2, text: '最近有什么优惠活动？', icon: '🎁' },
				{ id: 3, text: '如何选择适合宝宝的奶粉？', icon: '🍼' },
				{ id: 4, text: '宝宝红屁股怎么办？', icon: '🩹' }
			]
		}

		if (messages.value.length === 0) {
			addMessage('assistant', getGreeting())
		}

		fetchRecommendations()
	} catch (e) {
		console.error('[AI] 初始化失败:', e)
	}
}

const fetchRecommendations = async () => {
	try {
		const res = await getAiRecommendationsApi({ limit: 6 })
		if (res.code === 200 && res.data?.products?.length > 0) {
			const seen = new Set()
			recommendations.value = res.data.products.filter(p => {
				if (!p || p.id == null) return true
				if (seen.has(p.id)) return false
				seen.add(p.id)
				return true
			})
			recommendReason.value = res.data.reason || '为你推荐'
		}
	} catch (e) {
		console.log('[AI] 推荐获取失败:', e)
	}
}

const sendMessage = async (e) => {
	let text = ''
	if (typeof e === 'string') {
		text = e
	} else if (e && e.detail && e.detail.value) {
		text = e.detail.value
	} else {
		text = inputText.value
	}
	const content = text.trim()
	if (!content || isTyping.value) return

	if (!isOnline.value) {
		addMessage('assistant', '当前网络不可用，请检查网络后重试 📡\n\n可以先看看下面的推荐商品～')
		showRecommendations.value = true
		return
	}

	inputText.value = ''
	isTyping.value = true
	showRecommendations.value = false
	addMessage('user', content)
	suggestions.value = []

	try {
		const res = await sendAiMessageApi({
			message: content,
			sessionId: currentSessionId.value || undefined
		})

		if (res.code === 200) {
			const data = res.data
			currentSessionId.value = data.sessionId
			addMessage('assistant', data.reply)
			showRecommendations.value = true

			if (data.isFallback) {
				console.log('[AI] 使用本地回复')
			}
		} else {
			addMessage('assistant', '抱歉，我暂时无法回答这个问题。请稍后再试 🙏')
		}
	} catch (e) {
		console.error('[AI] 发送消息失败:', e)
		if (e.errMsg && e.errMsg.includes('timeout')) {
			addMessage('assistant', '网络响应较慢，请稍后再试 ⏳')
		} else {
			addMessage('assistant', '网络连接异常，请检查后重试 📡')
		}
	} finally {
		isTyping.value = false
		updateSessionList()
	}
}

const sendSuggestion = (text) => {
	sendMessage(text)
}

const loadMoreHistory = async () => {
	if (!currentSessionId.value || isLoading.value) return

	isLoading.value = true
	try {
		const params = {}
		if (lastBeforeId) params.beforeId = lastBeforeId

		const res = await getAiHistoryApi(currentSessionId.value, params)
		if (res.code === 200) {
			const historyMsgs = res.data?.messages || []
			if (historyMsgs.length < 50) {
				hasMoreHistory.value = false
			}
			if (historyMsgs.length > 0) {
				const newMsgs = historyMsgs.map(m => ({
					_id: m.id,
					role: m.role,
					content: m.content,
					createdAt: m.createdAt
				}))
				messages.value = [...newMsgs, ...messages.value]
				lastBeforeId = historyMsgs[0]?.id
			}
		}
	} catch (e) {
		console.error('[AI] 加载历史失败:', e)
	} finally {
		isLoading.value = false
	}
}

const updateSessionList = async () => {
	try {
		const res = await getAiSessionsApi()
		if (res.code === 200) {
			sessionList.value = res.data?.sessions || []
		}
	} catch (e) {
		// 静默更新
	}
}

const startNewSession = () => {
	messages.value = []
	currentSessionId.value = ''
	lastBeforeId = null
	hasMoreHistory.value = false
	showRecommendations.value = false
	showSessions.value = false
	suggestions.value = [
		{ id: 1, text: '有什么适合新生儿的商品推荐？', icon: '👶' },
		{ id: 2, text: '最近有什么优惠活动？', icon: '🎁' },
		{ id: 3, text: '如何选择适合宝宝的奶粉？', icon: '🍼' },
		{ id: 4, text: '宝宝红屁股怎么办？', icon: '🩹' }
	]
	addMessage('assistant', getGreeting())
	scrollToBottom()
}

const switchSession = async (sessionId) => {
	showSessions.value = false
	if (sessionId === currentSessionId.value) return

	currentSessionId.value = sessionId
	messages.value = []
	isLoading.value = true

	try {
		const res = await getAiHistoryApi(sessionId, { limit: 50 })
		if (res.code === 200) {
			const historyMsgs = res.data?.messages || []
			messages.value = historyMsgs.map(m => ({
				_id: m.id,
				role: m.role,
				content: m.content,
				createdAt: m.createdAt
			}))
			if (historyMsgs.length >= 50) {
				hasMoreHistory.value = true
				lastBeforeId = historyMsgs[0]?.id
			}
			scrollToBottom()
		}
	} catch (e) {
		console.error('[AI] 切换会话失败:', e)
	} finally {
		isLoading.value = false
	}
}

const deleteSession = async (sessionId) => {
	try {
		await deleteAiSessionApi(sessionId)
		sessionList.value = sessionList.value.filter(s => s.sessionId !== sessionId)
		if (sessionId === currentSessionId.value) {
			startNewSession()
		}
	} catch (e) {
		console.error('[AI] 删除会话失败:', e)
	}
}

const toggleVoiceMode = () => {
	isVoiceMode.value = !isVoiceMode.value
}

const startVoice = () => {
	isRecording.value = true
	console.log('[AI] 开始语音录制')
}

const stopVoice = () => {
	isRecording.value = false
	console.log('[AI] 停止语音录制')
	addMessage('assistant', '语音识别功能需要使用微信同声传译插件或第三方语音服务。如需此功能，请在微信公众平台开通语音识别能力 🙏')
}

const goToProduct = (id) => {
	if (id) {
		uni.navigateTo({ url: `/pages/product/detail?id=${id}` })
	}
}

const goBack = () => {
	uni.navigateBack({ delta: 1 })
}

onShow(() => {
	if (messages.value.length === 0) {
		initChat()
	}
})

onHide(() => {
	isRecording.value = false
})

onUnmounted(() => {
	isRecording.value = false
})
</script>

<style lang="scss" scoped>
.ai-assistant-page {
	display: flex;
	flex-direction: column;
	height: 100vh;
	background: #fdf6f0;
}

.nav-bar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 12px 16px;
	background: #fff;
	border-bottom: 1px solid #f0e4e0;
	position: sticky;
	top: 0;
	z-index: 10;
}

.nav-back {
	font-size: 20px;
	color: #4a3f44;
}

.nav-center {
	display: flex;
	flex-direction: column;
	align-items: center;
}

.nav-title {
	font-size: 17px;
	font-weight: 600;
	color: #4a3f44;
}

.nav-subtitle {
	font-size: 11px;
	color: #e74c3c;
}

.nav-icon {
	font-size: 20px;
}

.chat-area {
	flex: 1;
	padding: 16px;
	overflow-y: auto;
}

.welcome-section {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 40px 20px;
}

.welcome-avatar {
	font-size: 56px;
	margin-bottom: 16px;
}

.welcome-text {
	font-size: 18px;
	color: #4a3f44;
	font-weight: 500;
	margin-bottom: 8px;
}

.highlight {
	color: #f29c9f;
}

.welcome-desc {
	font-size: 14px;
	color: #999;
}

.load-more {
	text-align: center;
	padding: 12px 0;
}

.load-more-text {
	font-size: 13px;
	color: #f29c9f;
}

.message-list {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.message-item {
	display: flex;
	align-items: flex-start;
	gap: 8px;
	max-width: 85%;
}

.message-user {
	align-self: flex-end;
	flex-direction: row-reverse;
}

.message-ai {
	align-self: flex-start;
}

.msg-avatar {
	font-size: 28px;
	flex-shrink: 0;
	width: 36px;
	text-align: center;
}

.msg-bubble-wrapper {
	display: flex;
	flex-direction: column;
}

.msg-bubble {
	padding: 10px 14px;
	border-radius: 16px;
	font-size: 15px;
	line-height: 1.6;
	word-break: break-word;
	max-width: 260px;
}

.bubble-user {
	background: linear-gradient(135deg, #f29c9f, #f5c77e);
	color: #fff;
	border-bottom-right-radius: 4px;
}

.bubble-ai {
	background: #fff;
	color: #4a3f44;
	border-bottom-left-radius: 4px;
	box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.msg-time {
	font-size: 11px;
	color: #bbb;
	margin-top: 4px;
	padding: 0 4px;
}

.message-user .msg-time {
	text-align: right;
}

.typing-bubble {
	padding: 14px 18px;
}

.typing-dots {
	display: flex;
	gap: 4px;
}

.dot {
	width: 7px;
	height: 7px;
	border-radius: 50%;
	background: #ccc;
	animation: dotPulse 1.4s infinite ease-in-out both;
}

.dot:nth-child(1) { animation-delay: 0s; }
.dot:nth-child(2) { animation-delay: 0.2s; }
.dot:nth-child(3) { animation-delay: 0.4s; }

@keyframes dotPulse {
	0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
	40% { transform: scale(1); opacity: 1; }
}

.recommend-section {
	margin-top: 16px;
	padding: 12px;
	background: #fff;
	border-radius: 12px;
}

.recommend-header {
	margin-bottom: 10px;
}

.recommend-title {
	font-size: 14px;
	color: #4a3f44;
	font-weight: 500;
}

.recommend-list {
	display: flex;
	white-space: nowrap;
}

.recommend-item {
	display: inline-flex;
	flex-direction: column;
	width: 120px;
	margin-right: 10px;
	flex-shrink: 0;
}

.recommend-image {
	width: 120px;
	height: 120px;
	border-radius: 8px;
	background: #f5f5f5;
}

.recommend-name {
	font-size: 12px;
	color: #4a3f44;
	margin-top: 6px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.recommend-price {
	font-size: 14px;
	color: #f29c9f;
	font-weight: 600;
	margin-top: 2px;
}

.suggestions-section {
	margin-top: 20px;
	padding: 12px;
	background: #fff;
	border-radius: 12px;
}

.suggestions-title {
	font-size: 14px;
	color: #999;
	margin-bottom: 10px;
}

.suggestions-list {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
}

.suggestion-item {
	display: flex;
	align-items: center;
	gap: 4px;
	padding: 8px 12px;
	background: #fdf6f0;
	border-radius: 20px;
	border: 1px solid #f0e4e0;
}

.suggestion-icon {
	font-size: 14px;
}

.suggestion-text {
	font-size: 13px;
	color: #4a3f44;
}

.input-area {
	padding: 10px 12px;
	background: #fff;
	border-top: 1px solid #f0e4e0;
}

.input-row {
	display: flex;
	align-items: center;
	gap: 8px;
}

.input-voice-btn {
	width: 36px;
	height: 36px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 20px;
	background: #fdf6f0;
	border-radius: 50%;
}

.input-wrapper {
	flex: 1;
}

.chat-input {
	flex: 1;
	height: 38px;
	padding: 0 14px;
	background: #fdf6f0;
	border-radius: 20px;
	font-size: 14px;
	border: 1px solid #f0e4e0;
}

.voice-wrapper {
	flex: 1;
	height: 38px;
	display: flex;
	align-items: center;
	justify-content: center;
	background: #f29c9f;
	border-radius: 20px;
}

.voice-btn-text {
	font-size: 14px;
	color: #fff;
}

.input-send-btn {
	width: 36px;
	height: 36px;
	display: flex;
	align-items: center;
	justify-content: center;
	background: linear-gradient(135deg, #f29c9f, #f5c77e);
	border-radius: 50%;
}

.send-icon {
	font-size: 18px;
	color: #fff;
	font-weight: bold;
}

.sessions-overlay {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.4);
	z-index: 100;
	display: flex;
	justify-content: flex-end;
}

.sessions-panel {
	width: 300px;
	height: 100%;
	background: #fff;
	display: flex;
	flex-direction: column;
	animation: slideIn 0.3s ease;
}

@keyframes slideIn {
	from { transform: translateX(100%); }
	to { transform: translateX(0); }
}

.sessions-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 16px;
	border-bottom: 1px solid #f0e4e0;
}

.sessions-title {
	font-size: 17px;
	font-weight: 600;
	color: #4a3f44;
}

.sessions-close {
	font-size: 18px;
	color: #999;
	padding: 4px;
}

.sessions-new {
	padding: 14px 16px;
	border-bottom: 1px solid #f0e4e0;
	color: #f29c9f;
	font-size: 15px;
}

.sessions-list {
	flex: 1;
	overflow-y: auto;
}

.session-item {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 14px 16px;
	border-bottom: 1px solid #f9f9f9;
}

.session-content {
	flex: 1;
	overflow: hidden;
}

.session-title {
	font-size: 14px;
	color: #4a3f44;
	display: block;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.session-count {
	font-size: 12px;
	color: #bbb;
	margin-top: 2px;
}

.session-delete {
	font-size: 16px;
	padding: 4px;
}

.sessions-empty {
	padding: 40px;
	text-align: center;
	color: #bbb;
	font-size: 14px;
}

.safe-area-bottom {
	padding-bottom: env(safe-area-inset-bottom, 12px);
}
</style>
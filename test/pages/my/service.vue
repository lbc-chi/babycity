<template>
	<view class="chat-service-page">
		<!-- 顶部导航栏 -->
		<view class="nav-header">
			<view class="back-btn" @click="goBack">&lt;</view>
			<text class="nav-title">在线客服</text>
			<view class="nav-placeholder"></view>
		</view>

		<!-- 时间显示 -->
		<view class="time-display">
			<text class="time-text">{{ currentTime }}</text>
		</view>

		<!-- 主内容区（聊天区域） -->
		<scroll-view
			scroll-y
			class="chat-area"
			:scroll-top="scrollTop"
			scroll-with-animation
		>
			<!-- 猜你想问卡片 -->
			<view class="guess-card">
				<view class="guess-left">
					<view class="mascot-area">
						<image class="mascot-img" src="/static/logo.png" mode="aspectFit" />
						<view class="mascot-badge">
							<text class="mascot-name">"小蜜"</text>
							<text class="mascot-sub">猜你想问</text>
						</view>
					</view>
				</view>
				<view class="guess-right">
					<view class="guess-header">
						<text class="guess-title">猜 你 想 问</text>
						<text class="refresh-btn" @click="refreshQuestions">⟳ 换一换</text>
					</view>
					<view
						class="guess-item"
						v-for="(q, idx) in guessQuestions"
						:key="idx"
						@click="sendQuickQuestion(q)"
					>
						<text class="guess-item-text">{{ q.text }}</text>
						<text v-if="q.hot" class="hot-tag">🔥</text>
						<text class="guess-arrow">&gt;</text>
					</view>
				</view>
			</view>

			<!-- 快捷入口 -->
			<view class="quick-grid">
				<view
					class="quick-item"
					v-for="(item, idx) in quickEntries"
					:key="idx"
					@click="handleQuickEntry(item)"
				>
					<text class="quick-icon">{{ item.icon }}</text>
					<text class="quick-label">{{ item.label }}</text>
				</view>
			</view>

			<!-- 聊天消息列表 -->
			<view class="message-list">
				<!-- 系统消息 -->
				<view class="msg-system" v-for="(msg, idx) in systemMessages" :key="'sys-' + idx">
					<text class="msg-system-text">{{ msg }}</text>
				</view>

				<!-- 对话消息（按时间顺序排列） -->
				<view
					v-for="(msg, idx) in messages"
					:key="msg.id || 'msg-' + idx"
					:class="['msg-row', msg.senderType === 'user' ? 'user-msg' : 'service-msg']"
				>
					<!-- 客服消息：头像在左，气泡在右 -->
					<template v-if="msg.senderType !== 'user'">
						<image class="avatar service-avatar" :src="serviceAvatarUrl" mode="aspectFill" />
						<view class="bubble service-bubble">
							<text class="bubble-text">{{ msg.content }}</text>

							<!-- 相关推荐 -->
							<view class="related-list" v-if="msg.related && msg.related.length > 0">
								<view
									class="related-item"
									v-for="(r, ri) in msg.related"
									:key="ri"
									@click="sendRelatedQuestion(r)"
								>
									<text class="related-prefix">{{ r.prefix || '' }}</text>
									<text class="related-text">{{ r.text }}</text>
								</view>
								<view class="related-actions">
									<text class="like-btn" @click.stop="rateRelated(ri, true)">👍 赞</text>
									<text class="dislike-btn" @click.stop="rateRelated(ri, false)">👎 踩</text>
								</view>
							</view>
						</view>
					</template>

					<!-- 用户消息：气泡在左，头像在右 -->
					<template v-else>
						<view class="bubble user-bubble">
							<text class="bubble-text">{{ msg.content }}</text>
							<image
								v-if="msg.image"
								class="msg-image"
								:src="msg.image"
								mode="widthFix"
								@click="previewImage(msg.image)"
							/>
						</view>
						<image class="avatar user-avatar" :src="userAvatarUrl" mode="aspectFill" />
					</template>
				</view>

				<!-- 正在输入提示 -->
				<view class="typing-indicator" v-if="isTyping">
					<image class="avatar service-avatar" :src="serviceAvatarUrl" mode="aspectFill" />
					<view class="bubble service-bubble typing-bubble">
						<text class="typing-text">稍等哦~</text>
					</view>
				</view>
			</view>

			<!-- 底部占位 -->
			<view style="height: 40rpx;"></view>
		</scroll-view>

		<!-- 浮动操作按钮 + 头像 -->
		<view class="float-bar">
			<view class="float-action-btn" @click="openNewConsultation">
				<text class="float-btn-text">咨询问题</text>
			</view>
			<image class="float-avatar" :src="userAvatarUrl" mode="aspectFill" />
		</view>

		<!-- 底部Tab导航 -->
		<view class="bottom-tabs">
			<scroll-view scroll-x class="tabs-scroll" show-scrollbar="false">
				<view class="tabs-inner">
					<text
						class="tab-item"
						:class="{ active: activeTab === tab.key }"
						v-for="tab in bottomTabs"
						:key="tab.key"
						@click="switchTab(tab)"
					>{{ tab.label }}</text>
				</view>
			</scroll-view>
		</view>

		<!-- 输入栏 -->
		<view class="input-bar">
			<view class="voice-btn" @click="toggleVoice">
				<text class="voice-icon">🎤</text>
			</view>
			<input
				class="input-field"
				v-model="inputText"
				placeholder="请输入..."
				confirm-type="send"
				@confirm="sendMessage"
				:focus="inputFocused"
				@blur="inputFocused = false"
			/>
			<view class="send-btn" :class="{ active: inputText.trim() }" @click="sendMessage">
				<text class="send-icon">+</text>
			</view>
		</view>

		<!-- ====== 评价弹窗 ====== -->
		<view class="rating-modal-mask" v-if="showRatingModal" @click="closeRatingModal">
			<view class="rating-modal" @click.stop>
				<view class="rating-header">
					<text class="rating-close" @click="closeRatingModal">×</text>
					<text class="rating-title">请对本次服务进行评价</text>
				</view>

				<view class="rating-body">
					<!-- 表情评分 -->
					<view class="emoji-ratings">
						<view
							class="emoji-item"
							v-for="(e, i) in emojiOptions"
							:key="i"
							:class="{ selected: ratingValue === e.value }"
							@click="selectEmoji(e)"
						>
							<text class="emoji-face">{{ e.emoji }}</text>
							<text class="emoji-label" :class="{ 'label-active': ratingValue === e.value }">{{ e.label }}</text>
						</view>
					</view>

					<!-- 快捷标签 -->
					<view class="tag-buttons">
						<view
							class="tag-btn"
							v-for="(t, ti) in ratingTags"
							:key="ti"
							:class="{ selected: selectedTags.includes(t) }"
							@click="toggleTag(t)"
						><text>{{ t }}</text></view>
					</view>

					<!-- 原因选项 -->
					<view class="reason-section" v-if="showReasonSection">
						<text class="reason-title">{{ reasonQuestion }}</text>
						<view class="radio-options">
							<view
								class="radio-item"
								v-for="(opt, oi) in reasonOptions"
								:key="oi"
								:class="{ selected: selectedReason === opt }"
								@click="selectedReason = opt"
							>
								<view class="radio-circle" :class="{ checked: selectedReason === opt }">
									<view class="radio-dot" v-if="selectedReason === opt"></view>
								</view>
								<text class="radio-text">{{ opt }}</text>
							</view>
						</view>
					</view>

					<!-- 文本输入 -->
					<textarea
						class="feedback-input"
						v-model="feedbackText"
						placeholder="请输入原因(200字内)..."
						maxlength="200"
					/>
				</view>

				<view class="rating-footer">
					<button class="submit-rating-btn" :disabled="!canSubmitRating" @click="submitRating">
						提交
					</button>
				</view>
			</view>
		</view>

		<!-- ====== 新建咨询弹窗 ====== -->
		<view class="modal-mask" v-if="showNewModal" @click="showNewModal = false">
			<view class="new-consult-modal" @click.stop>
				<view class="modal-head">
					<text class="modal-title">新建咨询</text>
					<text class="modal-close" @click="showNewModal = false">×</text>
				</view>

				<view class="modal-body-scroll">
					<view class="form-group">
						<text class="form-label">咨询类型 *</text>
						<view class="type-options">
							<view
								class="type-option"
								v-for="(t, i) in typeOptions"
								:key="i"
								:class="{ active: newForm.type === t.value }"
								@click="newForm.type = t.value"
							><text>{{ t.icon }} {{ t.label }}</text></view>
						</view>
					</view>

					<view class="form-group">
						<text class="form-label">标题 *</text>
						<input class="form-input" v-model="newForm.title" placeholder="请简要描述您的问题" maxlength="50" />
					</view>

					<view class="form-group">
						<text class="form-label">详细描述 *</text>
						<textarea class="form-textarea" v-model="newForm.content" placeholder="请详细描述..." maxlength="500" />
					</view>

					<view class="form-group">
						<text class="form-label">添加图片（选填）</text>
						<view class="image-upload-area" @click="chooseImage">
							<image v-if="newForm.image" class="preview-image" :src="newForm.image" mode="aspectFill" />
							<view v-else class="upload-placeholder">
								<text class="upload-icon">📷</text>
								<text class="upload-text">点击上传图片</text>
							</view>
						</view>
					</view>
				</view>

				<view class="modal-foot">
					<button class="btn-cancel" @click="showNewModal = false">取消</button>
					<button class="btn-submit" :disabled="submitting" @click="submitConsultation">
						{{ submitting ? '提交中...' : '提交' }}
					</button>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, reactive, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { onShow, onHide } from '@dcloudio/uni-app'
import {
	createSessionApi,
	getCurrentSessionApi,
	submitTicketApi,
	sendChatMessageApi,
	getChatHistoryApi,
	markChatReadApi,
	getUnreadCountApi,
	getQuickQuestionsApi,
	submitTicketRatingApi,
	submitChatRatingApi,
	uploadImageApi
} from '@/api/index.js'

const userInfo = ref(null)
const userAvatarUrl = ref('https://picsum.photos/id/64/100/100')
const serviceAvatarUrl = ref('https://picsum.photos/id/64/100/100')

const currentTime = ref('')
const updateTime = () => {
	const now = new Date()
	currentTime.value = `${now.getMonth() + 1}月${now.getDate()}日 ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`
}
updateTime()

let messagePollTimer = null
let lastMessageId = 0

const startMessagePolling = () => {
	stopMessagePolling()
	messagePollTimer = setInterval(async () => {
		if (!sessionReady.value || !currentSessionId.value) return
		try {
			const res = await getChatHistoryApi({ sessionId: currentSessionId.value, limit: 20 })
			if (res.code === 200 && res.data) {
				const list = Array.isArray(res.data) ? res.data : []
				if (list.length > 0) {
					const latestMsg = list[list.length - 1]
					if (latestMsg.id && latestMsg.id > lastMessageId) {
						await loadHistory()
						lastMessageId = latestMsg.id
					}
				}
			}
		} catch (e) {}
	}, 5000)
}

const stopMessagePolling = () => {
	if (messagePollTimer) {
		clearInterval(messagePollTimer)
		messagePollTimer = null
	}
}

// 会话状态
const currentSessionId = ref(null)
const currentUserId = ref(null)
const sessionReady = ref(false)

const guessQuestionsPool = [
	{ text: '如何修改收货地址？', hot: false },
	{ text: '订单如何取消？', hot: false },
	{ text: '优惠券如何使用？', hot: false },
	{ text: '如何申请退款？', hot: false },
	{ text: '账户无法正常使用', hot: false },
	{ text: '商品发货时间说明', hot: true },
	{ text: '积分如何获取？', hot: false },
	{ text: '查看客服热线', hot: false }
]
const guessQuestions = ref([])
const shuffleQuestions = () => {
	const pool = [...guessQuestionsPool]
	for (let i = pool.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1))
		;[pool[i], pool[j]] = [pool[j], pool[i]]
	}
	guessQuestions.value = pool.slice(0, 4)
}
shuffleQuestions()

const refreshQuestions = async () => {
	shuffleQuestions()
	try {
		const res = await getQuickQuestionsApi(4)
		if (res.code === 200 && res.data) {
			guessQuestions.value = res.data
		}
	} catch (e) {}
}

const quickEntries = ref([
	{ icon: '💰', label: '订单查询', key: 'orders' },
	{ icon: '🚚', label: '物流跟踪', key: 'logistics' },
	{ icon: '🎫', label: '优惠券', key: 'coupon' },
	{ icon: '⭐', label: '积分商城', key: 'points' }
])

const bottomTabs = ref([
	{ key: 'rating', label: '服务评价' },
	{ key: 'faq', label: '常见问题' },
	{ key: 'consult', label: '在线咨询' },
	{ key: 'complaint', label: '投诉建议' }
])
const activeTab = ref('')

const scrollTop = ref(0)
const systemMessages = ref(['小蜜为您服务'])
const messages = ref([])
const isTyping = ref(false)

const inputText = ref('')
const inputFocused = ref(false)

const showNewModal = ref(false)
const submitting = ref(false)
const typeOptions = [
	{ label: '商品咨询', value: 'consultation', icon: '🛍️' },
	{ label: '投诉建议', value: 'complaint', icon: '⚠️' },
	{ label: '售后问题', value: 'after_sale', icon: '🔧' },
	{ label: '其他', value: 'other', icon: '❓' }
]
const newForm = reactive({ type: 'consultation', title: '', content: '', image: '' })

const showRatingModal = ref(false)
const currentRatingTargetId = ref(null)
const emojiOptions = [
	{ value: 1, emoji: '😠', label: '不满意' },
	{ value: 2, emoji: '😐', label: '一般' },
	{ value: 3, emoji: '🙂', label: '满意' },
	{ value: 4, emoji: '😊', label: '很满意' },
	{ value: 5, emoji: '🤩', label: '超预期' }
]
const ratingTags = ['沟通非常顺畅', '有效推进解决', '产品功能好用', '操作简单便捷']
const selectedTags = ref([])
const showReasonSection = ref(true)
const reasonQuestion = ref('是什么原因使您想进行服务评价？')
const reasonOptions = ref(['机器人未提供正确的答案', '无法理解机器人的答案', '机器使用不方便', '习惯使用人工服务', '其他原因'])
const selectedReason = ref(null)
const feedbackText = ref('')
const ratingValue = ref(0)

const canSubmitRating = computed(() => ratingValue.value > 0)

const getUserId = () => {
	const u = uni.getStorageSync('userInfo') || uni.getStorageSync('user')
	if (!u) return null
	try {
		return typeof u === 'string' ? JSON.parse(u).id : u.id
	} catch { return u.id }
}

const scrollToBottom = () => {
	nextTick(() => { scrollTop.value = 99999 })
}

const appendMessage = (msg, isUser) => {
	const item = {
		content: msg.content || '',
		id: msg.id,
		createdAt: msg.createdAt,
		senderType: isUser ? 'user' : 'agent'
	}
	if (msg.imageUrl) item.image = msg.imageUrl
	if (msg.relatedQuestions) {
		try { item.related = JSON.parse(msg.relatedQuestions) } catch (e) { item.related = [] }
	}
	messages.value.push(item)
}

const initSession = async () => {
	const userId = getUserId()
	if (!userId) {
		console.warn('[Service] initSession: 无法获取用户ID')
		return
	}
	currentUserId.value = userId
	try {
		console.log('[Service] 创建会话:', { userId, channel: 'miniapp' })
		const res = await createSessionApi({ userId, channel: 'miniapp' })
		console.log('[Service] 会话创建结果:', res)
		if (res.code === 200 && res.data) {
			currentSessionId.value = res.data.sessionId
			sessionReady.value = true
			console.log('[Service] 会话就绪:', { sessionId: currentSessionId.value })
			if (res.data.welcomeMessage) {
				messages.value.push({
					content: res.data.welcomeMessage.content,
					related: [],
					senderType: 'agent'
				})
			}
			if (res.data.messageCount && res.data.messageCount > 0) {
				await loadHistory()
			}
		}
	} catch (e) {
		console.error('[Service] 初始化会话失败:', e)
	}
}

const loadHistory = async () => {
	if (!currentSessionId.value) return
	try {
		const res = await getChatHistoryApi({ sessionId: currentSessionId.value, limit: 50 })
		if (res.code === 200 && res.data) {
			messages.value = []
			const list = Array.isArray(res.data) ? res.data : []
			list.forEach(msg => {
				if (msg.senderType === 'user' || msg.senderType === 'agent') {
					appendMessage(msg, msg.senderType === 'user')
				}
			})
			scrollToBottom()
		}
	} catch (e) {}
}

const sendQuickQuestion = async (q) => {
	if (!sessionReady.value || !currentSessionId.value) {
		messages.value.push({ content: q.text, senderType: 'user' })
		scrollToBottom()
		return
	}
	messages.value.push({ content: q.text, senderType: 'user' })
	scrollToBottom()
	isTyping.value = true
	try {
		const res = await sendChatMessageApi({
			sessionId: currentSessionId.value,
			userId: currentUserId.value,
			content: q.text,
			messageType: 'text'
		})
		if (res.code === 200 && res.data) {
			isTyping.value = false
			if (res.data.userMessage) {
				const idx = messages.value.length - 1
				if (idx >= 0) messages.value[idx] = { ...messages.value[idx], ...res.data.userMessage }
			}
			if (res.data.serviceMessage) {
				appendMessage(res.data.serviceMessage, false)
			}
		}
	} catch (e) {
		isTyping.value = false
		messages.value.push({
			content: `关于"${q.text}"的问题已记录，客服会尽快为您处理。`,
			related: [{ prefix: '', text: `${q.text}的详细解答` }, { prefix: '', text: `相关常见问题` }],
			senderType: 'agent'
		})
	}
	scrollToBottom()
}

const sendRelatedQuestion = async (r) => {
	if (!sessionReady.value || !currentSessionId.value) {
		messages.value.push({ content: r.text, senderType: 'user' })
		scrollToBottom()
		return
	}
	messages.value.push({ content: r.text, senderType: 'user' })
	scrollToBottom()
	isTyping.value = true
	try {
		const res = await sendChatMessageApi({
			sessionId: currentSessionId.value,
			userId: currentUserId.value,
			content: r.text,
			messageType: 'text'
		})
		isTyping.value = false
		if (res.code === 200 && res.data?.serviceMessage) {
			appendMessage(res.data.serviceMessage, false)
		} else {
			messages.value.push({ content: `"${r.text}"的相关信息已收到，正在为您查询中。`, related: [], senderType: 'agent' })
		}
	} catch (e) {
		isTyping.value = false
		messages.value.push({ content: '"${r.text}"的相关信息已收到，正在为您查询中。', related: [], senderType: 'agent' })
	}
	scrollToBottom()
}

const rateRelated = (idx, like) => {
	console.log(`相关推荐 ${idx} ${like ? '点赞' : '踩'}`)
}

const sendMessage = async () => {
	const text = inputText.value.trim()
	if (!text) return

	inputText.value = ''
	messages.value.push({ content: text, senderType: 'user' })
	scrollToBottom()

	if (!sessionReady.value || !currentSessionId.value) {
		console.warn('[Service] session未就绪，尝试重新初始化...')
		isTyping.value = true
		try {
			await initSession()
			if (!sessionReady.value || !currentSessionId.value) {
				throw new Error('会话初始化失败')
			}
		} catch (e) {
			console.error('[Service] 重新初始化失败:', e)
			isTyping.value = false
			messages.value.push({ content: '网络连接异常，请稍后重试', related: [], senderType: 'agent' })
			scrollToBottom()
			return
		}
	}

	isTyping.value = true
	try {
		console.log('[Service] 发送消息:', { sessionId: currentSessionId.value, userId: currentUserId.value, content: text })
		const res = await sendChatMessageApi({
			sessionId: currentSessionId.value,
			userId: currentUserId.value,
			content: text,
			messageType: 'text'
		})
		console.log('[Service] 发送结果:', res)
		isTyping.value = false
		if (res.code === 200 && res.data) {
			if (res.data.serviceMessage) {
				appendMessage(res.data.serviceMessage, false)
			}
		} else {
			messages.value.push({ content: '消息已发送，客服将尽快回复。', related: [], senderType: 'agent' })
		}
	} catch (e) {
		console.error('[Service] 发送消息失败:', e)
		isTyping.value = false
		messages.push({ content: '网络异常，消息已暂存，将在恢复后发送。', related: [], senderType: 'agent' })
	}
	scrollToBottom()
}

const toggleVoice = () => {
	uni.showToast({ title: '语音功能开发中', icon: 'none' })
}

const handleQuickEntry = (item) => {
	switch (item.key) {
		case 'orders':
			uni.navigateTo({ url: '/pages/order/list' }); break
		case 'coupon':
			uni.navigateTo({ url: '/pages/coupon/list?tab=my' }); break
		default:
			uni.showToast({ title: `${item.label}功能开发中`, icon: 'none' })
	}
}

const switchTab = (tab) => {
	activeTab.value = tab.key
	switch (tab.key) {
		case 'rating': openRatingModal(); break
		case 'faq': showNewModal.value = true; newForm.type = 'consultation'; break
		case 'consult': showNewModal.value = true; break
		case 'complaint': showNewModal.value = true; newForm.type = 'complaint'; break
	}
}

const openNewConsultation = () => {
	newForm.type = 'consultation'
	newForm.title = ''
	newForm.content = ''
	newForm.image = ''
	showNewModal.value = true
}

const chooseImage = () => {
	uni.chooseImage({
		count: 1,
		sizeType: ['compressed'],
		success: async (res) => {
			const tempPath = res.tempFilePaths[0]
			uni.showLoading({ title: '上传中...' })
			try {
				const result = await uploadImageApi(tempPath)
				uni.hideLoading()
				if (result.code === 200 && result.data && result.data.url) {
					newForm.image = result.data.url
				} else {
					uni.showToast({ title: '上传失败', icon: 'none' })
				}
			} catch (e) {
				uni.hideLoading()
				uni.showToast({ title: '上传失败', icon: 'none' })
			}
		}
	})
}

const submitConsultation = async () => {
	const userId = getUserId()
	if (!userId) { uni.showToast({ title: '请先登录', icon: 'none' }); return }
	if (!newForm.title.trim()) { uni.showToast({ title: '请输入标题', icon: 'none' }); return }
	if (!newForm.content.trim()) { uni.showToast({ title: '请输入内容', icon: 'none' }); return }

	submitting.value = true
	try {
		const ticketData = {
			userId,
			userName: userInfo.value?.username || '',
			userAvatar: userInfo.value?.avatar || '',
			type: newForm.type,
			title: newForm.title.trim(),
			content: newForm.content.trim(),
			sessionId: currentSessionId.value || undefined,
			images: newForm.image ? [newForm.image] : null
		}
		const res = await submitTicketApi(ticketData)

		if (res.code === 200) {
			showNewModal.value = false
			messages.value.push({ content: `[${getTypeLabel(newForm.type)}] ${newForm.title}\n${newForm.content}`, senderType: 'user' })
			if (newForm.image) {
				messages.value[messages.value.length - 1].image = newForm.image
			}
			scrollToBottom()
			currentRatingTargetId.value = res.data?.id || null
			uni.showToast({ title: '提交成功，客服将尽快处理', icon: 'success' })
		} else {
			uni.showToast({ title: res.message || '提交失败', icon: 'none' })
		}
	} catch (e) {
		uni.showToast({ title: '提交失败', icon: 'none' })
	} finally {
		submitting.value = false
	}
}

const getTypeLabel = (type) => {
	const map = { consultation: '咨询', complaint: '投诉', after_sale: '售后', suggestion: '建议', other: '其他' }
	return map[type] || type
}

const previewImage = (url) => {
	if (!url) return
	uni.previewImage({ urls: [url], current: url })
}

const openRatingModal = () => {
	ratingValue.value = 0
	selectedTags.value = []
	selectedReason.value = null
	feedbackText.value = ''
	showRatingModal.value = true
}

const closeRatingModal = () => {
	showRatingModal.value = false
}

const selectEmoji = (e) => {
	ratingValue.value = e.value
}

const toggleTag = (tag) => {
	const idx = selectedTags.value.indexOf(tag)
	if (idx >= 0) {
		selectedTags.value.splice(idx, 1)
	} else {
		selectedTags.value.push(tag)
	}
}

const submitRating = async () => {
	if (!canSubmitRating.value) return
	try {
		const targetId = currentRatingTargetId.value
		let res
		if (targetId) {
			res = await submitTicketRatingApi(targetId, {
				satisfaction: ratingValue.value,
				tags: selectedTags.value,
				reason: selectedReason.value,
				feedbackText: feedbackText.value
			})
		} else {
			res = await submitChatRatingApi({
				sessionId: currentSessionId.value,
				userId: currentUserId.value,
				satisfaction: ratingValue.value,
				tags: selectedTags.value,
				reason: selectedReason.value,
				feedbackText: feedbackText.value
			})
		}
		if (res.code === 200) {
			uni.showToast({ title: `感谢您的${ratingValue.value}星评价！`, icon: 'success' })
			closeRatingModal()
		} else {
			uni.showToast({ title: res.message || '提交失败', icon: 'none' })
		}
	} catch (e) {
		uni.showToast({ title: '评价失败', icon: 'none' })
	}
}

const goBack = () => {
	uni.navigateBack()
}

onMounted(async () => {
	await initSession()
})

onShow(async () => {
	const u = uni.getStorageSync('userInfo') || uni.getStorageSync('user')
	if (u) {
		userInfo.value = typeof u === 'string' ? JSON.parse(u) : u
		if (userInfo.value?.avatar) userAvatarUrl.value = userInfo.value.avatar
	}
	updateTime()
	if (!sessionReady.value) {
		await initSession()
	} else if (currentSessionId.value) {
		await loadHistory()
		markChatReadApi(currentSessionId.value).catch(() => {})
	}
	startMessagePolling()
})

onHide(() => {
	stopMessagePolling()
})

onUnmounted(() => {
	stopMessagePolling()
})
</script>

<style lang="scss" scoped>
.chat-service-page {
	display: flex;
	flex-direction: column;
	height: 100vh;
	background-color: #f5f6fa;
}

/* 导航栏 */
.nav-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx 30rpx;
	background: linear-gradient(135deg, #e74c3c 0%, #c0392b 50%, #a93226 100%);
	height: 88rpx;

	.back-btn {
		font-size: 44rpx;
		color: #fff;
		width: 60rpx;
	}

	.nav-title {
		font-size: 34rpx;
		font-weight: bold;
		color: #fff;
	}

	.nav-placeholder {
		width: 60rpx;
	}
}

/* 时间 */
.time-display {
	text-align: center;
	padding: 12rpx 0;
	background: #f5f6fa;

	.time-text {
		font-size: 24rpx;
		color: #b8a9ae;
	}
}

/* 聊天区域 */
.chat-area {
	flex: 1;
	padding: 0 24rpx;
}

/* 猜你想问卡片 */
.guess-card {
	display: flex;
	background: #fff;
	border-radius: 16rpx;
	padding: 24rpx;
	margin-bottom: 16rpx;
	box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);

	.guess-left {
		margin-right: 20rpx;
		flex-shrink: 0;

		.mascot-area {
			width: 140rpx;
			height: 160rpx;
			background: linear-gradient(135deg, #c0392b, #e74c3c);
			border-radius: 12rpx;
			position: relative;
			display: flex;
			align-items: center;
			justify-content: center;

			.mascot-img {
				width: 80rpx;
				height: 80rpx;
				border-radius: 50%;
				border: 2rpx solid rgba(255,255,255,0.8);
			}

			.mascot-badge {
				position: absolute;
				bottom: 10rpx;
				left: 0;
				right: 0;
				text-align: center;

				.mascot-name {
					display: block;
					font-size: 22rpx;
					color: #fff;
					font-weight: bold;
				}

				.mascot-sub {
					display: block;
					font-size: 18rpx;
					color: rgba(255,255,255,0.85);
				}
			}
		}
	}

	.guess-right {
		flex: 1;

		.guess-header {
			display: flex;
			justify-content: space-between;
			align-items: center;
			margin-bottom: 14rpx;

			.guess-title {
				font-size: 28rpx;
				font-weight: bold;
				color: #4a3f44;
			}

			.refresh-btn {
				font-size: 24rpx;
				color: #e74c3c;
			}
		}

		.guess-item {
			display: flex;
			align-items: center;
			padding: 10rpx 0;
			border-bottom: 1rpx solid #f5f5f5;

			&:last-child { border-bottom: none; }

			.guess-item-text {
				flex: 1;
				font-size: 26rpx;
				color: #4a3f44;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
			}

			.hot-tag {
				font-size: 20rpx;
				margin-right: 8rpx;
				flex-shrink: 0;
			}

			.guess-arrow {
				font-size: 26rpx;
				color: #ccc;
				flex-shrink: 0;
			}
		}
	}
}

/* 快捷入口 */
.quick-grid {
	display: flex;
	justify-content: space-around;
	background: #fff;
	border-radius: 16rpx;
	padding: 20rpx 12rpx;
	margin-bottom: 16rpx;
	box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);

	.quick-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 10rpx;

		.quick-icon {
			font-size: 48rpx;
			margin-bottom: 8rpx;
		}

		.quick-label {
			font-size: 22rpx;
			color: #666;
		}
	}
}

/* 消息列表 */
.message-list {
	padding: 16rpx 0;
}

.msg-system {
	text-align: center;
	margin: 20rpx 0;

	.msg-system-text {
		font-size: 22rpx;
		color: #bbb;
		background: rgba(0,0,0,0.04);
		padding: 6rpx 20rpx;
		border-radius: 16rpx;
	}
}

.msg-row {
	display: flex;
	margin-bottom: 24rpx;
	align-items: flex-start;

	&.service-msg {
		justify-content: flex-start;
	}

	&.user-msg {
		justify-content: flex-end;
	}
}

.avatar {
	width: 72rpx;
	height: 72rpx;
	border-radius: 50%;
	flex-shrink: 0;

	.service-avatar {
		background: linear-gradient(135deg, #667eea, #764ba2);
		border: 2rpx solid #fff;
		box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.1);
	}

	.user-avatar {
		border: 2rpx solid #ffeaa7;
	}
}

.bubble {
	max-width: 70%;
	padding: 20rpx 24rpx;
	border-radius: 16rpx;
	word-break: break-all;

	.bubble-text {
		font-size: 28rpx;
		line-height: 1.6;
	}

	.msg-image {
		width: 300rpx;
		border-radius: 8rpx;
		margin-top: 12rpx;
	}
}

.service-bubble {
	background: #fff;
	border-top-left-radius: 4rpx;
	box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.05);
}

.user-bubble {
	background: linear-gradient(135deg, #e74c3c, #c0392b);
	border-top-right-radius: 4rpx;

	.bubble-text {
		color: #fff;
	}
}

.typing-bubble {
	display: inline-block;
	padding: 12rpx 20rpx;

	.typing-text {
		font-size: 26rpx;
		color: #888;
	}
}

/* 相关推荐 */
.related-list {
	margin-top: 16rpx;
	padding-top: 16rpx;
	border-top: 1rpx solid #eee;

	.related-item {
		display: flex;
		align-items: center;
		padding: 10rpx 0;

		.related-prefix {
			font-size: 24rpx;
			color: #e74c3c;
			font-weight: bold;
			margin-right: 8rpx;
		}

		.related-text {
			font-size: 26rpx;
			color: #4a3f44;
		}
	}

	.related-actions {
		display: flex;
		gap: 20rpx;
		margin-top: 8rpx;

		.like-btn, .dislike-btn {
			font-size: 24rpx;
			padding: 4rpx 16rpx;
			border-radius: 16rpx;
			background: #f5f5f5;
		}
	}
}

/* 正在输入 */
.typing-indicator {
	display: flex;
	align-items: flex-start;
	margin-bottom: 24rpx;
}

/* 浮动栏 */
.float-bar {
	position: absolute;
	top: calc(88rpx + var(--status-bar-height, 44px) + 80rpx);
	right: 24rpx;
	display: flex;
	align-items: center;
	gap: 16rpx;
	z-index: 10;

	.float-action-btn {
		background: linear-gradient(135deg, #e74c3c, #c0392b);
		padding: 12rpx 28rpx;
		border-radius: 32rpx;
		box-shadow: 0 4rpx 16rpx rgba(231, 76, 60, 0.35);

		.float-btn-text {
			font-size: 26rpx;
			color: #fff;
			font-weight: 500;
		}
	}

	.float-avatar {
		width: 64rpx;
		height: 64rpx;
		border-radius: 50%;
		border: 3rpx solid #fff;
		box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.15);
	}
}

/* 底部Tab */
.bottom-tabs {
	background: #fff;
	padding: 12rpx 0;
	border-top: 1rpx solid #eee;

	.tabs-scroll {
		white-space: nowrap;
	}

	.tabs-inner {
		display: inline-flex;
		padding: 0 20rpx;
		gap: 16rpx;
	}

	.tab-item {
		font-size: 26rpx;
		color: #666;
		padding: 10rpx 28rpx;
		border-radius: 28rpx;
		background: #f5f5f5;
		white-space: nowrap;

		&.active {
			background: #e74c3c;
			color: #fff;
		}
	}
}

/* 输入栏 */
.input-bar {
	display: flex;
	align-items: center;
	padding: 12rpx 20rpx;
	background: #fff;
	border-top: 1rpx solid #eee;
	padding-bottom: calc(12rpx + env(safe-area-inset-bottom));

	.voice-btn {
		width: 64rpx;
		height: 64rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-right: 12rpx;

		.voice-icon {
			font-size: 36rpx;
		}
	}

	.input-field {
		flex: 1;
		height: 68rpx;
		background: #f5f5f5;
		border-radius: 34rpx;
		padding: 0 24rpx;
		font-size: 28rpx;
	}

	.send-btn {
		width: 68rpx;
		height: 68rpx;
		border-radius: 50%;
		background: #ddd;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-left: 12rpx;
		transition: background 0.2s;

		&.active {
			background: linear-gradient(135deg, #e74c3c, #c0392b);
		}

		.send-icon {
			font-size: 36rpx;
			color: #fff;
			font-weight: bold;
		}
	}
}

/* ========== 评价弹窗 ========== */
.rating-modal-mask {
	position: fixed;
	top: 0; left: 0; right: 0; bottom: 0;
	background: rgba(0,0,0,0.55);
	z-index: 1000;
	display: flex;
	align-items: flex-end;
	justify-content: center;
}

.rating-modal {
	width: 100%;
	background: #fff;
	border-radius: 28rpx 28rpx 0 0;
	max-height: 90vh;
	display: flex;
	flex-direction: column;

	.rating-header {
		position: relative;
		padding: 32rpx 30rpx 20rpx;
		text-align: center;
		border-bottom: 1rpx solid #f0f0f0;

		.rating-close {
			position: absolute;
			left: 30rpx;
			top: 32rpx;
			font-size: 40rpx;
			color: #b8a9ae;
		}

		.rating-title {
			font-size: 32rpx;
			font-weight: bold;
			color: #4a3f44;
		}
	}

	.rating-body {
		padding: 30rpx;
		overflow-y: auto;
	}

	/* 表情评分 */
	.emoji-ratings {
		display: flex;
		justify-content: space-around;
		margin-bottom: 30rpx;

		.emoji-item {
			display: flex;
			flex-direction: column;
			align-items: center;
			padding: 12rpx 16rpx;
			border-radius: 16rpx;
			transition: all 0.2s;

			&.selected {
				background: #fff5f5;
				transform: scale(1.08);
			}

			.emoji-face {
				font-size: 52rpx;
				margin-bottom: 6rpx;
			}

			.emoji-label {
				font-size: 22rpx;
				color: #b8a9ae;

				&.label-active {
					color: #e74c3c;
					font-weight: 500;
				}
			}
		}
	}

	/* 标签按钮 */
	.tag-buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 16rpx;
		margin-bottom: 24rpx;

		.tag-btn {
			padding: 14rpx 28rpx;
			border: 1rpx solid #ddd;
			border-radius: 32rpx;
			font-size: 26rpx;
			color: #666;
			background: #fff;

			&.selected {
				border-color: #e74c3c;
				background: #fff5f5;
				color: #e74c3c;
			}
		}
	}

	/* 原因选择 */
	.reason-section {
		margin-bottom: 24rpx;

		.reason-title {
			font-size: 28rpx;
			color: #4a3f44;
			font-weight: 500;
			margin-bottom: 16rpx;
			display: block;
		}

		.radio-options {
			.radio-item {
				display: flex;
				align-items: center;
				padding: 14rpx 0;

				.radio-circle {
					width: 36rpx;
					height: 36rpx;
					border-radius: 50%;
					border: 2rpx solid #ddd;
					display: flex;
					align-items: center;
					justify-content: center;
					margin-right: 14rpx;
					flex-shrink: 0;
					transition: all 0.2s;

					&.checked {
						border-color: #e74c3c;
						background: #e74c3c;
					}

					.radio-dot {
						width: 14rpx;
						height: 14rpx;
						border-radius: 50%;
						background: #fff;
					}
				}

				.radio-text {
					font-size: 28rpx;
					color: #4a3f44;
				}

				&.selected {
					.radio-circle { border-color: #e74c3c; background: #e74c3c; }
					.radio-text { color: #e74c3c; font-weight: 500; }
				}
			}
		}
	}

	/* 文本输入 */
	.feedback-input {
		width: 100%;
		height: 180rpx;
		background: #f8f8f8;
		border-radius: 12rpx;
		padding: 20rpx;
		font-size: 28rpx;
		color: #4a3f44;
		box-sizing: border-box;
	}

	.rating-footer {
		padding: 20rpx 30rpx;
		padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
		border-top: 1rpx solid #f0f0f0;

		.submit-rating-btn {
			width: 100%;
			height: 84rpx;
			line-height: 84rpx;
			border-radius: 42rpx;
			background: #ddd;
			color: #fff;
			font-size: 32rpx;
			font-weight: bold;
			border: none;

			&:not([disabled]) {
				background: linear-gradient(135deg, #e74c3c, #c0392b);
			}
		}
	}
}

/* ========== 新建咨询弹窗 ========== */
.modal-mask {
	position: fixed;
	top: 0; left: 0; right: 0; bottom: 0;
	background: rgba(0,0,0,0.5);
	z-index: 999;
	display: flex;
	align-items: flex-end;
	justify-content: center;
}

.new-consult-modal {
	width: 100%;
	background: #fff;
	border-radius: 28rpx 28rpx 0 0;
	max-height: 85vh;
	display: flex;
	flex-direction: column;

	.modal-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 30rpx;
		border-bottom: 1rpx solid #eee;

		.modal-title {
			font-size: 32rpx;
			font-weight: bold;
			color: #4a3f44;
		}

		.modal-close {
			font-size: 40rpx;
			color: #b8a9ae;
		}
	}

	.modal-body-scroll {
		padding: 30rpx;
		overflow-y: auto;

		.form-group {
			margin-bottom: 24rpx;

			.form-label {
				font-size: 28rpx;
				color: #4a3f44;
				font-weight: 500;
				display: block;
				margin-bottom: 12rpx;
			}

			.type-options {
				display: flex;
				flex-wrap: wrap;
				gap: 12rpx;

				.type-option {
					padding: 14rpx 24rpx;
					border-radius: 30rpx;
					background: #f5f5f5;
					font-size: 26rpx;
					color: #666;

					&.active {
						background: linear-gradient(135deg, #e74c3c, #c0392b);
						color: #fff;
					}
				}
			}

			.form-input {
				width: 100%;
				height: 72rpx;
				border: 1rpx solid #e8e8e8;
				border-radius: 12rpx;
				padding: 0 20rpx;
				font-size: 28rpx;
			}

			.form-textarea {
				width: 100%;
				height: 200rpx;
				border: 1rpx solid #e8e8e8;
				border-radius: 12rpx;
				padding: 16rpx 20rpx;
				font-size: 28rpx;
			}

			.image-upload-area {
				width: 160rpx;
				height: 160rpx;
				border: 2rpx dashed #ddd;
				border-radius: 12rpx;
				overflow: hidden;

				.preview-image { width: 100%; height: 100%; }

				.upload-placeholder {
					height: 100%;
					display: flex;
					flex-direction: column;
					align-items: center;
					justify-content: center;

					.upload-icon { font-size: 40rpx; }
					.upload-text { font-size: 22rpx; color: #b8a9ae; margin-top: 8rpx; }
				}
			}
		}
	}

	.modal-foot {
		display: flex;
		gap: 20rpx;
		padding: 20rpx 30rpx;
		border-top: 1rpx solid #eee;
		padding-bottom: calc(20rpx + env(safe-area-inset-bottom));

		button {
			flex: 1;
			height: 80rpx;
			line-height: 80rpx;
			border-radius: 40rpx;
			font-size: 30rpx;
			border: none;
		}

		.btn-cancel { background: #f5f5f5; color: #666; }

		.btn-submit {
			background: linear-gradient(135deg, #e74c3c, #c0392b);
			color: #fff;

			&[disabled] { opacity: 0.5; }
		}
	}
}
</style>

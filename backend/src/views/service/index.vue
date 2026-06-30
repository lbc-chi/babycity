<template>
  <div class="cs-container">
    <!-- 顶部统计栏 -->
    <div class="stats-bar">
      <div class="stat-item" v-for="s in stats" :key="s.label">
        <span class="stat-value" :style="{ color: s.color }">{{ s.value }}</span>
        <span class="stat-label">{{ s.label }}</span>
      </div>
      <div class="stat-actions">
        <el-select v-model="agentStatus" size="small" class="status-select" @change="handleStatusChange">
          <el-option label="🟢 在线" :value="'online'" />
          <el-option label="🟡 忙碌" :value="'busy'" />
          <el-option label="🔴 离线" :value="'offline'" />
        </el-select>
        <el-button size="small" type="primary" plain @click="showQuickReply = true">
          快捷回复
        </el-button>
        <el-button size="small" plain @click="showKnowledge = true">
          知识库
        </el-button>
      </div>
    </div>

    <div class="cs-main">
      <!-- 左侧：会话列表 -->
      <div class="session-panel">
        <div class="session-search">
          <el-input v-model="searchKeyword" placeholder="搜索用户/会话..." size="small" clearable
            @input="debounceSearch" prefix-icon="Search" />
        </div>
        <div class="session-tabs">
          <div v-for="tab in sessionTabs" :key="tab.key"
            :class="['tab-item', { active: activeTab === tab.key }]"
            @click="switchTab(tab.key)">
            {{ tab.label }}
            <el-tag v-if="tab.count !== undefined && tab.count > 0" size="small" type="danger" class="tab-badge">
              {{ tab.count > 99 ? '99+' : tab.count }}
            </el-tag>
          </div>
        </div>
        <div class="session-list" v-loading="sessionLoading">
          <div v-for="s in sessionList" :key="s.id"
            :class="['session-item', { active: selectedSession?.id === s.id }]"
            @click="selectSession(s)">
            <div class="session-avatar">
              <el-avatar :size="40" :src="s.user?.avatar || ''">
                {{ s.user?.username?.[0] || '?' }}
              </el-avatar>
              <span :class="['status-dot', s.user?.online ? 'online' : 'offline']" />
            </div>
            <div class="session-info">
              <div class="session-top">
                <span class="session-name">{{ s.user?.username || '匿名用户' }}</span>
                <span class="session-time">{{ formatTime(s.lastActiveAt) }}</span>
              </div>
              <div class="session-bottom">
                <span class="session-preview">{{ s.lastMessage || s.sessionNo || '暂无消息' }}</span>
                <span v-if="s.unreadCount > 0" class="unread-badge">
                  {{ s.unreadCount > 99 ? '99+' : s.unreadCount }}
                </span>
              </div>
            </div>
          </div>
          <el-empty v-if="!sessionLoading && sessionList.length === 0" description="暂无会话" :image-size="80" />
        </div>
      </div>

      <!-- 中间：聊天面板 -->
      <div class="chat-panel">
        <template v-if="selectedSession">
          <div class="chat-header">
            <div class="chat-header-info">
              <span class="chat-user-name">{{ selectedSession.user?.username || '匿名用户' }}</span>
              <span class="chat-user-id">#{{ selectedSession.user?.id }}</span>
              <el-tag size="small" :type="sessionStatusTag(selectedSession.status)">
                {{ sessionStatusLabel(selectedSession.status) }}
              </el-tag>
              <span class="chat-meta">
                消息 {{ selectedSession.messageCount || 0 }} |
                {{ formatTime(selectedSession.createdAt, 'MM-DD HH:mm') }} 创建
              </span>
            </div>
            <div class="chat-header-actions">
              <el-button size="small" @click="showTicketPanel = !showTicketPanel">
                {{ showTicketPanel ? '收起工单' : '工单' }}
              </el-button>
              <el-button size="small" @click="closeSession(selectedSession.id)" :disabled="selectedSession.status === 'closed'">
                关闭会话
              </el-button>
            </div>
          </div>
          <div class="chat-messages" ref="messageContainer" @scroll="onMessageScroll">
            <div v-if="loadingHistory" class="loading-history">
              <el-icon class="is-loading"><Loading /></el-icon> 加载中...
            </div>
            <div v-for="(msg, idx) in displayMessages" :key="msg.id || idx"
              :class="['msg-row', msg.senderType === 'user' ? 'msg-user' : 'msg-agent']">
              <div class="msg-avatar">
                <el-avatar :size="32"
                  :src="msg.senderType === 'user' ? selectedSession.user?.avatar || '' : ''">
                  {{ msg.senderType === 'user' ? (selectedSession.user?.username?.[0] || 'U') : 'K' }}
                </el-avatar>
              </div>
              <div class="msg-content-wrap">
                <div class="msg-name">
                  {{ msg.senderType === 'user' ? (selectedSession.user?.username || '用户') : '客服' }}
                  <span class="msg-time">{{ formatTime(msg.createdAt) }}</span>
                </div>
                <div class="msg-bubble" :class="{ 'msg-image': msg.messageType === 'image' }">
                  <template v-if="msg.messageType === 'image' && msg.imageUrl">
                    <el-image :src="msg.imageUrl" :preview-src-list="[msg.imageUrl]" fit="cover" class="msg-img" />
                  </template>
                  <template v-else-if="msg.messageType === 'system' || msg.senderType === 'system'">
                    <div class="msg-system">{{ msg.content }}</div>
                  </template>
                  <template v-else>
                    <div class="msg-text">{{ msg.content }}</div>
                  </template>
                  <div v-if="msg.related && msg.related.length > 0" class="msg-related">
                    <div v-for="(r, ri) in msg.related" :key="ri" class="related-item">
                      <span class="related-icon">💬</span>
                      <span>{{ r.text }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div v-if="isTyping" class="typing-indicator">
              <span class="typing-dot" /><span class="typing-dot" /><span class="typing-dot" />
            </div>
          </div>
          <div class="chat-input">
            <div class="input-toolbar">
              <el-tooltip content="发送图片" placement="top">
                <el-button text @click="triggerImageUpload">
                  <el-icon><Picture /></el-icon>
                </el-button>
              </el-tooltip>
              <el-tooltip content="快捷回复" placement="top">
                <el-button text @click="showQuickReplyPanel = !showQuickReplyPanel">
                  <el-icon><ChatDotRound /></el-icon>
                </el-button>
              </el-tooltip>
              <el-tooltip content="关闭会话" placement="top">
                <el-button text @click="closeSession(selectedSession.id)"
                  :disabled="selectedSession.status === 'closed'">
                  <el-icon><CircleClose /></el-icon>
                </el-button>
              </el-tooltip>
              <input ref="imageInput" type="file" accept="image/*" style="display:none" @change="handleImageSelect" />
            </div>
            <div v-if="showQuickReplyPanel" class="quick-reply-panel">
              <div class="qr-header">
                快捷回复
                <el-button text size="small" @click="showQuickReplyPanel = false">✕</el-button>
              </div>
              <div class="qr-list">
                <div v-for="qr in quickReplyList" :key="qr.id" class="qr-item" @click="insertQuickReply(qr)">
                  <span class="qr-cmd">{{ qr.shortcutKey || qr.name }}</span>
                  <span class="qr-preview">{{ qr.content?.substring(0, 30) }}</span>
                </div>
                <el-empty v-if="quickReplyList.length === 0" description="暂无快捷回复" :image-size="50" />
              </div>
            </div>
            <div class="input-area">
              <el-input v-model="inputText" type="textarea" :rows="3" resize="none"
                placeholder="输入消息内容..." @keydown.enter.prevent="sendMessage" maxlength="2000" show-word-limit />
              <el-button type="primary" :loading="sending" @click="sendMessage" class="send-btn">
                发送
              </el-button>
            </div>
          </div>
        </template>
        <template v-else>
          <div class="no-session-selected">
            <el-empty description="请选择一个会话开始聊天" :image-size="120">
              <template #image>
                <el-icon :size="80" color="#ddd"><ChatLineRound /></el-icon>
              </template>
            </el-empty>
          </div>
        </template>
      </div>

      <!-- 右侧：用户信息 + 工单面板 -->
      <div v-if="selectedSession && showTicketPanel" class="info-panel">
        <el-tabs v-model="infoTab" class="info-tabs">
          <el-tab-pane label="用户信息" name="user">
            <div class="user-info-section">
              <div class="user-card">
                <el-avatar :size="60" :src="selectedSession.user?.avatar || ''" />
                <div class="user-card-info">
                  <div class="user-card-name">{{ selectedSession.user?.username || '匿名用户' }}</div>
                  <div class="user-card-id">ID: {{ selectedSession.user?.id }}</div>
                </div>
              </div>
              <el-descriptions :column="1" size="small" border class="user-details">
                <el-descriptions-item label="手机号">{{ userDetail.phone || '-' }}</el-descriptions-item>
                <el-descriptions-item label="注册时间">{{ userDetail.createdAt ? formatTime(userDetail.createdAt) : '-' }}</el-descriptions-item>
                <el-descriptions-item label="会话数">{{ sessionList.filter(s => s.userId === selectedSession.userId).length }}</el-descriptions-item>
                <el-descriptions-item label="最后活跃">{{ formatTime(selectedSession.lastActiveAt) }}</el-descriptions-item>
              </el-descriptions>
              <div class="user-actions">
                <el-button size="small" @click="viewUserOrders(selectedSession.userId)">查看订单</el-button>
                <el-button size="small" @click="viewUserHistory(selectedSession.userId)">历史会话</el-button>
              </div>
            </div>
          </el-tab-pane>
          <el-tab-pane label="关联工单" name="tickets">
            <div class="ticket-section">
              <div v-for="t in selectedTickets" :key="t.id" class="ticket-card"
                :class="'ticket-' + (t.status || 'pending')">
                <div class="ticket-header">
                  <el-tag size="small" :type="ticketStatusTag(t.status)">
                    {{ ticketStatusLabel(t.status) }}
                  </el-tag>
                  <span class="ticket-no">{{ t.ticketNo || '#' + t.id }}</span>
                </div>
                <div class="ticket-title">{{ t.title || '无标题' }}</div>
                <div class="ticket-meta">
                  <span>{{ t.type ? getTypeLabel(t.type) : '-' }}</span>
                  <span>{{ t.assignee?.username || '未分配' }}</span>
                  <span>{{ formatTime(t.createdAt) }}</span>
                </div>
                <div class="ticket-actions">
                  <el-button size="small" text @click="viewTicketDetail(t)">详情</el-button>
                  <el-button size="small" text @click="assignTicketToMe(t)" v-if="!t.assigneeId">分配给我</el-button>
                </div>
              </div>
              <el-empty v-if="selectedTickets.length === 0" description="暂无关联工单" :image-size="60" />
            </div>
          </el-tab-pane>
          <el-tab-pane label="操作" name="actions">
            <div class="action-section">
              <div class="action-group">
                <div class="action-group-title">快速操作</div>
                <el-button class="action-btn" @click="createTicketForUser">创建工单</el-button>
                <el-button class="action-btn" @click="transferSession">转接会话</el-button>
                <el-button class="action-btn" @click="blacklistUser">加入黑名单</el-button>
              </div>
              <div class="action-group">
                <div class="action-group-title">标签</div>
                <el-checkbox-group v-model="sessionTags">
                  <el-checkbox v-for="tag in tagOptions" :key="tag" :label="tag" />
                </el-checkbox-group>
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>

    <!-- 快捷回复管理弹窗 -->
    <el-dialog v-model="showQuickReply" title="快捷回复管理" width="700px" destroy-on-close>
      <QuickReplyManager @use="applyQuickReply" />
    </el-dialog>

    <!-- 知识库弹窗 -->
    <el-dialog v-model="showKnowledge" title="知识库" width="800px" destroy-on-close>
      <KnowledgeManager @select="applyKnowledge" />
    </el-dialog>

    <!-- 用户历史会话弹窗 -->
    <el-dialog v-model="showHistoryDialog" title="历史会话" width="600px" destroy-on-close>
      <div v-for="h in userHistory" :key="h.id" class="history-item" @click="selectSession(h)">
        <div class="history-info">
          <div class="history-time">{{ formatTime(h.createdAt) }}</div>
          <div class="history-status">{{ h.messageCount || 0 }} 条消息</div>
        </div>
        <el-tag size="small">{{ h.status }}</el-tag>
      </div>
      <el-empty v-if="userHistory.length === 0" description="暂无历史会话" />
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Loading, Picture, ChatDotRound, CircleClose, ChatLineRound } from '@element-plus/icons-vue'
import csWebSocket from '@/utils/csWebSocket'
import * as csApi from '@/api/service-v2'
import QuickReplyManager from './QuickReplyManager.vue'
import KnowledgeManager from './KnowledgeManager.vue'

const searchKeyword = ref('')
const activeTab = ref('all')
const selectedSession = ref(null)
const sessionList = ref([])
const sessionLoading = ref(false)
const loadingHistory = ref(false)
const messageContainer = ref(null)
const displayMessages = ref([])
const inputText = ref('')
const sending = ref(false)
const isTyping = ref(false)
const showTicketPanel = ref(true)
const showQuickReplyPanel = ref(false)
const showQuickReply = ref(false)
const showKnowledge = ref(false)
const showHistoryDialog = ref(false)
const showNewTicket = ref(false)
const infoTab = ref('user')
const agentStatus = ref('online')
const sessionTags = ref([])
const userHistory = ref([])
const selectedTickets = ref([])
const quickReplyList = ref([])
const imageInput = ref(null)
const autoRefreshTimer = ref(null)
const lastFetchTime = ref(null)
const userDetail = reactive({ phone: '-', createdAt: null })

const tagOptions = ['高意向', '投诉', '售后', '售前', 'VIP', '新用户']

const stats = reactive([
  { label: '进行中会话', value: 0, color: '#409eff' },
  { label: '待处理工单', value: 0, color: '#e6a23c' },
  { label: '今日新增', value: 0, color: '#67c23a' },
  { label: '平均响应', value: '0s', color: '#909399' }
])

const sessionTabs = computed(() => [
  { key: 'all', label: '全部', count: undefined },
  { key: 'active', label: '进行中', count: stats[0].value },
  { key: 'waiting', label: '等待中' },
  { key: 'closed', label: '已关闭' }
])

const getAdminId = () => {
  try {
    const u = sessionStorage.getItem('user') || localStorage.getItem('user')
    const info = typeof u === 'string' ? JSON.parse(u) : u
    return info?.id || info?.adminId
  } catch { return null }
}

const formatTime = (t, fmt) => {
  if (!t) return ''
  const d = new Date(t)
  if (fmt) {
    const map = { 'MM': String(d.getMonth() + 1).padStart(2, '0'), 'DD': String(d.getDate()).padStart(2, '0'), 'HH': String(d.getHours()).padStart(2, '0'), 'mm': String(d.getMinutes()).padStart(2, '0') }
    return fmt.replace(/MM|DD|HH|mm/g, m => map[m])
  }
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const msgDate = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const diff = today - msgDate
  if (diff === 0) return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  if (diff === 86400000) return `昨天 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const sessionStatusLabel = (s) => ({ active: '进行中', waiting: '等待中', closed: '已关闭', pending: '待接入' }[s] || s)
const sessionStatusTag = (s) => ({ active: 'success', waiting: 'warning', closed: 'info', pending: 'danger' }[s] || 'info')
const ticketStatusLabel = (s) => ({ pending: '待处理', processing: '处理中', resolved: '已解决', closed: '已关闭' }[s] || s)
const ticketStatusTag = (s) => ({ pending: 'danger', processing: 'warning', resolved: 'success', closed: 'info' }[s] || 'info')
const getTypeLabel = (t) => ({ consultation: '咨询', complaint: '投诉', after_sale: '售后', other: '其他' }[t] || t)

let searchTimer = null
const debounceSearch = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(fetchSessions, 300)
}

const switchTab = (key) => {
  activeTab.value = key
  fetchSessions()
}

const fetchSessions = async () => {
  sessionLoading.value = true
  try {
    const params = { page: 1, pageSize: 50 }
    if (activeTab.value !== 'all') params.status = activeTab.value
    if (searchKeyword.value) params.keyword = searchKeyword.value
    const res = await csApi.getSessionList(params)
    if (res.code === 200) {
      sessionList.value = res.data?.list || res.data?.rows || []
    }
  } catch (e) {
    console.error('获取会话列表失败:', e)
  } finally {
    sessionLoading.value = false
  }
}

const selectSession = async (session) => {
  if (selectedSession.value?.id) {
    csWebSocket.unsubscribeSession(selectedSession.value.id)
  }
  selectedSession.value = session
  csWebSocket.subscribeSession(session.id)
  showQuickReplyPanel.value = false
  displayMessages.value = []
  loadingHistory.value = true
  lastFetchTime.value = null
  try {
    const res = await csApi.getSessionDetail(session.id)
    if (res.code === 200) {
      const detail = res.data
      if (detail.messages) {
        displayMessages.value = detail.messages
      }
    }
    csApi.markChatRead(session.id).catch(() => {})
    session.unreadCount = 0
  } catch (e) {
    console.error('获取会话详情失败:', e)
  } finally {
    loadingHistory.value = false
    scrollToBottom()
  }
  if (session.userId) {
    fetchUserTickets(session.userId)
    fetchUserDetail(session.userId)
  }
}

const fetchUserTickets = async (userId) => {
  try {
    const res = await csApi.getTicketList({ userId, pageSize: 20 })
    if (res.code === 200) {
      selectedTickets.value = res.data?.list || res.data?.rows || []
    }
  } catch (e) {}
}

const fetchUserDetail = async (userId) => {
  try {
    const res = await csApi.getChatByUser(userId, { limit: 1 })
    if (res.code === 200 && res.data?.length > 0) {
      const msg = res.data[0]
    }
  } catch (e) {}
}

const sendMessage = async () => {
  const content = inputText.value.trim()
  if (!content || !selectedSession.value) return
  sending.value = true
  const session = selectedSession.value
  const tempId = 'temp_' + Date.now()
  displayMessages.value.push({
    id: tempId,
    senderType: 'agent',
    content,
    createdAt: new Date().toISOString()
  })
  inputText.value = ''
  scrollToBottom()
  try {
    const adminId = getAdminId()
    const res = await csApi.sendMessageAsAgent({
      sessionId: session.id,
      content,
      messageType: 'text',
      agentId: adminId
    })
    if (res.code === 200 && res.data?.message) {
      const realMsg = res.data.message
      const tempIdx = displayMessages.value.findIndex(m => m.id === tempId)
      if (tempIdx >= 0) {
        displayMessages.value[tempIdx] = realMsg
      }
      const dupIdx = displayMessages.value.findIndex((m, i) => i !== tempIdx && String(m.id) === String(realMsg.id))
      if (dupIdx >= 0) {
        displayMessages.value.splice(dupIdx, 1)
      }
    }
  } catch (e) {
    ElMessage.error('发送失败: ' + (e.message || '网络错误'))
  } finally {
    sending.value = false
    scrollToBottom()
  }
}

const triggerImageUpload = () => {
  imageInput.value?.click()
}

const handleImageSelect = async (e) => {
  const file = e.target.files?.[0]
  if (!file || !selectedSession.value) return
  const formData = new FormData()
  formData.append('image', file)
  sending.value = true
  try {
    const adminId = getAdminId()
    const res = await csApi.sendMessageAsAgent({
      sessionId: selectedSession.value.id,
      content: '[图片]',
      messageType: 'image',
      imageUrl: URL.createObjectURL(file),
      agentId: adminId
    })
    if (res.code === 200) {
      displayMessages.value.push(res.data.message)
      scrollToBottom()
    }
  } catch (e) {
    ElMessage.error('图片发送失败')
  } finally {
    sending.value = false
    e.target.value = ''
  }
}

const insertQuickReply = (qr) => {
  inputText.value = qr.content
  showQuickReplyPanel.value = false
}

const applyQuickReply = (content) => {
  inputText.value = content
  showQuickReply.value = false
}

const applyKnowledge = (item) => {
  inputText.value = item.answer || item.content || ''
  showKnowledge.value = false
}

const closeSession = async (sessionId) => {
  if (!sessionId) return
  try {
    const res = await csApi.closeSessionApi(sessionId, { status: 'closed' })
    if (res.code === 200) {
      ElMessage.success('会话已关闭')
      selectedSession.value.status = 'closed'
      fetchSessions()
    }
  } catch (e) {
    ElMessage.error('关闭失败')
  }
}

const scrollToBottom = () => {
  nextTick(() => {
    const container = messageContainer.value
    if (container) {
      container.scrollTop = container.scrollHeight
    }
  })
}

const onMessageScroll = () => {}

const viewUserOrders = (userId) => {
  ElMessage.info('订单查询功能开发中')
}

const viewUserHistory = async (userId) => {
  try {
    const res = await csApi.getSessionList({ userId, pageSize: 20 })
    if (res.code === 200) {
      userHistory.value = res.data?.list || res.data?.rows || []
      showHistoryDialog.value = true
    }
  } catch (e) {}
}

const viewTicketDetail = (ticket) => {
  ElMessage.info('工单详情功能开发中')
}

const assignTicketToMe = async (ticket) => {
  const adminId = getAdminId()
  if (!adminId) return
  try {
    const res = await csApi.assignTicket({ ticketId: ticket.id, assigneeId: adminId })
    if (res.code === 200) {
      ElMessage.success('已分配给我')
      fetchUserTickets(selectedSession.value.userId)
    }
  } catch (e) {
    ElMessage.error('分配失败')
  }
}

const createTicketForUser = () => {
  showNewTicket.value = true
}

const transferSession = () => {
  ElMessage.info('转接功能开发中')
}

const blacklistUser = async () => {
  try {
    await ElMessageBox.confirm('确定将该用户加入黑名单？', '确认')
    ElMessage.success('已加入黑名单')
  } catch {}
}

const handleStatusChange = async (status) => {
  const adminId = getAdminId()
  if (!adminId) return
  try {
    await csApi.updateAgentStatus({ adminId, status })
  } catch (e) {}
}

const checkNewMessages = async () => {
  if (!selectedSession.value) return
  try {
    const msgs = displayMessages.value
    const lastId = msgs.length > 0 ? msgs[msgs.length - 1].id : null
    const params = { sessionId: selectedSession.value.id, limit: 20 }
    if (lastId && !String(lastId).startsWith('temp_')) {
      params.sinceId = lastId
    }
    const res = await csApi.getChatHistory(params)
    if (res.code === 200 && res.data?.length > 0) {
      const existingIds = new Set(displayMessages.value.map(m => String(m.id)))
      const newMsgs = res.data.filter(m => !existingIds.has(String(m.id)))
      if (newMsgs.length > 0) {
        displayMessages.value.push(...newMsgs)
        scrollToBottom()
      }
    }
  } catch (e) {}
}

const refreshStats = async () => {
  try {
    const res = await csApi.getStatsSummary()
    if (res.code === 200 && res.data) {
      stats[0].value = res.data.totalActive || res.data.activeSessions || 0
      stats[1].value = res.data.pendingTickets || res.data.pending || 0
      stats[2].value = res.data.todayNew || res.data.newToday || 0
      const avg = res.data.avgResponseTime || res.data.avgResponse || 0
      stats[3].value = avg > 60 ? `${Math.round(avg / 60)}m` : `${avg || 0}s`
    }
  } catch (e) {}
}

const loadQuickReplies = async () => {
  try {
    const res = await csApi.getQuickReplyList({ pageSize: 50 })
    if (res.code === 200) {
      quickReplyList.value = res.data?.list || res.data?.rows || []
    }
  } catch (e) {}
}

const startAutoRefresh = () => {
  autoRefreshTimer.value = setInterval(() => {
    checkNewMessages()
    refreshStats()
  }, 3000)
}

const stopAutoRefresh = () => {
  if (autoRefreshTimer.value) {
    clearInterval(autoRefreshTimer.value)
    autoRefreshTimer.value = null
  }
}

watch(() => selectedSession.value?.id, (newId, oldId) => {
  if (oldId) {
    csWebSocket.unsubscribeSession(oldId)
  }
  if (newId) {
    showTicketPanel.value = true
    lastFetchTime.value = null
  }
})

onMounted(async () => {
  const adminId = getAdminId()
  if (adminId) {
    csWebSocket.connect(adminId)
    csWebSocket.onMessage((msg) => {
      if (!msg || !selectedSession.value) return
      if (String(msg.sessionId) !== String(selectedSession.value.id)) return
      const exists = displayMessages.value.some(m => String(m.id) === String(msg.id))
      if (!exists) {
        displayMessages.value.push(msg)
        scrollToBottom()
      }
    })
    csWebSocket.onNewSession(() => {
      fetchSessions()
    })
    csWebSocket.onSessionUpdate(() => {
      fetchSessions()
      refreshStats()
    })
  }
  await Promise.all([
    fetchSessions(),
    refreshStats(),
    loadQuickReplies()
  ])
  startAutoRefresh()
})

onUnmounted(() => {
  stopAutoRefresh()
  csWebSocket.disconnect()
})
</script>

<style scoped>
.cs-container {
  height: calc(100vh - 110px);
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
  border-radius: 8px;
  overflow: hidden;
}

.stats-bar {
  display: flex;
  align-items: center;
  background: #fff;
  padding: 12px 20px;
  border-bottom: 1px solid #e4e7ed;
  gap: 24px;
  flex-shrink: 0;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 80px;
}

.stat-value {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.2;
}

.stat-label {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}

.stat-actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
  align-items: center;
}

.status-select { width: 110px; }

.cs-main {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.session-panel {
  width: 320px;
  min-width: 320px;
  background: #fff;
  border-right: 1px solid #e4e7ed;
  display: flex;
  flex-direction: column;
}

.session-search {
  padding: 10px 12px;
  border-bottom: 1px solid #f0f0f0;
}

.session-tabs {
  display: flex;
  padding: 8px 12px;
  gap: 4px;
  border-bottom: 1px solid #f0f0f0;
}

.tab-item {
  padding: 4px 12px;
  border-radius: 14px;
  font-size: 13px;
  cursor: pointer;
  color: #606266;
  position: relative;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: all 0.2s;
}

.tab-item:hover { background: #f0f5ff; color: #409eff; }
.tab-item.active { background: #ecf5ff; color: #409eff; font-weight: 500; }

.tab-badge { position: static; }

.session-list {
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
}

.session-item {
  display: flex;
  padding: 12px 14px;
  cursor: pointer;
  transition: background 0.15s;
  border-bottom: 1px solid #f5f5f5;
}

.session-item:hover { background: #f5f7fa; }
.session-item.active { background: #ecf5ff; }

.session-avatar {
  position: relative;
  margin-right: 10px;
  flex-shrink: 0;
}

.status-dot {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid #fff;
}

.status-dot.online { background: #67c23a; }
.status-dot.offline { background: #c0c4cc; }

.session-info { flex: 1; min-width: 0; }
.session-top { display: flex; justify-content: space-between; align-items: center; }
.session-name { font-size: 14px; font-weight: 500; color: #303133; }
.session-time { font-size: 11px; color: #c0c4cc; white-space: nowrap; }
.session-bottom { display: flex; justify-content: space-between; align-items: center; margin-top: 4px; }
.session-preview { font-size: 12px; color: #909399; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
.unread-badge {
  background: #f56c6c;
  color: #fff;
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 10px;
  margin-left: 6px;
  flex-shrink: 0;
}

.chat-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
  min-width: 0;
}

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  flex-shrink: 0;
}

.chat-header-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.chat-user-name { font-size: 15px; font-weight: 600; color: #303133; }
.chat-user-id { font-size: 12px; color: #c0c4cc; }
.chat-meta { font-size: 12px; color: #909399; }

.chat-header-actions { display: flex; gap: 8px; }

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.loading-history {
  text-align: center;
  padding: 20px;
  color: #909399;
  font-size: 13px;
}

.msg-row {
  display: flex;
  gap: 8px;
  max-width: 80%;
}

.msg-user { align-self: flex-start; }
.msg-agent { align-self: flex-end; flex-direction: row-reverse; }

.msg-avatar { flex-shrink: 0; }
.msg-content-wrap { min-width: 0; }

.msg-name {
  font-size: 11px;
  color: #909399;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.msg-agent .msg-name { justify-content: flex-end; }

.msg-time { font-size: 10px; color: #c0c4cc; }

.msg-bubble {
  padding: 10px 14px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
}

.msg-user .msg-bubble {
  background: #fff;
  border: 1px solid #e4e7ed;
  border-top-left-radius: 4px;
}

.msg-agent .msg-bubble {
  background: #409eff;
  color: #fff;
  border-top-right-radius: 4px;
}

.msg-text { white-space: pre-wrap; }

.msg-img {
  max-width: 200px;
  max-height: 200px;
  border-radius: 8px;
  cursor: pointer;
}

.msg-system {
  color: #909399;
  font-size: 12px;
  text-align: center;
  font-style: italic;
}

.msg-related {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(0,0,0,0.08);
}

.msg-agent .msg-related { border-top-color: rgba(255,255,255,0.2); }

.related-item {
  padding: 4px 8px;
  cursor: pointer;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 4px;
  border-radius: 4px;
  transition: background 0.15s;
}

.msg-user .related-item:hover { background: #f0f5ff; }
.msg-agent .related-item { color: #fff; }
.msg-agent .related-item:hover { background: rgba(255,255,255,0.1); }

.related-icon { font-size: 12px; }

.typing-indicator {
  display: flex;
  gap: 4px;
  padding: 8px 12px;
  align-self: flex-start;
}

.typing-dot {
  width: 6px; height: 6px;
  border-radius: 50%;
  background: #c0c4cc;
  animation: typingBounce 1.4s infinite ease-in-out both;
}

.typing-dot:nth-child(1) { animation-delay: -0.32s; }
.typing-dot:nth-child(2) { animation-delay: -0.16s; }
.typing-dot:nth-child(3) { animation-delay: 0s; }

@keyframes typingBounce {
  0%, 80%, 100% { transform: scale(0); }
  40% { transform: scale(1); }
}

.chat-input {
  border-top: 1px solid #e4e7ed;
  background: #fff;
  flex-shrink: 0;
}

.input-toolbar {
  display: flex;
  align-items: center;
  padding: 4px 12px;
  gap: 4px;
  border-bottom: 1px solid #f0f0f0;
}

.quick-reply-panel {
  border-bottom: 1px solid #e4e7ed;
  max-height: 180px;
  overflow-y: auto;
}

.qr-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 12px;
  font-size: 12px;
  color: #909399;
  background: #fafafa;
}

.qr-list { padding: 4px 0; }

.qr-item {
  padding: 6px 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: background 0.15s;
}

.qr-item:hover { background: #f5f7fa; }

.qr-cmd {
  background: #ecf5ff;
  color: #409eff;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-family: monospace;
  flex-shrink: 0;
}

.qr-preview { font-size: 13px; color: #606266; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.input-area {
  display: flex;
  padding: 8px 12px 12px;
  gap: 8px;
  align-items: flex-end;
}

.input-area :deep(.el-textarea__inner) {
  border: none;
  background: #f5f7fa;
  border-radius: 8px;
  font-size: 14px;
  min-height: 60px !important;
}

.input-area :deep(.el-textarea .el-input__count) {
  background: transparent;
}

.send-btn {
  height: 60px;
  width: 80px;
  flex-shrink: 0;
}

.no-session-selected {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.info-panel {
  width: 320px;
  min-width: 320px;
  background: #fff;
  border-left: 1px solid #e4e7ed;
  overflow-y: auto;
}

.info-tabs {
  height: 100%;
}

.info-tabs :deep(.el-tabs__content) {
  padding: 12px;
  height: calc(100% - 40px);
  overflow-y: auto;
}

.user-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 8px;
  margin-bottom: 12px;
}

.user-card-info { min-width: 0; }
.user-card-name { font-size: 16px; font-weight: 600; color: #303133; }
.user-card-id { font-size: 12px; color: #909399; margin-top: 2px; }

.user-details { margin-bottom: 12px; }

.user-actions { display: flex; gap: 8px; }

.ticket-section { display: flex; flex-direction: column; gap: 8px; }

.ticket-card {
  padding: 10px;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
  transition: box-shadow 0.2s;
}

.ticket-card:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
.ticket-card.ticket-pending { border-left: 3px solid #f56c6c; }
.ticket-card.ticket-processing { border-left: 3px solid #e6a23c; }
.ticket-card.ticket-resolved { border-left: 3px solid #67c23a; }
.ticket-card.ticket-closed { border-left: 3px solid #c0c4cc; }

.ticket-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.ticket-no { font-size: 12px; color: #909399; }

.ticket-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
}

.ticket-meta {
  display: flex;
  gap: 8px;
  font-size: 12px;
  color: #909399;
}

.ticket-actions {
  display: flex;
  gap: 4px;
  margin-top: 6px;
}

.action-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.action-group-title {
  font-size: 13px;
  font-weight: 500;
  color: #606266;
  margin-bottom: 4px;
}

.action-btn {
  display: block;
  width: 100%;
  margin-bottom: 4px !important;
}

.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
  transition: background 0.15s;
}

.history-item:hover { background: #f5f7fa; }

.history-time { font-size: 14px; color: #303133; }
.history-status { font-size: 12px; color: #909399; }

:deep(.el-empty__image) { display: flex; align-items: center; justify-content: center; }
</style>

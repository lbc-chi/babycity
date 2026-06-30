<template>
  <div class="ai-assistant-container">
    <h1 class="text-2xl font-bold mb-6">AI智能问答助手</h1>
    
    <!-- 聊天区域 -->
    <el-card class="chat-card">
      <template #header>
        <div class="chat-header">
          <el-icon :size="24" class="ai-icon"><ChatDotRound /></el-icon>
          <span class="font-medium">BabyCity AI助手</span>
          <el-tag type="success" size="small" class="ml-2">在线</el-tag>
        </div>
      </template>
      
      <!-- 消息列表 -->
      <div class="chat-messages" ref="messagesContainer">
        <div
          v-for="(message, index) in messages"
          :key="index"
          :class="['message', message.type === 'user' ? 'user-message' : 'ai-message']"
        >
          <div class="message-avatar">
            <el-avatar
              :size="40"
              :src="message.type === 'user' ? userAvatar : aiAvatar"
            />
          </div>
          <div class="message-content">
            <div class="message-sender">{{ message.type === 'user' ? '我' : 'AI助手' }}</div>
            <div class="message-text" v-html="formatMessage(message.content)"></div>
            <div class="message-time">{{ message.time }}</div>
          </div>
        </div>
        
        <!-- 加载中提示 -->
        <div v-if="loading" class="message ai-message">
          <div class="message-avatar">
            <el-avatar :size="40" :src="aiAvatar" />
          </div>
          <div class="message-content">
            <div class="message-sender">AI助手</div>
            <div class="message-text">
              <el-icon class="loading-icon"><Loading /></el-icon>
              <span class="ml-2">思考中...</span>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 输入区域 -->
      <div class="chat-input-area">
        <el-input
          v-model="inputMessage"
          type="textarea"
          :rows="3"
          placeholder="请输入您的问题，AI助手将为您解答..."
          :disabled="loading"
          @keydown.enter.prevent="sendMessage"
        />
        <div class="input-actions">
          <span class="hint">按 Enter 发送</span>
          <el-button
            type="primary"
            :loading="loading"
            :disabled="!inputMessage.trim()"
            @click="sendMessage"
          >
            <el-icon class="mr-1"><Promotion /></el-icon>
            发送
          </el-button>
        </div>
      </div>
    </el-card>
    
    <!-- 快捷问题 -->
    <el-card class="quick-questions mt-4">
      <template #header>
        <span class="font-medium">快捷问题</span>
      </template>
      <div class="quick-tags">
        <el-tag
          v-for="question in quickQuestions"
          :key="question"
          class="quick-tag"
          effect="plain"
          @click="selectQuickQuestion(question)"
        >
          {{ question }}
        </el-tag>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { ChatDotRound, Loading, Promotion } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import AIAPI from '@/api/ai'

const messages = ref([
  {
    type: 'ai',
    content: '您好！我是BabyCity AI智能助手，很高兴为您服务。我可以帮您解答关于母婴产品、订单管理、库存查询等方面的问题。请问有什么可以帮助您的吗？',
    time: new Date().toLocaleString()
  }
])

const inputMessage = ref('')
const loading = ref(false)
const messagesContainer = ref(null)

const userAvatar = '/images/user.png'
const aiAvatar = 'https://api.dicebear.com/7.x/bottts/svg?seed=BabyCityAI'

const quickQuestions = [
  '如何添加母婴商品？',
  '如何管理婴儿奶粉库存？',
  '如何处理母婴用品退货？',
  '如何设置童装尺码规格？',
  '如何添加婴儿纸尿裤商品？',
  '如何管理母婴会员积分？'
]

const formatMessage = (content) => {
  // 简单的Markdown格式处理
  if (!content) return ''
  return content
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>')
}

const scrollToBottom = () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}

const sendMessage = async () => {
  const message = inputMessage.value.trim()
  if (!message || loading.value) return

  // 添加用户消息
  messages.value.push({
    type: 'user',
    content: message,
    time: new Date().toLocaleString()
  })

  inputMessage.value = ''
  loading.value = true
  scrollToBottom()

  try {
    // 调用AI API
    const res = await AIAPI.chat(message)
    
    if (res.code === 200) {
      messages.value.push({
        type: 'ai',
        content: res.data.reply,
        time: new Date().toLocaleString()
      })
    } else {
      throw new Error(res.message || 'AI回复失败')
    }
  } catch (error) {
    console.error('AI对话错误:', error)
    messages.value.push({
      type: 'ai',
      content: '抱歉，我暂时无法回答您的问题。请稍后再试或联系技术支持。',
      time: new Date().toLocaleString()
    })
    ElMessage.error('AI回复失败: ' + error.message)
  } finally {
    loading.value = false
    scrollToBottom()
  }
}

const selectQuickQuestion = (question) => {
  inputMessage.value = question
}

onMounted(() => {
  scrollToBottom()
})
</script>

<style scoped>
.ai-assistant-container {
  padding: 20px;
}

.chat-card {
  min-height: 500px;
}

.chat-header {
  display: flex;
  align-items: center;
}

.ai-icon {
  color: #409EFF;
  margin-right: 8px;
}

.chat-messages {
  height: 400px;
  overflow-y: auto;
  padding: 16px;
  background-color: #f5f7fa;
  border-radius: 8px;
  margin-bottom: 16px;
}

.message {
  display: flex;
  margin-bottom: 16px;
}

.user-message {
  flex-direction: row-reverse;
}

.message-avatar {
  margin: 0 12px;
}

.message-content {
  max-width: 70%;
  padding: 12px 16px;
  border-radius: 12px;
  background-color: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.user-message .message-content {
  background-color: #409EFF;
  color: white;
}

.message-sender {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}

.user-message .message-sender {
  color: rgba(255, 255, 255, 0.8);
}

.message-text {
  line-height: 1.6;
  word-wrap: break-word;
}

.message-time {
  font-size: 11px;
  color: #c0c4cc;
  margin-top: 4px;
}

.user-message .message-time {
  color: rgba(255, 255, 255, 0.6);
}

.loading-icon {
  animation: rotate 1s linear infinite;
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.chat-input-area {
  border-top: 1px solid #ebeef5;
  padding-top: 16px;
}

.input-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
}

.hint {
  font-size: 12px;
  color: #909399;
}

.quick-questions {
  margin-top: 16px;
}

.quick-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.quick-tag {
  cursor: pointer;
  transition: all 0.3s;
}

.quick-tag:hover {
  background-color: #409EFF;
  color: white;
  border-color: #409EFF;
}

:deep(.el-textarea__inner) {
  resize: none;
}

:deep(code) {
  background-color: #f4f4f5;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'Courier New', monospace;
  font-size: 14px;
}

.user-message :deep(code) {
  background-color: rgba(255, 255, 255, 0.2);
  color: white;
}
</style>

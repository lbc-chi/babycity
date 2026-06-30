<template>
  <div class="container">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-800">🔗 快捷入口管理</h1>
        <p class="text-sm text-gray-500 mt-1">管理首页图标导航入口（如"我的订单"、"优惠券"等）</p>
      </div>
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon>
        新增快捷入口
      </el-button>
    </div>

    <div class="grid grid-cols-4 gap-4 mb-6">
      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-blue-100 text-blue-600">
            <el-icon :size="24"><Grid /></el-icon>
          </div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ entryList.length }}</p>
            <p class="text-xs text-gray-500">总数量</p>
          </div>
        </div>
      </el-card>
      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-green-100 text-green-600">
            <el-icon :size="24"><CircleCheck /></el-icon>
          </div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ activeCount }}</p>
            <p class="text-xs text-gray-500">已启用</p>
          </div>
        </div>
      </el-card>
      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-purple-100 text-purple-600">
            <el-icon :size="24"><Link /></el-icon>
          </div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ pageTypeCount }}</p>
            <p class="text-xs text-gray-500">页面跳转</p>
          </div>
        </div>
      </el-card>
      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-orange-100 text-orange-600">
            <el-icon :size="24"><Promotion /></el-icon>
          </div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ badgeCount }}</p>
            <p class="text-xs text-gray-500">带角标</p>
          </div>
        </div>
      </el-card>
    </div>

    <el-card v-loading="loading">
      <template #header>
        <div class="flex items-center justify-between">
          <span>快捷入口列表（{{ entryList.length }}条）</span>
          <div class="flex items-center gap-2">
            <el-button :type="dragEnabled ? 'primary' : 'default'" size="small" @click="dragEnabled = !dragEnabled">
              <el-icon><Rank /></el-icon>
              {{ dragEnabled ? '完成排序' : '拖拽排序' }}
            </el-button>
            <el-button size="small" @click="loadEntries">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
          </div>
        </div>
      </template>

      <el-empty
        v-if="!loading && entryList.length === 0"
        description="暂无快捷入口数据，点击上方按钮添加"
        :image-size="160"
      >
        <el-button type="primary" @click="openCreate">立即添加</el-button>
      </el-empty>

      <div v-if="entryList.length > 0" class="entry-grid">
        <draggable
          v-model="entryList"
          item-key="id"
          handle=".drag-handle"
          :disabled="!dragEnabled"
          animation="300"
          ghost-class="ghost"
          @end="onDragEnd"
          class="grid grid-cols-4 gap-4"
        >
          <template #item="{ element: entry }">
            <el-card shadow="hover" class="entry-card" :class="{ 'is-dragging': dragEnabled }">
              <div v-if="dragEnabled" class="drag-handle text-center py-2 cursor-move bg-gray-50 rounded-t">
                <el-icon><Rank /></el-icon>
              </div>
              <div class="icon-display">
                <div class="icon-wrapper" :style="{ backgroundColor: entry.bgColor || '#ff6b6b' }">
                  <span v-if="entry.iconType === 'emoji'" class="text-2xl">{{ entry.iconValue }}</span>
                  <el-icon v-else-if="entry.iconType === 'image'" :size="32" color="#fff"><PictureFilled /></el-icon>
                  <span v-else class="text-white text-xl">{{ entry.iconValue }}</span>
                </div>
                <el-tag
                  v-if="entry.badgeText"
                  size="small"
                  :type="entry.badgeColor ? 'danger' : 'info'"
                  class="badge-tag"
                >{{ entry.badgeText }}</el-tag>
              </div>
              <div class="entry-info mt-3">
                <h3 class="font-semibold text-sm text-center line-clamp-1">{{ entry.name }}</h3>
                <div class="mt-2 text-xs text-gray-500 space-y-1">
                  <div class="flex items-center justify-between">
                    <span>{{ getIconTypeName(entry.iconType) }}</span>
                    <el-tag size="small" :type="getLinkTagType(entry.linkType)">
                      {{ getLinkTypeName(entry.linkType) }}
                    </el-tag>
                  </div>
                  <div class="truncate-text" :title="entry.linkValue">链接: {{ entry.linkValue || '-' }}</div>
                </div>
              </div>
              <div class="entry-actions mt-3 pt-3 border-t flex justify-between items-center">
                <div class="flex items-center gap-1">
                  <span class="text-xs text-gray-400">{{ entry.sortOrder }}</span>
                  <el-switch v-model="entry.isActive" size="small" @change="(val) => toggleStatus(entry, val)" />
                </div>
                <div class="flex items-center gap-1">
                  <el-tooltip content="编辑" placement="top">
                    <el-button size="small" type="primary" link @click="openEdit(entry)">
                      <el-icon><Edit /></el-icon>
                    </el-button>
                  </el-tooltip>
                  <el-popconfirm title="确认删除？" @confirm="handleDelete(entry)">
                    <template #reference>
                      <el-button size="small" type="danger" link>
                        <el-icon><Delete /></el-icon>
                      </el-button>
                    </template>
                  </el-popconfirm>
                </div>
              </div>
            </el-card>
          </template>
        </draggable>
      </div>
    </el-card>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑快捷入口' : '新增快捷入口'"
      width="580px"
      destroy-on-close
      @closed="resetForm"
      class="create-dialog"
    >
      <div class="dialog-layout">
        <div class="dialog-form">
          <el-form ref="formRef" :model="form" :rules="rules" label-width="0">
            <div class="form-section">
              <h4 class="section-title">基本信息</h4>

              <el-form-item prop="name">
                <div class="field-label"><span class="required">*</span> 入口名称</div>
                <el-input
                  v-model="form.name"
                  placeholder="如：我的订单、优惠券中心"
                  maxlength="10"
                  show-word-limit
                  @input="suggestEmoji"
                />
              </el-form-item>

              <el-form-item>
                <div class="field-label"><span class="required">*</span> 图标</div>
                <div class="emoji-grid">
                  <div
                    v-for="emoji in emojiList"
                    :key="emoji"
                    class="emoji-item"
                    :class="{ active: form.iconValue === emoji }"
                    @click="selectEmoji(emoji)"
                  >{{ emoji }}</div>
                </div>
              </el-form-item>

              <el-form-item prop="linkValue">
                <div class="field-label"><span class="required">*</span> 跳转链接</div>
                <el-input
                  v-model="form.linkValue"
                  placeholder="例：/pages/order/list、https://... 或 action:checkin"
                  @input="autoDetectLinkType"
                />
                <div class="link-type-hint">
                  <el-tag size="small" :type="getLinkTagType(form.linkType)" effect="plain">
                    {{ getLinkTypeName(form.linkType) }}
                  </el-tag>
                  <span class="text-xs text-gray-400 ml-1">（自动识别）</span>
                </div>
              </el-form-item>
            </div>

            <div class="form-section">
              <div class="expand-header" @click="showAdvanced = !showAdvanced">
                <span class="section-title">高级设置</span>
                <el-icon :class="{ rotated: showAdvanced }"><ArrowDown /></el-icon>
              </div>
              <transition name="slide">
                <div v-show="showAdvanced" class="advanced-body">
                  <el-row :gutter="12">
                    <el-col :span="8">
                      <el-form-item label="背景色">
                        <el-color-picker v-model="form.bgColor" show-alpha size="small" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="8">
                      <el-form-item label="排序">
                        <el-input-number v-model="form.sortOrder" :min="0" :max="999" size="small" controls-position="right" style="width: 100%" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="8">
                      <el-form-item label="状态">
                        <el-switch v-model="form.isActive" />
                      </el-form-item>
                    </el-col>
                  </el-row>
                  <el-form-item label="角标文字">
                    <el-input v-model="form.badgeText" placeholder="HOT / NEW / 99+" maxlength="8" size="small" style="width: 200px" />
                  </el-form-item>
                  <div class="text-xs text-gray-400 mt-1">点击保存后即自动添加到最后</div>
                </div>
              </transition>
            </div>
          </el-form>
        </div>

        <div class="dialog-preview">
          <h4 class="section-title text-center">实时预览</h4>
          <div class="phone-frame">
            <div class="phone-header">首页</div>
            <div class="phone-body">
              <div class="preview-grid">
                <div class="preview-item">
                  <div class="preview-icon" :style="{ backgroundColor: form.bgColor || '#ff6b6b' }">
                    <span v-if="form.iconValue" class="text-xl">{{ form.iconValue }}</span>
                    <el-icon v-else :size="28" color="#fff"><PictureFilled /></el-icon>
                  </div>
                  <span class="preview-label">{{ form.name || '入口名称' }}</span>
                  <el-tag v-if="form.badgeText" size="small" type="danger" class="preview-badge">{{ form.badgeText }}</el-tag>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSubmit">
          {{ isEdit ? '保存修改' : '确认创建' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete, Grid, CircleCheck, Link, Promotion, Rank, PictureFilled, Refresh, ArrowDown } from '@element-plus/icons-vue'
import draggable from 'vuedraggable'
import request from '@/utils/request'

const loading = ref(false)
const saving = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const editId = ref(null)
const dragEnabled = ref(false)
const entryList = ref([])
const formRef = ref(null)
const showAdvanced = ref(false)

const form = ref(createEmptyForm())

const defaultColors = [
  '#ff6b6b', '#ee5a24', '#6c5ce7', '#00b894', '#fdcb6e',
  '#e17055', '#00cec9', '#fd79a8', '#0984e3', '#d63031',
  '#6c5ce7', '#00b894', '#fdcb6e', '#e17055', '#00cec9',
  '#fd79a8', '#0984e3', '#d63031', '#6366f1', '#8b5cf6'
]

const emojiList = [
  '📅', '⚡', '🎉', '🎫', '🛒', '👶', '🏠', '👤',
  '⚙️', '💰', '🎁', '🏆', '🚚', '📝', '🔔', '💬',
  '🤖', '⭐', '🔥', '💡', '📦', '❤️', '🎯', '📢',
  '👥', '📍', '🛍️', '🍼', '🧸', '👕', '📚', '🎵',
  '🎨', '🏷️', '🔗', '📊', '🖼️', '🎪', '🎮', '📱'
]

function createEmptyForm() {
  return {
    name: '',
    iconType: 'emoji',
    iconValue: '',
    bgColor: '#ff6b6b',
    badgeText: '',
    linkType: 'page',
    linkValue: '',
    sortOrder: 0,
    isActive: true
  }
}

const rules = {
  name: [
    { required: true, message: '请输入入口名称', trigger: 'blur' },
    { max: 10, message: '最多10个字符', trigger: 'blur' }
  ],
  linkValue: [{ required: true, message: '请输入跳转链接', trigger: 'blur' }]
}

const activeCount = computed(() => entryList.value.filter(e => e.isActive).length)
const pageTypeCount = computed(() => entryList.value.filter(e => e.linkType === 'page').length)
const badgeCount = computed(() => entryList.value.filter(e => e.badgeText).length)

const loadEntries = async () => {
  loading.value = true
  try {
    const res = await request.get('/cms/quick-entries')
    if (res.code === 200) {
      entryList.value = res.data || []
    }
  } catch {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

function selectEmoji(emoji) {
  form.value.iconValue = emoji
}

function suggestEmoji(val) {
  const map = {
    '签到': '📅', '秒杀': '⚡', '抢购': '⚡', '限时': '⚡',
    '新人': '🎉', '专享': '🎉', '优惠券': '🎫', '领券': '🎫',
    '优惠': '🎫', '购物': '🛒', '商城': '🛒', '宝宝': '👶',
    '母婴': '👶', '首页': '🏠', '个人': '👤', '我的': '👤',
    '设置': '⚙️', '订单': '📦', '商品': '📦', '积分': '💰',
    '余额': '💰', '红包': '🎁', '礼物': '🎁', '品牌': '🏷️',
    '排行': '🏆', '快递': '🚚', '物流': '🚚', '评价': '📝',
    '通知': '🔔', '消息': '💬', '客服': '💬', '助手': '🤖',
    'AI': '🤖', '智能': '🤖', '收藏': '❤️', '喜欢': '❤️',
    '直播': '📺', '视频': '🎬', '服饰': '👕', '玩具': '🧸',
    '奶粉': '🍼', '用品': '🍼', '图书': '📚', '推荐': '🔥',
    '热销': '🔥', '排行': '🏆', '活动': '🎉', '全部': '☰',
    '更多': '☰',
    '地址': '📍', '售后': '📝', '退款': '📝', '邀请': '👥',
    '返利': '💰', '拼团': '🎯'
  }
  for (const [keyword, emoji] of Object.entries(map)) {
    if (val.includes(keyword) && !form.value.iconValue) {
      form.value.iconValue = emoji
      return
    }
  }
}

function autoDetectLinkType() {
  const val = form.value.linkValue
  if (!val) return
  if (val.startsWith('action:')) {
    form.value.linkType = 'action'
  } else if (val.startsWith('http://') || val.startsWith('https://')) {
    form.value.linkType = 'external'
  } else if (val.startsWith('/pages/')) {
    form.value.linkType = 'page'
  } else if (val.startsWith('/')) {
    form.value.linkType = 'tab'
  } else {
    form.value.linkType = 'page'
  }
}

function nextSortOrder() {
  if (entryList.value.length === 0) return 1
  return Math.max(...entryList.value.map(e => e.sortOrder || 0)) + 1
}

function pickColor() {
  const usedColors = entryList.value.map(e => e.bgColor)
  for (const c of defaultColors) {
    if (!usedColors.includes(c)) return c
  }
  return defaultColors[entryList.value.length % defaultColors.length]
}

const openCreate = () => {
  isEdit.value = false
  editId.value = null
  showAdvanced.value = false
  form.value = createEmptyForm()
  form.value.sortOrder = nextSortOrder()
  form.value.bgColor = pickColor()
  if (formRef.value) formRef.value.resetFields()
  dialogVisible.value = true
}

const openEdit = (entry) => {
  isEdit.value = true
  editId.value = entry.id
  showAdvanced.value = true
  form.value = { ...entry }
  dialogVisible.value = true
}

const resetForm = () => {
  form.value = createEmptyForm()
  showAdvanced.value = false
  if (formRef.value) formRef.value.resetFields()
}

const handleSubmit = async () => {
  const valid = await formRef.value.validate()
  if (!valid) return

  saving.value = true
  try {
    let res
    if (isEdit.value) {
      res = await request.put(`/cms/admin/quick-entries/${editId.value}`, form.value)
    } else {
      res = await request.post('/cms/admin/quick-entries', form.value)
    }
    if (res.code === 200) {
      ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
      dialogVisible.value = false
      loadEntries()
    }
  } catch {
    ElMessage.error('操作失败')
  } finally {
    saving.value = false
  }
}

const handleDelete = async (entry) => {
  const res = await request.delete(`/cms/admin/quick-entries/${entry.id}`)
  if (res.code === 200) {
    ElMessage.success('删除成功')
    loadEntries()
  }
}

const toggleStatus = async (entry, val) => {
  entry.isActive = val
  try {
    await request.put(`/cms/admin/quick-entries/${entry.id}`, { ...entry, isActive: val })
    ElMessage.success(val ? '已启用' : '已禁用')
  } catch {
    entry.isActive = !val
    ElMessage.error('操作失败')
  }
}

const onDragEnd = async () => {
  try {
    const updates = entryList.value.map((e, i) =>
      request.put(`/cms/admin/quick-entries/${e.id}`, { ...e, sortOrder: i * 10 + 10 })
    )
    await Promise.all(updates)
    ElMessage.success('排序已保存')
  } catch {
    loadEntries()
  }
}

const getIconTypeName = (type) => ({ emoji: 'Emoji', image: '图片', iconfont: 'IconFont' }[type] || type)
const getLinkTypeName = (type) => ({ page: '页面', tab: 'Tab', mini_program: '小程序', external: '外部链接', action: '页面操作' }[type] || type)
const getLinkTagType = (type) => ({ page: '', tab: 'warning', mini_program: 'success', external: 'danger', action: 'info' }[type] || 'info')

onMounted(() => { loadEntries() })
</script>

<style scoped>
.stat-card { transition: all 0.3s; }
.stat-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.stat-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }

.entry-card { transition: all 0.3s; cursor: default; position: relative; }
.entry-card:hover { transform: translateY(-4px); box-shadow: 0 8px 24px rgba(0,0,0,0.12); }
.entry-card.is-dragging { opacity: 0.7; border: 2px dashed #409eff; }

.icon-display { position: relative; text-align: center; padding: 12px; }
.icon-wrapper { width: 56px; height: 56px; margin: 0 auto; border-radius: 14px; display: flex; align-items: center; justify-content: center; }
.badge-tag { position: absolute; top: -4px; right: 8px; transform: scale(0.85); }
.line-clamp-1 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.truncate-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ghost { opacity: 0.5; background: #f0f7ff; border: 2px dashed #409eff; }

.dialog-layout { display: flex; gap: 20px; }
.dialog-form { flex: 1; min-width: 0; }
.dialog-preview { width: 170px; flex-shrink: 0; }

.form-section { margin-bottom: 16px; }
.section-title { font-size: 13px; font-weight: 600; color: #303133; margin-bottom: 10px; display: block; }
.field-label { font-size: 12px; color: #606266; margin-bottom: 4px; }
.required { color: #f56c6c; }

.emoji-grid { display: grid; grid-template-columns: repeat(8, 1fr); gap: 4px; }
.emoji-item { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border-radius: 8px; cursor: pointer; font-size: 18px; transition: all 0.15s; border: 2px solid transparent; }
.emoji-item:hover { background: #f0f5ff; transform: scale(1.15); }
.emoji-item.active { background: #e6f7ff; border-color: #409eff; transform: scale(1.1); box-shadow: 0 0 0 2px rgba(64,158,255,0.2); }

.link-type-hint { margin-top: 4px; display: flex; align-items: center; }

.expand-header { display: flex; align-items: center; justify-content: space-between; cursor: pointer; padding: 4px 0; user-select: none; }
.expand-header:hover { color: #409eff; }
.expand-header .el-icon { transition: transform 0.2s; font-size: 14px; }
.expand-header .el-icon.rotated { transform: rotate(180deg); }

.advanced-body { padding-top: 8px; }

.slide-enter-active, .slide-leave-active { transition: all 0.25s ease; overflow: hidden; }
.slide-enter-from, .slide-leave-to { opacity: 0; max-height: 0; padding-top: 0; }
.slide-enter-to, .slide-leave-from { opacity: 1; max-height: 200px; }

.phone-frame { background: #fff; border-radius: 20px; border: 2px solid #e0e0e0; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
.phone-header { background: #f5f5f5; padding: 8px; text-align: center; font-size: 11px; color: #999; border-bottom: 1px solid #eee; }
.phone-body { padding: 16px 12px; min-height: 120px; }
.preview-grid { display: flex; flex-direction: column; align-items: center; }
.preview-item { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.preview-icon { width: 52px; height: 52px; border-radius: 14px; display: flex; align-items: center; justify-content: center; }
.preview-label { font-size: 11px; color: #333; text-align: center; max-width: 64px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.preview-badge { position: absolute; top: -6px; right: -10px; transform: scale(0.75); }
.preview-icon .el-icon { margin: 0; }

@media (max-width: 640px) {
  .dialog-layout { flex-direction: column; }
  .dialog-preview { width: 100%; }
  .emoji-grid { grid-template-columns: repeat(8, 1fr); }
}
</style>
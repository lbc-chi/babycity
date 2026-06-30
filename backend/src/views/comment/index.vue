<template>
  <div class="comment-management">
    <h1 class="text-2xl font-bold mb-6">评论管理</h1>
    
    <!-- 统计卡片 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      <div class="stat-card">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm opacity-90">评论总数</p>
            <p class="text-2xl font-bold">{{ commentStats.total }}</p>
          </div>
          <el-icon :size="40"><ChatRound /></el-icon>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm opacity-90">待审核</p>
            <p class="text-2xl font-bold">{{ commentStats.pending }}</p>
          </div>
          <el-icon :size="40"><Timer /></el-icon>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm opacity-90">已通过</p>
            <p class="text-2xl font-bold">{{ commentStats.approved }}</p>
          </div>
          <el-icon :size="40"><Check /></el-icon>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm opacity-90">已拒绝</p>
            <p class="text-2xl font-bold">{{ commentStats.rejected }}</p>
          </div>
          <el-icon :size="40"><Close /></el-icon>
        </div>
      </div>
    </div>

    <el-card class="mb-6">
      <template #header>
        <div class="flex justify-between items-center">
          <span class="font-medium text-lg">评论列表</span>
        </div>
      </template>

      <!-- 搜索表单 -->
      <el-form :inline="true" class="mb-4" @submit.prevent="handleSearch">
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="请选择状态" style="width: 120px">
            <el-option label="全部" value="" />
            <el-option label="待审核" value="pending" />
            <el-option label="已通过" value="approved" />
            <el-option label="已拒绝" value="rejected" />
          </el-select>
        </el-form-item>
        <el-form-item label="商品ID">
          <el-input v-model="searchForm.productId" placeholder="请输入商品ID" style="width: 150px" />
        </el-form-item>
        <el-form-item label="订单ID">
          <el-input v-model="searchForm.orderId" placeholder="请输入订单ID" style="width: 150px" />
        </el-form-item>
        <el-form-item label="会员ID">
          <el-input v-model="searchForm.userId" placeholder="请输入会员ID" style="width: 150px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetForm">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 批量操作栏 -->
      <div v-if="selectedComments.length > 0" class="batch-actions mb-4 p-3 border rounded bg-gray-50">
        <div class="flex items-center gap-2">
          <span>已选择 {{ selectedComments.length }} 条评论</span>
          <el-button size="small" @click="clearSelection">清空选择</el-button>
          <el-divider direction="vertical" />
          <el-button size="small" type="success" @click="handleBatchApprove">批量通过</el-button>
          <el-button size="small" type="danger" @click="handleBatchReject">批量拒绝</el-button>
          <el-button size="small" type="danger" @click="handleBatchDelete">批量删除</el-button>
        </div>
      </div>

      <!-- 评论列表 -->
      <el-table :data="commentList" style="width: 100%" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" />
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="product" label="商品" min-width="200">
          <template #default="scope">
            <div class="flex items-center">
              <el-image
                v-if="scope.row.product?.image"
                :src="scope.row.product.image"
                fit="cover"
                class="w-10 h-10 mr-3 rounded"
              />
              <span>{{ scope.row.product?.name || '商品已删除' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="user" label="会员" width="120">
          <template #default="scope">
            <div>{{ scope.row.user?.userName || '匿名用户' }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="rating" label="评分" width="80">
          <template #default="scope">
            <div class="flex items-center">
              <span v-for="i in 5" :key="i">
                <el-icon :class="i <= (Number(scope.row.rating) || 0) ? 'text-yellow-400' : 'text-gray-300'"><Star /></el-icon>
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="content" label="评论内容" min-width="300">
          <template #default="scope">
            <span class="line-clamp-2">{{ scope.row.content }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="images" label="图片" width="100">
          <template #default="scope">
            <el-image
              v-if="scope.row.images && scope.row.images.length > 0"
              :src="scope.row.images[0]"
              fit="cover"
              class="w-8 h-8 rounded"
            />
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">
              {{ scope.row.statusText }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="scope">
            <div class="flex flex-wrap gap-1">
              <el-button size="small" @click="showCommentDetail(scope.row)">
                详情
              </el-button>
              <template v-if="scope.row.status === 'pending'">
                <el-button size="small" type="success" @click="updateCommentStatus(scope.row.id, 'approved')">
                  通过
                </el-button>
                <el-button size="small" type="danger" @click="updateCommentStatus(scope.row.id, 'rejected')">
                  拒绝
                </el-button>
              </template>
              <el-button size="small" type="danger" @click="deleteComment(scope.row.id)">
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.current"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="pagination.total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 评论详情对话框 -->
    <el-dialog
      v-model="dialogVisible"
      title="评论详情"
      width="600px"
    >
      <div v-if="currentComment" class="p-4">
        <el-descriptions title="基本信息" :column="2" border>
          <el-descriptions-item label="评论ID">{{ currentComment.id }}</el-descriptions-item>
          <el-descriptions-item label="订单ID">{{ currentComment.orderId }}</el-descriptions-item>
          <el-descriptions-item label="商品ID">{{ currentComment.productId }}</el-descriptions-item>
          <el-descriptions-item label="会员ID">{{ currentComment.userId }}</el-descriptions-item>
          <el-descriptions-item label="评分">{{ currentComment.rating }}星</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="getStatusType(currentComment.status)" size="small">
              {{ currentComment.statusText }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ currentComment.createdAt }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ currentComment.updatedAt }}</el-descriptions-item>
        </el-descriptions>

        <div class="mt-6">
          <h3 class="text-lg font-medium mb-3">评论内容</h3>
          <div class="p-3 border rounded">{{ currentComment.content }}</div>
        </div>

        <div v-if="currentComment.images && currentComment.images.length > 0" class="mt-6">
          <h3 class="text-lg font-medium mb-3">评论图片</h3>
          <div class="flex flex-wrap gap-3">
            <el-image
              v-for="(image, index) in currentComment.images"
              :key="index"
              :src="image"
              fit="cover"
              class="w-24 h-24 rounded"
            />
          </div>
        </div>

        <div class="mt-6">
          <h3 class="text-lg font-medium mb-3">相关信息</h3>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="商品信息">
              <div v-if="currentComment.product" class="flex items-center">
                <el-image
                  v-if="currentComment.product.image"
                  :src="currentComment.product.image"
                  fit="cover"
                  class="w-12 h-12 mr-3 rounded"
                />
                <span>{{ currentComment.product.name }}</span>
              </div>
              <span v-else>商品已删除</span>
            </el-descriptions-item>
            <el-descriptions-item label="会员信息">
              <span>{{ currentComment.user?.userName || '匿名用户' }}</span>
            </el-descriptions-item>
          </el-descriptions>
        </div>
      </div>
      <div v-else class="p-4 text-center text-gray-500">
        加载中...
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">关闭</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { Search, ChatRound, Timer, Check, Close, Star } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import  CommentAPI from '@/api/comment'

// 搜索表单
const searchForm = ref({
  status: '',
  productId: '',
  orderId: '',
  userId: ''
})

// 评论列表
const commentList = ref([])

// 分页
const pagination = ref({
  current: 1,
  pageSize: 10,
  total: 0
})

// 评论统计
const commentStats = ref({
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0
})

// 对话框
const dialogVisible = ref(false)
const currentComment = ref(null)

// 选中的评论
const selectedComments = ref([])

// 获取评论列表
const getCommentList = async () => {
  try {
    const params = {
      page: pagination.value.current,
      pageSize: pagination.value.pageSize,
      ...searchForm.value
    }
    const res = await CommentAPI.getList(params)
    commentList.value = res.data.list
    pagination.value.total = res.data.total
  } catch (error) {
    console.error('获取评论列表失败:', error)
  }
}

// 搜索
const handleSearch = () => {
  pagination.value.current = 1
  getCommentList()
}

// 重置表单
const resetForm = () => {
  searchForm.value = {
    status: '',
    productId: '',
    orderId: '',
    userId: ''
  }
  handleSearch()
}

// 分页处理
const handleSizeChange = (size) => {
  pagination.value.pageSize = size
  getCommentList()
}

const handleCurrentChange = (current) => {
  pagination.value.current = current
  getCommentList()
}

// 状态处理
const getStatusType = (status) => {
  switch (status) {
    case 'approved':
      return 'success'
    case 'pending':
      return 'warning'
    case 'rejected':
      return 'danger'
    default:
      return ''
  }
}

// 获取有效的评分值
const getValidRating = (rating) => {
  // 处理各种无效值
  if (rating === null || rating === undefined || rating === 'NULL' || rating === '') {
    return 0
  }
  
  // 处理字符串类型的评分，如 "3星"
  if (typeof rating === 'string') {
    // 提取数字部分
    const match = rating.match(/\d+/)
    if (match) {
      return Number(match[0])
    }
    return 0
  }
  
  // 处理数字类型的评分
  const numRating = Number(rating)
  return isNaN(numRating) ? 0 : numRating
}

// 显示评论详情
const showCommentDetail = async (comment) => {
  try {
    const res = await CommentAPI.getDetail(comment.id)
    currentComment.value = res.data
    dialogVisible.value = true
  } catch (error) {
    console.error('获取评论详情失败:', error)
  }
}

// 更新评论状态
const updateCommentStatus = async (id, status) => {
  try {
    await CommentAPI.updateStatus(id, status)
    getCommentList()
  } catch (error) {
    console.error('更新评论状态失败:', error)
  }
}

// 删除评论
const deleteComment = async (id) => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这条评论吗？',
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'danger'
      }
    )
    await CommentAPI.deleteComment(id)
    getCommentList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除评论失败:', error)
    }
  }
}

// 获取评论统计
const getCommentStats = async () => {
  try {
    // 调用后端API获取统计数据
    const res = await CommentAPI.getStats()
    commentStats.value = res.data
  } catch (error) {
    console.error('获取评论统计失败:', error)
    // 如果API调用失败，使用默认值
    commentStats.value = {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0
    }
  }
}

// 处理选择变化
const handleSelectionChange = (selection) => {
  selectedComments.value = selection
}

// 清空选择
const clearSelection = () => {
  selectedComments.value = []
}

// 批量通过
const handleBatchApprove = async () => {
  if (selectedComments.value.length === 0) {
    ElMessage.warning('请先选择评论')
    return
  }
  
  try {
    const ids = selectedComments.value.map(item => item.id)
    for (const id of ids) {
      await CommentAPI.updateStatus(id, 'approved')
    }
    ElMessage.success(`成功通过 ${selectedComments.value.length} 条评论`)
    getCommentList()
  } catch (error) {
    console.error('批量通过失败:', error)
    ElMessage.error('批量通过失败: ' + (error.message || '未知错误'))
  }
}

// 批量拒绝
const handleBatchReject = async () => {
  if (selectedComments.value.length === 0) {
    ElMessage.warning('请先选择评论')
    return
  }
  
  try {
    const ids = selectedComments.value.map(item => item.id)
    for (const id of ids) {
      await CommentAPI.updateStatus(id, 'rejected')
    }
    ElMessage.success(`成功拒绝 ${selectedComments.value.length} 条评论`)
    getCommentList()
  } catch (error) {
    console.error('批量拒绝失败:', error)
    ElMessage.error('批量拒绝失败: ' + (error.message || '未知错误'))
  }
}

// 批量删除
const handleBatchDelete = async () => {
  if (selectedComments.value.length === 0) {
    ElMessage.warning('请先选择评论')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要删除 ${selectedComments.value.length} 条评论吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'danger'
      }
    )
    
    const ids = selectedComments.value.map(item => item.id)
    for (const id of ids) {
      await CommentAPI.deleteComment(id)
    }
    ElMessage.success(`成功删除 ${selectedComments.value.length} 条评论`)
    getCommentList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量删除失败:', error)
      ElMessage.error('批量删除失败: ' + (error.message || '未知错误'))
    }
  }
}

// 初始化
onMounted(() => {
  getCommentList()
  getCommentStats()
})
</script>

<style scoped>
.comment-management {
  padding: 20px;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
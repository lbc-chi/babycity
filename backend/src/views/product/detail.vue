<template>
  <div>
    <!-- 面包屑导航 -->
    <el-breadcrumb separator="/" class="mb-6">
      <el-breadcrumb-item :to="{ path: '/main/dashboard' }">首页</el-breadcrumb-item>
      <el-breadcrumb-item :to="{ path: '/main/product/list' }">商品管理</el-breadcrumb-item>
      <el-breadcrumb-item :to="{ path: '/main/product/list' }">商品列表</el-breadcrumb-item>
      <el-breadcrumb-item>商品详情</el-breadcrumb-item>
    </el-breadcrumb>

    <el-card>
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold">商品详情</h1>
        <div>
          <el-button type="primary" @click="goBack">返回列表</el-button>
        </div>
      </div>

      <div v-loading="loading">
        <div v-if="product" class="space-y-6">
          <!-- 基本信息 -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 class="text-lg font-semibold mb-4">基本信息</h3>
              <el-descriptions :column="1" border>
                <el-descriptions-item label="商品名称">{{ product.name || '-' }}</el-descriptions-item>
                <el-descriptions-item label="商品分类">{{ product.typeName || '-' }}</el-descriptions-item>
                <el-descriptions-item label="价格">¥{{ product.price || '0.00' }}</el-descriptions-item>
                <el-descriptions-item label="库存">{{ product.stock || '0' }}</el-descriptions-item>
                <el-descriptions-item label="保质期">{{ formatDate(product.shelfLife) }}</el-descriptions-item>
                <el-descriptions-item label="商品描述">{{ product.description || '-' }}</el-descriptions-item>
                <el-descriptions-item label="状态">
                  <el-tag :type="product.isup ? 'success' : 'danger'">
                    {{ product.isup ? '上架' : '下架' }}
                  </el-tag>
                </el-descriptions-item>
                <el-descriptions-item label="创建时间">{{ formatDate(product.createdAt) }}</el-descriptions-item>
              </el-descriptions>
            </div>

            <!-- 商品图片 -->
            <div>
              <h3 class="text-lg font-semibold mb-4">商品图片</h3>
              <div v-if="product.images && product.images.length > 0" class="space-y-4">
                <div class="grid grid-cols-2 gap-4">
                <div v-for="(image, index) in product.images" :key="index" class="relative">
                    <el-image
                      :src="image"
                      fit="cover"
                      class="w-full h-48 rounded-lg border"
                    >
                      <template #error>
                        <div class="flex items-center justify-center w-full h-48 bg-gray-100 rounded-lg">
                          <el-icon size="40" color="#909399"><Picture /></el-icon>
                        </div>
                      </template>
                    </el-image>
                    <div class="text-center text-sm text-gray-500 mt-2">图片 {{ index + 1 }}</div>
                  </div>
                </div>
              </div>
              <div v-else class="flex items-center justify-center h-48 bg-gray-100 rounded-lg">
                <div class="text-center">
                  <el-icon size="40" color="#909399"><Picture /></el-icon>
                  <p class="mt-2 text-gray-500">暂无图片</p>
                </div>
              </div>
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="flex justify-end space-x-4 pt-6 border-t">
            <el-button type="info" @click="goBack">返回</el-button>
            <el-button type="primary" @click="editProduct">编辑</el-button>
          </div>

          <!-- 商品评论 -->
          <div class="mt-8">
            <h3 class="text-lg font-semibold mb-4">商品评论 ({{ comments.length }})</h3>
            <div v-loading="commentLoading">
              <div v-if="comments.length > 0" class="space-y-4">
                <div v-for="comment in comments" :key="comment.id" class="p-4 border rounded-lg">
                  <div class="flex items-center justify-between mb-2">
                    <div class="flex items-center gap-2">
                      <span class="font-medium">{{ comment.user?.userName || '匿名用户' }}</span>
                      <el-rate v-model="comment.rating" disabled show-score size="small" />
                    </div>
                    <div class="flex items-center gap-2">
                      <el-tag :type="comment.status === 'approved' ? 'success' : comment.status === 'pending' ? 'warning' : 'danger'" size="small">
                        {{ comment.statusText }}
                      </el-tag>
                      <span class="text-sm text-gray-400">{{ formatDate(comment.createdAt) }}</span>
                    </div>
                  </div>
                  <p class="text-gray-700">{{ comment.content }}</p>
                  <div v-if="comment.images && comment.images.length > 0" class="flex gap-2 mt-2">
                    <el-image
                      v-for="(img, idx) in comment.images"
                      :key="idx"
                      :src="img"
                      fit="cover"
                      class="w-20 h-20 rounded border"
                      :preview-src-list="comment.images"
                    />
                  </div>
                </div>
              </div>
              <el-empty v-else description="暂无评论" :image-size="80" />
            </div>
          </div>
        </div>

        <div v-else-if="!loading && !product" class="text-center py-12">
          <el-icon size="60" color="#909399"><Box /></el-icon>
          <p class="mt-4 text-gray-500">未找到商品信息</p>
          <el-button type="primary" class="mt-4" @click="goBack">返回列表</el-button>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Picture, Box } from '@element-plus/icons-vue'
import ProductAPI from '@/api/product'
import CommentAPI from '@/api/comment'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const product = ref(null)
const comments = ref([])
const commentLoading = ref(false)

// 获取商品ID
const productId = ref(null)

// 格式化日期
function formatDate(dateString) {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// 获取商品详情
async function fetchProductDetail() {
  if (!productId.value) return
  
  loading.value = true
  try {
    const res = await ProductAPI.getDetail(productId.value)
    if (res.code === 200) {
      product.value = res.data
    } else {
      ElMessage.error(res.message || '获取商品详情失败')
      product.value = null
    }
  } catch (error) {
    console.error('获取商品详情失败:', error)
    ElMessage.error('获取商品详情失败')
    product.value = null
  } finally {
    loading.value = false
  }
}

// 获取商品评论
async function fetchProductComments() {
  if (!productId.value) return

  commentLoading.value = true
  try {
    const res = await CommentAPI.getProductComments(productId.value, { page: 1, pageSize: 20 })
    if (res.code === 200) {
      comments.value = res.data.list || []
    }
  } catch (error) {
    console.error('获取商品评论失败:', error)
  } finally {
    commentLoading.value = false
  }
}

// 返回列表
function goBack() {
  router.push('/main/product/list')
}

// 编辑商品
function editProduct() {
  if (product.value) {
    router.push(`/main/product/list?edit=${product.value.id}`)
  }
}

// 初始化
onMounted(() => {
  const id = route.params.id
  const idNum = Number(id)
  if (id && !isNaN(idNum) && idNum > 0) {
    productId.value = idNum
    fetchProductDetail()
    fetchProductComments()
  } else {
    ElMessage.error('商品ID不合法')
    goBack()
  }
})
</script>

<style scoped>
.el-descriptions {
  margin-top: 0;
}

.el-image {
  transition: transform 0.3s;
}

.el-image:hover {
  transform: scale(1.02);
}
</style>

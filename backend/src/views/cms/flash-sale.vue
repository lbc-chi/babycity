<template>
  <div class="container">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-800">⏰ 限时特惠管理</h1>
        <p class="text-sm text-gray-500 mt-1">配置秒杀活动、限时折扣等促销活动</p>
      </div>
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon> 新增特惠商品
      </el-button>
    </div>

    <div class="grid grid-cols-4 gap-4 mb-6">
      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-red-100 text-red-600"><el-icon :size="24"><Timer /></el-icon></div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ saleList.length }}</p>
            <p class="text-xs text-gray-500">活动总数</p>
          </div>
        </div>
      </el-card>

      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-green-100 text-green-600"><el-icon :size="24"><CircleCheckFilled /></el-icon></div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ activeCount }}</p>
            <p class="text-xs text-gray-500">进行中</p>
          </div>
        </div>
      </el-card>

      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-blue-100 text-blue-600"><el-icon :size="24"><ShoppingCart /></el-icon></div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ totalSold }}</p>
            <p class="text-xs text-gray-500">总售出</p>
          </div>
        </div>
      </el-card>

      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-orange-100 text-orange-600"><el-icon :size="24"><TrendCharts /></el-icon></div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ totalStock }}</p>
            <p class="text-xs text-gray-500">总库存</p>
          </div>
        </div>
      </el-card>
    </div>

    <el-card class="mb-4 filter-card">
      <el-form :inline="true" :model="filters">
        <el-form-item label="状态">
          <el-select v-model="filters.status" placeholder="全部" clearable @change="loadSales">
            <el-option label="⏳ 即将开始" value="upcoming" />
            <el-option label="🔥 进行中" value="active" />
            <el-option label="✅ 已结束" value="ended" />
            <el-option label="❌ 已取消" value="cancelled" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="loadSales"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card v-loading="loading">
      <template #header>
        <span>特惠商品列表（{{ saleList.length }}条）</span>
      </template>

      <el-empty v-if="!loading && saleList.length === 0" description="暂无特惠活动">
        <el-button type="primary" @click="openCreate">立即添加</el-button>
      </el-empty>

      <el-table v-if="saleList.length > 0" :data="saleList" stripe style="width: 100%">
        <el-table-column label="商品信息" min-width="280">
          <template #default="{ row }">
            <div class="flex items-center">
              <el-image
                :src="getImageUrl(row.productImage)"
                fit="cover"
                style="width: 80px; height: 80px; border-radius: 8px;"
                :preview-src-list="[getImageUrl(row.productImage)]"
                preview-teleported
              />
              <div class="ml-3">
                <p class="font-medium line-clamp-1">{{ row.productName }}</p>
                <p class="text-sm text-gray-500 mt-1">ID: {{ row.productId }}</p>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="价格信息" width="180" align="center">
          <template #default="{ row }">
            <div>
              <p class="text-gray-400 line-through text-sm">¥{{ row.originalPrice }}</p>
              <p class="text-red-600 font-bold text-lg">¥{{ row.salePrice }}</p>
              <el-tag size="small" type="danger" v-if="row.discountPercent">
                {{ row.discountPercent }}折
              </el-tag>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="stockTotal" label="库存" width="100" align="center">
          <template #default="{ row }">
            {{ row.stockSold || 0 }} / {{ row.stockTotal || 0 }}
          </template>
        </el-table-column>

        <el-table-column label="活动时间" width="220" align="center">
          <template #default="{ row }">
            <div class="text-xs space-y-1">
              <p><el-icon><Clock /></el-icon> 开始：{{ formatTime(row.startTime) }}</p>
              <p><el-icon><Clock /></el-icon> 结束：{{ formatTime(row.endTime) }}</p>
              <el-tag
                size="small"
                :type="getTagType(row)"
                class="mt-1"
              >{{ getStatusText(row) }}</el-tag>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="sortOrder" label="排序" width="80" align="center" />

        <el-table-column prop="isActive" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-switch v-model="row.isActive" @change="(val) => toggleStatus(row, val)" />
          </template>
        </el-table-column>

        <el-table-column label="操作" width="160" align="center" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="openEdit(row)">
              <el-icon><Edit /></el-icon> 编辑
            </el-button>
            <el-button size="small" type="danger" link @click="handleDelete(row)">
              <el-icon><Delete /></el-icon> 删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑特惠' : '新增特惠'" width="700px" destroy-on-close @closed="resetForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="16">
            <el-form-item label="关联商品" prop="productId">
              <el-select
                v-model="form.productId"
                placeholder="搜索并选择商品"
                filterable
                remote
                :remote-method="loadProducts"
                :loading="productLoading"
                @change="handleProductChange"
                style="width: 100%"
                clearable
              >
                <el-option
                  v-for="product in productList"
                  :key="product.id"
                  :label="`${product.id} - ${product.name}`"
                  :value="product.id"
                >
                  <div class="flex items-center">
                    <el-image
                      v-if="product.images && product.images.length > 0"
                      :src="getImageUrl(product.images[0].url)"
                      style="width: 40px; height: 40px; border-radius: 4px; margin-right: 8px;"
                      fit="cover"
                    />
                    <span>{{ product.id }} - {{ product.name }}</span>
                    <span class="text-gray-400 ml-2">¥{{ product.price }}</span>
                  </div>
                </el-option>
              </el-select>
            </el-form-item>

            <el-form-item label="商品名称" prop="productName">
              <el-input v-model="form.productName" placeholder="自动填充或手动输入" maxlength="200" show-word-limit />
            </el-form-item>

            <el-form-item label="原价（元）" prop="originalPrice">
              <el-input-number v-model="form.originalPrice" :min="0" :precision="2" controls-position="right" style="width: 100%" />
            </el-form-item>

            <el-form-item label="秒杀价（元）" prop="salePrice">
              <el-input-number v-model="form.salePrice" :min="0" :precision="2" controls-position="right" style="width: 100%" />
            </el-form-item>

            <el-form-item label="库存数量" prop="stockTotal">
              <el-input-number v-model="form.stockTotal" :min="0" controls-position="right" style="width: 100%" />
            </el-form-item>

            <el-form-item label="限购数量" prop="limitPerUser">
              <el-input-number v-model="form.limitPerUser" :min="1" :max="99" controls-position="right" style="width: 150px" />
              <span class="text-xs text-gray-500 ml-2">每人最多购买数量</span>
            </el-form-item>

            <el-form-item label="排序权重" prop="sortOrder">
              <el-input-number v-model="form.sortOrder" :min="0" :max="9999" controls-position="right" style="width: 150px" />
            </el-form-item>
          </el-col>

          <el-col :span="8">
            <el-form-item label="商品图片" prop="productImage">
              <el-upload
                action="/api/products/upload"
                list-type="picture-card"
                :file-list="imageFileList"
                :on-success="handleImageSuccess"
                :before-upload="beforeUpload"
                :headers="getUploadHeaders()"
                :limit="1"
                accept="image/*"
                class="sale-uploader"
              >
                <div v-if="!form.productImage || imageFileList.length === 0" class="upload-content">
                  <el-icon :size="32" color="#409eff"><Plus /></el-icon>
                  <div class="mt-2 text-xs text-gray-500">上传图片</div>
                </div>
              </el-upload>

              <div v-if="form.productImage && !imageFileList.length" class="mt-3">
                <el-image
                  :src="getImageUrl(form.productImage)"
                  fit="cover"
                  style="width: 140px; height: 100px; border-radius: 8px;"
                  :preview-src-list="[getImageUrl(form.productImage)]"
                />
                <el-button size="small" type="danger" link class="mt-2" @click="form.productImage = ''">移除</el-button>
              </div>

              <div class="upload-tips mt-3 p-2 bg-red-50 rounded text-xs text-red-700 space-y-1">
                <p>✅ 建议尺寸：300 x 225 px (4:3)</p>
                <p>⚠️ 秒杀价必须低于原价</p>
              </div>
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left"><span class="text-sm text-gray-500">时间设置</span></el-divider>

        <el-form-item label="活动时间" required>
          <el-date-picker
            v-model="timeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 100%"
          />
        </el-form-item>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="发布状态">
              <el-radio-group v-model="form.isActive">
                <el-radio :value="true">立即上线</el-radio>
                <el-radio :value="false">保存草稿</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          
          <el-col :span="12">
            <el-form-item label="首页显示">
              <el-switch v-model="form.isActive" active-text="显示" inactive-text="隐藏" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSubmit">
          {{ isEdit ? '保存修改' : '创建活动' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete, Search, Timer, CircleCheckFilled, ShoppingCart, TrendCharts, Clock, PictureFilled } from '@element-plus/icons-vue'
import request from '@/utils/request'
import { getUploadHeaders } from '@/utils/auth'
import ProductAPI from '@/api/product'

const loading = ref(false)
const saving = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const editId = ref(null)
const saleList = ref([])
const imageFileList = ref([])
const timeRange = ref(null)
const formRef = ref(null)

const productList = ref([])
const productLoading = ref(false)

const form = ref({
  productId: null,
  productName: '',
  productImage: '',
  originalPrice: 0,
  salePrice: 0,
  stockTotal: 100,
  limitPerUser: 1,
  startTime: null,
  endTime: null,
  sortOrder: 0,
  isActive: true
})

const filters = ref({ status: '' })

const rules = {
  productId: [{ required: true, message: '请选择商品', trigger: 'change' }],
  originalPrice: [{ required: true, message: '请输入原价', trigger: 'blur' }],
  salePrice: [{ required: true, message: '请输入秒杀价', trigger: 'blur' }],
  productImage: [{ required: true, message: '请上传商品图片', trigger: 'change' }]
}

const activeCount = computed(() => saleList.value.filter(s => s.status === 'active').length)
const totalSold = computed(() => saleList.value.reduce((sum, s) => sum + (s.stockSold || 0), 0))
const totalStock = computed(() => saleList.value.reduce((sum, s) => sum + (s.stockTotal || 0), 0))

const loadSales = async () => {
  loading.value = true
  try {
    const res = await request.get('/cms/flash-sale', { params: filters.value })
    if (res.code === 200) saleList.value = res.data?.list || res.data || []
  } catch (error) {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

const openCreate = async () => {
  isEdit.value = false
  editId.value = null
  resetForm()
  await loadProducts()
  dialogVisible.value = true
}

const openEdit = async (sale) => {
  isEdit.value = true
  editId.value = sale.id
  form.value = { ...sale }
  if (sale.startTime && sale.endTime) timeRange.value = [sale.startTime, sale.endTime]
  imageFileList.value = []
  await loadProducts()
  dialogVisible.value = true
}

const resetForm = () => {
  form.value = { productId: null, productName: '', productImage: '', originalPrice: 0, salePrice: 0, stockTotal: 100, limitPerUser: 1, startTime: null, endTime: null, sortOrder: 0, isActive: true }
  timeRange.value = null; imageFileList.value = []
  if (formRef.value) formRef.value.resetFields()
}

const handleSubmit = async () => {
  const valid = await formRef.value.validate()
  if (!valid) return
  
  saving.value = true
  try {
    let startTime = null, endTime = null
    if (timeRange.value?.[0] && timeRange.value?.[1]) {
      startTime = timeRange.value[0]; endTime = timeRange.value[1]
    }

    let res = isEdit.value 
      ? await request.put(`/cms/admin/flash-sale/${editId.value}`, { ...form.value, startTime, endTime })
      : await request.post('/cms/admin/flash-sale', { ...form.value, startTime, endTime })
    
    if (res.code === 200) {
      ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
      dialogVisible.value = false
      loadSales()
    }
  } catch (error) {
    ElMessage.error('操作失败')
  } finally {
    saving.value = false
  }
}

const handleDelete = async (sale) => {
  await ElMessageBox.confirm(`确定删除"${sale.productName}"的特惠活动?`, '确认', { type: 'warning' })
  const res = await request.delete(`/cms/admin/flash-sale/${sale.id}`)
  if (res.code === 200) { ElMessage.success('删除成功'); loadSales() }
}

const toggleStatus = async (sale, val) => {
  try {
    await request.put(`/cms/admin/flash-sale/${sale.id}`, { ...sale, isActive: val })
    ElMessage.success(val ? '已启用' : '已禁用')
  } catch (error) { sale.isActive = !val }
}

const getImageUrl = (url) => url ? (url.startsWith('http') ? url : `http://localhost:3000${url}`) : ''

const loadProducts = async (query = '') => {
  productLoading.value = true
  try {
    const params = { currentPage: 1, pageSize: query ? 20 : 50 }
    if (query) params.keyword = query
    const res = await ProductAPI.getList(params)
    if (res.code === 200) {
      productList.value = res.data?.list || res.data || []
    }
  } catch (error) {
    console.error('加载商品失败:', error)
  } finally {
    productLoading.value = false
  }
}

const handleProductChange = async (productId) => {
  if (!productId) {
    form.value.productName = ''
    form.value.originalPrice = 0
    form.value.productImage = ''
    return
  }
  const product = productList.value.find(p => p.id === productId)
  if (product) {
    form.value.productName = product.name
    form.value.originalPrice = product.price
    // 从商品图片列表获取主图
    if (product.images && product.images.length > 0) {
      form.value.productImage = product.images[0].url
    }
  }
}

const beforeUpload = (file) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size / 1024 / 1024 < 5
const handleImageSuccess = (response) => { if (response.code === 200) { form.value.productImage = response.data.url; ElMessage.success('上传成功') } }

const getStatusText = (row) => {
  if (!row.isActive) return '已禁用'
  const now = new Date()
  const start = new Date(row.startTime)
  const end = new Date(row.endTime)
  if (now < start) return '即将开始'
  if (now > end) return '已结束'
  return '进行中'
}
const getTagType = (row) => {
  const status = getStatusText(row)
  if (status === '进行中') return 'success'
  if (status === '即将开始') return 'warning'
  if (status === '已结束') return 'info'
  return 'danger'
}
const formatTime = (dateStr) => dateStr ? new Date(dateStr).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-'

const resetFilters = () => { filters.value = { status: '' }; loadSales() }

onMounted(() => { loadSales() })
</script>

<style scoped>
.stat-card { transition: all 0.3s; }
.stat-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.stat-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
.filter-card { background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%); }
.line-clamp-1 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.upload-content { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 120px; color: #8c939d; cursor: pointer; }
.sale-uploader :deep(.el-upload--picture-card) { width: 100%; height: 130px; border: 2px dashed #dcdfe6; border-radius: 8px; }
</style>

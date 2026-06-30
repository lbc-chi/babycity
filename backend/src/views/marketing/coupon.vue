<template>
  <div class="marketing-container">
    <!-- 面包屑导航 -->
    <el-breadcrumb separator="/" class="mb-6">
      <el-breadcrumb-item :to="{ path: '/main/dashboard' }">首页</el-breadcrumb-item>
      <el-breadcrumb-item>营销管理</el-breadcrumb-item>
      <el-breadcrumb-item>优惠券管理</el-breadcrumb-item>
    </el-breadcrumb>

    <!-- 顶部操作栏 -->
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold">优惠券管理</h1>
      <el-button type="primary" @click="openCreateDialog">
        <el-icon><Plus /></el-icon>
        优惠券
      </el-button>
    </div>

    <!-- 筛选栏 -->
    <el-card class="mb-6">
      <el-form :model="filterForm" label-width="100px" class="demo-form-inline">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="优惠券名称">
              <el-input v-model="filterForm.name" placeholder="请输入优惠券名称" clearable />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="类型">
              <el-select v-model="filterForm.type" placeholder="请选择类型" clearable>
                <el-option label="满减券" value="满减券" />
                <el-option label="折扣券" value="折扣券" />
                <el-option label="无门槛券" value="无门槛券" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态">
              <el-select v-model="filterForm.status" placeholder="请选择状态" clearable>
                <el-option label="未开始" value="未开始" />
                <el-option label="进行中" value="进行中" />
                <el-option label="已结束" value="已结束" />
                <el-option label="已过期" value="已过期" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12" class="text-right">
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
              搜索
            </el-button>
            <el-button @click="handleReset">
              <el-icon><Refresh /></el-icon>
              重置
            </el-button>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <!-- 优惠券列表 -->
    <el-card>
      <el-table v-loading="loading" :data="couponList" style="width: 100%">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="优惠券名称" />
        <el-table-column label="类型" width="120">
          <template #default="{ row }">
            <el-tag :type="getTypeTagType(row.type)">
              {{ row.type }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="面额" width="120">
          <template #default="{ row }">
            <span v-if="row.type === '满减券'">¥{{ row.amount }}</span>
            <span v-else-if="row.type === '折扣券'">{{ row.discount }}折</span>
            <span v-else>¥{{ row.amount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="minSpend" label="最低消费" width="120">
          <template #default="{ row }">
            {{ row.minSpend > 0 ? '¥' + row.minSpend : '无门槛' }}
          </template>
        </el-table-column>
        <el-table-column prop="startTime" label="开始时间" width="180" />
        <el-table-column prop="endTime" label="结束时间" width="180" />
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="getStatusTagType(row.status)">
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="totalCount" label="总数量" width="100" />
        <el-table-column prop="usedCount" label="已使用" width="100" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" @click="openEditDialog(row)">
              编辑
            </el-button>
            <el-divider direction="vertical" />
            <el-button size="small" type="danger" @click="handleDelete(row)">
              删除
            </el-button>
            <el-divider direction="vertical" />
            <el-button size="small" type="info" @click="viewDetail(row)">
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="mt-4 flex justify-end">
        <el-pagination
          v-model:current-page="pagination.currentPage"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="pagination.total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 新增/编辑优惠券弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingCoupon ? '编辑优惠券' : '新增优惠券'"
      width="600px"
      @closed="resetForm"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
        <el-form-item label="优惠券名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入优惠券名称" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="优惠券类型" prop="type">
          <el-select v-model="form.type" placeholder="请选择优惠券类型" style="width: 100%">
            <el-option label="满减券" value="满减券" />
            <el-option label="折扣券" value="折扣券" />
            <el-option label="无门槛券" value="无门槛券" />
          </el-select>
        </el-form-item>
        <el-form-item label="面额" prop="amount" v-if="form.type === '满减券' || form.type === '无门槛券'">
          <el-input-number v-model="form.amount" :min="1" :step="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="折扣" prop="discount" v-if="form.type === '折扣券'">
          <el-input-number v-model="form.discount" :min="1" :max="9.9" :step="0.1" :precision="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="最低消费" prop="minSpend">
          <el-input-number v-model="form.minSpend" :min="0" :step="10" style="width: 100%" />
          <div class="text-xs text-gray-500 mt-1">设置为0表示无门槛</div>
        </el-form-item>
        <el-form-item label="总数量" prop="totalCount">
          <el-input-number v-model="form.totalCount" :min="1" :step="100" style="width: 100%" />
        </el-form-item>
        <el-form-item label="使用期限" prop="startTime">
          <el-date-picker
            v-model="form.startTime"
            type="datetime"
            placeholder="选择开始时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="" prop="endTime">
          <el-date-picker
            v-model="form.endTime"
            type="datetime"
            placeholder="选择结束时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="使用范围">
          <el-select v-model="form.scope" placeholder="请选择使用范围" style="width: 100%">
            <el-option label="全场通用" value="全场通用" />
            <el-option label="指定分类" value="指定分类" />
            <el-option label="指定商品" value="指定商品" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" placeholder="请选择状态" style="width: 100%">
            <el-option label="进行中" value="active" />
            <el-option label="未开始" value="upcoming" />
            <el-option label="已结束" value="ended" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSubmit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 优惠券详情抽屉 -->
    <el-drawer
      v-model="detailDrawerVisible"
      title="优惠券详情"
      size="600px"
      :destroy-on-close="true"
    >
      <div v-if="currentCoupon" class="p-6">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="优惠券名称">{{ currentCoupon.name }}</el-descriptions-item>
          <el-descriptions-item label="优惠券类型">{{ currentCoupon.type }}</el-descriptions-item>
          <el-descriptions-item label="面额">
            <span v-if="currentCoupon.type === '满减券'">¥{{ currentCoupon.amount }}</span>
            <span v-else-if="currentCoupon.type === '折扣券'">{{ currentCoupon.discount }}折</span>
            <span v-else>¥{{ currentCoupon.amount }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="最低消费">
            {{ currentCoupon.minSpend > 0 ? '¥' + currentCoupon.minSpend : '无门槛' }}
          </el-descriptions-item>
          <el-descriptions-item label="使用范围">{{ currentCoupon.scope }}</el-descriptions-item>
          <el-descriptions-item label="总数量">{{ currentCoupon.totalCount }}</el-descriptions-item>
          <el-descriptions-item label="已使用">{{ currentCoupon.usedCount }}</el-descriptions-item>
          <el-descriptions-item label="剩余数量">{{ currentCoupon.totalCount - currentCoupon.usedCount }}</el-descriptions-item>
          <el-descriptions-item label="开始时间">{{ currentCoupon.startTime }}</el-descriptions-item>
          <el-descriptions-item label="结束时间">{{ currentCoupon.endTime }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ currentCoupon.status }}</el-descriptions-item>
        </el-descriptions>

        <!-- 使用记录 -->
        <el-divider>使用记录</el-divider>
        <el-table :data="couponUsageRecords" style="width: 100%">
          <el-table-column prop="userId" label="用户ID" width="100" />
          <el-table-column prop="userName" label="用户名称" />
          <el-table-column prop="orderNo" label="订单号" width="180" />
          <el-table-column prop="orderAmount" label="订单金额" width="120">
            <template #default="{ row }">
              ¥{{ row.orderAmount.toFixed(2) }}
            </template>
          </el-table-column>
          <el-table-column prop="usedTime" label="使用时间" width="180" />
        </el-table>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox, ElNotification } from 'element-plus'
import { Plus, Search, Refresh } from '@element-plus/icons-vue'
import { getCouponList, getCouponUsage, createCoupon, updateCoupon, deleteCoupon } from '@/api/marketing'
import marketingWS from '@/utils/webSocket'

// 筛选表单
const filterForm = reactive({
  name: '',
  type: '',
  status: ''
})

// 分页
const pagination = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0
})

// 数据
const couponList = ref([])
const loading = ref(false)
const saving = ref(false)

// 弹窗
const dialogVisible = ref(false)
const detailDrawerVisible = ref(false)
const formRef = ref(null)
const editingCoupon = ref(null)
const currentCoupon = ref(null)
const couponUsageRecords = ref([])

// 表单
const form = reactive({
  name: '',
  type: '满减券',
  amount: 10,
  discount: 8.5,
  minSpend: 100,
  totalCount: 1000,
  startTime: new Date(),
  endTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  scope: '全场通用',
  status: 'active'
})

const rules = {
  name: [{ required: true, message: '请输入优惠券名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择优惠券类型', trigger: 'change' }],
  amount: [{ required: true, message: '请输入面额', trigger: 'change' }],
  discount: [{ required: true, message: '请输入折扣', trigger: 'change' }],
  minSpend: [{ required: true, message: '请输入最低消费', trigger: 'change' }],
  totalCount: [{ required: true, message: '请输入总数量', trigger: 'change' }],
  startTime: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  endTime: [{ required: true, message: '请选择结束时间', trigger: 'change' }]
}

// 获取类型标签类型
const getTypeTagType = (type) => {
  const typeMap = {
    '满减券': 'primary',
    '折扣券': 'success',
    '无门槛券': 'warning'
  }
  return typeMap[type] || 'info'
}

// 获取状态标签类型
const getStatusTagType = (status) => {
  const statusMap = {
    '未开始': 'info',
    '进行中': 'success',
    '已结束': 'warning',
    '已过期': 'danger'
  }
  return statusMap[status] || 'default'
}

// 加载优惠券列表
const loadCouponList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.currentPage,
      pageSize: pagination.pageSize,
      name: filterForm.name,
      type: filterForm.type,
      status: filterForm.status
    }
    const response = await getCouponList(params)
    couponList.value = response.data.list
    pagination.total = response.data.total
  } catch (error) {
    ElMessage.error('加载优惠券列表失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  pagination.currentPage = 1
  loadCouponList()
}

// 重置
const handleReset = () => {
  filterForm.name = ''
  filterForm.type = ''
  filterForm.status = ''
  pagination.currentPage = 1
  loadCouponList()
}

// 分页大小变化
const handleSizeChange = (size) => {
  pagination.pageSize = size
  pagination.currentPage = 1
  loadCouponList()
}

// 当前页变化
const handleCurrentChange = (page) => {
  pagination.currentPage = page
  loadCouponList()
}

// 打开新增弹窗
const openCreateDialog = () => {
  editingCoupon.value = null
  resetForm()
  dialogVisible.value = true
}

// 打开编辑弹窗
const openEditDialog = (coupon) => {
  editingCoupon.value = coupon
  form.name = coupon.name
  form.type = coupon.type
  form.amount = coupon.amount
  form.discount = coupon.discount
  form.minSpend = coupon.minSpend
  form.totalCount = coupon.totalCount
  form.startTime = new Date(coupon.startTime)
  form.endTime = new Date(coupon.endTime)
  form.scope = coupon.scope
  form.status = coupon.status || 'active'
  dialogVisible.value = true
}

// 重置表单
const resetForm = () => {
  form.name = ''
  form.type = '满减券'
  form.amount = 10
  form.discount = 8.5
  form.minSpend = 100
  form.totalCount = 1000
  form.startTime = new Date()
  form.endTime = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  form.scope = '全场通用'
  form.status = 'active'
  formRef.value?.clearValidate()
}

// 提交表单
const handleSubmit = async () => {
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  
  saving.value = true
  try {
    const formData = {
      ...form,
      startTime: form.startTime.toISOString(),
      endTime: form.endTime.toISOString()
    }
    if (editingCoupon.value) {
      await updateCoupon(editingCoupon.value.id, formData)
      ElMessage.success('编辑成功')
    } else {
      await createCoupon(formData)
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    loadCouponList()
  } catch (error) {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

// 删除优惠券
const handleDelete = async (coupon) => {
  try {
    await ElMessageBox.confirm(`确定删除优惠券「${coupon.name}」吗？`, '提示', {
      type: 'warning'
    })
    await deleteCoupon(coupon.id)
    ElMessage.success('删除成功')
    loadCouponList()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

// 查看详情
const viewDetail = async (coupon) => {
  currentCoupon.value = coupon
  try {
    const response = await getCouponUsage(coupon.id, { page: 1, pageSize: 10 })
    couponUsageRecords.value = response.data.list
  } catch (error) {
    ElMessage.error('获取使用记录失败')
    couponUsageRecords.value = []
  }
  detailDrawerVisible.value = true
}

// 处理优惠券更新通知
const handleCouponUpdate = (data) => {
  ElNotification({
    title: '优惠券通知',
    message: `优惠券已更新`,
    type: 'info',
    duration: 3000
  });
  // 刷新优惠券列表
  loadCouponList();
};

// 页面加载
onMounted(() => {
  loadCouponList();
  
  // 连接WebSocket
  const baseUrl = window.location.origin.replace('http', 'ws')
  marketingWS.connect(baseUrl)
  
  // 监听WebSocket消息
  marketingWS.onMessage('activity_update', (data) => {
    ElMessage.info('活动信息已更新')
    loadCouponList()
  })
});

// 页面卸载
onUnmounted(() => {
  marketingWS.disconnect()
});
</script>

<style scoped>
.marketing-container {
  @apply p-6 min-h-screen;
}

@media (max-width: 768px) {
  .marketing-container {
    @apply p-2;
  }
}
</style>
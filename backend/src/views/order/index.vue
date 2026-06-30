<template>
  <div class="order-management">
    <!-- 订单提醒 -->
    <el-card v-if="orderAlerts.length > 0" class="mb-4" type="warning">
      <div class="flex items-center">
        <el-icon class="mr-2"><Warning /></el-icon>
        <span class="font-medium">订单提醒</span>
      </div>
      <div class="mt-2">
        <el-alert
          v-for="alert in orderAlerts"
          :key="alert.id"
          :title="alert.message"
          :type="alert.type"
          :closable="true"
          show-icon
          class="mb-2"
        />
      </div>
    </el-card>

    <!-- 顶部筛选区 -->
    <el-card class="mb-4">
      <div class="flex flex-wrap items-center gap-4">
        <!-- 状态筛选 -->
        <div class="flex items-center">
          <span class="mr-2 text-sm text-gray-600">状态:</span>
          <el-select
            v-model="filterParams.status"
            placeholder="全部状态"
            clearable
            style="width: 120px"
            @change="handleFilterChange"
          >
            <el-option label="全部" value="" />
            <el-option label="待付款" value="pending_payment" />
            <el-option label="已付款" value="payment_confirmed" />
            <el-option label="待发货" value="pending_shipment" />
            <el-option label="已发货" value="shipped" />
            <el-option label="已收货" value="delivered" />
            <el-option label="已完成" value="completed" />
            <el-option label="已取消" value="cancelled" />
            <el-option label="退款中" value="refunding" />
            <el-option label="已退款" value="refunded" />
          </el-select>
        </div>

        <!-- 时间范围 -->
        <div class="flex items-center">
          <span class="mr-2 text-sm text-gray-600">时间:</span>
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            @change="handleDateChange"
          />
        </div>

        <!-- 关键词搜索 -->
        <div class="flex items-center">
          <el-input
            v-model="filterParams.keyword"
            placeholder="搜索订单号/会员名/手机号"
            clearable
            style="width: 240px"
            @input="handleKeywordSearch"
            @clear="handleFilterChange"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </div>

        <!-- 操作按钮 -->
        <div class="flex items-center gap-2 ml-auto">
          <el-button type="primary" @click="handleFilterChange">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="handleResetFilter">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
          <el-button type="primary" :disabled="selectedOrderIds.length === 0" @click="handleBatchShip">
            <el-icon><Van /></el-icon>
            批量发货
          </el-button>
          <el-button type="success" :disabled="selectedOrderIds.length === 0" @click="handleBatchExport">
            <el-icon><Download /></el-icon>
            导出
          </el-button>
          <el-button type="warning" :disabled="selectedOrderIds.length === 0" @click="handleBatchPrint">
            <el-icon><Printer /></el-icon>
            打印
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 订单列表 -->
    <el-card>
      <div class="flex justify-between items-center mb-4">
        <div class="text-lg font-semibold">订单列表</div>
        <div class="text-sm text-gray-500">
          共 {{ pagination.total }} 条订单，当前第 {{ pagination.currentPage }}/{{ pagination.totalPages }} 页
        </div>
      </div>

      <el-table
        v-loading="loading"
        :data="orderList"
        style="width: 100%"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="items" label="商品信息" width="200">
          <template #default="{ row }">
            <div v-for="(item, index) in row.items" :key="index" class="flex items-center mb-1">
              <img
                v-if="item.image"
                :src="item.image"
                fit="cover"
                class="w-8 h-8 rounded mr-2"
              />
              <div class="flex-1 truncate">
                <div class="text-sm">{{ item.name }}</div>
                <div class="text-xs text-gray-500">
                  ¥{{ item.price }} × {{ item.quantity }}
                </div>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="orderNo" label="订单号" width="180">
          <template #default="{ row }">
            <span class="font-medium text-blue-600 cursor-pointer hover:underline" @click="showOrderDetail(row)">
              {{ row.orderNo }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="userName" label="会员" width="120">
          <template #default="{ row }">
            <div>{{ row.userName }}</div>
            <div class="text-xs text-gray-500">{{ row.userPhone }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="totalAmount" label="金额" width="120" align="right">
          <template #default="{ row }">
            <span class="font-semibold">¥{{ row.totalAmount.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="getStatusTagType(row.status)" size="small">
              {{ row.statusText }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="下单时间" width="160" />
        <el-table-column prop="updatedAt" label="更新时间" width="160" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <div class="flex flex-wrap gap-1">
              <el-button size="small" @click="showOrderDetail(row)">
                详情
              </el-button>
              
              <!-- 根据状态显示不同的操作按钮 -->
              <template v-if="row.status === 'pending_payment'">
                <el-button size="small" type="success" @click="handleUpdateStatus(row.id, 'payment_confirmed')">
                  确认付款
                </el-button>
                <el-button size="small" type="danger" @click="handleUpdateStatus(row.id, 'cancelled')">
                  取消订单
                </el-button>
              </template>
              
              <template v-else-if="row.status === 'payment_confirmed'">
                <el-button size="small" type="primary" @click="showShipDialog(row)">
                  发货
                </el-button>
                <el-button size="small" type="danger" @click="handleUpdateStatus(row.id, 'cancelled')">
                  取消订单
                </el-button>
              </template>
              
              <template v-else-if="row.status === 'pending_shipment'">
                <el-button size="small" type="primary" @click="showShipDialog(row)">
                  发货
                </el-button>
                <el-button size="small" type="danger" @click="handleUpdateStatus(row.id, 'cancelled')">
                  取消订单
                </el-button>
              </template>
              
              <template v-else-if="row.status === 'shipped'">
                <el-button size="small" @click="showTrackingInfo(row)">
                  物流跟踪
                </el-button>
                <el-tooltip content="等待买家在APP端确认收货" placement="top">
                  <span>
                    <el-button size="small" type="info" disabled>
                      待收货
                    </el-button>
                  </span>
                </el-tooltip>
              </template>
              
              <template v-else-if="row.status === 'delivered'">
                <el-tooltip content="买家已确认收货，请完成订单流程" placement="top">
                  <el-button size="small" type="success" @click="handleUpdateStatus(row.id, 'completed')">
                    完成订单
                  </el-button>
                </el-tooltip>
              </template>
              
              <template v-else>
                <el-button size="small" disabled>
                  无操作
                </el-button>
              </template>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="flex justify-between items-center mt-4">
        <div class="text-sm text-gray-500">
          已选择 {{ selectedOrderIds.length }} 个订单
          <el-button v-if="selectedOrderIds.length > 0" link size="small" @click="clearSelection">
            清空选择
          </el-button>
        </div>
        <el-pagination
          v-model:current-page="pagination.currentPage"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 订单详情抽屉 -->
    <el-drawer
      v-model="detailDrawerVisible"
      title="订单详情"
      size="40%"
      :close-on-click-modal="false"
    >
      <div v-if="currentOrderDetail" class="p-4">
        <!-- 基本信息 -->
        <el-descriptions title="基本信息" :column="2" border>
          <el-descriptions-item label="订单号">{{ currentOrderDetail.orderNo }}</el-descriptions-item>
          <el-descriptions-item label="订单状态">
            <el-tag :type="getStatusTagType(currentOrderDetail.status)" size="small">
              {{ currentOrderDetail.statusText }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="会员姓名">{{ currentOrderDetail.userName }}</el-descriptions-item>
          <el-descriptions-item label="手机号">{{ currentOrderDetail.userPhone }}</el-descriptions-item>
          <el-descriptions-item label="支付方式">{{ getPaymentMethodText(currentOrderDetail.paymentMethod) }}</el-descriptions-item>
          <el-descriptions-item label="订单金额">
            <span class="font-semibold">¥{{ currentOrderDetail.totalAmount.toFixed(2) }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="收货地址">{{ currentOrderDetail.shippingAddress }}</el-descriptions-item>
          <el-descriptions-item label="下单时间">{{ currentOrderDetail.createdAt }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ currentOrderDetail.updatedAt }}</el-descriptions-item>
        </el-descriptions>

        <!-- 商品信息 -->
        <div class="mt-6">
          <h3 class="text-lg font-medium mb-3 text-gray-800 dark:text-white">商品信息</h3>
          <div v-for="(item, index) in currentOrderDetail.items" :key="index" class="flex items-center p-3 border rounded mb-2 bg-white dark:bg-gray-800">
            <img
              v-if="item.image"
              :src="item.image"
              fit="cover"
              class="w-16 h-16 rounded mr-3"
            />
            <div class="flex-1">
              <div class="font-medium text-gray-900 dark:text-white">{{ item.name }}</div>
              <div class="text-sm text-gray-600 dark:text-gray-300">商品ID: {{ item.productId }}</div>
              <div class="flex justify-between mt-1">
                <span class="text-gray-800 dark:text-gray-200">单价: ¥{{ item.price.toFixed(2) }}</span>
                <span class="text-gray-800 dark:text-gray-200">数量: {{ item.quantity }}</span>
                <span class="font-semibold text-gray-900 dark:text-white">小计: ¥{{ (item.price * item.quantity).toFixed(2) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 物流信息 -->
        <div v-if="currentOrderDetail.trackingNo" class="mt-6">
          <h3 class="text-lg font-medium mb-3 text-gray-800 dark:text-white">物流信息</h3>
          <el-descriptions :column="1" border class="bg-white dark:bg-gray-800">
            <el-descriptions-item label="物流公司">{{ currentOrderDetail.carrier }}</el-descriptions-item>
            <el-descriptions-item label="物流单号">{{ currentOrderDetail.trackingNo }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <!-- 评论信息 -->
        <div class="mt-6">
          <h3 class="text-lg font-medium mb-3 text-gray-800 dark:text-white">评论信息</h3>
          <div v-if="orderComments.length > 0">
            <div v-for="comment in orderComments" :key="comment.id" class="p-3 border rounded mb-2 bg-white dark:bg-gray-800">
              <div class="flex justify-between items-start">
                <div>
                  <div class="font-medium text-gray-900 dark:text-white">{{ comment.user?.userName || '匿名用户' }}</div>
                  <div class="flex items-center mt-1">
                    <span v-for="i in 5" :key="i" class="text-yellow-400">
                      <el-icon><Star /></el-icon>
                    </span>
                  </div>
                </div>
                <div class="text-sm text-gray-500 dark:text-gray-400">{{ comment.createdAt }}</div>
              </div>
              <div class="mt-2 text-gray-800 dark:text-gray-200">{{ comment.content }}</div>
              <div v-if="comment.images && comment.images.length > 0" class="mt-2 flex gap-2">
                <el-image
                  v-for="(image, index) in comment.images"
                  :key="index"
                  :src="image"
                  fit="cover"
                  class="w-20 h-20 rounded"
                />
              </div>
              <div class="mt-2 text-right">
                <el-tag :type="getCommentStatusType(comment.status)" size="small">
                  {{ comment.statusText }}
                </el-tag>
              </div>
            </div>
          </div>
          <div v-else class="text-center text-gray-500 dark:text-gray-400 p-4 bg-white dark:bg-gray-800 border rounded">
            暂无评论
          </div>
        </div>

        <!-- 操作日志（模拟） -->
        <div class="mt-6">
          <h3 class="text-lg font-medium mb-3 text-gray-800 dark:text-white">操作日志</h3>
          <el-timeline>
            <el-timeline-item timestamp="2025-03-24 10:30:00" placement="top">
              <el-card class="bg-white dark:bg-gray-800">
                <h4 class="text-gray-900 dark:text-white">订单创建</h4>
                <p class="text-gray-800 dark:text-gray-200">用户提交订单，等待付款</p>
              </el-card>
            </el-timeline-item>
            <el-timeline-item v-if="currentOrderDetail.status !== 'pending_payment'" timestamp="2025-03-24 10:35:00" placement="top">
              <el-card class="bg-white dark:bg-gray-800">
                <h4 class="text-gray-900 dark:text-white">支付成功</h4>
                <p class="text-gray-800 dark:text-gray-200">用户完成支付，订单状态更新为待发货</p>
              </el-card>
            </el-timeline-item>
            <el-timeline-item v-if="['shipped', 'delivered', 'completed'].includes(currentOrderDetail.status)" timestamp="2025-03-24 14:20:00" placement="top">
              <el-card class="bg-white dark:bg-gray-800">
                <h4 class="text-gray-900 dark:text-white">订单发货</h4>
                <p class="text-gray-800 dark:text-gray-200">商家已发货，物流单号: {{ currentOrderDetail.trackingNo || 'SF1234567890' }}</p>
              </el-card>
            </el-timeline-item>
          </el-timeline>
        </div>
      </div>
      <div v-else class="p-4 text-center text-gray-500">
        加载中...
      </div>
    </el-drawer>

    <!-- 发货弹窗 -->
    <el-dialog
      v-model="shipDialogVisible"
      title="发货操作"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form ref="shipFormRef" :model="shipForm" :rules="shipFormRules" label-width="100px">
        <el-form-item label="物流公司" prop="carrier">
          <el-select v-model="shipForm.carrier" placeholder="请选择物流公司" style="width: 100%">
            <el-option label="顺丰速运" value="顺丰速运" />
            <el-option label="圆通速递" value="圆通速递" />
            <el-option label="中通快递" value="中通快递" />
            <el-option label="韵达快递" value="韵达快递" />
            <el-option label="申通快递" value="申通快递" />
            <el-option label="京东物流" value="京东物流" />
            <el-option label="邮政EMS" value="邮政EMS" />
          </el-select>
        </el-form-item>
        <el-form-item label="物流单号" prop="trackingNo">
          <el-input
            v-model="shipForm.trackingNo"
            placeholder="请输入物流单号"
            maxlength="50"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="shipForm.remark"
            type="textarea"
            :rows="3"
            placeholder="可填写发货备注信息"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="shipDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="shipLoading" @click="handleShipSubmit">
          确认发货
        </el-button>
      </template>
    </el-dialog>

    <!-- 批量发货弹窗 -->
    <el-dialog
      v-model="batchShipDialogVisible"
      title="批量发货"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form ref="batchShipFormRef" :model="batchShipForm" :rules="shipFormRules" label-width="100px">
        <el-form-item label="物流公司" prop="carrier">
          <el-select v-model="batchShipForm.carrier" placeholder="请选择物流公司" style="width: 100%">
            <el-option label="顺丰速运" value="顺丰速运" />
            <el-option label="圆通速递" value="圆通速递" />
            <el-option label="中通快递" value="中通快递" />
            <el-option label="韵达快递" value="韵达快递" />
            <el-option label="申通快递" value="申通快递" />
            <el-option label="京东物流" value="京东物流" />
            <el-option label="邮政EMS" value="邮政EMS" />
          </el-select>
        </el-form-item>
        <el-form-item label="物流单号" prop="trackingNo">
          <el-input
            v-model="batchShipForm.trackingNo"
            placeholder="请输入物流单号"
            maxlength="50"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="batchShipForm.remark"
            type="textarea"
            :rows="3"
            placeholder="可填写发货备注信息"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
        <el-form-item>
          <div class="text-sm text-gray-500">
            已选择 {{ selectedOrderIds.length }} 个订单，将统一使用以上物流信息
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="batchShipDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="batchShipLoading" @click="handleBatchShipSubmit">
          确认批量发货
        </el-button>
      </template>
    </el-dialog>

    <!-- 物流信息弹窗 -->
    <el-dialog
      v-model="trackingDialogVisible"
      title="物流跟踪"
      width="600px"
    >
      <div v-if="currentTrackingOrder">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="物流公司">{{ currentTrackingOrder.carrier }}</el-descriptions-item>
          <el-descriptions-item label="物流单号">{{ currentTrackingOrder.trackingNo }}</el-descriptions-item>
          <el-descriptions-item label="发货时间">{{ currentTrackingOrder.updatedAt }}</el-descriptions-item>
          <el-descriptions-item label="收货地址">{{ currentTrackingOrder.shippingAddress }}</el-descriptions-item>
        </el-descriptions>

        <div class="mt-6">
          <h3 class="text-lg font-medium mb-3">物流轨迹</h3>
          <el-timeline>
            <el-timeline-item timestamp="2025-03-24 14:30:00" placement="top">
              <el-card>
                <h4>已签收</h4>
                <p>【广州市】快件已被签收，签收人：本人</p>
              </el-card>
            </el-timeline-item>
            <el-timeline-item timestamp="2025-03-24 12:15:00" placement="top">
              <el-card>
                <h4>派送中</h4>
                <p>【广州市】快件正在派送中，派送员：李师傅，电话：138****5678</p>
              </el-card>
            </el-timeline-item>
            <el-timeline-item timestamp="2025-03-24 10:45:00" placement="top">
              <el-card>
                <h4>到达目的地</h4>
                <p>【广州市】快件已到达广州天河分部</p>
              </el-card>
            </el-timeline-item>
            <el-timeline-item timestamp="2025-03-24 08:20:00" placement="top">
              <el-card>
                <h4>运输中</h4>
                <p>【深圳市】快件已发往广州</p>
              </el-card>
            </el-timeline-item>
            <el-timeline-item timestamp="2025-03-24 06:30:00" placement="top">
              <el-card>
                <h4>已发货</h4>
                <p>【深圳市】快件已从深圳仓库发出</p>
              </el-card>
            </el-timeline-item>
          </el-timeline>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useOrderStore } from '@/stores/order'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Search,
  Refresh,
  Download,
  Printer,
  Star,
  Van,
  Warning
} from '@element-plus/icons-vue'
import CommentAPI from '@/api/comment'

const orderStore = useOrderStore()

// 使用store的状态
const orderList = computed(() => orderStore.orderList)
const pagination = computed(() => orderStore.pagination)
const loading = computed(() => orderStore.loading)
const selectedOrderIds = computed(() => orderStore.selectedOrderIds)
const currentOrderDetail = computed(() => orderStore.currentOrderDetail)
const filterParams = computed(() => orderStore.filterParams)

// 本地状态
const dateRange = ref([])
const detailDrawerVisible = ref(false)
const shipDialogVisible = ref(false)
const trackingDialogVisible = ref(false)
const batchShipDialogVisible = ref(false)
const shipLoading = ref(false)
const batchShipLoading = ref(false)
const currentShipOrderId = ref(null)
const currentTrackingOrder = ref(null)
const orderComments = ref([])
const orderAlerts = ref([])

// 批量发货表单
const batchShipFormRef = ref(null)
const batchShipForm = reactive({
  carrier: '顺丰速运',
  trackingNo: '',
  remark: ''
})

// 发货表单
const shipFormRef = ref(null)
const shipForm = reactive({
  carrier: '顺丰速运',
  trackingNo: '',
  remark: ''
})

const shipFormRules = {
  carrier: [{ required: true, message: '请选择物流公司', trigger: 'change' }],
  trackingNo: [{ required: true, message: '请输入物流单号', trigger: 'blur' }]
}

// 状态标签类型映射
const getStatusTagType = (status) => {
  const typeMap = {
    'pending_payment': 'warning',
    'payment_confirmed': 'primary',
    'pending_shipment': 'primary',
    'shipped': 'info',
    'delivered': 'success',
    'completed': 'success',
    'cancelled': 'danger',
    'refunding': 'warning',
    'refunded': 'danger'
  }
  return typeMap[status] || 'default'
}

// 支付方式文本
const getPaymentMethodText = (method) => {
  const methodMap = {
    'alipay': '支付宝',
    'wechat': '微信支付',
    'bank': '银行卡',
    'cash': '现金'
  }
  return methodMap[method] || method
}

// 评论状态标签类型
const getCommentStatusType = (status) => {
  const typeMap = {
    'pending': 'warning',
    'approved': 'success',
    'rejected': 'danger'
  }
  return typeMap[status] || 'default'
}

// 获取订单评论
const fetchOrderComments = async (orderId) => {
  try {
    const res = await CommentAPI.getOrderComments(orderId)
    orderComments.value = res.data
  } catch (error) {
    console.error('获取订单评论失败:', error)
    orderComments.value = []
  }
}

// 获取订单提醒
const fetchOrderAlerts = () => {
  // 模拟订单提醒数据，实际项目中可以从后端API获取
  orderAlerts.value = [
    {
      id: 1,
      message: '有 3 个订单超过 24 小时未处理，请及时处理',
      type: 'warning'
    },
    {
      id: 2,
      message: '有 1 个订单超过 48 小时未发货，请及时处理',
      type: 'danger'
    }
  ]
}

// 初始化加载
onMounted(() => {
  fetchOrders()
  fetchOrderAlerts()
})

// 获取订单列表
const fetchOrders = async (params = {}) => {
  try {
    await orderStore.fetchOrders(params)
  } catch (error) {
    console.error('获取订单列表失败:', error)
  }
}

// 筛选变化处理
const handleFilterChange = () => {
  pagination.value.currentPage = 1
  fetchOrders()
}

// 日期变化处理
const handleDateChange = (dates) => {
  if (dates && dates.length === 2) {
    filterParams.value.startDate = dates[0]
    filterParams.value.endDate = dates[1]
  } else {
    filterParams.value.startDate = ''
    filterParams.value.endDate = ''
  }
  handleFilterChange()
}

// 关键词搜索（防抖）
let searchTimer = null
const handleKeywordSearch = () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    handleFilterChange()
  }, 500)
}

// 重置筛选
const handleResetFilter = () => {
  orderStore.resetFilterParams()
  dateRange.value = []
  pagination.value.currentPage = 1
  fetchOrders()
}

// 分页大小变化
const handleSizeChange = (size) => {
  pagination.value.pageSize = size
  pagination.value.currentPage = 1
  fetchOrders()
}

// 当前页变化
const handleCurrentChange = (page) => {
  pagination.value.currentPage = page
  fetchOrders()
}

// 表格选择变化
const handleSelectionChange = (selection) => {
  orderStore.selectedOrderIds = selection.map(item => item.id)
}

// 清空选择
const clearSelection = () => {
  orderStore.clearSelection()
}

// 显示订单详情
const showOrderDetail = async (order) => {
  try {
    await orderStore.fetchOrderDetail(order.id)
    // 获取订单评论
    await fetchOrderComments(order.id)
    detailDrawerVisible.value = true
  } catch (error) {
    console.error('获取订单详情失败:', error)
  }
}

// 更新订单状态
const handleUpdateStatus = async (id, status) => {
  console.log(`[OrderDebug] 🎯 开始更新订单状态`, { id, status, timestamp: new Date().toLocaleString() });
  
  // 权限检查：禁止管理员执行买家专属操作
  const buyerOnlyActions = {
    // 注意：'delivered' 已从买家专属操作中移除
    // 因为现在 delivered 表示"买家已确认收货"，管理员可以在此基础上完成订单
    // 如果需要禁止其他买家操作，可以在这里添加
  };
  
  if (buyerOnlyActions[status]) {
    console.warn(`[OrderDebug] ⛔ 权限拦截: "${status}"是买家专属操作`);
    ElMessage.warning(`"${buyerOnlyActions[status]}"是买家操作，请在APP端完成`);
    return;
  }
  
  console.log(`[OrderDebug] ✅ 权限检查通过，准备执行: ${status}`);
  
  try {
    await ElMessageBox.confirm(
      `确定要将订单${id}的状态变更为"${status}"吗？`,
      '确认操作',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    console.log(`[OrderDebug] 📡 调用API: updateOrderStatus(${id}, '${status}')`);
    const result = await orderStore.updateOrderStatus(id, status);
    
    console.log(`[OrderDebug] 📊 API返回结果:`, {
      code: result?.code,
      message: result?.message,
      data: result?.data,
      success: result?.code === 200
    });
    
    if (result?.code === 200) {
      ElMessage.success('操作成功');
      console.log(`[OrderDebug] ✅ 操作成功完成`);
    } else {
      ElMessage.error(result?.message || '操作失败');
      console.error(`[OrderDebug] ❌ 操作失败:`, result);
    }
    
  } catch (error) {
    if (error !== 'cancel') {
      console.error(`[OrderDebug] 💥 异常捕获:`, error);
      ElMessage.error('更新订单状态失败: ' + (error?.message || '未知错误'));
    } else {
      console.log(`[OrderDebug] ⚠️ 用户取消操作`);
    }
  }
}

// 显示发货弹窗
const showShipDialog = (order) => {
  currentShipOrderId.value = order.id
  shipForm.carrier = '顺丰速运'
  shipForm.trackingNo = ''
  shipForm.remark = ''
  shipDialogVisible.value = true
}

// 提交发货
const handleShipSubmit = async () => {
  if (!shipFormRef.value) return
  
  try {
    await shipFormRef.value.validate()
    
    shipLoading.value = true
    await orderStore.shipOrder(
      currentShipOrderId.value,
      shipForm.trackingNo,
      shipForm.carrier
    )
    
    ElMessage.success('发货成功')
    shipDialogVisible.value = false
    shipLoading.value = false
  } catch (error) {
    shipLoading.value = false
    if (error !== 'cancel') {
      console.error('发货失败:', error)
    }
  }
}

// 显示物流信息
const showTrackingInfo = (order) => {
  currentTrackingOrder.value = order
  trackingDialogVisible.value = true
}

// 批量导出
const handleBatchExport = async () => {
  if (selectedOrderIds.value.length === 0) {
    ElMessage.warning('请先选择要导出的订单')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要导出 ${selectedOrderIds.value.length} 个订单吗？`,
      '确认导出',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info'
      }
    )
    
    const res = await orderStore.batchOperation('export', selectedOrderIds.value)
    if (res.code === 200) {
      ElMessage.success(`导出成功，共 ${res.data.count} 个订单`)
      // 在实际项目中，这里可以触发文件下载
      console.log('导出数据:', res.data)
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量导出失败:', error)
    }
  }
}

// 批量打印
const handleBatchPrint = async () => {
  if (selectedOrderIds.value.length === 0) {
    ElMessage.warning('请先选择要打印的订单')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要打印 ${selectedOrderIds.value.length} 个订单吗？`,
      '确认打印',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info'
      }
    )
    
    const res = await orderStore.batchOperation('print', selectedOrderIds.value)
    if (res.code === 200) {
      ElMessage.success(`打印数据准备成功，共 ${res.data.count} 个订单`)
      // 在实际项目中，这里可以触发打印
      console.log('打印数据:', res.data)
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量打印失败:', error)
    }
  }
}

// 显示批量发货弹窗
const handleBatchShip = () => {
  if (selectedOrderIds.value.length === 0) {
    ElMessage.warning('请先选择要发货的订单')
    return
  }
  
  // 重置表单
  batchShipForm.carrier = '顺丰速运'
  batchShipForm.trackingNo = ''
  batchShipForm.remark = ''
  batchShipDialogVisible.value = true
}

// 提交批量发货
const handleBatchShipSubmit = async () => {
  if (!batchShipFormRef.value) return
  
  try {
    await batchShipFormRef.value.validate()
    
    await ElMessageBox.confirm(
      `确定要为 ${selectedOrderIds.value.length} 个订单批量发货吗？`,
      '确认批量发货',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    batchShipLoading.value = true
    const res = await orderStore.batchOperation('ship', selectedOrderIds.value, {
      carrier: batchShipForm.carrier,
      trackingNo: batchShipForm.trackingNo
    })
    
    if (res.code === 200) {
      ElMessage.success(`批量发货成功，共 ${res.data.count} 个订单`)
      batchShipDialogVisible.value = false
      // 刷新订单列表
      fetchOrders()
    }
    batchShipLoading.value = false
  } catch (error) {
    batchShipLoading.value = false
    if (error !== 'cancel') {
      console.error('批量发货失败:', error)
    }
  }
}
</script>




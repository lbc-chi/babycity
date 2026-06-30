<template>
  <div class="refund-management">
    <!-- 顶部统计卡片 -->
    <el-row :gutter="16" class="mb-4">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card" @click="handleStatClick('all')">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
              <el-icon :size="28"><Document /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ refundStats.total || 0 }}</div>
              <div class="stat-label">总退款数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card pending" @click="handleStatClick('pending')">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">
              <el-icon :size="28"><Clock /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ refundStats.pending || 0 }}</div>
              <div class="stat-label">待审核</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card approved" @click="handleStatClick('approved')">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">
              <el-icon :size="28"><CircleCheck /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ refundStats.approved || 0 }}</div>
              <div class="stat-label">已处理</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card rejected" @click="handleStatClick('rejected')">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%)">
              <el-icon :size="28"><CircleClose /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ refundStats.rejected || 0 }}</div>
              <div class="stat-label">已拒绝</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 今日新增提示 -->
    <el-alert
      v-if="refundStats.todayNew > 0"
      :title="`今日新增 ${refundStats.todayNew} 笔退款申请`"
      type="warning"
      show-icon
      closable
      class="mb-4"
    />

    <!-- 筛选区域 -->
    <el-card class="mb-4">
      <div class="flex flex-wrap items-center gap-4">
        <!-- Tab切换 -->
        <el-radio-group v-model="filterParams.status" size="default" @change="handleFilterChange">
          <el-radio-button value="all">全部</el-radio-button>
          <el-radio-button value="pending">待审核</el-radio-button>
          <el-radio-button value="approved">已处理</el-radio-button>
          <el-radio-button value="rejected">已拒绝</el-radio-button>
        </el-radio-group>

        <!-- 搜索框 -->
        <el-input
          v-model="filterParams.keyword"
          placeholder="搜索订单号/会员名/手机号"
          clearable
          style="width: 240px; margin-left: auto;"
          @input="handleKeywordSearch"
          @clear="handleFilterChange"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>

        <!-- 时间范围 -->
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          @change="handleDateChange"
        />

        <!-- 操作按钮 -->
        <el-button type="primary" @click="handleFilterChange">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
        <el-button @click="handleResetFilter">
          <el-icon><Refresh /></el-icon>
          重置
        </el-button>
      </div>
    </el-card>

    <!-- 退款列表 -->
    <el-card>
      <el-table
        :data="refundList"
        v-loading="loading"
        stripe
        border
        style="width: 100%"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" fixed />
        
        <el-table-column prop="orderNo" label="订单号" width="180" fixed>
          <template #default="{ row }">
            <el-link type="primary" @click="showRefundDetail(row)">
              {{ row.orderNo }}
            </el-link>
          </template>
        </el-table-column>

        <el-table-column label="会员信息" width="180">
          <template #default="{ row }">
            <div>
              <div class="font-medium">{{ row.userName || '-' }}</div>
              <div class="text-xs text-gray-500">{{ row.userPhone || '-' }}</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="totalAmount" label="退款金额" width="120" align="right">
          <template #default="{ row }">
            <span class="text-red-600 font-medium">¥{{ (parseFloat(row.totalAmount) || 0).toFixed(2) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="退款原因" min-width="200">
          <template #default="{ row }">
            <div v-if="row.reason || row.reasonCategory">
              <el-tag size="small" type="info" class="mb-1">
                {{ getReasonLabel(row.reasonCategory) }}
              </el-tag>
              <div class="text-sm text-gray-600 mt-1">{{ row.reason }}</div>
              <div v-if="row.images" class="text-xs text-gray-400 mt-1">
                <el-icon><Picture /></el-icon> 凭证图片 {{ JSON.parse(row.images).length }} 张
              </div>
            </div>
            <span v-else class="text-gray-400">-</span>
          </template>
        </el-table-column>

        <el-table-column label="退款单号" width="180">
          <template #default="{ row }">
            <span class="text-xs font-mono">{{ row.refundNo }}</span>
          </template>
        </el-table-column>

        <el-table-column label="退款状态" width="120" align="center">
          <template #default="{ row }">
            <el-tag
              :type="getRefundStatusType(row.refundStatus)"
              effect="dark"
              size="small"
            >
              {{ row.refundStatusText }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="appliedAt" label="申请时间" width="170">
          <template #default="{ row }">
            {{ formatTime(row.appliedAt) }}
          </template>
        </el-table-column>

        <el-table-column prop="processedAt" label="处理时间" width="170">
          <template #default="{ row }">
            {{ row.processedAt ? formatTime(row.processedAt) : '-' }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <div class="flex flex-wrap gap-1">
              <el-button size="small" @click="showRefundDetail(row)">
                详情
              </el-button>
              
              <!-- 待审核状态显示审批按钮 -->
              <template v-if="row.refundStatus === 'pending'">
                <el-button size="small" type="success" @click="handleApprove(row)">
                  通过
                </el-button>
                <el-button size="small" type="danger" @click="showRejectDialog(row)">
                  拒绝
                </el-button>
                <el-button size="small" type="info" @click="handleCancelRefund(row)">
                  撤销
                </el-button>
              </template>

              <!-- 已拒绝显示重新审核按钮 -->
              <el-button
                v-if="row.refundStatus === 'rejected'"
                size="small"
                type="warning"
                @click="handleReprocess(row)"
              >
                重新审核
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="flex justify-between items-center mt-4">
        <div class="text-sm text-gray-500">
          共 {{ pagination.total }} 条记录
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

    <!-- 退款详情弹窗 -->
    <el-dialog
      v-model="detailVisible"
      title="退款详情"
      width="700px"
      destroy-on-close
    >
      <div v-if="currentRefund">
        <!-- 基本信息 -->
        <el-descriptions :column="2" border class="mb-4">
          <el-descriptions-item label="退款单号">
            <span class="font-mono text-sm">{{ currentRefund.refundNo }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="订单号">{{ currentRefund.orderNo }}</el-descriptions-item>
          <el-descriptions-item label="退款金额">
            <span class="text-red-600 font-bold text-lg">¥{{ parseFloat(currentRefund.refundAmount || currentRefund.totalAmount || 0).toFixed(2) }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="退款类型">
            <el-tag size="small" :type="currentRefund.refundType === 'full' ? '' : 'warning'">
              {{ currentRefund.refundType === 'full' ? '全额退款' : '部分退款' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="会员姓名">{{ currentRefund.userName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="手机号">{{ currentRefund.userPhone || '-' }}</el-descriptions-item>
          <el-descriptions-item label="申请时间">{{ formatTime(currentRefund.appliedAt || currentRefund.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="当前状态">
            <el-tag :type="getRefundStatusType(currentRefund.refundStatus)" effect="dark">
              {{ currentRefund.refundStatusText }}
            </el-tag>
          </el-descriptions-item>
        </el-descriptions>

        <!-- 退款原因 -->
        <el-divider content-position="left">退款原因</el-divider>
        <div v-if="currentRefund.reason" class="bg-gray-50 p-4 rounded">
          <div class="mb-2">
            <el-tag>{{ getReasonLabel(currentRefund.reasonCategory) }}</el-tag>
          </div>
          <p class="text-gray-700">{{ currentRefund.reason }}</p>
          <div v-if="currentRefund.images" class="mt-2 text-sm text-gray-500">
            <el-icon><Picture /></el-icon> 用户上传了 {{ JSON.parse(currentRefund.images).length }} 张凭证图片
          </div>
        </div>

        <!-- 退款商品明细 -->
        <el-divider content-position="left">退款商品</el-divider>
        <el-table :data="currentRefund.items || []" size="small" border v-if="(currentRefund.items || []).length > 0">
          <el-table-column prop="productName" label="商品名称" />
          <el-table-column prop="quantity" label="数量" width="80" align="center" />
          <el-table-column prop="refundPrice" label="单价" width="100" align="right">
            <template #default="{ row }">¥{{ parseFloat(row.refundPrice || 0).toFixed(2) }}</template>
          </el-table-column>
          <el-table-column prop="refundAmount" label="退款小计" width="120" align="right">
            <template #default="{ row }"><span class="text-red-600">¥{{ parseFloat(row.refundAmount || 0).toFixed(2) }}</span></template>
          </el-table-column>
        </el-table>
        <div v-else class="text-gray-400 text-sm text-center py-4">无商品明细</div>

        <!-- 处理时间线 -->
        <el-divider content-position="left">处理进度</el-divider>
        <el-timeline>
          <el-timeline-item
            v-for="(item, index) in currentRefund.timeline"
            :key="index"
            :timestamp="formatTime(item.time)"
            placement="top"
            :type="getTimelineType(item.action)"
            :hollow="item.action === 'refund_request'"
          >
            <div class="timeline-content">
              <div class="font-medium">{{ item.actionText }}</div>
              <div v-if="item.remark" class="text-sm text-gray-500 mt-1">{{ item.remark }}</div>
              <div class="text-xs text-gray-400 mt-1">
                操作人: {{ item.operatorType === 'admin' ? '管理员' : '用户' }}
              </div>
            </div>
          </el-timeline-item>
        </el-timeline>

        <!-- 拒绝原因（仅已拒绝时显示） -->
        <el-divider v-if="currentRefund.rejectReason" content-position="left">拒绝原因</el-divider>
        <el-alert
          v-if="currentRefund.rejectReason"
          :title="currentRefund.rejectReason"
          type="error"
          show-icon
          :closable="false"
        />
      </div>

      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button
          v-if="currentRefund?.refundStatus === 'pending'"
          type="success"
          @click="handleApprove(currentRefund); detailVisible = false"
        >
          审核通过
        </el-button>
        <el-button
          v-if="currentRefund?.refundStatus === 'pending'"
          type="danger"
          @click="showRejectDialog(currentRefund); detailVisible = false"
        >
          拒绝申请
        </el-button>
      </template>
    </el-dialog>

    <!-- 拒绝退款弹窗 -->
    <el-dialog
      v-model="rejectVisible"
      title="拒绝退款"
      width="500px"
      destroy-on-close
    >
      <el-form :model="rejectForm" label-width="80px">
        <el-alert
          :title="`确定要拒绝订单 ${rejectForm?.orderNo} 的退款申请吗？`"
          type="warning"
          show-icon
          :closable="false"
          class="mb-4"
        />
        <el-form-item label="拒绝原因" required>
          <el-input
            v-model="rejectForm.remark"
            type="textarea"
            :rows="4"
            placeholder="请输入拒绝原因（将展示给用户）"
            maxlength="200"
            word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rejectVisible = false">取消</el-button>
        <el-button type="danger" @click="handleReject" :loading="rejectLoading">
          确认拒绝
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  Document,
  Clock,
  CircleCheck,
  CircleClose,
  Search,
  Refresh,
  Picture,
  Warning
} from '@element-plus/icons-vue';
import orderAPI from '@/api/order';

const loading = ref(false);
const refundList = ref([]);
const detailVisible = ref(false);
const rejectVisible = ref(false);
const rejectLoading = ref(false);
const currentRefund = ref(null);
const selectedRows = ref([]);

const refundStats = ref({
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  todayNew: 0
});

const filterParams = reactive({
  status: 'all',
  keyword: '',
  startDate: '',
  endDate: ''
});

const dateRange = ref([]);

const pagination = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0
});

const rejectForm = reactive({
  id: null,
  orderNo: '',
  remark: ''
});

const reasonMap = {
  'not_want': '不想要了/拍错了',
  'quality_issue': '商品质量问题',
  'damaged': '商品破损/污渍',
  'wrong_item': '发错货/少发',
  'late_delivery': '物流太慢/未收到',
  'fake_description': '商品描述不符',
  'price_diff': '价格问题',
  'other': '其他原因'
};

onMounted(() => {
  loadRefundStats();
  loadRefundList();
});

watch(() => filterParams.status, () => {
  pagination.currentPage = 1;
  loadRefundList();
});

async function loadRefundStats() {
  try {
    const res = await orderAPI.getRefundStats();
    if (res.code === 200) {
      refundStats.value = res.data;
    }
  } catch (error) {
    console.error('加载退款统计失败:', error);
  }
}

async function loadRefundList() {
  loading.value = true;
  try {
    const params = {
      currentPage: pagination.currentPage,
      pageSize: pagination.pageSize,
      status: filterParams.status,
      keyword: filterParams.keyword,
      startDate: filterParams.startDate,
      endDate: filterParams.endDate
    };
    
    const res = await orderAPI.getRefundList(params);
    if (res.code === 200) {
      refundList.value = res.data?.list || [];
      pagination.total = res.data?.pagination?.total || 0;
    }
  } catch (error) {
    console.error('加载退款列表失败:', error);
  } finally {
    loading.value = false;
  }
}

function handleFilterChange() {
  pagination.currentPage = 1;
  loadRefundList();
}

function handleResetFilter() {
  filterParams.status = 'all';
  filterParams.keyword = '';
  filterParams.startDate = '';
  filterParams.endDate = '';
  dateRange.value = [];
  pagination.currentPage = 1;
  loadRefundList();
}

function handleDateChange(val) {
  if (val && val.length === 2) {
    filterParams.startDate = val[0];
    filterParams.endDate = val[1];
  } else {
    filterParams.startDate = '';
    filterParams.endDate = '';
  }
  handleFilterChange();
}

let searchTimer = null;
function handleKeywordSearch() {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    handleFilterChange();
  }, 500);
}

function handleSizeChange(val) {
  pagination.pageSize = val;
  pagination.currentPage = 1;
  loadRefundList();
}

function handleCurrentChange(val) {
  pagination.currentPage = val;
  loadRefundList();
}

function handleSelectionChange(rows) {
  selectedRows.value = rows;
}

function handleStatClick(status) {
  filterParams.status = status;
  pagination.currentPage = 1;
  loadRefundList();
}

function showRefundDetail(row) {
  currentRefund.value = row;
  detailVisible.value = true;
}

function showRejectDialog(row) {
  rejectForm.id = row.orderId;
  rejectForm.orderNo = row.orderNo;
  rejectForm.remark = '';
  rejectVisible.value = true;
}

async function handleApprove(row) {
  try {
    await ElMessageBox.confirm(
      `确定要通过订单 ${row.orderNo} 的退款申请吗？通过后将自动恢复商品库存。`,
      '确认通过',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );

    await orderAPI.approveRefund(row.orderId);
    ElMessage.success('退款审核通过');
    loadRefundList();
    loadRefundStats();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('审核通过失败:', error);
    }
  }
}

async function handleReject() {
  if (!rejectForm.remark.trim()) {
    ElMessage.warning('请输入拒绝原因');
    return;
  }

  rejectLoading.value = true;
  try {
    await orderAPI.rejectRefund(rejectForm.id, rejectForm.remark);
    ElMessage.success('已拒绝退款申请');
    rejectVisible.value = false;
    loadRefundList();
    loadRefundStats();
  } catch (error) {
    console.error('拒绝失败:', error);
  } finally {
    rejectLoading.value = false;
  }
}

async function handleReprocess(row) {
  try {
    await ElMessageBox.confirm(
      `确定要将订单 ${row.orderNo} 重新进入退款审核流程吗？`,
      '重新审核',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info'
      }
    );
    // 这里可以调用一个重新打开退款流程的API，目前先跳转到详情页
    showRefundDetail(row);
  } catch (error) {
    // 取消操作
  }
}

async function handleCancelRefund(row) {
  try {
    await ElMessageBox.confirm(
      `确定要撤销订单 ${row.orderNo} 的退款申请吗？撤销后订单将回到之前的状态。`,
      '确认撤销',
      {
        confirmButtonText: '确定撤销',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
    await orderAPI.cancelRefund(row.orderId);
    ElMessage.success('退款申请已撤销');
    loadRefundList();
    loadRefundStats();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('撤销退款失败:', error);
    }
  }
}

function getRefundStatusType(status) {
  const typeMap = {
    'pending': 'warning',
    'approved': 'success',
    'rejected': 'danger',
    'unknown': 'info'
  };
  return typeMap[status] || 'info';
}

function getTimelineType(action) {
  const typeMap = {
    'refund_request': 'warning',
    'refund_approve': 'success',
    'refund_reject': 'danger',
    'refund_cancel': 'info'
  };
  return typeMap[action] || 'primary';
}

function getReasonLabel(key) {
  return reasonMap[key] || key || '其他原因';
}

function formatTime(time) {
  if (!time) return '-';
  const date = new Date(time);
  const pad = (n) => n.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
</script>

<style scoped>
.refund-management {
  padding: 20px;
}

.stat-card {
  cursor: pointer;
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.15);
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
  line-height: 1.2;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 4px;
}

.stat-card.pending .stat-value {
  color: #f5576c;
}

.stat-card.approved .stat-value {
  color: #00f2fe;
}

.stat-card.rejected .stat-value {
  color: #fa709a;
}

.timeline-content {
  padding: 8px 0;
}

:deep(.el-table) {
  font-size: 13px;
}

:deep(.el-dialog__body) {
  max-height: 60vh;
  overflow-y: auto;
}
</style>

<template>
  <div class="user-management-container">
    <el-breadcrumb separator="/" class="mb-6">
      <el-breadcrumb-item :to="{ path: '/main/dashboard' }">首页</el-breadcrumb-item>
      <el-breadcrumb-item>会员管理</el-breadcrumb-item>
    </el-breadcrumb>

    <el-card class="mb-6">
      <el-form :model="searchForm" label-width="80px" class="demo-form-inline">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="关键词">
              <el-input v-model="searchForm.keyword" placeholder="用户名/手机/邮箱" clearable @keyup.enter="handleSearch" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态">
              <el-select v-model="searchForm.status" placeholder="全部" clearable>
                <el-option label="正常" value="active" />
                <el-option label="禁用" value="inactive" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="会员等级">
              <el-select v-model="searchForm.level" placeholder="全部" clearable>
                <el-option :value="0" label="普通会员" />
                <el-option :value="1" label="铜牌会员" />
                <el-option :value="2" label="银牌会员" />
                <el-option :value="3" label="金牌会员" />
                <el-option :value="4" label="钻石会员" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排序">
              <el-select v-model="searchForm.sortBy" class="mr-2" style="width:150px">
                <el-option label="ID" value="id" />
                <el-option label="用户名" value="username" />
                <el-option label="积分" value="points" />
                <el-option label="注册时间" value="createdAt" />
              </el-select>
              <el-select v-model="searchForm.sortOrder" style="width:120px">
                <el-option label="升序" value="ASC" />
                <el-option label="降序" value="DESC" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="24" class="text-right">
            <el-button type="primary" :loading="loading" @click="handleSearch">
              <el-icon class="mr-1"><Search /></el-icon>查询
            </el-button>
            <el-button @click="handleReset">重置</el-button>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <el-row :gutter="20" class="mb-6">
      <el-col :span="4">
        <el-card shadow="hover" class="stats-card">
          <div class="stats-value">{{ stats.total }}</div>
          <div class="stats-label">会员总数</div>
        </el-card>
      </el-col>
      <el-col :span="4">
        <el-card shadow="hover" class="stats-card stats-active">
          <div class="stats-value">{{ stats.active }}</div>
          <div class="stats-label">正常会员</div>
        </el-card>
      </el-col>
      <el-col :span="4">
        <el-card shadow="hover" class="stats-card stats-new">
          <div class="stats-value">{{ stats.newThisWeek }}</div>
          <div class="stats-label">本周新增</div>
        </el-card>
      </el-col>
      <el-col :span="4">
        <el-card shadow="hover" class="stats-card stats-month">
          <div class="stats-value">{{ stats.newThisMonth }}</div>
          <div class="stats-label">本月新增</div>
        </el-card>
      </el-col>
      <el-col :span="4">
        <el-card shadow="hover" class="stats-card stats-points-total">
          <div class="stats-value">{{ stats.totalPoints }}</div>
          <div class="stats-label">总积分</div>
        </el-card>
      </el-col>
      <el-col :span="4">
        <el-card shadow="hover" class="stats-card stats-points-avg">
          <div class="stats-value">{{ stats.avgPoints }}</div>
          <div class="stats-label">平均积分</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="mb-6">
      <el-col v-for="(item, key) in stats.levelDistribution" :key="key" :span="Math.floor(24 / Math.max(Object.keys(stats.levelDistribution).length, 1))">
        <el-card shadow="never" class="level-dist-card">
          <div class="level-dist-value">{{ item.count }}</div>
          <div class="level-dist-label">{{ item.name }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card>
      <template #header>
        <div class="flex justify-between items-center">
          <span class="text-lg font-semibold">会员列表</span>
          <div class="flex gap-2">
            <el-button type="success" @click="showCreateDialog">
              <el-icon class="mr-1"><Plus /></el-icon>新增会员
            </el-button>
            <el-button @click="handleExport">
              <el-icon class="mr-1"><Download /></el-icon>导出CSV
            </el-button>
            <el-button type="danger" :disabled="selectedIds.length === 0" @click="handleBatchStatus(false)">
              <el-icon class="mr-1"><CircleClose /></el-icon>批量禁用
            </el-button>
            <el-button type="success" :disabled="selectedIds.length === 0" @click="handleBatchStatus(true)">
              <el-icon class="mr-1"><CircleCheck /></el-icon>批量启用
            </el-button>
            <el-button type="warning" :disabled="selectedIds.length === 0" @click="showBatchLevelDialog">
              <el-icon class="mr-1"><Sort /></el-icon>批量设等级
            </el-button>
            <el-button type="primary" @click="refreshList">
              <el-icon class="mr-1"><Refresh /></el-icon>刷新
            </el-button>
          </div>
        </div>
      </template>

      <el-table v-loading="loading" :data="userList" stripe @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="50" />
        <el-table-column prop="id" label="ID" width="70" sortable />
        <el-table-column prop="Username" label="用户名" width="110" />
        <el-table-column prop="Phone" label="手机号" width="120" />
        <el-table-column label="会员等级" width="110">
          <template #default="scope">
            <el-tag :type="getLevelType(scope.row.level||0)" size="small">{{ getLevelText(scope.row.level||0) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="points" label="积分" width="90" sortable>
          <template #default="scope">
            <span class="points-value">{{ scope.row.points || 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="fullAddress" label="地址" min-width="160" show-overflow-tooltip />
        <el-table-column prop="Isactive" label="状态" width="80">
          <template #default="scope">
            <el-tag :type="scope.row.Isactive ? 'success' : 'danger'" size="small">{{ scope.row.Isactive ? '正常' : '禁用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="scope">
            <el-button size="small" type="primary" @click="showUserDetail(scope.row)">详情</el-button>
            <el-button size="small" type="warning" @click="showPointsDialog(scope.row)">积分</el-button>
            <el-button size="small" type="success" @click="editUser(scope.row)">编辑</el-button>
            <el-button size="small" @click="showUserOrders(scope.row)">订单</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="mt-4 flex justify-end">
        <el-pagination v-model:current-page="pagination.currentPage" v-model:page-size="pagination.pageSize" :page-sizes="[10,20,50,100]" layout="total,sizes,prev,pager,next,jumper" :total="pagination.total" @size-change="handleSizeChange" @current-change="handleCurrentChange" />
      </div>
    </el-card>

    <!-- 新增会员 -->
    <el-dialog v-model="createDialogVisible" title="新增会员" width="500px" destroy-on-close>
      <el-form ref="createFormRef" :model="createForm" label-width="100px" :rules="createRules">
        <el-form-item label="用户名" prop="username"><el-input v-model="createForm.username" /></el-form-item>
        <el-form-item label="密码" prop="password"><el-input v-model="createForm.password" type="password" show-password /></el-form-item>
        <el-form-item label="手机号"><el-input v-model="createForm.phone" /></el-form-item>
        <el-form-item label="会员等级">
          <el-select v-model="createForm.level">
            <el-option v-for="lv in memberLevelOptions" :key="lv.value" :label="lv.label" :value="lv.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="初始积分"><el-input-number v-model="createForm.points" :min="0" :max="999999" /></el-form-item>
        <el-form-item label="状态"><el-switch v-model="createForm.isactive" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible=false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="handleCreateMember">确认新增</el-button>
      </template>
    </el-dialog>

    <!-- 批量设等级 -->
    <el-dialog v-model="batchLevelDialogVisible" title="批量设置等级" width="400px" destroy-on-close>
      <div class="mb-4 text-sm text-gray-500">已选择 {{ selectedIds.length }} 个会员</div>
      <el-select v-model="batchLevelValue" style="width:100%">
        <el-option v-for="lv in memberLevelOptions" :key="lv.value" :label="lv.label" :value="lv.value" />
      </el-select>
      <template #footer>
        <el-button @click="batchLevelDialogVisible=false">取消</el-button>
        <el-button type="primary" @click="handleBatchLevel">确认设置</el-button>
      </template>
    </el-dialog>

    <!-- 积分管理 -->
    <el-dialog v-model="pointsDialogVisible" title="积分管理" width="550px" destroy-on-close>
      <div v-if="pointsTargetUser" class="p-2">
        <div class="flex items-center gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <div><div class="text-lg font-semibold">{{ pointsTargetUser.Username }}</div><div class="text-sm text-gray-500">ID: {{ pointsTargetUser.id }}</div></div>
          <div class="ml-auto text-right"><div class="text-2xl font-bold text-warning">{{ pointsTargetUser.points||0 }}</div><div class="text-sm text-gray-500">当前积分</div></div>
        </div>
        <el-form :model="pointsForm" label-width="100px">
          <el-form-item label="变动类型">
            <el-radio-group v-model="pointsForm.type">
              <el-radio value="add">增加积分</el-radio>
              <el-radio value="deduct">扣减积分</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="变动数量"><el-input-number v-model="pointsForm.amount" :min="1" :max="999999" /></el-form-item>
          <el-form-item label="变动原因"><el-input v-model="pointsForm.reason" placeholder="如：管理员调整、活动奖励等" /></el-form-item>
        </el-form>
        <el-button type="primary" :loading="pointsSaving" class="w-full" @click="handleChangePoints">
          确认{{ pointsForm.type==='add'?'增加':'扣减' }}
        </el-button>
        <el-divider>积分流水</el-divider>
        <el-table v-loading="pointsLogLoading" :data="pointsLogData" stripe max-height="300">
          <el-table-column prop="amount" label="变动" width="80">
            <template #default="scope">
              <span :class="scope.row.amount>0?'text-success':'text-danger'">{{ scope.row.amount>0?'+':'' }}{{ scope.row.amount }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="type" label="类型" width="80">
            <template #default="scope">
              <el-tag :type="scope.row.type==='income'?'success':'danger'" size="small">{{ scope.row.type==='income'?'收入':'支出' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="balanceAfter" label="余额" width="80" />
          <el-table-column prop="reason" label="原因" min-width="120" show-overflow-tooltip />
          <el-table-column prop="created_at" label="时间" width="160" />
        </el-table>
      </div>
    </el-dialog>

    <!-- 详情抽屉 -->
    <el-drawer v-model="detailDrawerVisible" title="会员详情" :size="650" destroy-on-close>
      <div v-if="currentUser" class="p-6">
        <el-tabs v-model="detailTab">
          <el-tab-pane label="基本信息" name="info">
            <el-descriptions :column="1" border>
              <el-descriptions-item label="用户ID">{{ currentUser.id }}</el-descriptions-item>
              <el-descriptions-item label="用户名">{{ currentUser.Username }}</el-descriptions-item>
              <el-descriptions-item label="手机号">{{ currentUser.Phone }}</el-descriptions-item>
              <el-descriptions-item label="邮箱">{{ currentUser.email||'-' }}</el-descriptions-item>
              <el-descriptions-item label="会员等级">
                <el-tag :type="getLevelType(currentUser.level||0)">{{ getLevelText(currentUser.level||0) }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="当前积分"><span class="text-warning font-bold text-lg">{{ currentUser.points||0 }}</span></el-descriptions-item>
              <el-descriptions-item label="状态">
                <el-tag :type="currentUser.Isactive?'success':'danger'">{{ currentUser.Isactive?'正常':'禁用' }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="注册时间">{{ formatDate(currentUser.createdAt) }}</el-descriptions-item>
              <el-descriptions-item label="最后登录">{{ formatDate(currentUser.lastLoginAt) }}</el-descriptions-item>
              <el-descriptions-item label="地址">{{ currentUser.fullAddress||'暂无地址' }}</el-descriptions-item>
            </el-descriptions>
          </el-tab-pane>
          <el-tab-pane label="订单统计" name="orders">
            <div v-if="currentUser.orderStats" class="grid grid-cols-3 gap-4">
              <el-statistic title="订单总数" :value="currentUser.orderStats.totalOrders" />
              <el-statistic title="总消费" :value="currentUser.orderStats.totalAmount" :precision="2"><template #prefix>¥</template></el-statistic>
              <el-statistic title="待付款" :value="currentUser.orderStats.statusCount.pending_payment||0" />
              <el-statistic title="待发货" :value="currentUser.orderStats.statusCount.pending_shipment||0" />
              <el-statistic title="已发货" :value="currentUser.orderStats.statusCount.shipped||0" />
              <el-statistic title="已完成" :value="currentUser.orderStats.statusCount.completed||0" />
            </div>
            <div v-else class="text-gray-400 text-center py-4">暂无订单数据</div>
          </el-tab-pane>
          <el-tab-pane label="操作日志" name="logs">
            <el-table v-loading="memberLogLoading" :data="memberLogData" stripe>
              <el-table-column prop="action" label="操作" width="120">
                <template #default="scope">
                  <el-tag :type="getLogActionType(scope.row.action)" size="small">{{ getLogActionText(scope.row.action) }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="oldValue" label="变更前" width="100" />
              <el-table-column prop="newValue" label="变更后" width="100" />
              <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
              <el-table-column prop="created_at" label="时间" width="160" />
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </div>
    </el-drawer>

    <!-- 订单抽屉 -->
    <el-drawer v-model="ordersDrawerVisible" title="用户订单" :size="800" destroy-on-close>
      <div v-if="selectedUser" class="p-6">
        <h3 class="text-lg font-semibold mb-4">用户：{{ selectedUser.Username }} 的订单列表</h3>
        <el-table v-loading="loadingOrders" :data="userOrders" stripe empty-text="暂无订单">
          <el-table-column prop="orderNo" label="订单号" width="180" />
          <el-table-column prop="totalAmount" label="金额" width="100">
            <template #default="scope">¥{{ scope.row.totalAmount.toFixed(2) }}</template>
          </el-table-column>
          <el-table-column prop="statusText" label="状态" width="100">
            <template #default="scope">
              <el-tag :type="getStatusTagType(scope.row.status)" size="small">{{ scope.row.statusText }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120">
            <template #default="scope">
              <el-button size="small" type="primary" @click="showOrderItems(scope.row)">查看商品</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-drawer>

    <!-- 订单商品 -->
    <el-dialog v-model="orderItemsDialogVisible" :title="'订单 '+currentOrder?.orderNo+' 的商品'" width="600px">
      <div v-if="currentOrder" class="p-4">
        <el-table :data="currentOrder.items" stripe empty-text="暂无商品">
          <el-table-column label="图片" width="80">
            <template #default="scope">
              <el-avatar v-if="scope.row.image" :src="scope.row.image" :size="60" />
              <span v-else>无图片</span>
            </template>
          </el-table-column>
          <el-table-column prop="name" label="商品名称" min-width="200" />
          <el-table-column prop="price" label="单价" width="100">
            <template #default="scope">¥{{ scope.row.price.toFixed(2) }}</template>
          </el-table-column>
          <el-table-column prop="quantity" label="数量" width="80" />
          <el-table-column label="小计" width="120">
            <template #default="scope">¥{{ (scope.row.price*scope.row.quantity).toFixed(2) }}</template>
          </el-table-column>
        </el-table>
      </div>
    </el-dialog>

    <!-- 编辑抽屉 -->
    <el-drawer v-model="editDrawerVisible" title="编辑会员信息" :size="600" destroy-on-close>
      <div v-if="editingMember" class="p-6">
        <el-form :model="editForm" label-width="120px">
          <el-form-item label="用户名"><el-input v-model="editForm.username" /></el-form-item>
          <el-form-item label="手机号"><el-input v-model="editForm.phone" /></el-form-item>
          <el-form-item label="邮箱"><el-input v-model="editForm.email" /></el-form-item>
          <el-form-item label="密码"><el-input v-model="editForm.password" type="password" placeholder="留空不修改" show-password /></el-form-item>
          <el-form-item label="会员等级">
            <el-select v-model="editForm.level">
              <el-option v-for="lv in memberLevelOptions" :key="lv.value" :label="lv.label" :value="lv.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态"><el-switch v-model="editForm.isactive" /></el-form-item>
        </el-form>
        <div class="text-right mt-4">
          <el-button @click="editDrawerVisible=false">取消</el-button>
          <el-button type="primary" :loading="saving" @click="saveUser">保存</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Download, CircleClose, CircleCheck, Sort } from '@element-plus/icons-vue'
import userAPI from '@/api/user'
import { getMemberStats, createMember, changeMemberPoints, getMemberPointsLog, getMemberLogs, batchUpdateMemberStatus, batchUpdateMemberLevel, exportMembers, getMemberLevelList } from '@/api/member'

const stats = reactive({ total: 0, active: 0, newThisWeek: 0, newThisMonth: 0, totalPoints: 0, avgPoints: 0, levelDistribution: {} })
const searchForm = reactive({ keyword: '', status: '', level: '', sortBy: 'id', sortOrder: 'DESC' })
const pagination = reactive({ currentPage: 1, pageSize: 10, total: 0 })
const userList = ref([])
const loading = ref(false)
const loadingOrders = ref(false)

const selectedIds = ref([])
const handleSelectionChange = (sel) => { selectedIds.value = sel.map(s => s.id) }

const detailDrawerVisible = ref(false)
const currentUser = ref(null)
const detailTab = ref('info')

const ordersDrawerVisible = ref(false)
const userOrders = ref([])
const selectedUser = ref(null)

const orderItemsDialogVisible = ref(false)
const currentOrder = ref(null)

const editDrawerVisible = ref(false)
const editingMember = ref(null)
const editForm = reactive({})
const saving = ref(false)

const createDialogVisible = ref(false)
const createFormRef = ref(null)
const createForm = reactive({ username: '', password: '', phone: '', level: 0, points: 0, isactive: true })
const createRules = { username: [{ required: true, message: '请输入用户名', trigger: 'blur' }], password: [{ required: true, message: '请输入密码', trigger: 'blur' }, { min: 6, message: '密码至少6位', trigger: 'blur' }] }
const creating = ref(false)

const batchLevelDialogVisible = ref(false)
const batchLevelValue = ref(0)

const pointsDialogVisible = ref(false)
const pointsTargetUser = ref(null)
const pointsForm = reactive({ type: 'add', amount: 100, reason: '' })
const pointsSaving = ref(false)
const pointsLogLoading = ref(false)
const pointsLogData = ref([])

const memberLogLoading = ref(false)
const memberLogData = ref([])

const memberLevelOptions = ref([{ value: 0, label: '普通会员' }, { value: 1, label: '铜牌会员' }, { value: 2, label: '银牌会员' }, { value: 3, label: '金牌会员' }, { value: 4, label: '钻石会员' }])

onMounted(() => { fetchUserList(); fetchStats(); fetchMemberLevels() })

const fetchStats = async () => {
  try {
    const res = await getMemberStats()
    if (res.data) Object.assign(stats, {
      total: res.data.total || 0, active: res.data.active || 0,
      newThisWeek: res.data.newThisWeek || 0, newThisMonth: res.data.newThisMonth || 0,
      totalPoints: res.data.totalPoints || 0, avgPoints: res.data.avgPoints || 0,
      levelDistribution: res.data.levelDistribution || {}
    })
  } catch (e) { console.error('fetchStats fail:', e) }
}

const fetchMemberLevels = async () => {
  try {
    const res = await getMemberLevelList()
    if (res.code === 200 && res.data && res.data.length > 0) memberLevelOptions.value = res.data.map(lv => ({ value: lv.level, label: lv.name }))
  } catch (e) { /* use fallback */ }
}

const fetchUserList = async () => {
  loading.value = true
  try {
    const res = await userAPI.getAdminUsers({ page: pagination.currentPage, pageSize: pagination.pageSize, ...searchForm })
    if (res.code === 200) { userList.value = res.data.list || res.data.rows || []; pagination.total = res.data.total || res.data.count || 0 }
    else ElMessage.error(res.message || '获取会员列表失败')
  } catch (e) { ElMessage.error(e.message || '获取会员列表失败') }
  finally { loading.value = false }
}

const getLevelText = (level) => { const f = memberLevelOptions.value.find(l => l.value === level); return f ? f.label : '普通会员' }
const getLevelType = (level) => ({ 0: 'info', 1: 'primary', 2: 'warning', 3: 'danger', 4: 'danger' })[level] || 'info'

const handleSearch = () => { pagination.currentPage = 1; fetchUserList() }
const handleReset = () => { Object.assign(searchForm, { keyword: '', status: '', level: '', sortBy: 'id', sortOrder: 'DESC' }); pagination.currentPage = 1; fetchUserList() }
const refreshList = () => fetchUserList()
const handleSizeChange = (s) => { pagination.pageSize = s; pagination.currentPage = 1; fetchUserList() }
const handleCurrentChange = (p) => { pagination.currentPage = p; fetchUserList() }

const formatDate = (d) => d ? new Date(d).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-'

const showUserDetail = async (user) => {
  detailTab.value = 'info'
  try {
    const res = await userAPI.getAdminUserDetail(user.id)
    if (res.code === 200) { currentUser.value = res.data; detailDrawerVisible.value = true; fetchMemberLog(user.id) }
    else ElMessage.error(res.message || '获取详情失败')
  } catch (e) { ElMessage.error(e.message || '获取详情失败') }
}

const fetchMemberLog = async (uid) => {
  memberLogLoading.value = true
  try { const res = await getMemberLogs(uid); memberLogData.value = res.code === 200 ? (res.data.rows || []) : [] }
  catch (e) { memberLogData.value = [] }
  finally { memberLogLoading.value = false }
}

const getLogActionText = (a) => ({ level_change: '等级变更', status_change: '状态变更', points_change: '积分变动', profile_update: '资料更新' })[a] || a
const getLogActionType = (a) => ({ level_change: 'warning', status_change: '', points_change: 'success', profile_update: 'info' })[a] || 'info'

const showUserOrders = async (user) => {
  selectedUser.value = user; loadingOrders.value = true; ordersDrawerVisible.value = true
  try { const res = await userAPI.getUserOrders(user.id); userOrders.value = res.code === 200 ? (res.data || []) : [] }
  catch (e) { userOrders.value = [] }
  finally { loadingOrders.value = false }
}

const getStatusTagType = (s) => ({ pending_payment: 'warning', pending_shipment: 'primary', shipped: 'info', delivered: 'success', completed: 'success', cancelled: 'danger' })[s] || 'info'

const showOrderItems = (o) => { currentOrder.value = o; orderItemsDialogVisible.value = true }

const editUser = (u) => {
  editingMember.value = u
  Object.assign(editForm, { id: u.id, username: u.Username || '', phone: u.Phone || '', email: u.email || '', password: '', level: u.level !== undefined ? u.level : 0, isactive: u.Isactive !== undefined ? u.Isactive : true })
  editDrawerVisible.value = true
}

const saveUser = async () => {
  if (!editForm.username) { ElMessage.error('用户名不能为空'); return }
  saving.value = true
  try {
    const data = { username: editForm.username, phone: editForm.phone, email: editForm.email, level: parseInt(editForm.level)||0, isactive: editForm.isactive }
    if (editForm.password) data.password = editForm.password
    const res = await userAPI.updateMember(editForm.id, data)
    if (res.code === 200) { editDrawerVisible.value = false; fetchUserList(); ElMessage.success('保存成功') }
  } catch (e) { console.error('save fail:', e) }
  finally { saving.value = false }
}

const showCreateDialog = () => { Object.assign(createForm, { username: '', password: '', phone: '', level: 0, points: 0, isactive: true }); createDialogVisible.value = true }

const handleCreateMember = async () => {
  if (!createFormRef.value) return
  const valid = await createFormRef.value.validate().catch(() => false)
  if (!valid) return
  creating.value = true
  try {
    const res = await createMember({ ...createForm })
    if (res.code === 200) { createDialogVisible.value = false; fetchUserList(); ElMessage.success('新增会员成功') }
    else ElMessage.error(res.message || '新增失败')
  } catch (e) { ElMessage.error(e.message || '新增失败') }
  finally { creating.value = false }
}

const handleExport = async () => {
  try {
    const res = await exportMembers({ keyword: searchForm.keyword, status: searchForm.status, level: searchForm.level })
    const blob = new Blob([res], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = `members_${new Date().toISOString().slice(0,10)}.csv`
    a.click(); URL.revokeObjectURL(url); ElMessage.success('导出成功')
  } catch (e) { ElMessage.error('导出失败: ' + (e.message || '未知错误')) }
}

const handleBatchStatus = async (isactive) => {
  const action = isactive ? '启用' : '禁用'
  try {
    await ElMessageBox.confirm(`确定${action}选中的 ${selectedIds.value.length} 个会员吗？`, '提示')
    const res = await batchUpdateMemberStatus({ userIds: selectedIds.value, isactive })
    if (res.code === 200) { ElMessage.success(`${action}成功，共 ${res.data.affected} 条`); selectedIds.value = []; fetchUserList() }
    else ElMessage.error(res.message)
  } catch (e) { if (e !== 'cancel') ElMessage.error(e.message || '操作失败') }
}

const showBatchLevelDialog = () => { batchLevelDialogVisible.value = true }

const handleBatchLevel = async () => {
  try {
    const res = await batchUpdateMemberLevel({ userIds: selectedIds.value, level: batchLevelValue.value })
    if (res.code === 200) { batchLevelDialogVisible.value = false; selectedIds.value = []; ElMessage.success(`批量设置等级成功，共 ${res.data.affected} 条`); fetchUserList() }
    else ElMessage.error(res.message)
  } catch (e) { ElMessage.error(e.message || '批量操作失败') }
}

const showPointsDialog = (user) => {
  pointsTargetUser.value = user; pointsForm.type = 'add'; pointsForm.amount = 100; pointsForm.reason = ''
  pointsDialogVisible.value = true; fetchPointsLog(user.id)
}

const fetchPointsLog = async (uid) => {
  pointsLogLoading.value = true
  try { const res = await getMemberPointsLog(uid, { page: 1, pageSize: 20 }); pointsLogData.value = res.code === 200 ? (res.data.rows || []) : [] }
  catch (e) { pointsLogData.value = [] }
  finally { pointsLogLoading.value = false }
}

const handleChangePoints = async () => {
  if (!pointsTargetUser.value) return
  const amount = pointsForm.type === 'deduct' ? -pointsForm.amount : pointsForm.amount
  pointsSaving.value = true
  try {
    const res = await changeMemberPoints(pointsTargetUser.value.id, amount, pointsForm.reason || '管理员手动调整')
    if (res.code === 200) { ElMessage.success('积分变动成功'); pointsTargetUser.value.points = res.data.newPoints; fetchPointsLog(pointsTargetUser.value.id); fetchStats(); fetchUserList() }
    else ElMessage.error(res.message || '积分变动失败')
  } catch (e) { ElMessage.error(e.message || '积分变动失败') }
  finally { pointsSaving.value = false }
}
</script>

<style scoped>
.stats-card { text-align: center; cursor: default; transition: transform .2s; }
.stats-card:hover { transform: translateY(-4px); }
.stats-value { font-size: 32px; font-weight: 700; color: #303133; }
.stats-label { font-size: 14px; color: #909399; margin-top: 4px; }
.stats-active .stats-value { color: #67C23A; }
.stats-new .stats-value { color: #409EFF; }
.stats-month .stats-value { color: #E6A23C; }
.stats-points-total .stats-value { color: #F56C6C; }
.stats-points-avg .stats-value { color: #909399; }
.level-dist-card { text-align: center; border: 1px solid #ebeef5; }
.level-dist-value { font-size: 24px; font-weight: 600; color: #409EFF; }
.level-dist-label { font-size: 13px; color: #909399; margin-top: 4px; }
.points-value { font-weight: 600; color: #E6A23C; }
.text-success { color: #67C23A; font-weight: 600; }
.text-danger { color: #F56C6C; font-weight: 600; }
</style>
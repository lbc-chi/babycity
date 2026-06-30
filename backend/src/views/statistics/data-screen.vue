<template>
  <div class="data-screen">
    <canvas ref="bgCanvas" class="bg-canvas"></canvas>

    <header class="screen-header">
      <div class="header-left">
        <div class="logo-pulse"></div>
        <h1 class="screen-title">BabyCity 数据运营中心</h1>
      </div>
      <div class="header-center">
        <div class="time-display">
          <span class="time-digital">{{ currentTime }}</span>
          <span class="time-date">{{ currentDate }}</span>
        </div>
      </div>
      <div class="header-right">
        <div class="status-badge" :class="{ online }">
          <span class="status-dot"></span>
          数据状态: {{ online ? '实时在线' : '连接异常' }}
        </div>
        <div class="refresh-info">
          自动刷新 {{ countdown }}s
        </div>
      </div>
    </header>

    <div class="screen-body">
      <!-- 左列 -->
      <div class="col-left">
        <div class="panel kpi-panel">
          <div class="kpi-card primary">
            <div class="kpi-icon">¥</div>
            <div class="kpi-body">
              <div class="kpi-value">{{ formatCurrency(kpi.totalSales) }}</div>
              <div class="kpi-label">总销售额</div>
              <div class="kpi-change" :class="kpi.salesGrowth >= 0 ? 'up' : 'down'">
                {{ kpi.salesGrowth >= 0 ? '↑' : '↓' }} {{ Math.abs(kpi.salesGrowth).toFixed(1) }}%
              </div>
            </div>
          </div>
          <div class="kpi-card accent">
            <div class="kpi-icon">📋</div>
            <div class="kpi-body">
              <div class="kpi-value">{{ formatNumber(kpi.totalOrders) }}</div>
              <div class="kpi-label">总订单数</div>
              <div class="kpi-change" :class="kpi.orderGrowth >= 0 ? 'up' : 'down'">
                {{ kpi.orderGrowth >= 0 ? '↑' : '↓' }} {{ Math.abs(kpi.orderGrowth).toFixed(1) }}%
              </div>
            </div>
          </div>
          <div class="kpi-card success">
            <div class="kpi-icon">👥</div>
            <div class="kpi-body">
              <div class="kpi-value">{{ formatNumber(kpi.totalUsers) }}</div>
              <div class="kpi-label">总用户数</div>
              <div class="kpi-change" :class="kpi.userGrowth >= 0 ? 'up' : 'down'">
                {{ kpi.userGrowth >= 0 ? '↑' : '↓' }} {{ Math.abs(kpi.userGrowth).toFixed(1) }}%
              </div>
            </div>
          </div>
        </div>

        <div class="panel chart-panel">
          <div class="panel-header">
            <span class="panel-title">订单状态分布</span>
          </div>
          <div class="panel-body">
            <div ref="orderStatusChartRef" class="chart"></div>
          </div>
          <div class="status-legend">
            <span class="legend-item pending"><i></i>待处理 {{ orderStatus.totalPending }}</span>
            <span class="legend-item done"><i></i>已完成 {{ orderStatus.totalCompleted }}</span>
            <span class="legend-item after"><i></i>售后 {{ orderStatus.totalAfterSale }}</span>
          </div>
        </div>

        <div class="panel chart-panel flex-2">
          <div class="panel-header">
            <span class="panel-title">最新订单</span>
          </div>
          <div class="order-feed">
            <div
              v-for="(order, i) in recentOrders"
              :key="i"
              class="order-row"
              :style="{ animationDelay: i * 0.08 + 's' }"
            >
              <span class="order-no">{{ order.orderNo?.slice(-8) }}</span>
              <span class="order-user">{{ order.userName || '用户' }}</span>
              <span class="order-amount">¥{{ formatNumber(order.totalAmount) }}</span>
              <span class="order-tag" :class="order.status">{{ statusLabel(order.status) }}</span>
            </div>
            <div v-if="recentOrders.length === 0" class="empty-feed">暂无订单数据</div>
          </div>
        </div>
      </div>

      <!-- 中间列 -->
      <div class="col-center">
        <div class="panel chart-panel flex-3">
          <div class="panel-header">
            <span class="panel-title">销售趋势分析</span>
            <div class="trend-controls">
              <div class="period-btns">
                <button v-for="p in trendPeriods" :key="p.value" class="period-btn" :class="{ active: trendPeriod === p.value }" @click="switchTrendPeriod(p.value)">
                  {{ p.label }}
                </button>
              </div>
              <div class="compare-btns">
                <button class="compare-btn" :class="{ active: compareMode === 'yoy' }" @click="compareMode = 'yoy'">同比</button>
                <button class="compare-btn" :class="{ active: compareMode === 'mom' }" @click="compareMode = 'mom'">环比</button>
                <button class="compare-btn" :class="{ active: !compareMode }" @click="compareMode = null">无</button>
              </div>
            </div>
          </div>
          <div class="panel-body">
            <div ref="salesTrendChartRef" class="chart"></div>
          </div>
        </div>

        <div class="panel chart-panel flex-2">
          <div class="panel-header">
            <span class="panel-title">商品销量排行 TOP 15</span>
            <div class="rank-controls">
              <div class="rank-period-btns">
                <button v-for="p in rankPeriods" :key="p.value" class="rank-period-btn" :class="{ active: rankPeriod === p.value }" @click="switchRankPeriod(p.value)">
                  {{ p.label }}
                </button>
              </div>
              <div class="sort-btns">
                <button class="sort-btn" :class="{ active: rankSortBy === 'sales' }" @click="switchRankSort('sales')">按销量</button>
                <button class="sort-btn" :class="{ active: rankSortBy === 'amount' }" @click="switchRankSort('amount')">按金额</button>
              </div>
            </div>
          </div>
          <div class="panel-body">
            <div ref="rankingChartRef" class="chart"></div>
          </div>
        </div>
      </div>

      <!-- 右列 -->
      <div class="col-right">
        <div class="panel metric-panel">
          <div class="metric-card">
            <div class="metric-value accent-text">{{ dailyNewOrders }}</div>
            <div class="metric-label">今日新增订单</div>
            <div class="metric-ring">
              <div class="ring-fill" :style="{ width: dailyNewOrderRate + '%' }"></div>
            </div>
          </div>
          <div class="metric-card">
            <div class="metric-value primary-text">{{ formatCurrency(dailySales) }}</div>
            <div class="metric-label">今日销售额</div>
            <div class="metric-ring">
              <div class="ring-fill primary" :style="{ width: dailySalesRate + '%' }"></div>
            </div>
          </div>
          <div class="metric-card">
            <div class="metric-value success-text">{{ dailyNewUsers }}</div>
            <div class="metric-label">今日新用户</div>
            <div class="metric-ring">
              <div class="ring-fill success" :style="{ width: dailyNewUserRate + '%' }"></div>
            </div>
          </div>
        </div>

        <div class="panel chart-panel flex-2">
          <div class="panel-header">
            <span class="panel-title">订单类型占比</span>
          </div>
          <div class="panel-body">
            <div ref="pieChartRef" class="chart"></div>
          </div>
        </div>

        <div class="panel alert-panel">
          <div class="panel-header">
            <span class="panel-title">系统运行指标</span>
          </div>
          <div class="system-metrics">
            <div class="sys-row">
              <span>平台订单完成率</span>
              <span class="sys-val">{{ completeRate }}%</span>
              <div class="sys-bar"><div class="sys-bar-fill" :style="{ width: completeRate + '%' }"></div></div>
            </div>
            <div class="sys-row">
              <span>退款率</span>
              <span class="sys-val warn">{{ refundRate }}%</span>
              <div class="sys-bar"><div class="sys-bar-fill warn" :style="{ width: refundRate + '%' }"></div></div>
            </div>
            <div class="sys-row">
              <span>用户转化率</span>
              <span class="sys-val">{{ kpi.conversionRate.toFixed(1) }}%</span>
              <div class="sys-bar"><div class="sys-bar-fill success" :style="{ width: kpi.conversionRate + '%' }"></div></div>
            </div>
            <div class="sys-row">
              <span>数据更新延迟</span>
              <span class="sys-val">{{ latency }}ms</span>
              <div class="sys-bar"><div class="sys-bar-fill primary" :style="{ width: Math.min(100, latency / 20) + '%' }"></div></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="loading" class="loading-overlay">
      <div class="loader-ring"></div>
      <span>加载数据中...</span>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import StatisticsAPI from '@/api/statistics'

const loading = ref(true)
const online = ref(true)
const countdown = ref(30)
const currentTime = ref('')
const currentDate = ref('')
const latency = ref(0)

const kpi = reactive({
  totalSales: 0, totalOrders: 0, totalUsers: 0,
  conversionRate: 0, salesGrowth: 0, orderGrowth: 0, userGrowth: 0
})
const orderStatus = reactive({
  pending_payment: 0, pending_shipment: 0, shipped: 0, delivered: 0,
  completed: 0, cancelled: 0, refunding: 0, refunded: 0,
  totalPending: 0, totalCompleted: 0, totalAfterSale: 0
})
const recentOrders = ref([])
const dailyNewOrders = ref(0)
const dailySales = ref(0)
const dailyNewUsers = ref(0)
const dailyNewOrderRate = ref(0)
const dailySalesRate = ref(0)
const dailyNewUserRate = ref(0)
const completeRate = ref(0)
const refundRate = ref(0)

// 趋势分析相关
const trendPeriod = ref('month')
const compareMode = ref(null)
const trendPeriods = [
  { label: '日', value: 'day' },
  { label: '周', value: 'week' },
  { label: '月', value: 'month' },
  { label: '季', value: 'quarter' },
  { label: '年', value: 'year' }
]

// 排行榜相关
const rankPeriod = ref('month')
const rankSortBy = ref('sales')
const rankPeriods = [
  { label: '今日', value: 'today' },
  { label: '本周', value: 'week' },
  { label: '本月', value: 'month' }
]

// ECharts DOM refs - 使用ref直接获取DOM元素
const bgCanvas = ref(null)
const orderStatusChartRef = ref(null)
const salesTrendChartRef = ref(null)
const rankingChartRef = ref(null)
const pieChartRef = ref(null)

// ECharts实例
let salesTrendChartInstance = null
let orderStatusChartInstance = null
let rankingChartInstance = null
let pieChartInstance = null

let refreshTimer = null
let countdownTimer = null
let clockTimer = null
let bgAnimFrame = null

const formatCurrency = (v) => {
  if (!v || isNaN(v)) return '0.00'
  if (Number(v) >= 10000) return (Number(v) / 10000).toFixed(2) + '万'
  return Number(v).toFixed(2)
}
const formatNumber = (v) => {
  if (!v || isNaN(v)) return '0'
  if (Number(v) >= 10000) return (Number(v) / 10000).toFixed(1) + '万'
  return Number(v).toFixed(0)
}
const statusLabel = (s) => {
  const map = {
    pending_payment: '待付款', payment_confirmed: '已付款', pending_shipment: '待发货',
    shipped: '已发货', delivered: '已收货', completed: '已完成',
    cancelled: '已取消', refunding: '退款中', refunded: '已退款'
  }
  return map[s] || s
}

// 初始化ECharts图表（使用Vue ref直接获取DOM）
const initChart = (refVar, name = 'chart') => {
  if (!refVar?.value) {
    console.warn(`[ECharts] ${name}: ref.value is null/undefined`)
    return null
  }
  const rect = refVar.value.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) {
    console.warn(`[ECharts] ${name}: container has zero size`, rect.width, 'x', rect.height)
  }
  try {
    const chart = echarts.init(refVar.value)
    console.log(`[ECharts] ${name}: initialized successfully, size:`, rect.width, 'x', rect.height)
    return chart
  } catch (e) {
    console.error(`[ECharts] ${name} init error:`, e)
    return null
  }
}

const updateClock = () => {
  const now = new Date()
  const h = String(now.getHours()).padStart(2, '0')
  const m = String(now.getMinutes()).padStart(2, '0')
  const s = String(now.getSeconds()).padStart(2, '0')
  currentTime.value = `${h}:${m}:${s}`
  currentDate.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} 星期${['日','一','二','三','四','五','六'][now.getDay()]}`
}

// 切换趋势时间维度
const switchTrendPeriod = async (period) => {
  trendPeriod.value = period
  await fetchTrendDetail(period)
}

// 切换排行榜时间维度
const switchRankPeriod = async (period) => {
  rankPeriod.value = period
  await fetchProductRanking(period, rankSortBy.value)
}

// 切换排行榜排序方式
const switchRankSort = async (sortBy) => {
  rankSortBy.value = sortBy
  await fetchProductRanking(rankPeriod.value, sortBy)
}

// 获取基础数据
const fetchData = async () => {
  const t0 = performance.now()
  try {
    const res = await StatisticsAPI.getRealtimeData()
    const t1 = performance.now()
    latency.value = Math.round(t1 - t0)

    if (res.code === 200) {
      online.value = true
      const d = res.data

      Object.assign(kpi, d.kpi)
      Object.assign(orderStatus, d.orderStatus)

      renderOrderStatusChart()
      renderPieChart()

      // 计算右侧指标
      dailyNewOrders.value = Math.floor(d.kpi.totalOrders / 30) || 0
      dailySales.value = (d.kpi.totalSales / 30) || 0
      dailyNewUsers.value = Math.floor(d.kpi.totalUsers / 30) || 0
      dailyNewOrderRate.value = Math.min(100, dailyNewOrders.value / 5)
      dailySalesRate.value = Math.min(100, dailySales.value / 500)
      dailyNewUserRate.value = Math.min(100, dailyNewUsers.value / 20)

      const total = d.orderStatus.pending_payment + d.orderStatus.payment_confirmed +
        d.orderStatus.pending_shipment + d.orderStatus.shipped +
        d.orderStatus.delivered + d.orderStatus.completed +
        d.orderStatus.cancelled + d.orderStatus.refunding + d.orderStatus.refunded
      completeRate.value = total > 0 ? Math.round((d.orderStatus.completed + d.orderStatus.delivered) / total * 100) : 0
      refundRate.value = total > 0 ? Math.round((d.orderStatus.refunding + d.orderStatus.refunded) / total * 100) : 0
    } else {
      online.value = false
    }
  } catch {
    online.value = false
  } finally {
    loading.value = false
  }
}

// 获取趋势详情
const fetchTrendDetail = async (period) => {
  console.log('[fetchTrendDetail] fetching, period:', period)
  try {
    const res = await StatisticsAPI.getTrendDetail(period)
    console.log('[fetchTrendDetail] response:', res.code, 'data keys:', res.data ? Object.keys(res.data) : null)
    if (res.code === 200 && res.data) {
      const trendArray = res.data.trend || res.data.list || []
      console.log('[fetchTrendDetail] trendArray:', trendArray.length, 'items')
      renderSalesTrend(trendArray)
    } else {
      console.warn('[fetchTrendDetail] unexpected response code or data', res.code)
    }
  } catch (e) {
    console.error('fetchTrendDetail error:', e)
  }
}

// 获取最新订单
const fetchRecentOrders = async (limit = 20) => {
  try {
    const res = await StatisticsAPI.getRecentOrders(limit)
    if (res.code === 200 && res.data) {
      recentOrders.value = Array.isArray(res.data) ? res.data : (res.data.list || [])
    }
  } catch (e) {
    console.error('fetchRecentOrders error:', e)
  }
}

// 获取商品排行
const fetchProductRanking = async (period, sortBy) => {
  console.log('[fetchProductRanking] fetching, period:', period, 'sortBy:', sortBy)
  try {
    const res = await StatisticsAPI.getProductRanking(period, sortBy)
    console.log('[fetchProductRanking] response:', res.code, 'data:', Array.isArray(res.data) ? res.data.length : typeof res.data)
    if (res.code === 200 && res.data) {
      const data = Array.isArray(res.data) ? res.data : (res.data.list || [])
      console.log('[fetchProductRanking] data array:', data.length, 'items')
      renderRankingChart(data)
    }
  } catch (e) {
    console.error('fetchProductRanking error:', e)
  }
}

// 渲染销售趋势图（双Y轴）
const renderSalesTrend = (data) => {
  if (!salesTrendChartInstance) {
    salesTrendChartInstance = initChart(salesTrendChartRef, 'salesTrend')
    if (!salesTrendChartInstance) return
  }

  if (!Array.isArray(data) || data.length === 0) {
    console.warn('[renderSalesTrend] no data or not array, got:', typeof data, data)
    return
  }
  console.log('[renderSalesTrend] rendering', data.length, 'data points:', data.map(d => ({p:d.period,s:d.salesAmount,o:d.orderCount})))

  const dates = data.map(d => d.period || d.date || '')
  const sales = data.map(d => d.salesAmount || d.sales || d.amount || 0)
  const orders = data.map(d => d.orderCount || d.orders || d.count || 0)
  const avgPrice = data.map(d => d.avgOrderValue || d.avgPrice || 0)

  let seriesConfig = []

  if (compareMode.value === 'yoy') {
    const lastYearSales = data.map(d => d.lastYearSales || 0)
    const lastYearOrders = data.map(d => d.lastYearOrders || 0)
    seriesConfig = [
      {
        name: '今年销售额',
        type: 'line',
        data: sales,
        smooth: true,
        symbol: 'none',
        yAxisIndex: 0,
        lineStyle: { width: 2.5, color: '#6366f1' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(99,102,241,0.35)' },
            { offset: 1, color: 'rgba(99,102,241,0.02)' }
          ])
        }
      },
      {
        name: '去年销售额',
        type: 'line',
        data: lastYearSales,
        smooth: true,
        symbol: 'none',
        yAxisIndex: 0,
        lineStyle: { width: 1.5, color: 'rgba(99,102,241,0.4)', type: 'dashed' }
      },
      {
        name: '今年订单量',
        type: 'line',
        data: orders,
        smooth: true,
        symbol: 'none',
        yAxisIndex: 1,
        lineStyle: { width: 2, color: '#f59e0b' }
      },
      {
        name: '去年订单量',
        type: 'line',
        data: lastYearOrders,
        smooth: true,
        symbol: 'none',
        yAxisIndex: 1,
        lineStyle: { width: 1.5, color: 'rgba(245,158,11,0.4)', type: 'dashed' }
      }
    ]
  } else if (compareMode.value === 'mom') {
    const prevPeriodSales = data.map(d => d.prevPeriodSales || 0)
    const prevPeriodOrders = data.map(d => d.prevPeriodOrders || 0)
    seriesConfig = [
      {
        name: '本期销售额',
        type: 'line',
        data: sales,
        smooth: true,
        symbol: 'none',
        yAxisIndex: 0,
        lineStyle: { width: 2.5, color: '#6366f1' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(99,102,241,0.35)' },
            { offset: 1, color: 'rgba(99,102,241,0.02)' }
          ])
        }
      },
      {
        name: '上期销售额',
        type: 'line',
        data: prevPeriodSales,
        smooth: true,
        symbol: 'none',
        yAxisIndex: 0,
        lineStyle: { width: 1.5, color: 'rgba(99,102,241,0.4)', type: 'dashed' }
      },
      {
        name: '本期订单量',
        type: 'line',
        data: orders,
        smooth: true,
        symbol: 'none',
        yAxisIndex: 1,
        lineStyle: { width: 2, color: '#f59e0b' }
      },
      {
        name: '上期订单量',
        type: 'line',
        data: prevPeriodOrders,
        smooth: true,
        symbol: 'none',
        yAxisIndex: 1,
        lineStyle: { width: 1.5, color: 'rgba(245,158,11,0.4)', type: 'dashed' }
      }
    ]
  } else {
    seriesConfig = [
      {
        name: '销售额',
        type: 'line',
        data: sales,
        smooth: true,
        symbol: 'none',
        yAxisIndex: 0,
        lineStyle: { width: 2.5, color: '#6366f1' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(99,102,241,0.35)' },
            { offset: 1, color: 'rgba(99,102,241,0.02)' }
          ])
        }
      },
      {
        name: '订单量',
        type: 'line',
        data: orders,
        smooth: true,
        symbol: 'none',
        yAxisIndex: 1,
        lineStyle: { width: 2, color: '#f59e0b' }
      }
    ]
  }

  salesTrendChartInstance.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(6,12,28,0.95)',
      borderColor: 'rgba(99,102,241,0.3)',
      textStyle: { color: '#e0f0ff', fontSize: 12 },
      formatter: (params) => {
        let html = `<div style="font-size:13px;margin-bottom:6px;font-weight:600">${params[0].name}</div>`
        params.forEach(item => {
          const color = item.color
          const unit = item.seriesName.includes('销售额') ? '¥' : (item.seriesName.includes('订单') ? '单' : '')
          html += `<div style="margin:3px 0;display:flex;justify-content:space-between;gap:16px">
            <span><span style="color:${color};margin-right:6px">●</span>${item.seriesName}</span>
            <span style="font-weight:600">${unit}${item.value.toLocaleString()}</span>
          </div>`
        })
        const idx = params[0].dataIndex
        if (avgPrice[idx]) {
          html += `<div style="margin-top:4px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.1)">
            <span style="color:#00e5ff;margin-right:6px">●</span>客单价: <b>¥${avgPrice[idx].toLocaleString()}</b>
          </div>`
        }
        return html
      }
    },
    legend: {
      show: !!compareMode.value,
      top: 0,
      textStyle: { color: 'rgba(255,255,255,0.6)', fontSize: 11 },
      itemWidth: 16,
      itemHeight: 8
    },
    grid: { left: 50, right: 50, top: compareMode.value ? 28 : 15, bottom: 25 },
    xAxis: {
      type: 'category',
      data: dates,
      boundaryGap: false,
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.15)' } },
      axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 11 }
    },
    yAxis: [
      {
        type: 'value',
        name: '销售额(¥)',
        nameTextStyle: { color: '#6366f1', fontSize: 10 },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)' } },
        axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 11, formatter: v => v >= 10000 ? (v / 10000).toFixed(1) + 'w' : v }
      },
      {
        type: 'value',
        name: '订单量(单)',
        nameTextStyle: { color: '#f59e0b', fontSize: 10 },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 11 }
      }
    ],
    series: seriesConfig
  }, true)
  salesTrendChartInstance.resize()
}

// 渲染订单状态分布图
const renderOrderStatusChart = () => {
  if (!orderStatusChartInstance) {
    orderStatusChartInstance = initChart(orderStatusChartRef, 'orderStatus')
    if (!orderStatusChartInstance) return
  }

  const labels = ['待付款', '待发货', '已发货', '已收货', '已完成', '已取消', '退款中', '已退款']
  const keys = ['pending_payment', 'pending_shipment', 'shipped', 'delivered', 'completed', 'cancelled', 'refunding', 'refunded']
  const values = keys.map(k => orderStatus[k] || 0)
  const colors = ['#fb923c', '#fbbf24', '#38bdf8', '#4ade80', '#22c55e', '#ef4444', '#f97316', '#dc2626']

  orderStatusChartInstance.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(6,12,28,0.95)',
      borderColor: 'rgba(0,229,255,0.3)',
      textStyle: { color: '#e0f0ff', fontSize: 12 }
    },
    grid: { left: 35, right: 10, top: 10, bottom: 20 },
    xAxis: {
      type: 'category', data: labels,
      axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10, rotate: 30 },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.15)' } }
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)' } }
    },
    series: [{
      type: 'bar', data: values, barWidth: 16,
      itemStyle: {
        borderRadius: [4, 4, 0, 0],
        color: params => colors[params.dataIndex]
      }
    }]
  }, true)
}

// 渲染商品销量排行图
const renderRankingChart = (data) => {
  if (!rankingChartInstance) {
    rankingChartInstance = initChart(rankingChartRef, 'ranking')
    if (!rankingChartInstance) return
  }

  if (!Array.isArray(data) || data.length === 0) {
    console.warn('[renderRankingChart] no data or not array, got:', typeof data, data)
    return
  }
  console.log('[renderRankingChart] rendering', data.length, 'products')

  const sortedData = [...data].slice(0, 15).reverse()
  const names = sortedData.map(d => (d.name || d.productName || '').slice(0, 12))
  const values = sortedData.map(d => rankSortBy.value === 'sales' ? (d.sales || d.quantity || 0) : (d.amount || d.revenue || 0))
  const displayValues = sortedData.map(d => ({
    sales: d.sales || d.quantity || 0,
    amount: d.amount || d.revenue || 0
  }))

  rankingChartInstance.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(6,12,28,0.95)',
      borderColor: 'rgba(0,229,255,0.3)',
      textStyle: { color: '#e0f0ff', fontSize: 12 },
      formatter: (params) => {
        const p = params[0]
        const idx = p.dataIndex
        const dv = displayValues[idx]
        return `<div style="font-size:13px;font-weight:600;margin-bottom:6px">${p.name}</div>
          <div><span style="color:#6366f1;margin-right:6px">●</span>销量: <b>${dv.sales} 件</b></div>
          <div><span style="color:#00e5ff;margin-right:6px">●</span>金额: <b>¥${dv.amount.toLocaleString()}</b></div>`
      }
    },
    grid: { left: 100, right: 25, top: 10, bottom: 15 },
    xAxis: {
      type: 'value',
      axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)' } }
    },
    yAxis: {
      type: 'category', data: names,
      axisLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 10 },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.15)' } }
    },
    series: [{
      name: rankSortBy.value === 'sales' ? '销量' : '销售额',
      type: 'bar',
      data: values,
      barWidth: 10,
      barGap: '20%',
      itemStyle: {
        borderRadius: [0, 3, 3, 0],
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#6366f1' },
          { offset: 1, color: '#00e5ff' }
        ])
      }
    }]
  }, true)
  rankingChartInstance.resize()
}

// 渲染订单类型占比饼图
const renderPieChart = () => {
  if (!pieChartInstance) {
    pieChartInstance = initChart(pieChartRef, 'pie')
    if (!pieChartInstance) return
  }

  const total = orderStatus.totalPending + orderStatus.totalCompleted + orderStatus.totalAfterSale || 1
  const data = [
    { name: '进行中', value: orderStatus.totalPending, itemStyle: { color: '#fb923c' } },
    { name: '已完成', value: orderStatus.totalCompleted, itemStyle: { color: '#22c55e' } },
    { name: '售后', value: orderStatus.totalAfterSale, itemStyle: { color: '#ef4444' } }
  ].filter(d => d.value > 0)

  pieChartInstance.setOption({
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(6,12,28,0.95)',
      borderColor: 'rgba(0,229,255,0.3)',
      textStyle: { color: '#e0f0ff', fontSize: 12 },
      formatter: p => `${p.name}: ${p.value} (${p.percent}%)`
    },
    series: [{
      type: 'pie', radius: ['55%', '78%'], center: ['50%', '50%'],
      data: data,
      label: {
        color: 'rgba(255,255,255,0.7)', fontSize: 11,
        formatter: '{b}\n{d}%'
      },
      labelLine: { lineStyle: { color: 'rgba(255,255,255,0.2)' } },
      emphasis: {
        label: { fontSize: 16, fontWeight: 'bold' },
        scaleSize: 8
      }
    }]
  }, true)
}

// Canvas粒子背景动画
const startBgAnimation = () => {
  if (!bgCanvas.value) return
  const canvas = bgCanvas.value
  const ctx = canvas.getContext('2d')
  const resize = () => {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
  }
  resize()
  window.addEventListener('resize', resize)

  const particles = Array.from({ length: 60 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.5 + 0.5,
    vx: (Math.random() - 0.5) * 0.3,
    vy: (Math.random() - 0.5) * 0.3,
    alpha: Math.random() * 0.4 + 0.2
  }))

  const animate = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    particles.forEach(p => {
      p.x += p.vx
      p.y += p.vy
      if (p.x < 0) p.x = canvas.width
      if (p.x > canvas.width) p.x = 0
      if (p.y < 0) p.y = canvas.height
      if (p.y > canvas.height) p.y = 0
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(0,229,255,${p.alpha})`
      ctx.fill()
    })

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x
        const dy = particles[i].y - particles[j].y
        const dist = Math.hypot(dx, dy)
        if (dist < 120) {
          ctx.beginPath()
          ctx.moveTo(particles[i].x, particles[i].y)
          ctx.lineTo(particles[j].x, particles[j].y)
          ctx.strokeStyle = `rgba(0,229,255,${0.06 * (1 - dist / 120)})`
          ctx.lineWidth = 0.5
          ctx.stroke()
        }
      }
    }
    bgAnimFrame = requestAnimationFrame(animate)
  }
  animate()
}

onMounted(async () => {
  updateClock()
  clockTimer = setInterval(updateClock, 1000)
  startBgAnimation()

  await fetchData()

  // 多重保障：nextTick + requestAnimationFrame + 延时，确保flex布局完成
  await nextTick()
  await new Promise(resolve => requestAnimationFrame(resolve))
  await new Promise(resolve => setTimeout(resolve, 50))

  console.log('[onMounted] DOM ready, initializing charts...')

  // 初始化趋势图（默认月度）
  await fetchTrendDetail(trendPeriod.value)

  // 获取最新订单
  await fetchRecentOrders(20)

  // 初始化商品排行（默认本月，按销量）
  await fetchProductRanking(rankPeriod.value, rankSortBy.value)

  // 最终resize保障所有图表正确渲染
  setTimeout(() => {
    salesTrendChartInstance?.resize()
    orderStatusChartInstance?.resize()
    rankingChartInstance?.resize()
    pieChartInstance?.resize()
    console.log('[onMounted] final resize done')
  }, 200)

  refreshTimer = setInterval(async () => {
    await fetchData()
    await fetchTrendDetail(trendPeriod.value)
    await fetchRecentOrders(20)
    await fetchProductRanking(rankPeriod.value, rankSortBy.value)
  }, 30000)

  countdownTimer = setInterval(() => {
    countdown.value = countdown.value <= 1 ? 30 : countdown.value - 1
  }, 1000)

  window.addEventListener('resize', handleResize)
})

const handleResize = () => {
  salesTrendChartInstance?.resize()
  orderStatusChartInstance?.resize()
  rankingChartInstance?.resize()
  pieChartInstance?.resize()
}

onUnmounted(() => {
  clearInterval(refreshTimer)
  clearInterval(countdownTimer)
  clearInterval(clockTimer)
  cancelAnimationFrame(bgAnimFrame)
  window.removeEventListener('resize', handleResize)
  salesTrendChartInstance?.dispose()
  orderStatusChartInstance?.dispose()
  rankingChartInstance?.dispose()
  pieChartInstance?.dispose()
})
</script>

<style scoped>
.data-screen {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: radial-gradient(ellipse at 30% 20%, rgba(99,102,241,0.15) 0%, transparent 60%),
              radial-gradient(ellipse at 70% 80%, rgba(0,229,255,0.08) 0%, transparent 60%),
              #060c1c;
  color: #e0f0ff;
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
}

.bg-canvas {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.screen-header {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 64px;
  padding: 0 28px;
  background: linear-gradient(180deg, rgba(6,12,28,0.98) 0%, rgba(6,12,28,0.7) 100%);
  border-bottom: 1px solid rgba(0,229,255,0.12);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.logo-pulse {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, #6366f1, #00e5ff);
  box-shadow: 0 0 20px rgba(99,102,241,0.5);
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 0 20px rgba(99,102,241,0.5); }
  50% { box-shadow: 0 0 40px rgba(0,229,255,0.7); }
}

.screen-title {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 2px;
  background: linear-gradient(90deg, #e0f0ff, #00e5ff);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.header-center {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.time-digital {
  font-size: 26px;
  font-weight: 700;
  letter-spacing: 3px;
  font-variant-numeric: tabular-nums;
  color: #00e5ff;
  text-shadow: 0 0 15px rgba(0,229,255,0.3);
}

.time-date {
  font-size: 12px;
  color: rgba(255,255,255,0.45);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 18px;
  font-size: 13px;
  color: rgba(255,255,255,0.5);
}

.status-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 20px;
  background: rgba(34,197,94,0.08);
  border: 1px solid rgba(34,197,94,0.2);
  color: rgba(255,255,255,0.7);
  font-size: 12px;
}

.status-badge:not(.online) {
  background: rgba(239,68,68,0.08);
  border-color: rgba(239,68,68,0.2);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #22c55e;
  box-shadow: 0 0 8px #22c55e;
  animation: blink 2s ease-in-out infinite;
}

.status-badge:not(.online) .status-dot {
  background: #ef4444;
  box-shadow: 0 0 8px #ef4444;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.refresh-info {
  font-size: 12px;
  color: rgba(255,255,255,0.35);
}

.screen-body {
  position: relative;
  z-index: 1;
  display: flex;
  height: calc(100vh - 64px);
  padding: 12px 14px;
  gap: 12px;
}

.col-left, .col-right {
  width: 24%;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.col-center {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.panel {
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 8px;
  backdrop-filter: blur(6px);
}

.chart-panel.flex-3 { flex: 3; min-height: 200px; }
.chart-panel.flex-2 { flex: 2; min-height: 160px; }

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px 8px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
  flex-wrap: wrap;
  gap: 8px;
}

.panel-title {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 1px;
  color: rgba(255,255,255,0.85);
}

.panel-subtitle {
  font-size: 11px;
  color: rgba(255,255,255,0.35);
}

.panel-body {
  flex: 1;
  padding: 6px 8px;
  min-height: 0;
  overflow: hidden;
}

.chart { width: 100%; height: 100%; min-height: 160px; }

/* KPI Cards */
.kpi-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
}

.kpi-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 6px;
  background: rgba(255,255,255,0.025);
  border-left: 3px solid transparent;
  transition: transform 0.2s, box-shadow 0.2s;
}

.kpi-card:hover { transform: translateX(4px); }
.kpi-card.primary { border-left-color: #6366f1; }
.kpi-card.accent { border-left-color: #f59e0b; }
.kpi-card.success { border-left-color: #22c55e; }

.kpi-icon {
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  font-size: 20px;
  background: rgba(99,102,241,0.1);
}

.kpi-body { flex: 1; }

.kpi-value {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.kpi-label {
  font-size: 12px;
  color: rgba(255,255,255,0.45);
  margin: 2px 0;
}

.kpi-change { font-size: 11px; }
.kpi-change.up { color: #22c55e; }
.kpi-change.down { color: #ef4444; }

/* Status Legend */
.status-legend {
  display: flex;
  gap: 14px;
  padding: 6px 14px 10px;
  font-size: 11px;
}

.legend-item { display: flex; align-items: center; gap: 5px; color: rgba(255,255,255,0.6); }
.legend-item i { width: 8px; height: 8px; border-radius: 2px; }
.legend-item.pending i { background: #fb923c; }
.legend-item.done i { background: #22c55e; }
.legend-item.after i { background: #ef4444; }

/* Order Feed */
.order-feed {
  flex: 1;
  overflow-y: auto;
  padding: 6px 10px;
}

.order-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 4px;
  font-size: 12px;
  animation: fadeInUp 0.4s ease both;
  transition: background 0.2s;
}

.order-row:hover { background: rgba(255,255,255,0.03); }
.order-no { color: rgba(255,255,255,0.5); width: 70px; flex-shrink: 0; }
.order-user { flex: 1; color: rgba(255,255,255,0.7); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.order-amount { font-weight: 600; color: #f59e0b; width: 75px; text-align: right; flex-shrink: 0; }

.order-tag {
  padding: 2px 8px;
  border-radius: 3px;
  font-size: 10px;
  background: rgba(255,255,255,0.06);
  color: rgba(255,255,255,0.5);
  flex-shrink: 0;
}

.order-tag.completed { color: #22c55e; background: rgba(34,197,94,0.1); }
.order-tag.pending_payment, .order-tag.pending_shipment { color: #fbbf24; background: rgba(251,191,36,0.1); }
.order-tag.cancelled, .order-tag.refunding, .order-tag.refunded { color: #ef4444; background: rgba(239,68,68,0.1); }

.empty-feed {
  text-align: center;
  padding: 30px;
  color: rgba(255,255,255,0.3);
  font-size: 13px;
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Trend Controls */
.trend-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.period-btns {
  display: flex;
  gap: 4px;
  background: rgba(255,255,255,0.04);
  border-radius: 4px;
  padding: 2px;
}

.period-btn {
  padding: 3px 10px;
  border: none;
  background: transparent;
  color: rgba(255,255,255,0.5);
  font-size: 11px;
  cursor: pointer;
  border-radius: 3px;
  transition: all 0.2s;
  font-family: inherit;
}

.period-btn:hover { color: rgba(255,255,255,0.8); }
.period-btn.active {
  background: linear-gradient(135deg, #6366f1, #00e5ff);
  color: #fff;
  font-weight: 600;
}

.compare-btns {
  display: flex;
  gap: 4px;
  background: rgba(255,255,255,0.04);
  border-radius: 4px;
  padding: 2px;
}

.compare-btn {
  padding: 3px 10px;
  border: none;
  background: transparent;
  color: rgba(255,255,255,0.5);
  font-size: 11px;
  cursor: pointer;
  border-radius: 3px;
  transition: all 0.2s;
  font-family: inherit;
}

.compare-btn:hover { color: rgba(255,255,255,0.8); }
.compare-btn.active {
  background: rgba(245,158,11,0.2);
  color: #f59e0b;
  font-weight: 600;
}

/* Rank Controls */
.rank-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.rank-period-btns {
  display: flex;
  gap: 4px;
  background: rgba(255,255,255,0.04);
  border-radius: 4px;
  padding: 2px;
}

.rank-period-btn {
  padding: 3px 10px;
  border: none;
  background: transparent;
  color: rgba(255,255,255,0.5);
  font-size: 11px;
  cursor: pointer;
  border-radius: 3px;
  transition: all 0.2s;
  font-family: inherit;
}

.rank-period-btn:hover { color: rgba(255,255,255,0.8); }
.rank-period-btn.active {
  background: linear-gradient(135deg, #6366f1, #00e5ff);
  color: #fff;
  font-weight: 600;
}

.sort-btns {
  display: flex;
  gap: 4px;
  background: rgba(255,255,255,0.04);
  border-radius: 4px;
  padding: 2px;
}

.sort-btn {
  padding: 3px 10px;
  border: none;
  background: transparent;
  color: rgba(255,255,255,0.5);
  font-size: 11px;
  cursor: pointer;
  border-radius: 3px;
  transition: all 0.2s;
  font-family: inherit;
}

.sort-btn:hover { color: rgba(255,255,255,0.8); }
.sort-btn.active {
  background: rgba(0,229,255,0.15);
  color: #00e5ff;
  font-weight: 600;
}

/* Metrics */
.metric-panel {
  display: flex;
  gap: 8px;
  padding: 10px;
}

.metric-card {
  flex: 1;
  text-align: center;
  padding: 10px 6px;
  background: rgba(255,255,255,0.025);
  border-radius: 6px;
}

.metric-value { font-size: 18px; font-weight: 700; }
.metric-label { font-size: 11px; color: rgba(255,255,255,0.45); margin: 4px 0; }
.accent-text { color: #f59e0b; }
.primary-text { color: #00e5ff; }
.success-text { color: #22c55e; }

.metric-ring {
  height: 3px;
  background: rgba(255,255,255,0.08);
  border-radius: 2px;
  margin-top: 6px;
  overflow: hidden;
}

.ring-fill {
  height: 100%;
  border-radius: 2px;
  background: #f59e0b;
  transition: width 0.6s ease;
}

.ring-fill.primary { background: #00e5ff; }
.ring-fill.success { background: #22c55e; }

/* System Metrics */
.alert-panel { flex: 1; }

.system-metrics {
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sys-row {
  display: grid;
  grid-template-columns: 100px 40px 1fr;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: rgba(255,255,255,0.6);
}

.sys-val {
  font-weight: 600;
  color: rgba(255,255,255,0.8);
  text-align: right;
}

.sys-val.warn { color: #ef4444; }

.sys-bar {
  height: 4px;
  background: rgba(255,255,255,0.06);
  border-radius: 2px;
  overflow: hidden;
}

.sys-bar-fill {
  height: 100%;
  border-radius: 2px;
  background: #22c55e;
  transition: width 0.6s ease;
}

.sys-bar-fill.warn { background: #ef4444; }
.sys-bar-fill.success { background: #22c55e; }
.sys-bar-fill.primary { background: #6366f1; }

/* Loading */
.loading-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  background: rgba(6,12,28,0.9);
  color: rgba(255,255,255,0.6);
  font-size: 14px;
}

.loader-ring {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(255,255,255,0.1);
  border-top-color: #00e5ff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

/* Scrollbar */
.order-feed::-webkit-scrollbar { width: 4px; }
.order-feed::-webkit-scrollbar-track { background: transparent; }
.order-feed::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
</style>

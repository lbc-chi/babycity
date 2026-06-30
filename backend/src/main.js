import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from'pinia-plugin-persistedstate'//持久化插件

import App from './App.vue'
import router from './router'

import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import './style.css' // TailwindCSS 入口
import axios from 'axios'
import * as echarts from 'echarts'//开源可视化图表库，echarts.init、echarts.registerTheme 等方式调用库的所有 API

const pinia = createPinia()
const app = createApp(App)

// 注册所有 Element Plus 图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

// 全局挂载ECharts
window.echarts = echarts

app.use(createPinia())
app.use(router)
app.use(ElementPlus)
//使用持久化插件
pinia.use(piniaPluginPersistedstate)
app.provide('axios', axios)
app.mount('#app')

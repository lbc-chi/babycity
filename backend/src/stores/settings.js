import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useSettingsStore = defineStore('settings', () => {
  // 系统设置
  const systemSettings = ref({
    systemName: 'BabyCity',
    theme: 'light',
    language: 'zh-CN',
    sidebarCollapsed: false,
    enableNotifications: true,
    autoSave: false,
    pageSize: 20
  })

  // 加载系统设置
  const loadSystemSettings = () => {
    try {
      const settingsStr = localStorage.getItem('systemSettings')
      if (settingsStr) {
        const settings = JSON.parse(settingsStr)
        systemSettings.value = { ...systemSettings.value, ...settings }
      }
    } catch (error) {
      console.error('加载系统设置失败:', error)
    }
  }

  // 保存系统设置
  const saveSystemSettings = (settings) => {
    try {
      systemSettings.value = { ...systemSettings.value, ...settings }
      localStorage.setItem('systemSettings', JSON.stringify(systemSettings.value))
      return true
    } catch (error) {
      console.error('保存系统设置失败:', error)
      return false
    }
  }

  // 重置系统设置
  const resetSystemSettings = () => {
    const defaultSettings = {
      systemName: 'BabyCity',
      theme: 'light',
      language: 'zh-CN',
      sidebarCollapsed: false,
      enableNotifications: true,
      autoSave: false,
      pageSize: 20
    }
    systemSettings.value = defaultSettings
    localStorage.setItem('systemSettings', JSON.stringify(defaultSettings))
  }

  // 计算属性
  const isDarkTheme = computed(() => systemSettings.value.theme === 'dark')
  const isSidebarCollapsed = computed(() => systemSettings.value.sidebarCollapsed)

  // 初始化时加载设置
  loadSystemSettings()

  return {
    systemSettings,
    loadSystemSettings,
    saveSystemSettings,
    resetSystemSettings,
    isDarkTheme,
    isSidebarCollapsed
  }
})
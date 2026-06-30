<template>
  <div class="theme-switcher flex items-center gap-2">
    <!-- 深色模式切换 -->
    <el-tooltip content="切换深色模式" placement="top">
      <el-button
        link
        :icon="isDark ? 'Moon' : 'Sunny'"
        @click="toggleDarkMode"
        class="transition-all duration-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full p-1"
      />
    </el-tooltip>

    <!-- 主题色彩选择 -->
    <el-dropdown @command="changeThemeColor">
      <el-button link :icon="Setting" class="transition-all duration-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full p-1" />
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item command="primary">
            <div class="flex items-center gap-2">
              <div class="w-4 h-4 rounded-full bg-pink-500"></div>
              <span>粉色主题</span>
            </div>
          </el-dropdown-item>
          <el-dropdown-item command="secondary">
            <div class="flex items-center gap-2">
              <div class="w-4 h-4 rounded-full bg-green-500"></div>
              <span>绿色主题</span>
            </div>
          </el-dropdown-item>
          <el-dropdown-item command="accent">
            <div class="flex items-center gap-2">
              <div class="w-4 h-4 rounded-full bg-orange-500"></div>
              <span>橙色主题</span>
            </div>
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { Moon, Sunny, Setting } from '@element-plus/icons-vue'

const isDark = ref(false)
const currentTheme = ref('primary')

// 切换深色模式
const toggleDarkMode = () => {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle('dark', isDark.value)
  localStorage.setItem('darkMode', isDark.value.toString())
}

// 切换主题色彩
const changeThemeColor = (theme) => {
  currentTheme.value = theme
  document.documentElement.setAttribute('data-theme', theme)
  localStorage.setItem('theme', theme)
}

// 初始化主题
onMounted(() => {
  // 恢复深色模式设置
  const savedDarkMode = localStorage.getItem('darkMode')
  if (savedDarkMode !== null) {
    isDark.value = savedDarkMode === 'true'
    document.documentElement.classList.toggle('dark', isDark.value)
  }

  // 恢复主题色彩设置
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme) {
    currentTheme.value = savedTheme
    document.documentElement.setAttribute('data-theme', savedTheme)
  } else {
    document.documentElement.setAttribute('data-theme', 'primary')
  }
})
</script>

<style scoped>
.theme-switcher {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
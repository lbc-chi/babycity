import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
// import WindiCSS from 'vite-plugin-windicss'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    // windicss(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  optimizeDeps: {
    include: ['dayjs', 'element-plus', '@element-plus/icons-vue', 'axios', 'echarts', 'vue', 'pinia', 'vue-router', 'vuedraggable'],
    exclude: []
  },
  server: {
    port: 8080,
    proxy:{
      '/api':{
        target:'http://localhost:3000',
        secure:false,
        changeOrigin:true, // 解决跨域问题
        rewrite: (path) => {
          // 将 /api 路径映射到对应的后端路由
          if (path.startsWith('/api/login') || 
              path.startsWith('/api/logout') || 
              path.startsWith('/api/register') || 
              path.startsWith('/api/changepwd') || 
              path.startsWith('/api/profile') || 
              path.startsWith('/api/avatar')) {
            // 用户相关API重写到 /users 路径
            return path.replace(/^\/api/, '/users');
          } else if (path.startsWith('/api/products')) {
            // 商品相关API重写到 /products 路径
            return path.replace(/^\/api/, '');
          } else if (path.startsWith('/api/categories')) {
            // 分类相关API重写到 /categories 路径
            return path.replace(/^\/api/, '');
          } else if (path.startsWith('/api/orders')) {
            // 订单相关API重写到 /orders 路径
            return path.replace(/^\/api/, '');
          } else if (path.startsWith('/api/addresses')) {
            // 地址相关API重写到 /addresses 路径
            return path.replace(/^\/api/, '');
          } else {
            // 其他API直接移除 /api 前缀
            return path.replace(/^\/api/, '');
          }
        }
      },
      '/uploads':{
        target:'http://localhost:3000',
        secure:false,
        changeOrigin:true // 解决跨域问题
      },
      '/users':{
        target:'http://localhost:3000',
        secure:false,
        changeOrigin:true // 解决跨域问题
      },
      '/admins':{
        target:'http://localhost:3000',
        secure:false,
        changeOrigin:true // 解决跨域问题
      },
      '/customer-service':{
        target:'http://localhost:3000',
        secure:false,
        changeOrigin:true
      },
      '/ws': {
        target: 'http://localhost:3000',
        ws: true,
        secure: false,
        changeOrigin: true
      }
    }    
  }
})

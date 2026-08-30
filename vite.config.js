import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

// 自定义插件：设置 .db 文件的 MIME 类型
function dbFilePlugin() {
  return {
    name: 'db-file-plugin',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && req.url.endsWith('.db')) {
          res.setHeader('Content-Type', 'application/x-sqlite3')
        }
        next()
      })
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    uni(),
    dbFilePlugin(),
  ],
  publicDir: 'public',
  assetsInclude: ['**/*.db', '**/*.json'],
  build: {
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.db')) {
            return 'assets/[name][extname]'
          }
          return 'assets/[name]-[hash][extname]'
        }
      }
    }
  },
  server: {
    headers: {
      'Access-Control-Allow-Origin': '*'
    },
    fs: {
      strict: false
    }
  },
  transpileDependencies: [
    'uview-plus'
  ],
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
        silenceDeprecations: ['legacy-js-api', 'import'],
        additionalData: `@use "node_modules/uview-plus/theme.scss" as *;`,
        includePaths: [
          'node_modules/uview-plus'
        ]
      }
    }
  }
})

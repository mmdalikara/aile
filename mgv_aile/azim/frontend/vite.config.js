import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'favicon-ico',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/favicon.ico') {
            const svgPath = path.resolve(process.cwd(), 'public/favicon.svg')
            if (fs.existsSync(svgPath)) {
              res.setHeader('Content-Type', 'image/svg+xml')
              res.end(fs.readFileSync(svgPath))
              return
            }
          }
          next()
        })
      }
    }
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true
      }
    }
  }
})

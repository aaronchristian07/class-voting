import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  server: {
    proxy: {
        '/hubs': {
        target: 'http://localhost:5049',
        changeOrigin: true,
        ws: true,
        // rewrite: (path) => path.replace(/^\/api/, ''),
      },
        '/api': {
        target: 'http://localhost:5049',
        changeOrigin: true,
      },
    }
  }
})

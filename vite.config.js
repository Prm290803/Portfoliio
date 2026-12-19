import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // Libraries change less often than the site's own code, so keeping
        // them in their own files lets returning visitors reuse the cache
        // after a deploy.
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'react'
          if (/node_modules\/(gsap|framer-motion|motion-dom|motion-utils|lenis)\//.test(id)) return 'motion'
        },
      },
    },
  },
})

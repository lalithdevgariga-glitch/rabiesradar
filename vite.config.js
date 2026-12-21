import { defineConfig } from 'vite'
import { resolve } from 'node:path'

// Tells Vite the app has two pages: the report page and the map page
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        map: resolve(import.meta.dirname, 'map.html'),
      },
    },
  },
})

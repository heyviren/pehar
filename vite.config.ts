import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ base: './', plugins: [react()], server: { port: 5210, strictPort: true, watch: { ignored: ['**/.cache/**', '**/blender/**'] } }, preview: { port: 5211, strictPort: true }, build: { chunkSizeWarningLimit: 1600 } })

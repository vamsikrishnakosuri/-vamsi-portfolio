import { defineConfig } from 'vite'
// two pages: the live site, and the blocks redesign at /blocks/
export default defineConfig({ build: { outDir: 'dist', rollupOptions: { input: ['index.html', 'blocks/index.html'] } } })

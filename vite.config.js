import { defineConfig } from 'vite'
// index.html is the site; its parts live in blocks/. The earlier desk version is kept in old/ and is not published.
export default defineConfig({ build: { outDir: 'dist' } })

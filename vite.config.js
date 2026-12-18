import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// "base" precisa ser o nome do repositório para funcionar no GitHub Pages:
// https://claudexerecs-svg.github.io/PVD2/
export default defineConfig({
  plugins: [react()],
  base: '/PVD2/',
})

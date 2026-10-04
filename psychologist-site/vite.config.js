import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Відносний base дозволяє хостити сайт як у корені домену,
// так і у підтеці (наприклад, GitHub Pages).
export default defineConfig({
  base: './',
  plugins: [react()],
})

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './', // relative paths so the build works from any GitHub Pages sub-path
  plugins: [react()],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})

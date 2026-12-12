import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Allow the private forwarded address even when Vite is started by hand.
const space = process.env.CODESPACE_NAME
const domain = process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN || 'app.github.dev'

export default defineConfig({
  server: { allowedHosts: space ? [`${space}-5173.${domain}`] : [] },
  // Remote inference is opt-in during local development. The deployed binding stays enabled.
  plugins: [react(), cloudflare({ remoteBindings: process.env.NIBIRU_REMOTE_AI === '1' })],
})

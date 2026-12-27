import { defineConfig, loadEnv } from 'vite'
export default defineConfig(({ mode }) => {
  const target = loadEnv(mode, process.cwd(), 'GC_').GC_BACKEND || 'http://127.0.0.1:8080'
  const options = {
    target,
    changeOrigin: true,
    configure(proxy) {
      const strip = (out) => {
        for (const name of ['cookie', 'authorization', 'origin']) out.removeHeader(name)
      }
      proxy.on('proxyReq', strip)
      proxy.on('proxyReqWs', strip)
    },
  }
  const proxy = {
    '^/api/v1/public/(matches(/[a-fA-F0-9-]+/scorecard)?|tournaments(/[a-fA-F0-9-]+)?)([?].*)?$':
      options,
    '^/ws/public/(live|matches/[a-fA-F0-9-]+)$': { ...options, ws: true },
  }
  return { base: './', server: { proxy }, preview: { proxy } }
})

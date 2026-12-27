import { useEffect, useState } from 'react'
import { phase } from './cricket'

export const demo = import.meta.env.DEV && new URLSearchParams(location.search).get('demo') === '1'
export function useFeed(path, stream, interval = 0) {
  const [state, set] = useState({})
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (!path) return
    if (demo) {
      let cancelled = false
      import('./demo')
        .then(({ example }) => {
          if (!cancelled) set({ path, data: example(path), sample: true })
        })
        .catch(() => {
          if (!cancelled) set({ path, error: true })
        })
      return () => {
        cancelled = true
      }
    }
    let stopped = false,
      socket,
      tick,
      reconnect,
      first,
      delay = 2000,
      controller,
      latest,
      announced = -1,
      revision = -1,
      reread = false
    const active = () => !stopped && !document.hidden
    function publish(data) {
      if (!active()) return
      if (data?.match && data.match.revision < revision) return
      latest = data
      if (data?.match) revision = data.match.revision
      set({ path, data })
    }
    function poll() {
      clearInterval(tick)
      if (interval && active()) tick = setInterval(read, interval)
    }
    async function read() {
      if (!active()) return
      if (controller) {
        reread = true
        return
      }
      const task = new AbortController()
      controller = task
      const timeout = setTimeout(() => task.abort(), 12000)
      try {
        const res = await fetch('/api/v1/public/' + path, {
          signal: task.signal,
          credentials: 'omit',
          cache: 'no-cache',
        })
        if (!active() || task !== controller) return
        if (stream === 'live' && socket?.readyState === 1 && latest && !first) return
        if ([403, 404].includes(res.status)) {
          set({ path, missing: true })
          stop()
          return
        }
        if (!res.ok) throw Error()
        const data = await res.json()
        if (!active() || task !== controller) return
        if (stream === 'live' && socket?.readyState === 1 && latest && !first) return
        publish(data)
        if (data.match && announced > revision) poll()
        if (stream && stream !== 'live' && phase(data.match) === 'Results') {
          clearInterval(tick)
          clearTimeout(reconnect)
          disconnect()
        }
      } catch {
        if (active() && task === controller) {
          set({ path, data: latest, error: true })
          poll()
        }
      } finally {
        clearTimeout(timeout)
        if (controller === task) {
          controller = null
          if (reread) {
            reread = false
            if (announced > revision) read()
          }
        }
      }
    }
    function disconnect() {
      clearTimeout(first)
      if (socket) {
        socket.onclose = null
        socket.onmessage = null
        socket.close()
        socket = null
      }
    }
    function connect() {
      if (!active() || !stream || socket) return
      const url = new URL('/ws/public/' + stream, location.origin)
      url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
      socket = new WebSocket(url)
      first = setTimeout(() => socket?.close(), 9000)
      socket.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data)
          if (stream === 'live') {
            if (!Array.isArray(data)) throw Error()
            publish(data)
          } else {
            if (!Number.isInteger(data.revision)) throw Error()
            announced = data.revision
            if (data.revision > revision) read()
          }
          clearTimeout(first)
          first = null
          clearInterval(tick)
          delay = 2000
        } catch {
          socket?.close()
        }
      }
      socket.onclose = (e) => {
        socket = null
        clearTimeout(first)
        if (!active()) return
        if (e.code === 4004) {
          set({ path, missing: true })
          stop()
          return
        }
        poll()
        read()
        reconnect = setTimeout(connect, delay)
        delay = Math.min(60000, delay * 2)
      }
    }
    function pause() {
      clearInterval(tick)
      clearTimeout(reconnect)
      disconnect()
      controller?.abort()
      controller = null
      reread = false
    }
    function resume() {
      pause()
      if (active()) {
        read()
        poll()
        connect()
      }
    }
    function stop() {
      stopped = true
      pause()
      document.removeEventListener('visibilitychange', resume)
    }
    document.addEventListener('visibilitychange', resume)
    resume()
    return stop
  }, [path, stream, interval, attempt])
  return { ...(state.path === path ? state : {}), retry: () => retry((x) => x + 1) }
}

import { useCallback, useEffect, useState } from 'react'

const pending = { data: null, loading: true, error: null }

export default function useFetch(url) {
  const [result, setResult] = useState(pending)
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt(n => n + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function load() {
      try {
        const response = await fetch(url, { signal })
        if (!response.ok) throw new Error(`Request failed (HTTP ${response.status})`)
        const data = await response.json()
        if (!signal.aborted) setResult({ url, attempt, data, loading: false, error: null })
      } catch (error) {
        if (!signal.aborted) setResult({ url, attempt, data: null, loading: false, error })
      }
    }

    load()
    return () => controller.abort()
  }, [url, attempt])

  const { data, loading, error } =
    result.url === url && result.attempt === attempt ? result : pending
  return { data, loading, error, retry }
}

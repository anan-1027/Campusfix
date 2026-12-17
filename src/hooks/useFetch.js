import { useCallback, useEffect, useState } from 'react'

/**
 * Generic async data hook giving every page consistent
 * loading / data / error handling.
 *
 *   const { data, loading, error, reload } = useFetch(() => service.list(), [dep])
 */
export function useFetch(fetcher, deps = [], options = {}) {
  const { immediate = true } = options
  // Starts as `undefined` so callers can destructure `const { data = [] }`.
  const [data, setData] = useState(options.initialData)
  const [loading, setLoading] = useState(immediate)
  const [error, setError] = useState(null)

  const run = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetcher()
      setData(result)
      return result
    } catch (err) {
      setError(err?.message || 'Something went wrong.')
      return null
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    if (immediate) run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, immediate])

  return { data, loading, error, reload: run, setData }
}

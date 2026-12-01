import { useEffect } from 'react'

export function useAutoDismiss(message, setMessage, delay = 4000) {
  useEffect(() => {
    if (!message) {
      return undefined
    }
    const timer = setTimeout(() => {
      setMessage(null)
    }, delay)
    return () => clearTimeout(timer)
  }, [message, setMessage, delay])
}

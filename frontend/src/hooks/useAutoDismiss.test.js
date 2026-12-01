import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAutoDismiss } from './useAutoDismiss'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useAutoDismiss', () => {
  it('limpia el mensaje a los 4 segundos', () => {
    const setMessage = vi.fn()
    renderHook(() => useAutoDismiss('algo', setMessage))

    expect(setMessage).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(4000)
    })

    expect(setMessage).toHaveBeenCalledWith(null)
  })

  it('no hace nada si no hay mensaje', () => {
    const setMessage = vi.fn()
    renderHook(() => useAutoDismiss(null, setMessage))

    act(() => {
      vi.advanceTimersByTime(4000)
    })

    expect(setMessage).not.toHaveBeenCalled()
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveBlob } from './download'

let createObjectURL
let revokeObjectURL

beforeEach(() => {
  createObjectURL = vi.fn(() => 'blob:fake-url')
  revokeObjectURL = vi.fn()
  URL.createObjectURL = createObjectURL
  URL.revokeObjectURL = revokeObjectURL
})

afterEach(() => {
  vi.restoreAllMocks()
  delete URL.createObjectURL
  delete URL.revokeObjectURL
})

describe('saveBlob', () => {
  it('dispara la descarga con el nombre indicado y libera la URL', () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const blob = new Blob(['id;importe'])

    saveBlob(blob, 'gastos_2026-12.csv')

    expect(createObjectURL).toHaveBeenCalledWith(blob)
    expect(clickSpy).toHaveBeenCalledTimes(1)
    const link = clickSpy.mock.contexts[0]
    expect(link.download).toBe('gastos_2026-12.csv')
    expect(link.href).toBe('blob:fake-url')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake-url')
  })

  it('no deja el enlace en el documento', () => {
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    saveBlob(new Blob(['x']), 'gastos.csv')

    expect(document.querySelector('a[download]')).toBeNull()
  })
})

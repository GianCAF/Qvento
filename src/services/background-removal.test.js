import { beforeEach, describe, expect, it, vi } from 'vitest'

const { removeBackgroundMock } = vi.hoisted(() => ({ removeBackgroundMock: vi.fn() }))

vi.mock('@imgly/background-removal', () => ({ removeBackground: removeBackgroundMock }))

describe('removeImageBackground', () => {
  beforeEach(() => removeBackgroundMock.mockReset())

  it('usa el export nombrado y devuelve un WebP transparente listo para subir', async () => {
    removeBackgroundMock.mockResolvedValue(new Blob(['resultado'], { type: 'image/webp' }))
    const { removeImageBackground } = await import('./background-removal.js')
    const progress = vi.fn()
    const result = await removeImageBackground(new File(['original'], 'foto.png', { type: 'image/png' }), progress)
    const invocation = removeBackgroundMock.mock.calls.find((args) => args.length === 2)
    expect(invocation).toBeDefined()
    invocation[1].progress('model', 1, 2)
    expect(result.name).toBe('foto-sin-fondo.webp')
    expect(result.type).toBe('image/webp')
    expect(progress).toHaveBeenCalledWith({ key: 'model', current: 1, total: 2 })
  })
})

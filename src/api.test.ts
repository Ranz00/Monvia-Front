import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'

function respuesta(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status })
}

describe('clave de idempotencia', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('reintenta con la misma clave si no hubo respuesta del servidor', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(respuesta({ currency: 'USD', amount: '10.00' }, 201))
    vi.stubGlobal('fetch', fetchMock)

    await expect(api.deposit('USD', '10.00')).rejects.toThrow('No se pudo conectar')
    await api.deposit('USD', '10.00')

    const primera = fetchMock.mock.calls[0][1].headers['Idempotency-Key']
    const segunda = fetchMock.mock.calls[1][1].headers['Idempotency-Key']
    expect(primera).toBeTruthy()
    expect(segunda).toBe(primera)
  })

  it('si el backend rechazó la operación, el próximo intento usa otra clave', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(respuesta({ error: 'Saldo insuficiente' }, 400))
      .mockResolvedValueOnce(
        respuesta({ transactionId: '1', currency: 'USD', amount: '10.00', to: 'b@x.com' }, 201),
      )
    vi.stubGlobal('fetch', fetchMock)

    await expect(api.transfer('b@x.com', 'USD', '10.00')).rejects.toThrow('Saldo insuficiente')
    await api.transfer('b@x.com', 'USD', '10.00')

    expect(fetchMock.mock.calls[0][1].headers['Idempotency-Key']).not.toBe(
      fetchMock.mock.calls[1][1].headers['Idempotency-Key'],
    )
  })

  it('las lecturas no mandan Idempotency-Key', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(respuesta({ user: {}, balances: [] }, 200))
    vi.stubGlobal('fetch', fetchMock)

    await api.me()
    expect(fetchMock.mock.calls[0][1].headers['Idempotency-Key']).toBeUndefined()
  })
})

import type { ErrorEvent } from '@sentry/nextjs'

jest.mock('@sentry/nextjs', () => ({
  init: jest.fn(),
  captureRouterTransitionStart: jest.fn(),
}))

import * as Sentry from '@sentry/nextjs'
import '../instrumentation-client'

type BeforeSend = (event: ErrorEvent, hint: object) => ErrorEvent | null

const beforeSend = (jest.mocked(Sentry.init).mock.calls[0][0] as { beforeSend: BeforeSend }).beforeSend

const errorEvent = (value: string): ErrorEvent => ({
  type: undefined,
  exception: { values: [{ type: 'TypeError', value }] },
})

describe('client beforeSend', () => {
  const RealBlob = window.Blob

  afterEach(() => {
    window.Blob = RealBlob
  })

  // Some bots replace window.Blob with something that can't be constructed,
  // so PostHog and UserProof throw on page load (#151).
  it('drops "Blob is not a constructor" when the page has no working Blob', () => {
    window.Blob = (() => undefined) as unknown as typeof Blob

    expect(beforeSend(errorEvent('Blob is not a constructor'), {})).toBeNull()
  })

  it('reports "Blob is not a constructor" when Blob works, since that is our bug', () => {
    const event = errorEvent('Blob is not a constructor')

    expect(beforeSend(event, {})).toBe(event)
  })

  it('reports other errors from a page without a working Blob', () => {
    window.Blob = (() => undefined) as unknown as typeof Blob
    const event = errorEvent("Cannot read properties of undefined (reading 'total')")

    expect(beforeSend(event, {})).toBe(event)
  })

  it('still redacts share tokens in events it keeps', () => {
    const event = errorEvent('Failed to load /i/Ab3_dEf-GhIjKlMnOpQrStUvWxYz0123')

    expect(beforeSend(event, {})?.exception?.values?.[0].value).toBe('Failed to load /i/[redacted]')
  })
})

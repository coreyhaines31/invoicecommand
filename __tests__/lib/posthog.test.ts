/**
 * initPostHog must pass options posthog-js actually understands: the old
 * snake_case session_recording block was silently ignored, so recording
 * stayed on in development. It must also be idempotent (React StrictMode runs
 * effects twice), and the helpers must do nothing until PostHog has loaded.
 */

import type posthogType from 'posthog-js'
import type * as PostHogLib from '@/lib/posthog'

jest.mock('posthog-js', () => {
  const mock = {
    init: jest.fn(() => {
      mock.__loaded = true
    }),
    register: jest.fn(),
    capture: jest.fn(),
    stopSessionRecording: jest.fn(),
    startSessionRecording: jest.fn(),
    __loaded: false,
  }
  return { __esModule: true, default: mock }
})

let mockedPostHog: jest.Mocked<typeof posthogType>
let lib: typeof PostHogLib

// A fresh module registry per test resets the module-level initialized flag
// and the mock's __loaded.
async function loadFresh() {
  jest.resetModules()
  mockedPostHog = jest.mocked((await import('posthog-js')).default)
  lib = await import('@/lib/posthog')
}

const originalEnv = process.env

beforeEach(async () => {
  process.env = { ...originalEnv, NEXT_PUBLIC_POSTHOG_KEY: 'phc_test' }
  window.history.pushState({}, '', '/')
  await loadFresh()
})

afterEach(() => {
  process.env = originalEnv
  jest.restoreAllMocks()
})

describe('initPostHog', () => {
  function initOptions() {
    lib.initPostHog()
    expect(mockedPostHog.init).toHaveBeenCalledTimes(1)
    return mockedPostHog.init.mock.calls[0][1]
  }

  it('disables session recording in development', () => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'development')

    expect(initOptions()).toMatchObject({
      disable_session_recording: true,
      enable_recording_console_log: true,
    })
  })

  it('leaves session recording enabled in production', () => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'production')

    expect(initOptions()).toMatchObject({
      disable_session_recording: false,
      enable_recording_console_log: false,
    })
  })

  it('masks inputs and sensitive elements in recordings', () => {
    const options = initOptions()

    expect(options?.session_recording).toMatchObject({
      maskAllInputs: true,
      maskTextSelector: expect.stringContaining('[data-sensitive]'),
      blockSelector: expect.stringContaining('[data-private]'),
    })
  })

  it('registers environment and app version on every event', () => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'production')
    lib.initPostHog()

    expect(mockedPostHog.register).toHaveBeenCalledWith(
      expect.objectContaining({ environment: 'production', app_version: expect.any(String) })
    )
  })

  it('does nothing without an API key', () => {
    delete process.env.NEXT_PUBLIC_POSTHOG_KEY
    lib.initPostHog()

    expect(mockedPostHog.init).not.toHaveBeenCalled()
  })

  it('initializes once and adds the error listeners once when called repeatedly', () => {
    const addListener = jest.spyOn(window, 'addEventListener')

    lib.initPostHog()
    lib.initPostHog()
    lib.initPostHog()

    expect(mockedPostHog.init).toHaveBeenCalledTimes(1)
    expect(mockedPostHog.register).toHaveBeenCalledTimes(1)
    expect(addListener.mock.calls.filter(([type]) => type === 'error')).toHaveLength(1)
    expect(addListener.mock.calls.filter(([type]) => type === 'unhandledrejection')).toHaveLength(1)
  })

  it('reports an uncaught error once after repeated init calls', () => {
    lib.initPostHog()
    lib.initPostHog()

    window.dispatchEvent(new ErrorEvent('error', { message: 'boom' }))

    expect(mockedPostHog.capture).toHaveBeenCalledTimes(1)
    expect(mockedPostHog.capture).toHaveBeenCalledWith(
      '$exception',
      expect.objectContaining({ error_message: 'boom', error_type: 'javascript_error' })
    )
  })

  it('does not init again when posthog was already loaded elsewhere', () => {
    mockedPostHog.__loaded = true
    lib.initPostHog()

    expect(mockedPostHog.init).not.toHaveBeenCalled()
  })

  it('initializes on a later call once an API key is present', () => {
    delete process.env.NEXT_PUBLIC_POSTHOG_KEY
    lib.initPostHog()
    process.env.NEXT_PUBLIC_POSTHOG_KEY = 'phc_test'
    lib.initPostHog()

    expect(mockedPostHog.init).toHaveBeenCalledTimes(1)
  })

  it('redacts share tokens in before_send', () => {
    const before_send = initOptions()?.before_send as (e: unknown) => { properties: Record<string, unknown> }
    const token = 'Ab3_dEf-GhIjKlMnOpQrStUvWxYz0123'

    const result = before_send({
      event: '$pageview',
      properties: { $current_url: `https://invoicecommand.com/i/${token}`, $pathname: `/i/${token}` },
    })

    expect(JSON.stringify(result)).not.toContain(token)
  })

  it('starts with session recording disabled on a share page', () => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'production')
    window.history.pushState({}, '', '/i/Ab3_dEf-GhIjKlMnOpQrStUvWxYz0123')

    expect(initOptions()).toMatchObject({ disable_session_recording: true })
  })

  it('starts with recording off when the first page is the dashboard', () => {
    window.history.pushState({}, '', '/dashboard')

    expect(initOptions()).toMatchObject({ disable_session_recording: true })
  })

  it('masks the builder preview in recordings', () => {
    expect(initOptions()?.session_recording?.maskTextSelector).toContain('[data-exclude]')
  })
})

describe('helpers before PostHog loads', () => {
  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_POSTHOG_KEY
    jest.replaceProperty(process.env, 'NODE_ENV', 'production')
    lib.initPostHog()
  })

  it('captureError sends nothing', () => {
    lib.captureError(new Error('boom'))
    expect(mockedPostHog.capture).not.toHaveBeenCalled()
  })

  it('session recording controls do nothing', () => {
    lib.startSessionRecording()
    lib.stopSessionRecording()
    lib.syncSessionRecordingForPath('/i/Ab3_dEf-GhIjKlMnOpQrStUvWxYz0123')
    lib.syncSessionRecordingForPath('/')

    expect(mockedPostHog.startSessionRecording).not.toHaveBeenCalled()
    expect(mockedPostHog.stopSessionRecording).not.toHaveBeenCalled()
  })

  it('pass through once PostHog has loaded', () => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = 'phc_test'
    lib.initPostHog()

    lib.captureError(new Error('boom'))
    lib.stopSessionRecording()
    lib.startSessionRecording()

    expect(mockedPostHog.capture).toHaveBeenCalledWith(
      '$exception',
      expect.objectContaining({ error_message: 'boom', error_type: 'manual_capture' })
    )
    expect(mockedPostHog.stopSessionRecording).toHaveBeenCalledTimes(1)
    expect(mockedPostHog.startSessionRecording).toHaveBeenCalledTimes(1)
  })
})

describe('syncSessionRecordingForPath', () => {
  beforeEach(() => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'production')
  })

  it('stops recording on share and invoice pages and resumes after', () => {
    lib.initPostHog()
    lib.syncSessionRecordingForPath('/i/Ab3_dEf-GhIjKlMnOpQrStUvWxYz0123')
    lib.syncSessionRecordingForPath('/invoice/abc')
    expect(mockedPostHog.stopSessionRecording).toHaveBeenCalledTimes(1)
    expect(mockedPostHog.startSessionRecording).not.toHaveBeenCalled()

    lib.syncSessionRecordingForPath('/pricing')
    expect(mockedPostHog.startSessionRecording).toHaveBeenCalledTimes(1)
  })

  it('stops recording on the dashboard, settings and billing pages', () => {
    lib.initPostHog()
    lib.syncSessionRecordingForPath('/dashboard')
    lib.syncSessionRecordingForPath('/settings')
    lib.syncSessionRecordingForPath('/billing')
    expect(mockedPostHog.stopSessionRecording).toHaveBeenCalledTimes(1)
    expect(mockedPostHog.startSessionRecording).not.toHaveBeenCalled()
  })

  it('does not touch recording on public pages', () => {
    lib.initPostHog()
    lib.syncSessionRecordingForPath('/')
    lib.syncSessionRecordingForPath('/blog/how-to-invoice')
    expect(mockedPostHog.stopSessionRecording).not.toHaveBeenCalled()
    expect(mockedPostHog.startSessionRecording).not.toHaveBeenCalled()
  })

  it('never starts recording in development', () => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'development')
    lib.initPostHog()
    lib.syncSessionRecordingForPath('/i/Ab3_dEf-GhIjKlMnOpQrStUvWxYz0123')
    lib.syncSessionRecordingForPath('/')
    expect(mockedPostHog.startSessionRecording).not.toHaveBeenCalled()
  })
})

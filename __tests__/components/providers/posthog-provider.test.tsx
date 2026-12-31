/**
 * Tests for PostHog provider component
 * Tests PostHog initialization and page tracking
 */

import { StrictMode } from 'react'
import { render, waitFor } from '@testing-library/react'
import { PostHogProvider } from '@/components/providers/posthog-provider'
import { initPostHog, posthog, syncSessionRecordingForPath } from '@/lib/posthog'

// Mock Next.js navigation
const mockPathname = jest.fn()
const mockSearchParams = jest.fn()

jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname(),
  useSearchParams: () => ({
    toString: () => mockSearchParams(),
  }),
}))

// Mock posthog-js; the lib module is real apart from initPostHog, which by
// default just marks PostHog loaded, as the real one does when a key is set.
jest.mock('posthog-js', () => ({
  __esModule: true,
  default: {
    init: jest.fn(),
    register: jest.fn(),
    capture: jest.fn(),
    startSessionRecording: jest.fn(),
    stopSessionRecording: jest.fn(),
    __loaded: false,
  },
}))

jest.mock('@/lib/posthog', () => ({
  ...jest.requireActual('@/lib/posthog'),
  initPostHog: jest.fn(),
  syncSessionRecordingForPath: jest.fn(),
}))

const actualPostHogLib = jest.requireActual<typeof import('@/lib/posthog')>('@/lib/posthog')

describe('PostHogProvider', () => {
  const originalWindow = global.window
  const mockInitPostHog = jest.mocked(initPostHog)
  const mockPostHogCapture = jest.mocked(posthog.capture)

  beforeEach(() => {
    jest.clearAllMocks()
    mockInitPostHog.mockImplementation(() => {
      posthog.__loaded = true
      return posthog
    })
    posthog.__loaded = false

    mockPathname.mockReturnValue('/dashboard')
    mockSearchParams.mockReturnValue('')

    // Mock window.origin
    Object.defineProperty(global.window, 'origin', {
      writable: true,
      value: 'https://invoicecommand.com',
    })
  })

  afterEach(() => {
    global.window = originalWindow
  })

  describe('Initialization', () => {
    it('should initialize PostHog on mount', async () => {
      render(<PostHogProvider />)

      await waitFor(() => {
        expect(mockInitPostHog).toHaveBeenCalled()
      })
    })

    it('initializes before capturing the first pageview', () => {
      render(<PostHogProvider />)

      expect(mockInitPostHog).toHaveBeenCalled()
      expect(mockInitPostHog.mock.invocationCallOrder[0]).toBeLessThan(
        mockPostHogCapture.mock.invocationCallOrder[0]
      )
    })

    it('should render without errors', () => {
      const { container } = render(<PostHogProvider />)
      expect(container).toBeInTheDocument()
    })
  })

  describe('Page Tracking', () => {
    it('should track pageview on mount', async () => {
      mockPathname.mockReturnValue('/dashboard')
      mockSearchParams.mockReturnValue('')

      render(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview', {
          $current_url: 'https://invoicecommand.com/dashboard',
        })
      })
    })

    it('should track pageview with query parameters', async () => {
      mockPathname.mockReturnValue('/invoices')
      mockSearchParams.mockReturnValue('id=123&view=preview')

      render(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview', {
          $current_url: 'https://invoicecommand.com/invoices?id=123&view=preview',
        })
      })
    })

    it('should track pageview on pathname change', async () => {
      mockPathname.mockReturnValue('/dashboard')
      mockSearchParams.mockReturnValue('')

      const { rerender } = render(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview', {
          $current_url: 'https://invoicecommand.com/dashboard',
        })
      })

      mockPostHogCapture.mockClear()
      mockPathname.mockReturnValue('/settings')

      rerender(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview', {
          $current_url: 'https://invoicecommand.com/settings',
        })
      })
    })

    it('should track pageview on search params change', async () => {
      mockPathname.mockReturnValue('/invoices')
      mockSearchParams.mockReturnValue('')

      const { rerender } = render(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalled()
      })

      mockPostHogCapture.mockClear()
      mockSearchParams.mockReturnValue('filter=paid')

      rerender(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview', {
          $current_url: 'https://invoicecommand.com/invoices?filter=paid',
        })
      })
    })

    it('should use window origin for URL construction', async () => {
      Object.defineProperty(global.window, 'origin', {
        writable: true,
        value: 'http://localhost:3005',
      })

      mockPathname.mockReturnValue('/test')
      mockSearchParams.mockReturnValue('')

      render(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview', {
          $current_url: 'http://localhost:3005/test',
        })
      })
    })

    it('should handle root path', async () => {
      mockPathname.mockReturnValue('/')
      mockSearchParams.mockReturnValue('')

      render(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview', {
          $current_url: 'https://invoicecommand.com/',
        })
      })
    })

    it('should handle empty search params', async () => {
      mockPathname.mockReturnValue('/dashboard')
      mockSearchParams.mockReturnValue('')

      render(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview', {
          $current_url: 'https://invoicecommand.com/dashboard',
        })
      })
    })
  })

  describe('Suspense Fallback', () => {
    it('should wrap page tracker in Suspense', () => {
      const { container } = render(<PostHogProvider />)
      expect(container).toBeInTheDocument()
    })

    it('should not render visible content', () => {
      const { container } = render(<PostHogProvider />)
      expect(container.textContent).toBe('')
    })
  })

  describe('Without a PostHog key', () => {
    beforeEach(() => {
      // The real initPostHog leaves PostHog unloaded when the key is unset.
      mockInitPostHog.mockImplementation(() => posthog)
    })

    it('does not capture pageviews or touch session recording', async () => {
      const { rerender } = render(<PostHogProvider />)
      mockPathname.mockReturnValue('/settings')
      rerender(<PostHogProvider />)

      await waitFor(() => {
        expect(mockInitPostHog).toHaveBeenCalled()
      })
      expect(mockPostHogCapture).not.toHaveBeenCalled()
      expect(syncSessionRecordingForPath).not.toHaveBeenCalled()
    })
  })

  describe('Edge Cases', () => {
    it('should handle null pathname', async () => {
      mockPathname.mockReturnValue(null)
      mockSearchParams.mockReturnValue('')

      render(<PostHogProvider />)

      // Should not crash, but also not track
      await waitFor(() => {
        expect(mockInitPostHog).toHaveBeenCalled()
      })
    })

    it('should handle complex query strings', async () => {
      mockPathname.mockReturnValue('/search')
      mockSearchParams.mockReturnValue('q=test&category=invoice&sort=date&order=desc')

      render(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview', {
          $current_url: 'https://invoicecommand.com/search?q=test&category=invoice&sort=date&order=desc',
        })
      })
    })

    it('should handle special characters in pathname', async () => {
      mockPathname.mockReturnValue('/invoices/INV-2024-001')
      mockSearchParams.mockReturnValue('')

      render(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview', {
          $current_url: 'https://invoicecommand.com/invoices/INV-2024-001',
        })
      })
    })

    it('should handle URL encoded parameters', async () => {
      mockPathname.mockReturnValue('/search')
      mockSearchParams.mockReturnValue('q=hello%20world')

      render(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview', {
          $current_url: 'https://invoicecommand.com/search?q=hello%20world',
        })
      })
    })

    it('redacts the share token from the pageview URL', async () => {
      mockPathname.mockReturnValue('/i/Ab3_dEf-GhIjKlMnOpQrStUvWxYz0123')
      mockSearchParams.mockReturnValue('payment=success')

      render(<PostHogProvider />)

      await waitFor(() => {
        expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview', {
          $current_url: 'https://invoicecommand.com/i/[redacted]?payment=success',
        })
      })
      expect(syncSessionRecordingForPath).toHaveBeenCalledWith('/i/Ab3_dEf-GhIjKlMnOpQrStUvWxYz0123')
    })
  })
})

describe('PostHogProvider with the real initPostHog under StrictMode', () => {
  const originalEnv = process.env

  afterEach(() => {
    process.env = originalEnv
    jest.restoreAllMocks()
  })

  it('initializes posthog-js and adds error listeners once', async () => {
    process.env = { ...originalEnv, NEXT_PUBLIC_POSTHOG_KEY: 'phc_test' }
    jest.clearAllMocks()
    posthog.__loaded = false
    jest.mocked(posthog.init).mockImplementation(() => {
      posthog.__loaded = true
      return posthog
    })
    jest.mocked(initPostHog).mockImplementation(actualPostHogLib.initPostHog)
    mockPathname.mockReturnValue('/pricing')
    mockSearchParams.mockReturnValue('')
    const addListener = jest.spyOn(window, 'addEventListener')

    render(
      <StrictMode>
        <PostHogProvider />
      </StrictMode>
    )

    await waitFor(() => {
      expect(posthog.capture).toHaveBeenCalledWith('$pageview', {
        $current_url: expect.stringContaining('/pricing'),
      })
    })
    expect(jest.mocked(initPostHog).mock.calls.length).toBeGreaterThan(1)
    expect(posthog.init).toHaveBeenCalledTimes(1)
    expect(posthog.register).toHaveBeenCalledTimes(1)
    expect(addListener.mock.calls.filter(([type]) => type === 'error')).toHaveLength(1)
    expect(addListener.mock.calls.filter(([type]) => type === 'unhandledrejection')).toHaveLength(1)
  })
})

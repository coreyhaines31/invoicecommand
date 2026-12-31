'use client'

import { useEffect, Suspense } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { initPostHog, posthog, syncSessionRecordingForPath } from '@/lib/posthog'
import { scrubUrl } from '@/lib/analytics-redaction'

function PostHogPageTracker() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    // Idempotent, so StrictMode's second effect run and later route changes
    // don't initialize again. Initializing here, not in a parent effect (which
    // React runs after this one), lets the first pageview through.
    initPostHog()
    // Without NEXT_PUBLIC_POSTHOG_KEY PostHog never loads; send nothing.
    if (pathname && posthog.__loaded) {
      syncSessionRecordingForPath(pathname)
      let url = window.origin + pathname
      if (searchParams.toString()) {
        url = url + `?${searchParams.toString()}`
      }
      // before_send redacts too; scrub here so the raw token never reaches
      // the capture call.
      posthog.capture('$pageview', {
        $current_url: scrubUrl(url),
      })
    }
  }, [pathname, searchParams])

  return null
}

export function PostHogProvider() {
  return (
    <Suspense fallback={null}>
      <PostHogPageTracker />
    </Suspense>
  )
}

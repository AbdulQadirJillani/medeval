"use client"

import { Analytics } from "@vercel/analytics/next"

// ?key= links carry an explanations key. layout.tsx's inline script strips it
// before hydration, but a key must never reach the analytics dashboard even if
// that script didn't run. (A client component because beforeSend is a function.)
export default function SiteAnalytics() {
  return (
    <Analytics
      beforeSend={event => {
        const url = new URL(event.url)
        if (!url.searchParams.has("key")) return event
        url.searchParams.delete("key")
        return { ...event, url: url.toString() }
      }}
    />
  )
}

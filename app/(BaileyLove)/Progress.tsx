"use client"

import { useMemo, useSyncExternalStore } from "react"
import { cn } from "@/lib/utils"
import { chapterProgress, sectionProgress, type SectionRef } from "@/lib/blProgress"

type Get = (key: string) => string | null

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange)
  return () => window.removeEventListener("storage", onChange)
}

// This browser's progress, or null while prerendering and hydrating, so the
// static HTML never carries it. The snapshot is a string so it compares equal
// between renders.
function useStored<T>(read: (get: Get) => T): T | null {
  const json = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(read(k => localStorage.getItem(k))),
    () => null,
  )
  return useMemo(() => (json === null ? null : JSON.parse(json) as T), [json])
}

// Index row: "9/15 · 76%" with a bar, "✓ Done · 81%", "In progress" (a section
// started, none finished: an empty "0/15" bar read as no progress), or nothing
export function ChapterStatus({ sections }: { sections: SectionRef[] }) {
  const p = useStored(get => chapterProgress(get, sections))
  if (!p?.started) return null
  const complete = p.done === p.sections
  const text = complete ? `✓ Done · ${p.percent}%` : p.done === 0 ? "In progress" : `${p.done}/${p.sections} · ${p.percent}%`
  return (
    <div className="w-full sm:w-36 shrink-0 sm:text-right">
      {p.done > 0 && (
        <div className="mb-1.5 h-1 overflow-hidden rounded-full bg-border">
          <div className={cn("h-full", complete ? "bg-brand-ink" : "bg-brand")} style={{ width: `${p.done / p.sections * 100}%` }} />
        </div>
      )}
      <p className="text-xs font-semibold text-brand-ink">{text}</p>
    </div>
  )
}

// Chapter page: the section's number, a ✓ once it has an attempt, a ring while in progress
export function SectionMark({ section, num }: { section: SectionRef, num: number }) {
  const p = useStored(get => sectionProgress(get, section))
  const base = "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums"
  if (p?.status === "done") {
    return <span className={cn(base, "bg-brand-ink text-white")}><span aria-hidden>✓</span><span className="sr-only">done</span></span>
  }
  return (
    <span aria-hidden className={cn(base, p?.status === "active" ? "border-2 border-brand text-brand-ink" : "border text-muted-foreground")}>
      {num}
    </span>
  )
}

export function SectionScore({ section }: { section: SectionRef }) {
  const p = useStored(get => sectionProgress(get, section))
  if (!p || p.status === "none") return null
  return (
    <span className="shrink-0 text-sm font-semibold tabular-nums text-brand-ink">
      {p.status === "done" ? `${p.percent}%` : `${p.answered}/${p.total}`}
    </span>
  )
}

// Chapter header: " · 9 of 15 done · 76% average", or " · in progress" before any section is finished
export function ChapterSummary({ sections }: { sections: SectionRef[] }) {
  const p = useStored(get => chapterProgress(get, sections))
  if (!p?.started) return null
  if (p.done === 0) return <>{" · in progress"}</>
  return <>{` · ${p.done} of ${p.sections} done · ${p.percent}% average`}</>
}

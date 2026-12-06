import { useEffect, useRef, useState } from "react"
import { MAX_QUERY, MIN_QUERY, searchWords, snippetFor, type SearchResult } from "@/lib/explanations"
import { paperLabel } from "@/lib/papers"

type Props = {
  onSearch: (query: string, signal: AbortSignal) => Promise<SearchResult[] | null>,
  onPick: (text: string) => void
}

type Status = "idle" | "searching" | "done" | "failed"

const DEBOUNCE_MS = 300

// Finds the owner's earlier explanations so one can be copied into the editor
const ExplanationSearch = ({ onSearch, onPick }: Props) => {
  const [query, setQuery] = useState<string>("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [status, setStatus] = useState<Status>("idle")
  // The pending debounce and the request in flight. Every keystroke cancels
  // both, so a slow older answer can never replace a newer one.
  const pending = useRef<{ timer?: ReturnType<typeof setTimeout>, controller?: AbortController }>({})

  useEffect(() => {
    const p = pending.current
    return () => {
      clearTimeout(p.timer)
      p.controller?.abort()
    }
  }, [])

  const change = (value: string) => {
    setQuery(value)
    const p = pending.current
    clearTimeout(p.timer)
    p.controller?.abort()
    // Same rule as the server (maxLength covers the upper bound), so a query
    // it would reject is never sent
    if (value.trim().length < MIN_QUERY || searchWords(value).length === 0) {
      setResults([])
      setStatus("idle")
      return
    }
    p.timer = setTimeout(() => {
      const controller = new AbortController()
      p.controller = controller
      setStatus("searching")
      onSearch(value, controller.signal).then(found => {
        if (controller.signal.aborted) return
        setResults(found ?? [])
        setStatus(found ? "done" : "failed")
      })
    }, DEBOUNCE_MS)
  }

  const words = searchWords(query)

  return (
    <div className="grid gap-2">
      <label className="grid gap-1 text-sm font-medium">
        Reuse a previous explanation
        <input
          type="search"
          value={query}
          maxLength={MAX_QUERY}
          onChange={e => change(e.target.value)}
          placeholder="Search your explanations"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-base font-normal focus:outline-none focus-visible:ring"
        />
      </label>
      <p aria-live="polite" className="text-sm text-muted-foreground empty:hidden">
        {status === "searching" ? "Searching…" : status === "done" && results.length === 0 ? "No matches" : null}
      </p>
      {status === "failed" && (
        <p role="alert" className="text-sm text-destructive">Couldn&apos;t search. Check your connection.</p>
      )}
      {results.length > 0 && (
        <ul className="max-h-48 overflow-y-auto rounded-md border border-input divide-y divide-border">
          {results.map(r => (
            <li key={r.key}>
              <button
                type="button"
                onClick={() => onPick(r.text)}
                className="w-full px-3 py-2 text-left hover:bg-accent focus:outline-none focus-visible:bg-accent"
              >
                <span className="block text-xs text-muted-foreground">{paperLabel(r.info)}</span>
                <span className="line-clamp-2 break-words text-sm">{snippetFor(r.text, words)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default ExplanationSearch

import { useEffect, useRef, useState } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = { full: string, short: string, className: string }

// The quiz title below md: the short title on one line. If it's cut, tapping
// shows the full one, which stays open from question to question.
const PhoneTitle = ({ full, short, className }: Props) => {
  const row = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const [cut, setCut] = useState(false)

  useEffect(() => {
    if (open || !row.current) return
    // Against the row, not the text's own box, which the chevron makes narrower.
    // Observing also fires once straight away, so a new title is measured too
    const observer = new ResizeObserver(() => {
      if (row.current && text.current) setCut(text.current.scrollWidth > row.current.clientWidth)
    })
    observer.observe(row.current)
    return () => observer.disconnect()
  }, [open, short])

  return (
    <div ref={row} className="relative flex items-start gap-1.5 md:hidden">
      <span ref={text} className={cn(className, "flex-1", !open && "truncate")}>{open ? full : short}</span>
      {(open || cut) && (
        <>
          <ChevronDown aria-hidden="true" className={cn("mt-1 h-4 w-4 shrink-0 text-muted-foreground", open && "rotate-180")} />
          {/* Covers the row, so tapping anywhere on the title works */}
          <button
            type="button"
            aria-expanded={open}
            aria-label="Full title"
            onClick={() => setOpen(!open)}
            className="absolute -inset-y-1 inset-x-0 rounded-md cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </>
      )}
    </div>
  )
}

export default PhoneTitle

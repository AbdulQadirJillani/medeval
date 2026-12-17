import { useRef, useState } from "react"
import dynamic from "next/dynamic"
import { Pencil } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { MAX_TEXT, appendExplanation, type SearchResult } from "@/lib/explanations"
import ExplanationSearch from "./ExplanationSearch"
import { xpBox, xpHeading } from "./explanationStyle"

// Only key holders ever render this, so students never download the Markdown code.
// Nothing while it loads, rather than a flash of raw Markdown. If the code can't
// be fetched (bad connection, a tab left open across a deploy), show the note as
// plain text instead of letting the failed import crash the quiz.
const PlainExplanation = ({ text }: { text: string }) => (
  <p className="whitespace-pre-wrap break-words">{text}</p>
)
const ExplanationMarkdown = dynamic(
  () => import("./ExplanationMarkdown").catch(() => ({ default: PlainExplanation })),
  { loading: () => null },
)

type Props = {
  text?: string,
  canEdit: boolean,
  onSave: (text: string) => Promise<boolean>,
  onSearch: (query: string, signal: AbortSignal) => Promise<SearchResult[] | null>
}

// Editing happens in a dialog: it's portaled outside the quiz's swipe area,
// and an open dialog already blocks the quiz's answer/move/bookmark keys
const Explanation = ({ text, canEdit, onSave, onSearch }: Props) => {
  const [open, setOpen] = useState<boolean>(false)
  // Kept until Cancel or a successful save, so a stray tap outside the
  // dialog (or Esc) doesn't throw away what was typed
  const [draft, setDraft] = useState<string | null>(null)
  const [saving, setSaving] = useState<boolean>(false)
  const [failed, setFailed] = useState<boolean>(false)
  const textarea = useRef<HTMLTextAreaElement>(null)
  const footer = useRef<HTMLDivElement>(null)

  if (!text && !canEdit) return null

  const value = draft ?? text ?? ""
  const empty = value.trim() === ""
  const unchanged = value.trim() === (text ?? "")
  // A picked explanation can push the draft past the limit; it's kept
  // whole and Save waits until it's shortened
  const over = value.trim().length - MAX_TEXT

  // A copied explanation goes at the end of the draft, which may be out of
  // view; once React has rendered it, scroll the textarea (and the dialog,
  // past the pinned footer) to show it
  const pick = (picked: string) => {
    setDraft(appendExplanation(value, picked))
    requestAnimationFrame(() => {
      const el = textarea.current
      const bar = footer.current
      if (!el || !bar) return
      el.scrollTop = el.scrollHeight
      const hidden = el.getBoundingClientRect().bottom - bar.getBoundingClientRect().top + 8
      if (hidden > 0) bar.parentElement?.scrollBy({ top: hidden })
    })
  }

  const openEditor = () => {
    setFailed(false)
    setOpen(true)
  }

  const cancel = () => {
    setDraft(null)
    setOpen(false)
  }

  const save = async () => {
    setSaving(true)
    setFailed(false)
    const ok = await onSave(value)
    setSaving(false)
    if (ok) {
      setDraft(null)
      setOpen(false)
    } else setFailed(true)
  }

  return (
    <>
      {
        text
          ? <div className={xpBox}>
            {/* Pulled up only to offset the edit button's height */}
            <div className={cn("flex items-center justify-between gap-2 mb-1", canEdit && "-mt-2")}>
              <h2 className={xpHeading}>Explanation</h2>
              {canEdit && (
                <Button variant="ghost" size="icon" aria-label="Edit explanation" onClick={openEditor}>
                  <Pencil />
                </Button>
              )}
            </div>
            <ExplanationMarkdown text={text} />
          </div>
          : <Button variant="outline" className="mt-6" onClick={openEditor}>
            <Pencil /> Add explanation
          </Button>
      }

      {/* Held open while saving, so a failure can't be missed */}
      <Dialog open={open} onOpenChange={o => { if (!saving) setOpen(o) }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Explanation</DialogTitle>
            <DialogDescription>Only you and your reader can see this.</DialogDescription>
          </DialogHeader>
          <ExplanationSearch onSearch={onSearch} onPick={pick} />
          <textarea
            ref={textarea}
            value={value}
            onChange={e => setDraft(e.target.value)}
            maxLength={MAX_TEXT}
            rows={14}
            autoFocus
            className="w-full rounded-md border border-input bg-background p-3 text-base focus:outline-none focus-visible:ring"
          />
          {over > 0 && (
            <p role="alert" className="text-sm text-destructive">
              Over the {MAX_TEXT.toLocaleString()}-character limit by {over.toLocaleString()}. Shorten it to save.
            </p>
          )}
          {failed && (
            <p role="alert" className="text-sm text-destructive">Couldn&apos;t save. Check your connection and try again.</p>
          )}
          {/* Pinned, so Save stays reachable when search results make the dialog scroll */}
          <DialogFooter ref={footer} className="sticky -bottom-6 -mx-6 -mb-6 gap-2 border-t bg-background px-6 py-4">
            <Button variant="outline" disabled={saving} onClick={cancel}>Cancel</Button>
            <Button variant="brand" disabled={saving || unchanged || over > 0} onClick={save}>
              {saving ? "Saving…" : empty && text ? "Delete" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default Explanation

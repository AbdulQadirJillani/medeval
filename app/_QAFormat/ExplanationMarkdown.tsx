import { memo } from "react"
import Markdown from "react-markdown"
import { cn } from "@/lib/utils"
import { xpCells } from "./explanationStyle"
import { keepComparisons, markdownOptions } from "./markdownOptions"

// No typography plugin in the project, so Markdown elements are styled here.
// Font and size come from the explanation box (xpBox); headings, tables and
// quotes take the look of the Bailey & Love artifacts.
const styles = cn(
  "[&>*:first-child]:mt-0",
  "[&_p]:my-3",
  // Spelled out: Tailwind's font-sans/font-mono point at undefined Geist variables
  "[&_:is(h3,h4,h5,h6,table)]:[font-family:ui-sans-serif,system-ui,sans-serif]",
  "[&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:text-[15px] [&_h3]:font-bold [&_h3]:text-brand-ink",
  "[&_h4]:mt-5 [&_h4]:mb-1.5 [&_h4]:text-sm [&_h4]:font-bold",
  "[&_h5]:mt-4 [&_h5]:mb-1 [&_h5]:text-sm [&_h5]:font-semibold [&_h5]:text-muted-foreground",
  "[&_h6]:mt-3 [&_h6]:text-sm [&_h6]:font-semibold [&_h6]:text-muted-foreground",
  "[&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6",
  "[&_li]:my-0.5 [&_li_ul]:my-0.5 [&_li_ol]:my-0.5",
  "[&_.overflow-x-auto]:my-4",
  "[&_table]:w-full [&_table]:border-collapse [&_table]:text-[15px] [&_table]:leading-snug",
  xpCells,
  "[&_a]:text-brand-ink [&_a]:underline",
  // Long code lines wrap: a scrolling <pre> would fight the quiz's swipe like tables did
  "[&_pre]:my-2 [&_pre]:whitespace-pre-wrap",
  "[&_code]:rounded [&_code]:bg-accent [&_code]:px-1 [&_code]:[font-family:ui-monospace,monospace] [&_code]:text-[0.9em]",
  "[&_hr]:my-5 [&_hr]:border-input",
  // A "> " line is a key point, boxed like the artifacts' educational objective
  "[&_blockquote]:my-4 [&_blockquote]:rounded-r-lg [&_blockquote]:border-l-4 [&_blockquote]:border-brand [&_blockquote]:bg-accent/50 [&_blockquote]:px-4 [&_blockquote]:py-3",
  "[&_blockquote>p]:my-1 [&_blockquote>:first-child]:mt-0 [&_blockquote>:last-child]:mb-0",
)

// Loaded with next/dynamic from Explanation, so only key holders download it
const ExplanationMarkdown = ({ text }: { text: string }) => (
  <div className={styles}>
    <Markdown {...markdownOptions}>{keepComparisons(text)}</Markdown>
  </div>
)

// Memoised: typing in the editor re-renders Explanation on every keystroke, and
// re-parsing a long note each time made typing lag on phones
export default memo(ExplanationMarkdown)

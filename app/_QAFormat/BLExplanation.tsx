import { cn } from "@/lib/utils"
import BoldText from "./BoldText"
import { keepTouches } from "./keepTouches"
import { whyRows } from "./quizLogic"
import type { ExplainBlock, Question } from "./types"

function Block({ b }: { b: ExplainBlock }) {
  if ("p" in b) return <p className="my-2"><BoldText text={b.p} /></p>
  if ("list" in b) {
    return <ul className="my-2 list-disc pl-6 space-y-0.5">{b.list.map((t, i) => <li key={i}><BoldText text={t} /></li>)}</ul>
  }
  if ("table" in b) {
    const cell = "min-w-28 border border-input px-2 py-1 text-left align-top"
    return (
      <div ref={keepTouches} className="overflow-x-auto my-3">
        <table className="border-collapse text-sm sm:text-base">
          <thead><tr>{b.table.head.map((h, i) => <th key={i} className={cn(cell, "bg-accent font-semibold")}><BoldText text={h} /></th>)}</tr></thead>
          <tbody>
            {b.table.rows.map((row, r) => <tr key={r}>{row.map((c, i) => <td key={i} className={cell}><BoldText text={c} /></td>)}</tr>)}
          </tbody>
        </table>
      </div>
    )
  }
  if (!("fig" in b)) return null
  return (
    <figure className="my-4">
      <a href={b.fig} target="_blank" rel="noopener" className="block w-fit cursor-zoom-in">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-converted WebP; next/image would spend the Hobby transform quota */}
        <img src={b.fig} alt={b.cap ?? ""} loading="lazy" className="max-w-full h-auto max-h-[620px] rounded-lg border border-input bg-white" />
      </a>
      {b.cap && <figcaption className="mt-1.5 text-sm text-muted-foreground"><BoldText text={b.cap} /></figcaption>}
    </figure>
  )
}

// The Bailey & Love explanation. Format only renders it once the correct option
// is found or in Review, so nothing here can give the answer away.
const BLExplanation = ({ q, picked }: { q: Question, picked: number[] }) => {
  const e = q.explain
  if (!e) return null
  return (
    <section className="mt-6 rounded-lg border-l-4 border-brand bg-accent/50 px-5 py-4 text-base sm:text-lg break-words">
      <h2 className="font-semibold mb-1">Explanation</h2>
      {e.blocks.map((b, i) => <Block key={i} b={b} />)}

      <h3 className="mt-5 mb-2 font-semibold">Why each option</h3>
      <ul className="space-y-2">
        {whyRows(q, picked).map(r => (
          <li key={r.letter} className="flex gap-3">
            <span aria-hidden="true" className={cn(
              "shrink-0 mt-0.5 grid place-items-center size-6 rounded-md text-xs font-semibold",
              r.correct ? "bg-[#66BB6A] text-white" : r.picked ? "bg-[#E74C3C] text-white" : "bg-background/80 text-muted-foreground",
            )}>{r.letter}</span>
            <span className="min-w-0">
              <span className="sr-only">{r.letter}{r.correct ? " (correct)" : r.picked ? " (your pick)" : ""}: </span>
              <span className="font-medium">{r.option}.</span> <BoldText text={r.why} />
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-5 rounded-md bg-background/70 px-4 py-3">
        <p className="text-sm font-semibold text-brand">Key point</p>
        <p><BoldText text={e.objective} /></p>
      </div>
      {e.beyond && (
        <div className="mt-3 rounded-md border border-dashed border-amber-500 px-4 py-3">
          <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">Beyond Bailey &amp; Love</p>
          <p><BoldText text={e.beyond} /></p>
        </div>
      )}
      <p className="mt-3 text-sm text-muted-foreground">Bailey &amp; Love · {e.ref}</p>
    </section>
  )
}

export default BLExplanation

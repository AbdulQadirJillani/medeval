import { cn } from "@/lib/utils"
import { xpBox, xpHeading, xpObjective, xpSans, xpTable } from "./explanationStyle"
import BoldText from "./BoldText"
import { keepTouches } from "./keepTouches"
import { whyRows } from "./quizLogic"
import type { ExplainBlock, Question } from "./types"

function Block({ b }: { b: ExplainBlock }) {
  if ("p" in b) return <p className="my-3"><BoldText text={b.p} /></p>
  if ("list" in b) {
    return <ul className="my-2 list-disc pl-6 space-y-0.5">{b.list.map((t, i) => <li key={i}><BoldText text={t} /></li>)}</ul>
  }
  if ("table" in b) {
    return (
      <div ref={keepTouches} className="overflow-x-auto my-4">
        <table className={xpTable}>
          <thead><tr>{b.table.head.map((h, i) => <th key={i}><BoldText text={h} /></th>)}</tr></thead>
          <tbody>
            {b.table.rows.map((row, r) => <tr key={r}>{row.map((c, i) => <td key={i}><BoldText text={c} /></td>)}</tr>)}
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
      {b.cap && <figcaption className={cn(xpSans, "mt-1.5 text-[13px] leading-snug text-muted-foreground")}><BoldText text={b.cap} /></figcaption>}
    </figure>
  )
}

// The Bailey & Love explanation. Format only renders it once the correct option
// is found or in Review, so nothing here can give the answer away.
const BLExplanation = ({ q, picked }: { q: Question, picked: number[] }) => {
  const e = q.explain
  if (!e) return null
  return (
    <section className={xpBox}>
      <h2 className={xpHeading}>Explanation</h2>
      {e.blocks.map((b, i) => <Block key={i} b={b} />)}

      <h3 className={cn(xpHeading, "mt-6 mb-2")}>Option by option</h3>
      <ul className="space-y-2 text-base">
        {whyRows(q, picked).map(r => (
          <li key={r.letter} className="flex gap-2.5">
            <span aria-hidden="true" className={cn(
              xpSans,
              "shrink-0 mt-0.5 grid place-items-center size-[26px] rounded-full border-[1.5px] text-[13px] font-bold",
              r.correct ? "border-[#66BB6A] bg-[#66BB6A] text-white" : r.picked ? "border-[#E74C3C] text-[#E74C3C]" : "border-input text-muted-foreground",
            )}>{r.letter}</span>
            <span className="min-w-0">
              <span className="sr-only">{r.letter}{r.correct ? " (correct)" : r.picked ? " (your pick)" : ""}: </span>
              <span className="font-semibold">{r.option}.</span> <BoldText text={r.why} />
            </span>
          </li>
        ))}
      </ul>

      <div className={cn(xpObjective, "mt-6")}>
        <p className={cn(xpSans, "text-[13px] font-bold text-brand-ink")}>Educational objective</p>
        <p><BoldText text={e.objective} /></p>
      </div>
      {e.beyond && (
        <div className="mt-4 rounded-lg border border-dashed border-amber-500 px-4 py-2.5 text-[15px]">
          <p className={cn(xpSans, "text-[13px] font-bold text-amber-600 dark:text-amber-400")}>Beyond Bailey &amp; Love</p>
          <p><BoldText text={e.beyond} /></p>
        </div>
      )}
      <p className={cn(xpSans, "mt-4 text-[13px] text-muted-foreground")}>Bailey &amp; Love · {e.ref}</p>
    </section>
  )
}

export default BLExplanation

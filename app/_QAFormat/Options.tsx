import { cn } from "@/lib/utils"
import { Dispatch, RefObject, SetStateAction, useEffect, useState } from "react"
import { X } from "lucide-react"
import type { Clicked } from "./types"
import { isQuizKeyBlocked, optionIndexForKey, optionLetter } from "./quizLogic"

type option = { option: string, explanation?: string, bool: boolean }

type Props = {
  options: option[],
  clickedOption: Clicked,
  setClickedOption: Dispatch<SetStateAction<Clicked>>,
  questionIndex: number,
  score: RefObject<number>,
  lock: RefObject<boolean>,
  finished: RefObject<boolean>,
  reveal: boolean,
  // Off in Review and once the correct option is found: nothing left to rule out
  canCrossOut: boolean,
  onFinishedClick?: () => void,
  // A still for the homepage film: these options start crossed out, and keys are ignored
  stillCrossed?: number[]
}

const Options = ({ options, clickedOption, setClickedOption, questionIndex, score, lock, finished, reveal, canCrossOut, onFinishedClick, stillCrossed }: Props) => {
  // Already in display order (displayOptions): persisted answers in
  // localStorage reference optionIndex within THIS array.
  const sortedOptions = options

  // Whether this question has been answered before. Derived from the answer
  // data rather than navigation direction, so returning to a question that was
  // SKIPPED still scores, while returning to an answered one never re-scores.
  // `lock` stays as a synchronous latch against two clicks inside one render.
  const alreadyAnswered = clickedOption.some(p => p.questionIndex === questionIndex)

  // Options the student has ruled out. Visual only: never scored or saved, and
  // Format remounts this component on every move, which clears them
  const [crossed, setCrossed] = useState<ReadonlySet<number>>(() => new Set(stillCrossed))

  const toggleCross = (optionIndex: number) => {
    // Same as an option tap on a finished paper: bring the results back
    if (finished.current) {
      onFinishedClick?.()
      return
    }
    setCrossed(prev => {
      const next = new Set(prev)
      if (!next.delete(optionIndex)) next.add(optionIndex)
      return next
    })
  }

  const optionClick = (questionIndex: number, optionIndex: number, val: option) => {
    // Read-only after Finish so the score can't drift from the recorded attempt;
    // a tap brings the results back instead of silently doing nothing
    if (finished.current) {
      onFinishedClick?.()
      return
    }
    if (!alreadyAnswered && !lock.current && val.bool) score.current += 1
    lock.current = true

    setClickedOption(prev => {
      const existing = prev.find(p => p.questionIndex === questionIndex)

      if (existing) {
        if (!existing.optionIndex.includes(optionIndex)) {
          // Update existing question with new option
          return prev.map(p =>
            p.questionIndex === questionIndex
              ? { ...p, optionIndex: [...p.optionIndex, optionIndex] }
              : p
          )
        }
        return prev // Option already exists, do nothing
      } else {
        // New question entry
        return [...prev, { questionIndex, optionIndex: [optionIndex] }]
      }
    })
  }

  // Re-registered every render so the handler never scores against stale
  // alreadyAnswered / clickedOption values.
  useEffect(() => {
    if (stillCrossed) return
    const onKey = (e: KeyboardEvent) => {
      if (isQuizKeyBlocked(e)) return
      const i = optionIndexForKey(e.key, sortedOptions.length)
      if (i === null) return
      e.preventDefault()
      optionClick(questionIndex, i, sortedOptions[i])
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  })

  return (
    <div className="flex flex-col gap-[0.6rem]">
      {
        sortedOptions.map((val, optionIndex) => {
          const picked = clickedOption.some(obj => obj.questionIndex == questionIndex && obj.optionIndex.includes(optionIndex))
          const struck = crossed.has(optionIndex) && !picked
          const letter = optionLetter(optionIndex)
          return (
            <div className="relative" key={`${optionIndex}-${val.option}`}>
              {/* pr-12 stays on when the × goes, so the text doesn't reflow */}
              <button className={cn("w-full focus:outline-none focus-visible:ring flex items-start gap-3 text-left py-3 pl-5 pr-12 text-base sm:text-lg bg-accent rounded-lg cursor-pointer", reveal && val.bool && "bg-[#66BB6A]", picked && (val.bool ? "bg-[#66BB6A]" : "bg-[#E74C3C]"))} onClick={() => optionClick(questionIndex, optionIndex, val)}>
                <span aria-hidden="true" className={cn("shrink-0 mt-0.5 grid place-items-center size-6 rounded-md bg-background/80 text-xs font-semibold text-muted-foreground", struck && "opacity-50")}>
                  {letter}
                </span>
                {/* min-w-0 + break-words: a long unbroken word ("phosphoribosyltransferase") wraps instead of running under the × */}
                <span className={cn("min-w-0 break-words", struck && "line-through opacity-50")}>
                  {val.option}
                  <span className={cn("hidden px-5 text-sm", reveal && val.bool && "block", picked && "block")}>
                    {val.explanation}
                  </span>
                </span>
              </button>
              {
                canCrossOut && !picked
                  ? (
                    // after:-inset-2 widens the tap target to 48px without changing the look:
                    // a near miss would otherwise land on the option and answer it for good
                    <button
                      type="button"
                      onClick={() => toggleCross(optionIndex)}
                      aria-pressed={crossed.has(optionIndex)}
                      // Fixed label: aria-pressed says whether it's crossed out
                      aria-label={`Cross out option ${letter}`}
                      title={crossed.has(optionIndex) ? "Restore" : "Cross out"}
                      className="absolute top-2 right-2 grid place-items-center size-8 rounded-full after:absolute after:-inset-2 text-muted-foreground hover:bg-input cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )
                  : null
              }
            </div>
          )
        })
      }
    </div>
  )
}

export default Options
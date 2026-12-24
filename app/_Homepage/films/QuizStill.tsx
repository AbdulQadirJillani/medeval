import { useRef } from "react"
import Footer from "@/app/_QAFormat/Footer"
import Header from "@/app/_QAFormat/Header"
import Options from "@/app/_QAFormat/Options"
import ProgressMap from "@/app/_QAFormat/ProgressMap"
import Question from "@/app/_QAFormat/Question"
import { displayOptions, QuestionStatus } from "@/app/_QAFormat/quizLogic"
import type { Quiz } from "@/app/_QAFormat/types"
import styles from "./films.module.css"

type Props = {
  q: Quiz[number],
  index: number,
  statuses: QuestionStatus[],
  // Positions in the order shown on screen
  picked?: number[],
  marked?: number[],
  crossed?: number[]
}

const noop = () => {}
const NONE: number[] = []

// The quiz screen at one moment, made of the quiz's own components (laid out as in Format)
const QuizStill = ({ q, index, statuses, picked = NONE, marked = NONE, crossed = NONE }: Props) => {
  const score = useRef(0)
  const lock = useRef(false)
  const finished = useRef(false)
  const options = displayOptions(q)
  const solved = picked.some(i => options[i].bool)

  return (
    <div data-f="snap" className={styles.snap}>
      <div data-f="body" className="w-[80%] mx-auto pt-6">
        <Header questionOrigin={q.info.replace(/-/g, " ")} titleCase counterLabel={`${index + 1} / ${statuses.length}`} onOpenMap={noop} saved={false} onToggleSave={noop} copyText="" />
        <ProgressMap statuses={statuses} saved={[]} index={index} open={false} onOpenChange={noop} onJump={noop} />
        <div data-f="stem">
          <Question question={q.question} initialMarked={marked} />
        </div>
        <div data-f="options">
          <Options options={options} clickedOption={picked.length ? [{ questionIndex: index, optionIndex: picked }] : []} setClickedOption={noop} questionIndex={index} score={score} lock={lock} finished={finished} reveal={false} canCrossOut={!solved} stillCrossed={crossed} />
        </div>
        <div data-f="footer">
          <Footer canBack={index > 0} isLast={index + 1 >= statuses.length} finishLabel="Finish" Back={noop} Next={noop} Finish={noop} />
        </div>
      </div>
    </div>
  )
}

export default QuizStill

import { ReactNode, useMemo } from "react"
import { FinishBody } from "@/app/_QAFormat/FinishModal"
import { displayOptions, QuestionStatus } from "@/app/_QAFormat/quizLogic"
import { ResumeBody } from "@/app/_QAFormat/ResumeModal"
import DialogStill from "./DialogStill"
import Film from "./Film"
import QuizStill from "./QuizStill"
import type { PapersSample } from "./papersSample"
import { clamp, ease, lerp, out, Point, pulse, Script, seg, show } from "./stage"
import styles from "./films.module.css"

const noop = () => {}
const YEAR = "/PastPapers/1st-year"
// Stills of the question being answered: opened, resumed, highlighted, crossed out, wrong, right
const STEPS = 6

const PARTS: [number, number][][] = [[[0, 2.6]], [[2.6, 5.7], [7.5, 15.8]], [[5.7, 7.5]], [[15.8, 20]]]

const script: Script = stage => {
  const year = stage.get("year"), quiz = stage.get("quiz"), count = stage.get("count"), number = count.querySelector("b")!
  const phone = stage.window < 768
  const yearW = phone ? 390 : stage.window < 1024 ? 700 : stage.window < 1280 ? 960 : 1240
  year.style.width = `${yearW}px`
  quiz.style.width = `${phone ? 390 : 860}px`

  const chip = year.querySelector<HTMLElement>('a[href$="/cardiovascular/2022"]')
  const compiled = year.querySelector<HTMLElement>('a[href$="/cardiovascular/compiled"]')
  const cards = [...year.querySelectorAll<HTMLElement>("section")], card = chip?.closest("section")

  const snaps = [...quiz.querySelectorAll<HTMLElement>('[data-f="snap"]')], run = snaps.length - STEPS
  const part = (i: number, name: string) => snaps[i].querySelector<HTMLElement>(`[data-f="${name}"]`)
  const options = (i: number) => [...snaps[i].querySelectorAll<HTMLElement>('[data-f="options"] > div > div > button:first-child')]
  const stem = part(1, "stem"), body = part(1, "body")!, shown = options(1)
  // Read off the stills, so the pointer always taps what changes next
  const word = snaps[1].querySelector<HTMLElement>(`[data-i="${snaps[2].querySelector<HTMLElement>("mark [data-i]")?.dataset.i}"]`)
  const cross = [...snaps[2].querySelectorAll<HTMLElement>('[data-f="options"] [aria-pressed]')][options(3).findIndex(o => o.querySelector(".line-through"))]
  const wrong = options(3)[Number(quiz.dataset.wrong)], right = options(4)[Number(quiz.dataset.right)]
  const next = part(5, "footer")?.querySelector<HTMLElement>("button:last-of-type")
  quiz.style.height = `${body.offsetHeight + 90}px`

  const dialog = (name: string) => {
    const el = stage.get(name)
    return { el, overlay: el.querySelector<HTMLElement>('[data-f="overlay"]')!, box: el.querySelector<HTMLElement>('[data-f="box"]')! }
  }
  const resume = dialog("resume"), done = dialog("done"), resumeButton = resume.box.querySelector("button")
  const ring = done.box.querySelectorAll("circle")[1], percent = done.box.querySelector("text")
  const round = Number(ring?.getAttribute("stroke-dasharray")), score = Number(done.el.parentElement?.querySelector<HTMLElement>("[data-score]")?.dataset.score)

  const popup = (d: typeof resume, v: number) => {
    show(d.el, v)
    d.box.style.transform = `scale(${lerp(0.93, 1, out(v))})`
  }
  const whole = { x: quiz.offsetWidth * 0.1, y: 14, w: quiz.offsetWidth * 0.8, h: body.offsetHeight - 14 }
  const page = phone ? { x: 0, y: 40, w: yearW, h: 700 } : { x: 0, y: 60, w: yearW, h: 900 }

  return (t, clock) => {
    // The year page, tilted, behind the count
    show(year, (1 - seg(t, 5.75, 6.15)) * lerp(0.2, 1, seg(t, 1.9, 2.7)))
    cards.forEach((c, i) => {
      const p = out(seg(t, 0.1 + i * 0.13, 0.9 + i * 0.13))
      c.style.transform = `translateY(${(1 - p) * 160}px)`
      c.style.opacity = String(p)
    })
    const y = stage.camera(year, t, [
      [0, 0, page, { rx: 34, rz: -13 + Math.sin(clock * 0.35) * 2, zoom: phone ? 1.05 : 1.12, fitWidth: true, pad: 0 }],
      [2.5, 3.9, card, { pad: 26 }],
      [5.5, 6.2, chip, { pad: 60 }],
    ])
    show(count, pulse(t, 0.15, 2.5, 0.4))
    number.textContent = Math.round(Number(count.dataset.total) * out(seg(t, 0.2, 1.7))).toLocaleString("en-US")
    if (compiled) compiled.style.filter = t > 4.05 && t < 4.7 ? "brightness(1.15)" : ""
    chip?.classList.toggle("border-brand", t > 4.95 && t < 6.2)

    // The quiz: one still at a time, then a quick run to the last question
    const ran = clamp((t - 13.35) / 2.35) ** 0.75 * run, at = Math.min(run - 1, Math.floor(ran))
    const step = [7.35, 8.55, 10, 11, 12.1, 13.35].findIndex(end => t < end)
    const current = step === -1 ? STEPS + at : step
    snaps.forEach((s, i) => { s.style.visibility = i === current && t > 5.7 ? "inherit" : "hidden" })
    if (current >= STEPS) {
      const f = out(clamp((ran - at) * 1.6)), s = part(current, "stem")!
      s.style.transform = `translateX(${(1 - f) * 70}px)`
      s.style.opacity = String(0.25 + f * 0.75)
    }
    show(quiz, seg(t, 5.75, 6.2))
    const q = stage.camera(quiz, t, [
      [0, 0, whole, { pad: 18, zoom: 0.82, rx: 10 }],
      [5.75, 6.5, whole, { pad: 18 }],
      [7.4, 8.1, [stem, shown[1]], { pad: 18 }],
      [8.8, 9.5, shown, { pad: 22 }],
      [12.5, 13.1, whole, { pad: 18 }],
    ])
    popup(resume, pulse(t, 6.1, 7.45, 0.22))
    popup(done, seg(t, 15.85, 16.07))
    const p = ease(seg(t, 16.05, 17.3)) * score
    ring?.setAttribute("stroke-dashoffset", String(round * (1 - p)))
    if (percent) percent.textContent = `${Math.round(p * 100)}%`

    const inYear = (e: HTMLElement | null, fy = 0.5) => stage.at(e, year, y, 0.5, fy)
    const inQuiz = (e: HTMLElement | null | undefined, fx = 0.5) => stage.at(e, quiz, q, fx)
    // The popup is centred on the stage by a transform, which offsets don't include
    const onResume: Point = [stage.w / 2, stage.h / 2 - resume.box.offsetHeight / 2 + (resumeButton ? resumeButton.offsetTop + resumeButton.offsetHeight * 0.55 : 0)]
    stage.pointer(t, [
      [3.3, [stage.w * 0.9, stage.h * 1.05]],
      [4.15, inYear(compiled)], [4.5, inYear(compiled)],
      [5.1, inYear(chip, 0.6)], [5.75, inYear(chip, 0.6)],
      [6.7, onResume], [7.4, onResume],
      [8.25, inQuiz(word)], [8.9, inQuiz(word)],
      [9.7, inQuiz(cross)], [10.1, inQuiz(cross)],
      [10.75, inQuiz(wrong)], [11.2, inQuiz(wrong)],
      [11.85, inQuiz(right)], [12.3, inQuiz(right)],
      [13.1, inQuiz(next)], [14, inQuiz(next)],
    ], [5.45, 7.2, 8.5, 9.95, 10.95, 12.05, 13.3], Math.min(seg(t, 3.4, 3.7), 1 - seg(t, 13.7, 14)))
  }
}

// year: the 1st Year page, rendered on the server
const PapersFilm = ({ sample, year }: { sample: PapersSample, year: ReactNode }) => {
  const { stills, right, wrong, score, resumed } = useMemo(() => {
    const [first, star, ...run] = sample.questions
    const options = displayOptions(star.q)
    const right = options.findIndex(o => o.bool)
    const others = options.flatMap((o, i) => o.bool ? [] : [i])
    const wrong = others.at(-1)!, crossed = [others.at(-2)!]
    const words = star.q.question.split(/\s+/)
    const marked = [words.reduce((best, w, i) => w.length > words[best].length ? i : best, 0)]

    // A made-up but believable attempt: about five in six right, and the star question wrong first
    const result = (i: number): QuestionStatus => i === 3 || i === star.index || (i > star.index && i % 6 === 2) ? "wrong" : "right"
    const upTo = (n: number) => Array.from({ length: sample.paperLength }, (_, i): QuestionStatus => i < n ? result(i) : "unanswered")
    const answer = ({ index, q }: typeof first) => {
      const o = displayOptions(q), good = o.findIndex(x => x.bool)
      return result(index) === "right" ? [good] : [o.findLastIndex(x => !x.bool), good]
    }
    const before = upTo(star.index), after = upTo(star.index + 1), all = upTo(sample.paperLength)
    return {
      right, wrong,
      resumed: { question: star.index + 1, right: before.filter(s => s === "right").length, answered: star.index },
      score: all.filter(s => s === "right").length,
      stills: [
        { ...first, statuses: before, picked: answer(first) },
        { ...star, statuses: before },
        { ...star, statuses: before, marked },
        { ...star, statuses: before, marked, crossed },
        { ...star, statuses: after, marked, crossed, picked: [wrong] },
        { ...star, statuses: after, marked, crossed, picked: [wrong, right] },
        ...run.map(r => ({ ...r, statuses: upTo(r.index + 1), picked: answer(r) })),
      ],
    }
  }, [sample])

  return (
    <Film script={script} length={20} still={12.4} parts={PARTS} label="Film: a past paper is opened, resumed and answered, ending on the results">
      <div data-f="year" className={styles.sheet}>{year}</div>
      <div data-f="quiz" data-right={right} data-wrong={wrong} className={styles.sheet}>
        {stills.map((s, i) => <QuizStill key={i} {...s} />)}
      </div>
      <DialogStill name="resume">
        <ResumeBody {...resumed} />
      </DialogStill>
      <DialogStill name="done">
        <FinishBody
          score={score} totalQuestions={sample.paperLength} missedCount={sample.paperLength - score}
          next={{ href: `${YEAR}/cardiovascular/2023`, label: "Next paper: 2023" }} back={{ href: YEAR, label: "Back to 1st Year" }}
          onClose={noop} Retake={noop} onReview={noop}
        />
      </DialogStill>
      <div data-f="count" data-total={sample.totalQuestions} data-score={score / sample.paperLength} className={styles.count}>
        <b className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500" />
        <span>past-paper questions</span>
      </div>
    </Film>
  )
}

export default PapersFilm

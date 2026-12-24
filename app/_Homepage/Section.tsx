"use client"

import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { CircleCheckBig } from "lucide-react";
import { cn } from "@/lib/utils";
import { FilmContext } from "./films/context";

type Props = {
  list: string[],
  heading: string,
  index: number,
  // The section's film, one part per bullet
  children: ReactNode,
};

const Section = ({ list, heading, index, children }: Props) => {
  const isReversed = index % 2 !== 0; // Reverse layout for odd sections
  const frame = useRef<HTMLDivElement>(null)
  const seek = useRef<((part: number) => void) | null>(null)
  const [near, setNear] = useState(false)
  const [part, setPart] = useState(-1)
  const film = useMemo(() => ({ setPart, setSeek: (s: typeof seek.current) => { seek.current = s } }), [])

  // The film's code and pictures load only once the section is about to be seen
  useEffect(() => {
    if (!frame.current) return
    const observer = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setNear(true)
      observer.disconnect()
    }, { rootMargin: "200px" })
    observer.observe(frame.current)
    return () => observer.disconnect()
  }, [])

  return (
    <section
      className={`relative w-[85%] mx-auto grid gap-5 sm:gap-10 py-6 sm:grid-cols-2 items-center ${isReversed ? "sm:flex-row-reverse" : ""
        }`}
    >
      {/* Text Section */}
      <div
        className={`space-y-5 animate-fadeIn ${isReversed ? "sm:order-2" : "sm:order-1"
          }`}
      >
        {/* Heading */}
        <h1 className="w-fit text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500">
          {heading}
        </h1>

        {/* Features List: the point the film is showing lights up, and tapping one jumps to it */}
        <ul className="space-y-3 text-sm sm:text-base lg:text-lg text-muted-foreground">
          {list.map((point, idx) => (
            <li key={idx}>
              <button
                type="button"
                onClick={() => seek.current?.(idx)}
                className={cn("flex items-center gap-2 text-left rounded-md cursor-pointer transition-colors duration-200 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand", idx === part && "text-primary")}
              >
                <CircleCheckBig className={cn("w-5 h-5 shrink-0 transition-colors duration-200", idx === part ? "text-brand" : "text-primary")} />
                <span>{point}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Film Section */}
      <div
        className={`relative animate-fadeIn delay-150 ${isReversed ? "sm:order-1" : "sm:order-2"
          }`}
      >
        <div
          ref={frame}
          className="relative aspect-[4/5] sm:aspect-[4/3] rounded-xl overflow-hidden shadow-accent shadow-xl ring-1 ring-border bg-linear-135 from-[#d5f4fb] via-[#e9defc] via-55% to-[#fcdcec] dark:from-[#0a3444] dark:via-[#271746] dark:to-[#45152f]"
        >
          <FilmContext value={film}>{near && children}</FilmContext>
        </div>
      </div>
    </section>
  )
}

export default Section;

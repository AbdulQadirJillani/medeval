import { createContext } from "react"

type Seek = (part: number) => void

// Links a section's bullets to its film: the film reports which bullet's part is
// playing, and hands over seek so a bullet can jump to its part
export const FilmContext = createContext<{
  setPart: (part: number) => void,
  setSeek: (seek: Seek | null) => void
}>({ setPart: () => {}, setSeek: () => {} })

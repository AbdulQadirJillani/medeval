"use client"

import dynamic from "next/dynamic"

// Each film is its own chunk, fetched only when its section is about to scroll into view
export const PapersFilm = dynamic(() => import("./PapersFilm"), { ssr: false })
export const BooksFilm = dynamic(() => import("./BooksFilm"), { ssr: false })
export const MapsFilm = dynamic(() => import("./MapsFilm"), { ssr: false })

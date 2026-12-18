import PastPaper from "@/app/(PastPapers)/PastPaper"
import { yearMetadata } from "@/lib/metadata"

const ANNUAL = "2nd-year"

export const metadata = yearMetadata(ANNUAL)

export default function page() {
  return <PastPaper annual={ANNUAL} />
}

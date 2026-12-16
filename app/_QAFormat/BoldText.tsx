import { boldRuns } from "./richText"

// Text with **bold** runs, as React nodes (never HTML)
const BoldText = ({ text }: { text: string }) => (
  <>{boldRuns(text).map((r, i) => r.bold ? <strong key={i} className="font-semibold">{r.text}</strong> : r.text)}</>
)

export default BoldText

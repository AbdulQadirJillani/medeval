import { ReactNode } from "react"
import { XIcon } from "lucide-react"
import { Dialog, dialogCloseClass, dialogContentClass, dialogOverlayClass } from "@/components/ui/dialog"
import styles from "./films.module.css"

// A dialog as it looks when open, drawn in place: a real one would take the
// homepage's focus and lock its scrolling. <Dialog> only gives DialogTitle its context.
const DialogStill = ({ name, children }: { name: string, children: ReactNode }) => (
  <Dialog>
    <div data-f={name} className={styles.dialog}>
      <div data-f="overlay" className={dialogOverlayClass} />
      <div data-f="box" className={dialogContentClass}>
        {children}
        <span className={dialogCloseClass}><XIcon /></span>
      </div>
    </div>
  </Dialog>
)

export default DialogStill

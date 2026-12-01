import { useToast } from "../../hooks/useToast"
import { ToastContainer } from "./toast"

export function Toaster() {
  const { toasts, removeToast } = useToast()

  return (
    <ToastContainer 
      toasts={toasts} 
      onClose={removeToast}
    />
  )
}

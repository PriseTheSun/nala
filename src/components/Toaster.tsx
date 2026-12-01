import {
  CircleCheck,
  CircleX,
  Info,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";
import { Toaster as Sonner } from "sonner";
import { useTheme } from "../lib/theme";
export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={resolvedTheme}
      position="bottom-left"
      closeButton
      offset={24}
      mobileOffset={16}
      className="nala-toaster"
      containerAriaLabel="Notificações"
      icons={{
        success: <CircleCheck size={18} />,
        error: <CircleX size={18} />,
        info: <Info size={18} />,
        warning: <TriangleAlert size={18} />,
        loading: <LoaderCircle size={18} className="toast-spinner" />,
      }}
      toastOptions={{
        duration: 5000,
        closeButtonAriaLabel: "Fechar notificação",
        classNames: {
          toast: "nala-toast",
          title: "nala-toast-title",
          description: "nala-toast-description",
          actionButton: "nala-toast-action",
          cancelButton: "nala-toast-cancel",
        },
      }}
    />
  );
}

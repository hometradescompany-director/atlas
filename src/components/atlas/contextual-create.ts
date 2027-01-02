import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { contextualCreation, type CreationId } from "@/contracts/reality-generator/contextual-create";
const EVENT = "atlas:context-create";
export function useContextCreateAction(id: CreationId, open: () => void) {
  useEffect(() => {
    const listener = (event: Event) => {
      if (!(event instanceof CustomEvent) || event.detail !== id) return;
      event.preventDefault(); // handler acknowledged; never implies persistence
      open();
    };
    window.addEventListener(EVENT, listener);
    return () => window.removeEventListener(EVENT, listener);
  }, [id, open]);
}
export function useContextualCreate(path: string) {
  const navigate = useNavigate();
  const action = contextualCreation(path);
  return {
    label: action?.label ?? "No creation action registered for this screen",
    available: Boolean(action),
    run: () => {
      if (!action) { toast.info("No creation action registered for this screen."); return; }
      if (action.mode === "route" && action.id === "quote") { void navigate({ to: "/quotes/new" }); return; }
      const unhandled = window.dispatchEvent(new CustomEvent(EVENT, { detail: action.id, cancelable: true }));
      if (unhandled) toast.error("Creation form unavailable. Check page access and load state.");
    },
  };
}

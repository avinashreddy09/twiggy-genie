import { useChat } from "@/hooks/useChat";
export default function LiveAnnouncer() { const { announce } = useChat(); return <div aria-live="polite" className="sr-only">{announce}</div>; }

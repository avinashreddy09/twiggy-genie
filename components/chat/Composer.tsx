import { useState } from "react";
import { useChat } from "@/hooks/useChat";
import Button from "@/components/ui/Button";
export default function Composer() {
  const { send, busy } = useChat();
  const [text, setText] = useState("");
  return <form className="flex gap-2 py-4" onSubmit={(e) => { e.preventDefault(); if (!busy) { send(text); setText(""); } }}>
    <input id="composer" aria-label="Message Genie" value={text} onChange={(e) => setText(e.target.value)} placeholder="What do you want to eat?"
      className="min-h-11 min-w-0 flex-1 rounded-control border border-control bg-surface px-3 placeholder:text-muted" />
    <Button type="submit" disabled={busy || !text.trim()}>Send</Button>
  </form>;
}

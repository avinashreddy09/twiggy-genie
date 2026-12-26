import { motion } from "framer-motion";
import { useChat } from "@/hooks/useChat";
import { useAutoScroll } from "@/hooks/useAutoScroll";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";
import ToolCallCard from "@/components/tools/ToolCallCard";
import { enter } from "@/lib/motion";
export default function MessageList() {
  const { messages, typing, stream } = useChat();
  const { box, content, away, onScroll, toLatest } = useAutoScroll();
  if (process.env.NODE_ENV !== "production") (window as any).__listRenders = ((window as any).__listRenders ?? 0) + 1;
  return <div className="relative min-h-0 flex-1">
    <div ref={box} onScroll={onScroll} tabIndex={0} aria-label="Conversation" className="h-full overflow-y-auto py-6">
      <div ref={content} className="flex flex-col gap-4">
        {messages.map((m) => <motion.div key={m.id} layout="position" {...enter}>
          {m.tool ? <ToolCallCard {...m.tool} /> : <MessageBubble id={m.id} user={m.role === "user"} stream={stream} />}
        </motion.div>)}
        {typing && <TypingIndicator />}
      </div>
    </div>
    {away && <button onClick={toLatest} className="absolute bottom-2 left-1/2 min-h-11 -translate-x-1/2 rounded-full border border-control bg-raised px-4 text-sm">↓ Latest</button>}
  </div>;
}

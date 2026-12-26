import { useChat } from "@/hooks/useChat";
import EmptyState from "@/components/empty/EmptyState";
import MessageList from "./MessageList";
import Composer from "./Composer";
export default function ChatColumn() {
  const { messages } = useChat();
  return <main className="mx-auto flex h-full max-w-[720px] flex-col px-4">{messages.length ? <MessageList /> : <EmptyState />}<Composer /></main>;
}

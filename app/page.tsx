import { ChatProvider } from "@/hooks/useChat";
import ChatShell from "@/components/chat/ChatShell";
export default function Page() { return <ChatProvider><ChatShell /></ChatProvider>; }

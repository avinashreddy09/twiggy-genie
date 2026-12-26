import { memo } from "react";
import StreamingText, { type Stream } from "./StreamingText";
function MessageBubble({ id, user, stream }: { id: string; user: boolean; stream: Stream }) {
  return <div className={`w-fit max-w-[85%] rounded-bubble px-4 py-3 leading-relaxed ${user ? "ml-auto bg-raised" : "bg-surface"}`}>
    <StreamingText id={id} stream={stream} />
  </div>;
}
export default memo(MessageBubble);

import { useCallback, useSyncExternalStore } from "react";
export type Stream = { get: (id: string) => string; subscribe: (id: string, fn: () => void) => () => void };
export default function StreamingText({ id, stream }: { id: string; stream: Stream }) {
  const sub = useCallback((fn: () => void) => stream.subscribe(id, fn), [id, stream]);
  const text = useSyncExternalStore(sub, () => stream.get(id), () => "");
  // the mock-order confirmation has no streamed text
  return <span>{text || (id.startsWith("placed") ? "Order placed (mock). Nothing was charged." : "")}</span>;
}

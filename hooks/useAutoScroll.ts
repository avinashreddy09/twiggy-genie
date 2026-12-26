import { useCallback, useEffect, useRef, useState } from "react";
export function useAutoScroll() {
  const box = useRef<HTMLDivElement>(null), content = useRef<HTMLDivElement>(null);
  const pinned = useRef(true), lastTop = useRef(0);
  const [away, setAway] = useState(false);
  const toLatest = useCallback(() => { pinned.current = true; setAway(false); box.current!.scrollTop = box.current!.scrollHeight; }, []);
  const onScroll = useCallback(() => {
    const el = box.current!, near = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    // only an upward scroll unpins, so reflow on resize keeps following
    if (near) pinned.current = true; else if (el.scrollTop < lastTop.current) pinned.current = false;
    lastTop.current = el.scrollTop; setAway(!pinned.current);
  }, []);
  useEffect(() => {
    const ro = new ResizeObserver(() => { if (pinned.current) box.current!.scrollTop = box.current!.scrollHeight; });
    ro.observe(content.current!); ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  return { box, content, away, onScroll, toLatest };
}

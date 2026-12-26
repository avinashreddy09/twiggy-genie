import dynamic from "next/dynamic";
import SuggestionChips from "./SuggestionChips";
const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });
export default function EmptyState() {
  return <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 overflow-y-auto text-center">
    <div aria-hidden className="h-56 w-full shrink-0"><HeroScene /></div>
    <h1 className="font-display text-[32px] leading-9 sm:text-[40px] sm:leading-[44px]">What are you hungry for?</h1>
    <SuggestionChips />
  </div>;
}

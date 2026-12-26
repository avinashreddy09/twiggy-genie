import { useChat } from "@/hooks/useChat";
export default function SuggestionChips() {
  const { send } = useChat();
  return <div className="flex flex-wrap justify-center gap-2">{["Dinner under ₹400", "Something vegetarian", "Get me a biryani", "Hinglish: mujhe ek spicy dosa chahiye", "Tanglish: oru spicy dosai venum", "Tenglish: naaku oka spicy dosa kavali", "Manglish: enikku oru spicy dosa venam", "Marathi: mala ek spicy dosa pahije", "Kanglish: nanage ondu spicy dosa beku"].map((t) =>
    <button key={t} onClick={() => send(t)} className="min-h-11 rounded-control border border-control px-4 text-sm">{t}</button>)}</div>;
}

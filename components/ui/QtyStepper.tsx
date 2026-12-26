export default function QtyStepper({ name, qty, onChange }: { name: string; qty: number; onChange: (q: number) => void }) {
  const cls = "h-11 w-11 rounded-control border border-control-ink";
  return <div className="flex items-center gap-2">
    <button className={cls} aria-label={`Remove one ${name}`} onClick={() => onChange(qty - 1)}>−</button>
    <span className="w-5 text-center tabular-nums">{qty}</span>
    <button className={cls} aria-label={`Add one ${name}`} onClick={() => onChange(qty + 1)}>+</button>
  </div>;
}

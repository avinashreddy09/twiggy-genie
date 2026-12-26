export default function VegMark({ veg }: { veg: boolean }) {
  return <span role="img" aria-label={veg ? "Vegetarian" : "Non-vegetarian"} className={`inline-grid h-3.5 w-3.5 shrink-0 place-items-center border ${veg ? "border-success-ink" : "border-error-ink"}`}>
    <span className={`h-1.5 w-1.5 ${veg ? "rounded-full bg-success-ink" : "bg-error-ink"}`} />
  </span>;
}

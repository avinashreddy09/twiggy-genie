export default function Button({ className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...p} className={`min-h-11 rounded-control bg-saffron px-4 text-sm font-medium text-ink disabled:opacity-40 ${className}`} />;
}

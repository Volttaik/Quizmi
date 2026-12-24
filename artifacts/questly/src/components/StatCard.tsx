import type { LucideIcon } from "lucide-react";

export default function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "default",
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  hint?: string;
  tone?: "default" | "good" | "warn";
}) {
  const toneClasses =
    tone === "good"
      ? "bg-success/10 text-success"
      : tone === "warn"
        ? "bg-warning/15 text-warning"
        : "bg-accent-soft text-accent-soft-foreground";

  return (
    <div className="soft-card soft-card-hover rounded-[5px] p-5">
      <div className={"mb-4 inline-flex h-10 w-10 items-center justify-center rounded-[5px] " + toneClasses}>
        <Icon className="h-5 w-5" strokeWidth={2} />
      </div>
      <p className="text-2xl font-extrabold leading-none tracking-tight text-card-foreground">{value}</p>
      <p className="mt-1.5 text-xs font-semibold text-muted-foreground">{label}</p>
      {hint && <p className="mt-0.5 text-[11px] text-muted-foreground/80">{hint}</p>}
    </div>
  );
}

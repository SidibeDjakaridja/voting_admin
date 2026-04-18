import type { LucideIcon } from "lucide-react";

interface StatsCardProps {
  label: string;
  value: string | number;
  suffix?: string;
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
}

export default function StatsCard({
  label,
  value,
  suffix,
  icon: Icon,
  iconColor = "text-emerald-500",
  iconBg = "bg-emerald-50",
}: StatsCardProps) {
  return (
    <div className="flex items-start justify-between rounded-xl border border-[#e5e5e5] bg-white p-5">
      <div>
        <p className="text-sm text-[#71717a]">{label}</p>
        <p className="mt-1 text-2xl font-bold text-[#09090b]">
          {typeof value === "number" ? value.toLocaleString("fr-FR") : value}
          {suffix && (
            <span className="ml-1 text-sm font-normal text-[#a1a1aa]">
              {suffix}
            </span>
          )}
        </p>
      </div>
      <div className={`rounded-lg p-2.5 ${iconBg}`}>
        <Icon className={`h-5 w-5 ${iconColor}`} />
      </div>
    </div>
  );
}

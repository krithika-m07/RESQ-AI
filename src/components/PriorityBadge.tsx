import { AlertOctagon, AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import type { PriorityLevel } from '../types/resq';

interface PriorityBadgeProps {
  level: PriorityLevel;
  size?: 'sm' | 'md' | 'lg';
}

const PRIORITY_STYLES: Record<
  PriorityLevel,
  {
    wrapper: string;
    icon: typeof AlertOctagon;
    label: string;
  }
> = {
  Low: {
    wrapper: 'bg-sky-950/70 text-sky-200 border-sky-700/60',
    icon: Info,
    label: 'Low Priority',
  },
  Medium: {
    wrapper: 'bg-amber-950/70 text-amber-200 border-amber-600/60',
    icon: AlertTriangle,
    label: 'Medium Priority',
  },
  High: {
    wrapper: 'bg-orange-950/80 text-orange-200 border-orange-500/70',
    icon: ShieldAlert,
    label: 'High Priority',
  },
  Critical: {
    wrapper: 'bg-red-950/85 text-red-200 border-red-500/80',
    icon: AlertOctagon,
    label: 'Critical Priority',
  },
};

export function PriorityBadge({ level, size = 'md' }: PriorityBadgeProps) {
  const cfg = PRIORITY_STYLES[level] ?? PRIORITY_STYLES.Medium;
  const Icon = cfg.icon;

  const sizeClasses =
    size === 'lg'
      ? 'px-3.5 py-2 text-sm gap-2'
      : size === 'sm'
      ? 'px-2 py-0.5 text-xs gap-1.5'
      : 'px-2.5 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-semibold border rounded-md whitespace-nowrap shrink-0 ${cfg.wrapper} ${sizeClasses}`}
    >
      <Icon className={size === 'lg' ? 'w-4 h-4 shrink-0' : 'w-3.5 h-3.5 shrink-0'} aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

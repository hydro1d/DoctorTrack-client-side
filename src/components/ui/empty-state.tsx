import type { LucideIcon } from 'lucide-react';
import { Button } from './button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-border/90 bg-surface px-6 py-14 text-center shadow-card">
      <div className="relative flex h-20 w-28 items-center justify-center">
        <svg
          width="112"
          height="80"
          viewBox="0 0 112 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect
            x="10"
            y="14"
            width="92"
            height="54"
            rx="10"
            fill="#F8FAFC"
            stroke="#E2E8F0"
          />
          <rect x="22" y="26" width="38" height="5" rx="2.5" fill="#DBEAFE" />
          <rect x="22" y="38" width="60" height="4" rx="2" fill="#E2E8F0" />
          <rect x="22" y="48" width="44" height="4" rx="2" fill="#F1F5F9" />
          <circle cx="84" cy="24" r="14" fill="#EFF6FF" />
        </svg>
        <div className="absolute right-3 top-2 flex h-9 w-9 items-center justify-center rounded-full border border-blue-100 bg-surface text-brand shadow-sm">
          <Icon className="h-4 w-4" strokeWidth={2} />
        </div>
      </div>

      <h3 className="mt-4 font-heading text-base font-semibold text-ink">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-ink-muted">{description}</p>
      {actionLabel && onAction && (
        <Button className="mt-5" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

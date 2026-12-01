'use client';

import { X } from 'lucide-react';

export interface FilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

interface ActiveFilterChipsProps {
  chips: FilterChip[];
  onClearAll: () => void;
}

export function ActiveFilterChips({ chips, onClearAll }: ActiveFilterChipsProps) {
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 py-0.5">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
        Active filters
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={chip.onRemove}
            className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-brand-soft px-3 py-1 text-xs font-medium text-brand-hover hover:bg-blue-100 transition-colors cursor-pointer"
          >
            <span>{chip.label}</span>
            <X className="h-3 w-3 text-brand" aria-hidden="true" />
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onClearAll}
        className="text-xs font-medium text-brand hover:text-brand-hover hover:underline cursor-pointer"
      >
        Clear all
      </button>
    </div>
  );
}

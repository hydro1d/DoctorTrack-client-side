import * as React from 'react';
import { cn } from '@/lib/utils';
import type {
  AppointmentPaymentStatus,
  AppointmentStatus,
  PatientStatus,
  PaymentRecordStatus,
} from '@/types/api';

type BadgeVariant =
  | 'brand'
  | 'clinical'
  | 'amber'
  | 'emerald'
  | 'rose'
  | 'neutral';

const variantStyles: Record<BadgeVariant, string> = {
  brand: 'bg-brand-soft text-brand-hover ring-1 ring-inset ring-blue-600/15',
  clinical: 'bg-clinical-soft text-clinical ring-1 ring-inset ring-teal-600/20',
  amber: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20',
  emerald: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
  rose: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
  neutral: 'bg-slate-100 text-ink-body ring-1 ring-inset ring-slate-500/15',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  className,
  variant = 'neutral',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium leading-5 whitespace-nowrap',
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function PatientStatusBadge({ status }: { status: PatientStatus }) {
  const pillStyle =
    status === 'Recovered'
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
      : status === 'Follow-up'
        ? 'bg-amber-50 text-amber-700 ring-amber-600/20'
        : 'bg-blue-50 text-blue-700 ring-blue-600/20';

  const dotStyle =
    status === 'Recovered'
      ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.55)]'
      : status === 'Follow-up'
        ? 'bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.55)]'
        : 'bg-blue-600 shadow-[0_0_6px_rgba(37,99,235,0.55)]';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium leading-5 ring-1 ring-inset whitespace-nowrap',
        pillStyle
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', dotStyle)} />
      {status}
    </span>
  );
}

export function AppointmentStatusBadge({
  status,
}: {
  status: AppointmentStatus;
}) {
  const variant: BadgeVariant =
    status === 'Approved' || status === 'Completed'
      ? 'emerald'
      : status === 'Paid'
        ? 'clinical'
        : status === 'Pending' || status === 'Payment Pending'
          ? 'amber'
          : status === 'Declined' || status === 'Cancelled'
            ? 'rose'
            : 'neutral';

  return <Badge variant={variant}>{status}</Badge>;
}

export function PaymentStatusBadge({
  status,
}: {
  status: AppointmentPaymentStatus | PaymentRecordStatus;
}) {
  const variant: BadgeVariant =
    status === 'Paid'
      ? 'emerald'
      : status === 'Pending' || status === 'Unpaid'
        ? 'amber'
        : status === 'Failed' || status === 'Cancelled'
          ? 'rose'
          : 'neutral';

  return <Badge variant={variant}>{status}</Badge>;
}

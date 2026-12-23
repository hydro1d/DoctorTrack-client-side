import { cn } from '@/lib/utils';

export function DoctorTrackLogo({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#0D9488] shadow-sm">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 5V19M5 12H19"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="19" cy="5" r="2" fill="#99F6E4" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            'font-heading text-[17px] font-bold tracking-[-0.025em]',
            inverted ? 'text-white' : 'text-ink'
          )}
        >
          DoctTrack
          <span className={inverted ? 'text-sky-300' : 'text-brand'}>
            Appoint
          </span>
        </span>
        <span
          className={cn(
            'mt-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]',
            inverted ? 'text-blue-200/80' : 'text-ink-muted'
          )}
        >
          Care &amp; Booking
        </span>
      </div>
    </div>
  );
}

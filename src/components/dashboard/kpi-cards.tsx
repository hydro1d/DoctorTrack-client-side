'use client';

import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarPlus,
  Stethoscope,
  UserCheck,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { DashboardAnalytics } from '@/types/api';

function AnimatedNumber({
  value,
  decimals = 0,
}: {
  value: number;
  decimals?: number;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(shouldReduceMotion ? value : 0);

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const duration = 450;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, shouldReduceMotion]);

  if (decimals > 0) {
    return <>{display.toFixed(decimals)}</>;
  }
  return <>{Math.round(display)}</>;
}

interface KpiCardsProps {
  kpis?: DashboardAnalytics['kpis'];
  isLoading: boolean;
}

export function KpiCards({ kpis, isLoading }: KpiCardsProps) {
  const shouldReduceMotion = useReducedMotion();

  if (isLoading || !kpis) {
    return (
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-5">
            <div className="flex items-start justify-between">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-9 w-9 rounded-full" />
            </div>
            <Skeleton className="mt-4 h-8 w-20" />
            <Skeleton className="mt-3 h-3.5 w-32" />
          </Card>
        ))}
      </div>
    );
  }

  const trendPositive = kpis.admissionsTrendPercent >= 0;

  const itemMotion = (index: number) => ({
    initial: shouldReduceMotion ? false : { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: shouldReduceMotion ? 0 : 0.25,
      delay: shouldReduceMotion ? 0 : index * 0.05,
    },
  });

  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <motion.div {...itemMotion(0)}>
        <Link href="/doctors" className="group block h-full">
          <Card className="h-full p-5 transition-all duration-200 hover:border-[#BFDBFE] hover:shadow-card-hover">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-ink-muted">Total Doctors</p>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-brand">
                <Stethoscope className="h-4 w-4" strokeWidth={2} />
              </div>
            </div>
            <p className="mt-3 font-heading text-3xl font-bold tracking-[-0.025em] text-ink tabular-nums">
              <AnimatedNumber value={kpis.totalDoctors} />
            </p>
            <p className="mt-2.5 text-xs font-medium text-brand group-hover:text-brand-hover">
              View active specialists &rarr;
            </p>
          </Card>
        </Link>
      </motion.div>

      <motion.div {...itemMotion(1)}>
        <Link href="/patients" className="group block h-full">
          <Card className="h-full p-5 transition-all duration-200 hover:border-[#BFDBFE] hover:shadow-card-hover">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-ink-muted">Total Patients</p>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-clinical-soft text-clinical">
                <Users className="h-4 w-4" strokeWidth={2} />
              </div>
            </div>
            <p className="mt-3 font-heading text-3xl font-bold tracking-[-0.025em] text-ink tabular-nums">
              <AnimatedNumber value={kpis.totalPatients} />
            </p>
            <p className="mt-2.5 text-xs font-medium text-clinical">
              View registered cohort &rarr;
            </p>
          </Card>
        </Link>
      </motion.div>

      <motion.div {...itemMotion(2)}>
        <Card className="h-full p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">
              Avg Patients / Doctor
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-soft text-indigo">
              <UserCheck className="h-4 w-4" strokeWidth={2} />
            </div>
          </div>
          <p className="mt-3 font-heading text-3xl font-bold tracking-[-0.025em] text-ink tabular-nums">
            <AnimatedNumber value={kpis.avgPatientsPerDoctor} decimals={1} />
          </p>
          <p className="mt-2.5 text-xs text-ink-muted">
            Balanced practice caseload ratio
          </p>
        </Card>
      </motion.div>

      <motion.div {...itemMotion(3)}>
        <Card className="h-full p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">
              New Admissions (30D)
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CalendarPlus className="h-4 w-4" strokeWidth={2} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <p className="font-heading text-3xl font-bold tracking-[-0.025em] text-ink tabular-nums">
              <AnimatedNumber value={kpis.newAdmissions30d} />
            </p>
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                trendPositive
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {trendPositive ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {trendPositive ? '+' : ''}
              {kpis.admissionsTrendPercent}%
            </span>
          </div>
          <p className="mt-2.5 text-xs text-ink-muted tabular-nums">
            vs {kpis.prevAdmissions30d} in prior 30 days
          </p>
        </Card>
      </motion.div>
    </div>
  );
}

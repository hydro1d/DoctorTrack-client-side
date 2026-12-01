export interface WorkloadMeta {
  label: 'Light Load' | 'Balanced' | 'High Capacity';
  badgeVariant: 'clinical' | 'brand' | 'amber';
  barColorClass: string;
  percent: number;
}

export function getWorkloadMeta(patientCount: number): WorkloadMeta {
  const maxCapacity = 10;
  const percent = Math.min(100, Math.max(8, Math.round((patientCount / maxCapacity) * 100)));

  if (patientCount <= 3) {
    return {
      label: 'Light Load',
      badgeVariant: 'clinical',
      barColorClass: 'bg-[#0D9488]',
      percent: patientCount === 0 ? 4 : percent,
    };
  }

  if (patientCount <= 6) {
    return {
      label: 'Balanced',
      badgeVariant: 'brand',
      barColorClass: 'bg-[#2563EB]',
      percent,
    };
  }

  return {
    label: 'High Capacity',
    badgeVariant: 'amber',
    barColorClass: 'bg-[#D97706]',
    percent,
  };
}

'use client';

import { ReactNode } from 'react';

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info' | 'secondary';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-slate-100 text-slate-700',
  success: 'bg-green-100 text-green-700',
  warning: 'bg-amber-100 text-amber-700',
  error: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-700',
  secondary: 'bg-slate-100 text-slate-600',
};

export function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const getVariant = (): BadgeVariant => {
    switch (status) {
      case 'completed':
      case 'active':
      case 'success':
        return 'success';
      case 'pending':
      case 'in_progress':
      case 'running':
        return 'warning';
      case 'failed':
      case 'error':
        return 'error';
      case 'canceled':
      case 'cancelled':
        return 'secondary';
      case 'waiting_approval':
        return 'info';
      default:
        return 'default';
    }
  };

  const getLabel = (): string => {
    const labels: Record<string, string> = {
      pending: 'Pending',
      in_progress: 'In Progress',
      running: 'Running',
      waiting_approval: 'Waiting Approval',
      completed: 'Completed',
      failed: 'Failed',
      canceled: 'Canceled',
      active: 'Active',
    };
    return labels[status] || status;
  };

  return (
    <Badge variant={getVariant()} className={className}>
      {getLabel()}
    </Badge>
  );
}

export default Badge;

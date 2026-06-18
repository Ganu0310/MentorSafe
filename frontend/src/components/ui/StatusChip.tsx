import React from 'react';
import { cn } from '@/utils/cn';
import type { AlertStatus } from '@/types';
import { ALERT_STATUS_CONFIG } from '@/utils/constants';
import {
  AlertTriangle,
  UserCheck,
  Navigation,
  MapPin,
  AlertOctagon,
  CheckCircle,
  XCircle,
} from 'lucide-react';

interface StatusChipProps {
  status: AlertStatus;
  size?: 'sm' | 'md';
  className?: string;
}

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  AlertTriangle,
  UserCheck,
  Navigation,
  MapPin,
  AlertOctagon,
  CheckCircle,
  XCircle,
};

const statusClassMap: Record<AlertStatus, string> = {
  ACTIVE: 'status-active',
  RESPONDER_ASSIGNED: 'status-assigned',
  ON_THE_WAY: 'status-on-the-way',
  REACHED: 'status-reached',
  ESCALATED: 'status-escalated',
  CLOSED: 'status-closed',
  CANCELLED: 'status-cancelled',
  FALSE_ALARM: 'status-cancelled',
};

export const StatusChip: React.FC<StatusChipProps> = ({
  status,
  size = 'md',
  className,
}) => {
  const config = ALERT_STATUS_CONFIG[status];
  const Icon = iconMap[config.icon];

  return (
    <output
      className={cn(
        'status-chip',
        statusClassMap[status],
        size === 'sm' && 'text-2xs px-2 py-0.5',
        className
      )}
      aria-label={`Status: ${config.label}`}
    >
      {Icon && <Icon className={cn('w-3.5 h-3.5', size === 'sm' && 'w-3 h-3')} />}
      {config.label}
    </output>
  );
};

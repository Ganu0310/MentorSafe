import React from 'react';
import { cn } from '@/utils/cn';

type BadgeVariant = 'navy' | 'red' | 'green' | 'amber' | 'gray';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}

const dotColors: Record<BadgeVariant, string> = {
  navy: 'bg-navy-500',
  red: 'bg-emergency-500',
  green: 'bg-success-500',
  amber: 'bg-warning-500',
  gray: 'bg-charcoal-400',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'gray',
  dot = false,
  className,
}) => {
  return (
    <span className={cn('badge', `badge-${variant}`, className)}>
      {dot && (
        <span className={cn('w-1.5 h-1.5 rounded-full', dotColors[variant])} />
      )}
      {children}
    </span>
  );
};

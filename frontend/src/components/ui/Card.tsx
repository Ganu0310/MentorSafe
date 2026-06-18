import React from 'react';
import { m, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/utils/cn';

interface CardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  hover?: boolean;
  elevated?: boolean;
  padding?: 'none' | 'default' | 'large';
  className?: string;
}

const paddingClasses = {
  none: '',
  default: 'card-padding',
  large: 'card-padding-lg',
};

export const Card: React.FC<CardProps> = ({
  children,
  hover = false,
  elevated = false,
  padding = 'default',
  className,
  ...props
}) => {
  return (
    <m.div
      className={cn(
        'card',
        hover && 'card-hover',
        elevated && 'card-elevated',
        paddingClasses[padding],
        className
      )}
      {...props}
    >
      {children}
    </m.div>
  );
};

// Sub-components
export const CardHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <div className={cn('mb-4', className)}>{children}</div>
);

export const CardTitle: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <h3 className={cn('text-lg font-semibold text-charcoal-900', className)}>{children}</h3>
);

export const CardDescription: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <p className={cn('text-sm text-charcoal-500 mt-1', className)}>{children}</p>
);

export const CardContent: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <div className={cn(className)}>{children}</div>
);

export const CardFooter: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <div className={cn('mt-4 pt-4 border-t border-surface-200 flex items-center gap-3', className)}>
    {children}
  </div>
);

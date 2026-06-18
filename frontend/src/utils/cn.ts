import { type ClassValue, clsx } from 'clsx';

// Lightweight cn utility - no dependency on tailwind-merge for simplicity
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

/**
 * Tests for utility functions
 */

import { describe, it, expect } from 'vitest';
import { cn } from '@/lib/utils';

describe('utils', () => {
  describe('cn()', () => {
    it('should merge class names', () => {
      expect(cn('px-2', 'py-1')).toBe('px-2 py-1');
    });

    it('should handle conditional classes', () => {
      expect(cn('base', false && 'hidden', 'visible')).toBe('base visible');
    });

    it('should handle undefined and null', () => {
      expect(cn('base', undefined, null, 'extra')).toBe('base extra');
    });

    it('should merge Tailwind classes with twMerge', () => {
      // twMerge should merge conflicting Tailwind classes
      expect(cn('px-2', 'px-4')).toBe('px-4');
      expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500');
    });

    it('should work with clsx conditional syntax', () => {
      expect(cn({ 'text-bold': true, hidden: false })).toBe('text-bold');
    });

    it('should handle arrays', () => {
      expect(cn(['px-2', 'py-1'], 'text-sm')).toBe('px-2 py-1 text-sm');
    });

    it('should handle complex combinations', () => {
      const isActive = true;
      const isDisabled = false;
      expect(
        cn(
          'base-class',
          isActive && 'active',
          isDisabled && 'disabled',
          { 'font-bold': true },
          ['flex', 'items-center']
        )
      ).toBe('base-class active font-bold flex items-center');
    });

    it('should deduplicate and merge conflicting utility classes', () => {
      expect(cn('p-4', 'px-2')).toBe('p-4 px-2');
      expect(cn('p-4', 'p-2')).toBe('p-2');
    });
  });
});

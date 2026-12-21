/**
 * src/mastery/constants.ts
 * Mathematical & Cognitive Decay Foundations (Golden Ratio & Fibonacci).
 */

const PHI_BASE = (1 + Math.sqrt(5)) / 2; // 1.6180339887...

export function phi(n: number = 1): number {
  if (n === 0) return 1;
  if (n === 1) return PHI_BASE;
  if (n === -1) return 1 / PHI_BASE;
  return Math.pow(PHI_BASE, n);
}

export function fib(n: number): number {
  if (n <= 0) return 0;
  if (n === 1) return 1;
  let a = 0, b = 1;
  for (let i = 2; i <= n; i++) {
    const c = a + b;
    a = b;
    b = c;
  }
  return b;
}

export const PHI = phi(1);
export const PHI_INV = phi(-1);
export const PHI_INV2 = phi(-2);
export const PHI_INV3 = phi(-3);
export const PHI_INV6 = phi(-6);
export const PHI_INV7 = phi(-7);
export const PHI_INV8 = phi(-8);

export const FADING_THRESHOLD = 1 - phi(-3);
export const MASTERY_PRIOR_MEAN = 0.5;
export const MASTERY_PRIOR_STRENGTH = 6;
export const FIB_STEPS: readonly number[] = Object.freeze([0, 1, 2, 3, 5, 8, 21]);

export const FIB_2 = fib(3);
export const FIB_3 = fib(4);
export const FIB_5 = fib(5);
export const FIB_8 = fib(6);
export const FIB_13 = fib(7);
export const FIB_21 = fib(8);

export const VALID_WINDOWS: readonly number[] = Object.freeze([FIB_2, FIB_3, FIB_5, FIB_8, FIB_13, FIB_21]);

export function snapToFibonacci(val: number): number {
  return VALID_WINDOWS.reduce((prev, curr) =>
    Math.abs(curr - val) < Math.abs(prev - val) ? curr : prev
  );
}

import { Easing, interpolate } from "remotion";

/** The spec's default "ease": bezier(0.19, 1, 0.22, 1). */
export const EASE = Easing.bezier(0.19, 1, 0.22, 1);

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Clamped linear interpolation. */
export const lin = (value: number, input: number[], output: number[]): number =>
  interpolate(value, input, output, CLAMP);

/** Clamped eased interpolation over one range (0 → 1 unless an output is given). */
export const ease = (
  value: number,
  input: [number, number],
  output: [number, number] = [0, 1],
): number => interpolate(value, input, output, { ...CLAMP, easing: EASE });

/** Scene opacity = min(fade-in, fade-out); pass null to skip either side. */
export const sceneOpacity = (
  frame: number,
  fadeIn: [number, number] | null,
  fadeOut: [number, number] | null,
): number => {
  const inOp = fadeIn ? lin(frame, fadeIn, [0, 1]) : 1;
  const outOp = fadeOut ? lin(frame, fadeOut, [1, 0]) : 1;
  return Math.min(inOp, outOp);
};

/** Gentle vertical bob of ±amp px. */
export const bob = (frame: number, amp: number, speed = 0.06, phase = 0): number =>
  Math.sin(frame * speed + phase) * amp;

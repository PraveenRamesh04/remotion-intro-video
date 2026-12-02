export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/** Scene lengths in frames; the master timeline plays them back to back. */
export const SCENES = {
  hook: 150,
  problem: 345,
  authority: 390,
  proof: 435,
  differentiator: 645,
  cta: 375,
} as const;

export type SceneKey = keyof typeof SCENES;

export const SCENE_ORDER: SceneKey[] = [
  "hook",
  "problem",
  "authority",
  "proof",
  "differentiator",
  "cta",
];

export const TOTAL_DURATION = SCENE_ORDER.reduce((sum, key) => sum + SCENES[key], 0);

/** Start frame of each scene on the master timeline. */
export const sceneStart = (key: SceneKey): number => {
  let from = 0;
  for (const k of SCENE_ORDER) {
    if (k === key) return from;
    from += SCENES[k];
  }
  return from;
};

import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from "remotion";
import { C } from "../theme";
import { FPS, SCENES, SCENE_ORDER, SceneKey, TOTAL_DURATION, sceneStart } from "../timeline";
import { Hook } from "../scenes/Hook";
import { Problem } from "../scenes/Problem";
import { Authority } from "../scenes/Authority";
import { Proof } from "../scenes/Proof";
import { Differentiator } from "../scenes/Differentiator";
import { CTA } from "../scenes/CTA";

const COMPONENTS: Record<SceneKey, React.FC> = {
  hook: Hook,
  problem: Problem,
  authority: Authority,
  proof: Proof,
  differentiator: Differentiator,
  cta: CTA,
};

// Voiceover sits near −23 LUFS and the music bed near −18 LUFS, so the bed is pulled well under.
const MUSIC_VOLUME = 0.18;

/** Constant bed with a 1 s fade-out into the final frame. */
const musicVolume = (f: number): number =>
  interpolate(f, [TOTAL_DURATION - FPS, TOTAL_DURATION], [MUSIC_VOLUME, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

/**
 * Master timeline: six scenes back to back, no overlap. Each scene fades itself,
 * so every boundary dips to near-black.
 */
export const Intro: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.bg }}>
    {SCENE_ORDER.map((key) => {
      const Scene = COMPONENTS[key];
      return (
        <Sequence key={key} from={sceneStart(key)} durationInFrames={SCENES[key]} name={key}>
          <Scene />
        </Sequence>
      );
    })}
    <Audio src={staticFile("voiceover.mp3")} volume={1} />
    <Audio src={staticFile("music.mp3")} volume={musicVolume} />
  </AbsoluteFill>
);

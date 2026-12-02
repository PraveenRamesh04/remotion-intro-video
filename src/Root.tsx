import React from "react";
import { Composition } from "remotion";
import { FPS, HEIGHT, SCENES, TOTAL_DURATION, WIDTH } from "./timeline";
import { Intro } from "./compositions/Intro";
import { Hook } from "./scenes/Hook";
import { Problem } from "./scenes/Problem";
import { Authority } from "./scenes/Authority";
import { Proof } from "./scenes/Proof";
import { Differentiator } from "./scenes/Differentiator";
import { CTA } from "./scenes/CTA";

const size = { fps: FPS, width: WIDTH, height: HEIGHT };

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Intro" component={Intro} durationInFrames={TOTAL_DURATION} {...size} />
    <Composition id="Hook" component={Hook} durationInFrames={SCENES.hook} {...size} />
    <Composition id="Problem" component={Problem} durationInFrames={SCENES.problem} {...size} />
    <Composition id="Authority" component={Authority} durationInFrames={SCENES.authority} {...size} />
    <Composition id="Proof" component={Proof} durationInFrames={SCENES.proof} {...size} />
    <Composition
      id="Differentiator"
      component={Differentiator}
      durationInFrames={SCENES.differentiator}
      {...size}
    />
    <Composition id="CTA" component={CTA} durationInFrames={SCENES.cta} {...size} />
  </>
);

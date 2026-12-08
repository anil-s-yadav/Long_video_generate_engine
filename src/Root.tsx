import React from "react";
import { Composition, Still } from "remotion";
import { LongFormEpisode } from "./engine/LongFormEpisode";
import { EP01_TIMELINE, EpisodeTimelineConfig } from "./episodes/ep01_petrol_pump/timeline";
import { Ep01PetrolPumpThumb } from "./episodes/ep01_petrol_pump/Ep01PetrolPumpThumb";
// __AUTO_EPISODE_IMPORTS__

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Main 16:9 Long-Form Documentary Composition (1920x1080, 30fps) */}
      <Composition<any, { timeline: EpisodeTimelineConfig }>
        id="LongFormEpisode"
        component={LongFormEpisode}
        durationInFrames={EP01_TIMELINE.totalFrames}
        fps={EP01_TIMELINE.fps}
        width={EP01_TIMELINE.width}
        height={EP01_TIMELINE.height}
        defaultProps={{ timeline: EP01_TIMELINE }}
        calculateMetadata={({ props }) => ({
          durationInFrames: props.timeline.totalFrames,
          fps: props.timeline.fps,
          width: props.timeline.width,
          height: props.timeline.height,
        })}
      />

      <Still
        id="Ep01PetrolPumpThumb"
        component={Ep01PetrolPumpThumb}
        width={1920}
        height={1080}
      />

      {/* __AUTO_EPISODES__ */}
    </>
  );
};

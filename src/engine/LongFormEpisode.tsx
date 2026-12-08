import React from "react";
import { Audio, Sequence, interpolate, staticFile, useVideoConfig } from "remotion";
import { EpisodeTimelineConfig, LongFormSceneSpec } from "../episodes/ep01_petrol_pump/timeline";
import { ChapterBanner, CalloutBadge, ChapterProgressBar } from "../components/OverlayKit";
import { SubtitleBar } from "../components/SubtitleBar";
import { WidgetSfx } from "./audio/sfxMap";
import { MathBoardScene } from "./MathBoardScene";
import { StillScene } from "./StillScene";
import { VideoScene } from "./VideoScene";
import { TOKENS } from "./tokens";

export interface LongFormEpisodeProps {
  timeline: EpisodeTimelineConfig;
}

const SceneContent: React.FC<{ scene: LongFormSceneSpec; episodeFolder?: string }> = React.memo(
  ({ scene, episodeFolder }) => {
    const overlays = (
      <>
        {scene.chapterBanner && <ChapterBanner {...scene.chapterBanner} />}
        {scene.calloutBadges?.map((b, idx) => (
          <CalloutBadge key={idx} {...b} />
        ))}
        {scene.sfx?.map((fx, idx) => (
          <WidgetSfx
            key={idx}
            sfx={fx.key}
            from={fx.fromFrame}
            durationInFrames={18}
            volume={fx.volume}
          />
        ))}
      </>
    );

    if (scene.kind === "video") {
      return (
        <VideoScene
          clip={scene.clip}
          episodeFolder={episodeFolder}
          clipDurationFrames={scene.clipDurationFrames}
          zoomEnd={scene.zoomEnd}
        >
          {overlays}
        </VideoScene>
      );
    }

    if (scene.kind === "still") {
      return (
        <StillScene
          still={scene.still}
          episodeFolder={episodeFolder}
          motion={scene.motion}
          dimOverlay={scene.dimOverlay}
        >
          {overlays}
        </StillScene>
      );
    }

    return (
      <MathBoardScene
        layout={scene.layout}
        title={scene.title}
        subtitle={scene.subtitle}
        ledgerLines={scene.ledgerLines}
        bars={scene.bars}
        still={scene.still}
        clip={scene.clip}
        episodeFolder={episodeFolder}
        bullets={scene.bullets}
      >
        {overlays}
      </MathBoardScene>
    );
  }
);

/**
 * Reusable Memory-Safe 16:9 Long-Form Documentary Engine Composition.
 * Wraps every scene strictly inside `<Sequence premountFor={15}>` so inactive `<OffthreadVideo>`
 * decoders unmount cleanly on 4–10 minute renders.
 */
export const LongFormEpisode: React.FC<LongFormEpisodeProps> = ({ timeline }) => {
  const { durationInFrames, fps } = useVideoConfig();
  const fadeFrames = Math.max(6, Math.round(fps * 0.6));

  return (
    <div
      style={{
        width: timeline.width,
        height: timeline.height,
        backgroundColor: TOKENS.bgDark,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Hero Master VO (when prepared via npm run prep-audio) */}
      {timeline.hasMasterVo && <Audio src={staticFile(timeline.masterVoPath)} volume={1.0} />}

      {/* Optional Background Music (0.07 vol, gentle fade in/out, skipped cleanly if absent) */}
      {timeline.hasBgm && (
        <Audio
          src={staticFile(timeline.bgmPath)}
          loop
          volume={(f) => {
            const fadeIn = interpolate(f, [0, fadeFrames], [0, 1], { extrapolateRight: "clamp" });
            const fadeOut = interpolate(
              f,
              [Math.max(0, durationInFrames - fadeFrames), durationInFrames],
              [1, 0],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            );
            return timeline.bgmVolume * Math.min(fadeIn, fadeOut);
          }}
        />
      )}

      {/* Strictly Unmounted Scene Sequences */}
      {timeline.scenes.map((scene) => (
        <Sequence
          key={scene.id}
          from={scene.startFrame}
          durationInFrames={scene.durationFrames}
          premountFor={15}
        >
          <SceneContent scene={scene} episodeFolder={timeline.episodeFolder} />
        </Sequence>
      ))}

      {/* Toggleable Binary-Search Devanagari Subtitle Bar */}
      <SubtitleBar
        showSubtitles={timeline.showSubtitles}
        chunks={timeline.subtitleChunks}
        words={timeline.words}
      />

      {/* Ultra-thin 4px gold bottom progress bar with chapter notches */}
      <ChapterProgressBar chapterStartFrames={timeline.chapterStartFrames} />
    </div>
  );
};

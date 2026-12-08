import React from "react";
import { AbsoluteFill, Img, OffthreadVideo } from "remotion";
import {
  CalloutBadge,
  ChapterBanner,
  OverlayCalloutBadgeProps,
  OverlayChapterBannerProps,
} from "../components/OverlayKit";
import { FocalSpotlight, PunchZoom, ZoomKeyframe } from "./EditFX";
import { BeatTransitionType, SceneStage } from "./SceneStage";
import { resolveLongFormAsset } from "./perfHelpers";

export interface HeroClipSceneProps {
  /** Filename inside `public/<episodeFolder>/` or relative path inside `public/` (optional studio gradient fallback if omitted) */
  clip?: string;
  episodeFolder?: string;
  playbackRate?: number;
  trimBefore?: number;
  zoomKeyframes?: ZoomKeyframe[];
  transformOrigin?: string;
  chapterBanner?: OverlayChapterBannerProps;
  calloutBadge?: OverlayCalloutBadgeProps;
  spotlightOpacity?: number;
  transitionInFrames?: number;
  transitionOutFrames?: number;
  children?: React.ReactNode;
}

/**
 * Reusable 16:9 (1920x1080) Hero Clip Scene Template:
 * Full-bleed OffthreadVideo + PunchZoom + FocalSpotlight + optional ChapterBanner / CalloutBadge.
 */
export const HeroClipScene: React.FC<HeroClipSceneProps> = ({
  clip,
  episodeFolder,
  playbackRate = 1.0,
  trimBefore = 0,
  zoomKeyframes = [
    { frame: 0, scale: 1.04 },
    { frame: 180, scale: 1.1 },
  ],
  transformOrigin = "50% 50%",
  chapterBanner,
  calloutBadge,
  spotlightOpacity = 0.56,
  transitionInFrames = 0,
  transitionOutFrames = 0,
  children,
}) => {
  return (
    <SceneStage
      mode="room"
      driftMode="push-in"
      driftScaleEnd={1.0}
      transitionIn={
        transitionInFrames > 0 ? { type: "dissolve", frames: transitionInFrames } : { type: "none" }
      }
      transitionOut={
        transitionOutFrames > 0 ? { type: "dissolve", frames: transitionOutFrames } : { type: "none" }
      }
    >
      <AbsoluteFill>
        <PunchZoom keyframes={zoomKeyframes} transformOrigin={transformOrigin}>
          {clip ? (
            <OffthreadVideo
              src={resolveLongFormAsset(clip, episodeFolder)}
              playbackRate={playbackRate}
              startFrom={trimBefore}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                background:
                  "radial-gradient(circle at 42% 45%, #1E293B 0%, #090D16 62%, #030508 100%)",
              }}
            />
          )}
        </PunchZoom>
        <FocalSpotlight innerRadiusPct={48} edgeOpacity={spotlightOpacity} tintColor="6, 10, 18" />
      </AbsoluteFill>

      {chapterBanner && <ChapterBanner {...chapterBanner} />}
      {calloutBadge && <CalloutBadge {...calloutBadge} />}
      {children}
    </SceneStage>
  );
};

export interface StillKenBurnsSceneProps {
  /** Filename inside `public/<episodeFolder>/` or relative path inside `public/` */
  still?: string;
  episodeFolder?: string;
  zoomFrom?: number;
  zoomTo?: number;
  panX?: number;
  panY?: number;
  durationFrames?: number;
  chapterBanner?: OverlayChapterBannerProps;
  calloutBadge?: OverlayCalloutBadgeProps;
  transitionType?: BeatTransitionType;
  children?: React.ReactNode;
}

/**
 * Reusable 16:9 Static 1080p Artwork / Nano Banana Still Scene with smooth Ken Burns drift.
 */
export const StillKenBurnsScene: React.FC<StillKenBurnsSceneProps> = ({
  still,
  episodeFolder,
  zoomFrom = 1.0,
  zoomTo = 1.08,
  panX = 0,
  panY = 0,
  durationFrames = 240,
  chapterBanner,
  calloutBadge,
  transitionType = "dissolve",
  children,
}) => {
  return (
    <SceneStage
      mode="room"
      driftMode="push-in"
      driftScaleEnd={1.0}
      transitionIn={{ type: transitionType, frames: 8 }}
      transitionOut={{ type: transitionType, frames: 8 }}
    >
      <AbsoluteFill>
        <PunchZoom
          keyframes={[
            { frame: 0, scale: zoomFrom, x: 0, y: 0 },
            { frame: Math.max(1, durationFrames - 1), scale: zoomTo, x: panX, y: panY },
          ]}
        >
          {still ? (
            <Img
              src={resolveLongFormAsset(still, episodeFolder)}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                background:
                  "radial-gradient(circle at 55% 42%, #1D283A 0%, #0A0F1A 65%, #04060B 100%)",
              }}
            />
          )}
        </PunchZoom>
        <FocalSpotlight innerRadiusPct={48} edgeOpacity={0.58} tintColor="6, 10, 18" />
      </AbsoluteFill>

      {chapterBanner && <ChapterBanner {...chapterBanner} />}
      {calloutBadge && <CalloutBadge {...calloutBadge} />}
      {children}
    </SceneStage>
  );
};

export interface SplitDataSceneProps {
  /** Left visual panel: clip or still inside `public/<episodeFolder>/` (or relative `public/` path) */
  clip?: string;
  still?: string;
  episodeFolder?: string;
  mediaPosition?: "left" | "right";
  chapterBanner?: OverlayChapterBannerProps;
  /** Right/opposite half slot for <LedgerTable /> or <BarChart /> */
  dataSlot: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Reusable 16:9 Widescreen Split-Screen Scene:
 * Pairs a visual media frame with crisp financial ledger / bar chart analytics inside 6% safe margins.
 */
export const SplitDataScene: React.FC<SplitDataSceneProps> = ({
  clip,
  still,
  episodeFolder,
  mediaPosition = "left",
  chapterBanner,
  dataSlot,
  children,
}) => {
  const mediaCard = (
    <div
      style={{
        flex: "0 0 46%",
        height: 600,
        borderRadius: 24,
        overflow: "hidden",
        border: "2.5px solid rgba(255, 255, 255, 0.16)",
        boxShadow: "0 24px 60px rgba(0, 0, 0, 0.78)",
        backgroundColor: "#0B111E",
        position: "relative",
      }}
    >
      {clip ? (
        <OffthreadVideo
          src={resolveLongFormAsset(clip, episodeFolder)}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : still ? (
        <Img
          src={resolveLongFormAsset(still, episodeFolder)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <div
          style={{
            width: "100%",
            height: "100%",
            background: "radial-gradient(circle at 50% 45%, #1E293B 0%, #090D16 100%)",
          }}
        />
      )}
    </div>
  );

  const dataCard = <div style={{ flex: "1 1 50%", minWidth: 0 }}>{dataSlot}</div>;

  return (
    <SceneStage
      mode="macro"
      macroGradient="radial-gradient(circle at 50% 45%, #152238 0%, #070B14 68%, #030509 100%)"
      macroGridColor="rgba(56, 189, 248, 0.08)"
      transitionIn={{ type: "dissolve", frames: 8 }}
      transitionOut={{ type: "dissolve", frames: 8 }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: chapterBanner ? "195px 112px 76px 112px" : "84px 112px",
          display: "flex",
          alignItems: "center",
          gap: 44,
          zIndex: 45,
        }}
      >
        {mediaPosition === "left" ? (
          <>
            {mediaCard}
            {dataCard}
          </>
        ) : (
          <>
            {dataCard}
            {mediaCard}
          </>
        )}
      </div>

      {chapterBanner && <ChapterBanner {...chapterBanner} />}
      {children}
    </SceneStage>
  );
};

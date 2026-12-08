import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { HINDI_TEXT_GUARD } from "./fonts";
import { TOKENS } from "../engine/tokens";

export interface WordCue {
  word: string;
  startFrame: number;
  endFrame: number;
}

export interface SubtitleChunk {
  text: string;
  startFrame: number;
  endFrame: number;
}

export interface SubtitleBarProps {
  showSubtitles: boolean;
  /** Pre-grouped 5–8 word lines, or automatically built from `words` when omitted */
  chunks?: SubtitleChunk[];
  /** Word-level timestamps (grouped automatically via useMemo into crisp 1-line chunks of max 7 words) */
  words?: WordCue[];
}

/** O(log N) binary search for active subtitle chunk at current frame. */
export function findActiveChunkBinarySearch(
  sortedChunks: SubtitleChunk[],
  frame: number
): SubtitleChunk | null {
  let lo = 0;
  let hi = sortedChunks.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const item = sortedChunks[mid];
    if (frame < item.startFrame) {
      hi = mid - 1;
    } else if (frame > item.endFrame) {
      lo = mid + 1;
    } else {
      return item;
    }
  }
  return null;
}

/**
 * Clean toggleable bottom Devanagari 1-line SubtitleBar (`36px` weight 600–700).
 * Uses `useMemo` word chunking + binary search for zero O(N) filtering in 10k+ frame videos.
 */
export const SubtitleBar: React.FC<SubtitleBarProps> = React.memo(
  ({ showSubtitles, chunks, words }) => {
    const frame = useCurrentFrame();

    const resolvedChunks = useMemo<SubtitleChunk[]>(() => {
      if (!showSubtitles) return [];
      if (chunks && chunks.length > 0) return chunks;
      if (!words || words.length === 0) return [];

      const out: SubtitleChunk[] = [];
      const MAX_WORDS = 6;
      for (let i = 0; i < words.length; i += MAX_WORDS) {
        const slice = words.slice(i, i + MAX_WORDS);
        out.push({
          text: slice.map((w) => w.word).join(" "),
          startFrame: slice[0].startFrame,
          endFrame: slice[slice.length - 1].endFrame,
        });
      }
      return out;
    }, [showSubtitles, chunks, words]);

    if (!showSubtitles || resolvedChunks.length === 0) return null;

    const active = findActiveChunkBinarySearch(resolvedChunks, frame);
    if (!active) return null;

    return (
      <div
        style={{
          position: "absolute",
          left: TOKENS.safeMargin,
          right: TOKENS.safeMargin,
          bottom: 22,
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
          zIndex: 75,
        }}
      >
        <div
          style={{
            backgroundColor: TOKENS.panelBg,
            border: TOKENS.panelBorder,
            borderRadius: 14,
            padding: "8px 26px",
            boxShadow: TOKENS.panelShadow,
            maxWidth: 1460,
          }}
        >
          <span
            style={{
              ...HINDI_TEXT_GUARD,
              fontSize: 36,
              fontWeight: 700,
              color: TOKENS.textPrimary,
              whiteSpace: "nowrap",
              display: "inline-block",
            }}
          >
            {active.text}
          </span>
        </div>
      </div>
    );
  }
);

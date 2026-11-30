import React, { useState } from "react";

export interface VideoDimensions {
  w: number;
  h: number;
}

interface AdaptiveVideoFrameProps {
  src?: string;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
  controls?: boolean;
  muted?: boolean;
  playsInline?: boolean;
  mirrored?: boolean;
  maxHeightClass?: string;
  onDimensions?: (dims: VideoDimensions) => void;
}

/**
 * Renders a video element whose wrapper automatically adapts its aspect ratio
 * to match the video's actual intrinsic width and height.
 */
export const AdaptiveVideoFrame: React.FC<AdaptiveVideoFrameProps> = ({
  src,
  videoRef,
  controls = false,
  muted = false,
  playsInline = false,
  mirrored = false,
  maxHeightClass = "max-h-[64vh]",
  onDimensions,
}) => {
  const [dims, setDims] = useState<VideoDimensions | null>(null);

  const syncDimensions = (el: HTMLVideoElement) => {
    if (el.videoWidth > 0 && el.videoHeight > 0) {
      const next = { w: el.videoWidth, h: el.videoHeight };
      setDims(next);
      onDimensions?.(next);
    }
  };

  return (
    <div className="w-full bg-[#111214] flex items-center justify-center overflow-hidden">
      <video
        ref={videoRef}
        src={src}
        controls={controls}
        muted={muted}
        playsInline={playsInline}
        onLoadedMetadata={(e) => syncDimensions(e.currentTarget)}
        onResize={(e) => syncDimensions(e.currentTarget)}
        style={dims ? { aspectRatio: `${dims.w} / ${dims.h}` } : undefined}
        className={`w-full ${maxHeightClass} object-contain block ${
          mirrored ? "scale-x-[-1]" : ""
        }`}
      />
    </div>
  );
};

export default AdaptiveVideoFrame;

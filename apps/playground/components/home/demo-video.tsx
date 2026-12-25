"use client";

import { useRef, useState } from "react";

const DURATION = "3:36";

/**
 * The demo video. Nothing but the poster loads until the reader presses play, then the
 * browser's own controls take over.
 */
export function DemoVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  function play() {
    setStarted(true);
    // Rejected when the browser refuses to play; its controls are on screen by then.
    video.current?.play().catch(() => {});
    video.current?.focus({ preventScroll: true });
  }

  return (
    <div className="demo-video">
      <video
        ref={video}
        controls={started}
        // Out of the tab order until the controls show.
        tabIndex={started ? 0 : -1}
        preload="none"
        playsInline
        poster="/demo/gridly-demo-poster.webp"
        width={1600}
        height={900}
        aria-label="Gridly demo"
      >
        <source src="/demo/gridly-demo.mp4" type="video/mp4" />
        <track kind="captions" src="/demo/gridly-demo.en.vtt" srcLang="en" label="English" />
      </video>
      {!started && (
        <button type="button" onClick={play} className="demo-video-play">
          <span className="demo-video-button">
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor">
              <path d="M4 2.5v11l9.5-5.5z" />
            </svg>
            Play the demo
            <span className="demo-video-time">{DURATION}</span>
          </span>
        </button>
      )}
    </div>
  );
}

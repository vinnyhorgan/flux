import { useEffect, useRef, useState } from "react";

import { Maximize2, SquareTerminal, Trash2 } from "lucide-react";

/**
 * terminal display props
 */
interface TerminalProps {
  /** array of ascii character codes to display */
  output: number[];
  /** whether the cpu is currently running */
  isRunning?: boolean;
}

/**
 * retro crt terminal component
 *
 * features:
 * - phosphor green monochrome display
 * - crt scanline and curvature effects
 * - warm-up glow animation
 * - auto-scrolling to bottom
 * - output buffer limiting (4096 chars max)
 */
export function Terminal({ output, isRunning = false }: TerminalProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [isWarmedUp, setIsWarmedUp] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const wasRunningRef = useRef(isRunning);

  // limit output to last 4096 characters for performance
  const safeOutput = output.length > 4096 ? output.slice(-4096) : output;
  const text = safeOutput.map((char) => String.fromCharCode(char)).join("");

  // crt warm-up effect - simulates electron gun heating
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    const wasRunning = wasRunningRef.current;
    wasRunningRef.current = isRunning;

    // reset warmup when transitioning from running to not running
    if (wasRunning && !isRunning) {
      setIsWarmedUp(false);
      return;
    }

    // start warmup when running begins
    if (isRunning && !isWarmedUp) {
      const timer = setTimeout(() => setIsWarmedUp(true), 1000);
      return () => clearTimeout(timer);
    }
  }, [isRunning, isWarmedUp]);

  // throttled scroll - only scroll every 200ms to reduce layout thrashing
  useEffect(() => {
    if (output.length === 0) return;

    const timer = setTimeout(() => {
      if (bottomRef.current) {
        bottomRef.current.scrollIntoView({ behavior: "auto" });
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [output.length]);

  const handleClear = () => {
    // output is managed by parent component
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <div
      className={`flex h-full w-full flex-col font-mono ${isFullscreen ? "fixed inset-0 z-50" : ""}`}
    >
      {/* HEADER */}
      <div className="border-primary/10 flex h-10 shrink-0 items-center justify-between border-b bg-black/40 px-4 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <SquareTerminal size={18} className="text-primary" />
          <span className="text-muted-foreground font-mono text-sm font-bold tracking-wide lowercase">
            vt-16 display
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Clear Button */}
          <button
            onClick={handleClear}
            className="group rounded-md p-1.5 text-red-400/60 transition-all duration-300 hover:bg-red-500/10 hover:text-red-400 hover:shadow-[0_0_8px_rgba(239,68,68,0.3)] active:scale-90"
            title="clear output"
          >
            <Trash2
              size={16}
              strokeWidth={2.5}
              className="transition-transform duration-300 group-hover:rotate-12"
            />
          </button>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            className="group hover:bg-primary/10 text-muted-foreground hover:text-primary rounded-md p-1.5 transition-all duration-300 hover:shadow-[0_0_8px_rgba(74,222,128,0.3)] active:scale-90"
            title={isFullscreen ? "exit fullscreen" : "fullscreen"}
          >
            <Maximize2
              size={16}
              strokeWidth={2.5}
              className="transition-transform duration-300 group-hover:scale-110"
            />
          </button>

          <div className="bg-primary/20 h-4 w-px" />

          {/* Status Indicator */}
          <div className="flex items-center gap-2.5">
            <div
              className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${isRunning ? "bg-primary animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.8)]" : "bg-muted-foreground/30"}`}
            />
            <span
              className={`font-mono text-sm font-bold tracking-wide lowercase transition-colors duration-300 ${isRunning ? "text-primary" : "text-muted-foreground/50"}`}
            >
              {isRunning ? "online" : "offline"}
            </span>
          </div>
        </div>
      </div>

      {/* SCREEN CONTAINER */}
      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        {/* CRT SCREEN WRAPPER - Apply curvature here */}
        <div
          className={`crt-screen absolute inset-0 ${isRunning && !isWarmedUp ? "crt-warmup" : ""}`}
        >
          {/* 1. CRT GLOW OVERLAY */}
          <div className="crt-glow" />

          {/* 2. ENHANCED SCANLINES */}
          <div className="crt-scanlines" />

          {/* 3. SUBTLE VIGNETTE */}
          <div className="crt-vignette" />

          {/* 4. ENHANCED FLICKER */}
          <div className="crt-flicker" />

          {/* 5. SCREEN BULGE */}
          <div className="crt-bulge" />

          {/* 6. STATIC NOISE (on startup) */}
          {isRunning && !isWarmedUp && <div className="crt-static" />}

          {/* 7. TEXT LAYER */}
          <div
            className={`text-primary scrollbar-hide relative z-10 h-full w-full overflow-y-auto p-4 leading-none transition-opacity duration-500 ${(isRunning && isWarmedUp) || !isRunning ? "opacity-100" : "opacity-0"}`}
          >
            <div
              className="crt-text break-all whitespace-pre-wrap"
              style={{
                fontFamily: '"VT323", monospace',
                fontSize: "32px",
                fontVariantLigatures: "none",
              }}
            >
              {text}

              {/* Blinking Cursor - show when running */}
              {isRunning && (
                <span
                  className="bg-primary ml-1 inline-block h-[1em] w-[0.6em] animate-pulse align-text-bottom"
                  style={{
                    boxShadow: "0 0 12px var(--color-primary), 0 0 4px var(--color-primary)",
                  }}
                >
                  &nbsp;
                </span>
              )}
            </div>
            <div ref={bottomRef} />
          </div>
        </div>
      </div>
    </div>
  );
}

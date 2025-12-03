import { useEffect, useRef, useState } from "react";

import { SquareTerminal, Trash2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

/**
 * terminal display props
 */
interface TerminalProps {
  /** array of ascii character codes to display */
  output: number[];
  /** whether the cpu is currently running */
  isRunning?: boolean;
  /** callback to clear the terminal output */
  onClear?: () => void;
}

/**
 * retro crt terminal component
 *
 * features:
 * - phosphor monochrome display (theme color)
 * - enhanced crt scanline and curvature effects
 * - warm-up glow animation
 * - auto-scrolling to bottom
 * - output buffer limiting (4096 chars max)
 */
export function Terminal({ output, isRunning = false, onClear }: TerminalProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [isWarmedUp, setIsWarmedUp] = useState(false);
  const [showCursor, setShowCursor] = useState(false);
  const cursorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // limit output to last 4096 characters for performance
  const safeOutput = output.length > 4096 ? output.slice(-4096) : output;
  const text = safeOutput.map((char) => String.fromCharCode(char)).join("");

  // warm-up effect when output appears or running starts
  useEffect(() => {
    if (isRunning || output.length > 0) {
      if (!isWarmedUp) {
        const timer = setTimeout(() => setIsWarmedUp(true), 500);
        return () => clearTimeout(timer);
      }
    }
  }, [isRunning, output.length, isWarmedUp]);

  // show cursor when running, keep visible briefly after stopping
  useEffect(() => {
    if (isRunning) {
      setShowCursor(true);
      if (cursorTimeoutRef.current) {
        clearTimeout(cursorTimeoutRef.current);
        cursorTimeoutRef.current = null;
      }
    } else if (showCursor) {
      // keep cursor visible for 2 seconds after stopping
      cursorTimeoutRef.current = setTimeout(() => {
        setShowCursor(false);
      }, 2000);
      return () => {
        if (cursorTimeoutRef.current) {
          clearTimeout(cursorTimeoutRef.current);
        }
      };
    }
  }, [isRunning, showCursor]);

  // reset warmup when output is cleared
  useEffect(() => {
    if (output.length === 0) {
      setIsWarmedUp(false);
      setShowCursor(false);
    }
  }, [output.length]);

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

  return (
    <div className="flex h-full w-full flex-col font-mono">
      {/* header */}
      <div className="border-primary/10 flex h-10 shrink-0 items-center justify-between border-b bg-black/40 px-4 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <SquareTerminal size={18} className="text-primary" />
          <span className="text-muted-foreground font-mono text-sm font-bold tracking-wide lowercase">
            vt-16 display
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* clear button */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                className="group rounded-md p-1.5 text-red-400/60 transition-all duration-300 hover:bg-red-500/10 hover:text-red-400 hover:shadow-[0_0_8px_rgba(239,68,68,0.3)] active:scale-90"
                title="clear output"
              >
                <Trash2
                  size={16}
                  strokeWidth={2.5}
                  className="transition-transform duration-300 group-hover:rotate-12"
                />
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="lowercase">clear terminal output?</AlertDialogTitle>
                <AlertDialogDescription className="lowercase">
                  this will permanently clear all text from the terminal display. this action cannot
                  be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="lowercase">cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={onClear}
                  className="bg-red-500 lowercase hover:bg-red-600"
                >
                  clear
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <div className="bg-primary/20 h-4 w-px" />

          {/* status indicator */}
          <div className="flex items-center gap-2.5">
            <div
              className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${isRunning ? "bg-primary animate-pulse shadow-[0_0_8px_var(--primary)]" : "bg-muted-foreground/30"}`}
            />
            <span
              className={`font-mono text-sm font-bold tracking-wide lowercase transition-colors duration-300 ${isRunning ? "text-primary" : "text-muted-foreground/50"}`}
            >
              {isRunning ? "online" : "offline"}
            </span>
          </div>
        </div>
      </div>

      {/* screen container */}
      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        {/* crt screen wrapper - apply curvature here */}
        <div
          className={`crt-screen absolute inset-0 ${(isRunning || output.length > 0) && !isWarmedUp ? "crt-warmup" : ""}`}
        >
          {/* 1. phosphor glow overlay */}
          <div className="crt-glow" />

          {/* 2. enhanced scanlines */}
          <div className="crt-scanlines" />

          {/* 3. vignette darkening */}
          <div className="crt-vignette" />

          {/* 4. subtle flicker */}
          <div className="crt-flicker" />

          {/* 5. screen bulge effect */}
          <div className="crt-bulge" />

          {/* 6. static noise (during warmup) */}
          {(isRunning || output.length > 0) && !isWarmedUp && <div className="crt-static" />}

          {/* 7. text content layer */}
          <div
            className={`text-primary scrollbar-hide relative z-10 h-full w-full overflow-y-auto p-6 font-['VT323'] leading-none transition-opacity duration-700 ${isWarmedUp || output.length === 0 ? "opacity-100" : "opacity-0"}`}
          >
            <div
              className="crt-text break-all whitespace-pre-wrap"
              style={{
                fontSize: "28px",
                fontVariantLigatures: "none",
                letterSpacing: "0.02em",
              }}
            >
              {text}

              {/* blinking cursor - show when running or briefly after */}
              {showCursor && (
                <span
                  className="bg-primary ml-1 inline-block h-[1em] w-[0.55em] animate-pulse align-text-bottom"
                  style={{
                    boxShadow: "0 0 16px var(--color-primary), 0 0 6px var(--color-primary)",
                    animation: "pulse 1.2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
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

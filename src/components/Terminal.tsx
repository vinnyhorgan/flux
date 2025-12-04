import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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

/** terminal dimensions - 40x12 for a nice 10:3 horizontal aspect ratio */
const TERM_COLS = 40;
const TERM_ROWS = 12;

/** escape sequence codes */
const ESC = 27;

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

/** terminal state for escape sequence parsing */
interface TermState {
  screen: number[][];
  cursorX: number;
  cursorY: number;
  escapeMode: "none" | "esc" | "csi";
  escapeBuffer: string;
}

/** creates initial terminal state */
function createInitialState(): TermState {
  return {
    screen: Array.from({ length: TERM_ROWS }, () => Array<number>(TERM_COLS).fill(32)),
    cursorX: 0,
    cursorY: 0,
    escapeMode: "none",
    escapeBuffer: "",
  };
}

/**
 * processes a single character through the terminal state machine
 * handles vt-100 escape sequences: ESC[H (home), ESC[2J (clear), ESC[row;colH (position)
 */
function processChar(state: TermState, char: number): TermState {
  const { screen, escapeMode, escapeBuffer } = state;
  let { cursorX, cursorY } = state;

  // escape sequence handling
  if (escapeMode === "esc") {
    if (char === 91) {
      // '[' - start CSI sequence
      return { ...state, escapeMode: "csi", escapeBuffer: "" };
    }
    // unknown escape, cancel
    return { ...state, escapeMode: "none", escapeBuffer: "" };
  }

  if (escapeMode === "csi") {
    // CSI sequence in progress - collect until we get a letter
    if (char >= 64 && char <= 126) {
      // final byte - execute command
      const cmd = String.fromCharCode(char);
      const params = escapeBuffer.split(";").map((p) => parseInt(p, 10) || 0);

      if (cmd === "H" || cmd === "f") {
        // cursor position: ESC[row;colH or ESC[H (home)
        cursorY = Math.min(Math.max((params[0] || 1) - 1, 0), TERM_ROWS - 1);
        cursorX = Math.min(Math.max((params[1] || 1) - 1, 0), TERM_COLS - 1);
      } else if (cmd === "J") {
        // erase display: ESC[2J (clear screen)
        if (params[0] === 2) {
          for (let row = 0; row < TERM_ROWS; row++) {
            screen[row] = Array<number>(TERM_COLS).fill(32);
          }
          cursorX = 0;
          cursorY = 0;
        }
      } else if (cmd === "K") {
        // erase line: ESC[K or ESC[0K (to end), ESC[2K (whole line)
        const mode = params[0] || 0;
        if (mode === 0) {
          for (let x = cursorX; x < TERM_COLS; x++) screen[cursorY][x] = 32;
        } else if (mode === 2) {
          screen[cursorY] = Array<number>(TERM_COLS).fill(32);
        }
      } else if (cmd === "A") {
        // cursor up
        cursorY = Math.max(cursorY - (params[0] || 1), 0);
      } else if (cmd === "B") {
        // cursor down
        cursorY = Math.min(cursorY + (params[0] || 1), TERM_ROWS - 1);
      } else if (cmd === "C") {
        // cursor forward
        cursorX = Math.min(cursorX + (params[0] || 1), TERM_COLS - 1);
      } else if (cmd === "D") {
        // cursor back
        cursorX = Math.max(cursorX - (params[0] || 1), 0);
      }

      return {
        screen,
        cursorX,
        cursorY,
        escapeMode: "none",
        escapeBuffer: "",
      };
    }

    // accumulate parameter bytes
    return { ...state, escapeBuffer: escapeBuffer + String.fromCharCode(char) };
  }

  // normal character processing
  if (char === ESC) {
    return { ...state, escapeMode: "esc", escapeBuffer: "" };
  }

  if (char === 10) {
    // newline - move down, optionally scroll
    cursorY++;
    cursorX = 0;
  } else if (char === 13) {
    // carriage return
    cursorX = 0;
  } else if (char === 8) {
    // backspace
    if (cursorX > 0) cursorX--;
  } else if (char >= 32 && char < 127) {
    // printable character
    if (cursorY < TERM_ROWS && cursorX < TERM_COLS) {
      screen[cursorY][cursorX] = char;
      cursorX++;
    }
    if (cursorX >= TERM_COLS) {
      cursorX = 0;
      cursorY++;
    }
  }

  // scroll if needed
  while (cursorY >= TERM_ROWS) {
    screen.shift();
    screen.push(Array<number>(TERM_COLS).fill(32));
    cursorY--;
  }

  return { screen, cursorX, cursorY, escapeMode: "none", escapeBuffer: "" };
}

/**
 * vt-16 terminal emulator
 *
 * features:
 * - 40x12 character grid display
 * - vt-100 escape sequences (cursor positioning, clear screen)
 * - phosphor crt effects
 */
export function Terminal({ output, isRunning = false, onClear }: TerminalProps) {
  const [showCursor, setShowCursor] = useState(false);
  const cursorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // derive terminal state from output using useMemo for immediate updates
  const termState = useMemo(() => {
    let state = createInitialState();
    for (let i = 0; i < output.length; i++) {
      state = processChar(state, output[i]);
    }
    return state;
  }, [output]);

  // reset cursor when output is cleared
  useEffect(() => {
    if (output.length === 0) {
      setShowCursor(false);
    }
  }, [output.length]);

  // cursor visibility
  useEffect(() => {
    if (isRunning) {
      setShowCursor(true);
      if (cursorTimeoutRef.current) {
        clearTimeout(cursorTimeoutRef.current);
        cursorTimeoutRef.current = null;
      }
    } else if (showCursor) {
      cursorTimeoutRef.current = setTimeout(() => setShowCursor(false), 2000);
      return () => {
        if (cursorTimeoutRef.current) clearTimeout(cursorTimeoutRef.current);
      };
    }
  }, [isRunning, showCursor]);

  // render screen as text lines
  const renderedScreen = termState.screen.map((row) => {
    return row.map((c) => String.fromCharCode(c)).join("");
  });

  // clear handler - just calls the parent's onClear which will reset output
  const handleClear = useCallback(() => {
    onClear?.();
  }, [onClear]);

  return (
    <div className="flex h-full w-full flex-col font-mono">
      {/* header */}
      <div className="border-primary/10 flex h-10 shrink-0 items-center justify-between border-b bg-black/40 px-4 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <SquareTerminal size={18} className="text-primary" />
          <span className="text-muted-foreground font-mono text-sm font-bold tracking-wide lowercase">
            vt-16 terminal
          </span>
          <span className="text-muted-foreground/50 font-mono text-xs">
            {TERM_COLS}×{TERM_ROWS}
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
                  onClick={handleClear}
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

      {/* screen container - centers the terminal display */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black/90 p-4">
        {/* crt screen wrapper - fixed aspect ratio container with border */}
        <div className="crt-screen border-primary/30 relative h-full max-h-full w-full max-w-3xl rounded-sm border-2 shadow-[inset_0_0_30px_rgba(0,0,0,0.8)]">
          <div className="crt-glow" />
          <div className="crt-scanlines" />
          <div className="crt-vignette" />
          <div className="crt-flicker" />
          <div className="crt-bulge" />

          {/* character grid - fills the container */}
          <pre
            className="text-primary crt-text absolute inset-0 z-10 m-0 overflow-hidden p-4 font-['VT323']"
            style={{
              fontSize: "clamp(14px, 2.5vh, 24px)",
              lineHeight: "1.5",
              letterSpacing: "0.05em",
            }}
          >
            {renderedScreen.map((line, y) => (
              <div key={y} className="whitespace-pre">
                {y === termState.cursorY && showCursor ? (
                  <>
                    {line.substring(0, termState.cursorX)}
                    <span
                      className="bg-primary inline-block animate-pulse"
                      style={{
                        width: "0.6em",
                        height: "1.2em",
                        verticalAlign: "text-bottom",
                        boxShadow: "0 0 12px var(--color-primary)",
                      }}
                    />
                    {line.substring(termState.cursorX + 1)}
                  </>
                ) : (
                  line
                )}
              </div>
            ))}
          </pre>
        </div>
      </div>
    </div>
  );
}

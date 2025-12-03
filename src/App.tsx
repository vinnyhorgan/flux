import { useEffect, useRef, useState } from "react";

import {
  Bug,
  Code2,
  FileText,
  Monitor,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  StepForward,
} from "lucide-react";

import { CodeEditor } from "@/components/CodeEditor";
import { Debugger } from "@/components/Debugger";
import { Manual } from "@/components/Manual";
import { Sidebar } from "@/components/Sidebar";
import { Terminal } from "@/components/Terminal";
import { Button } from "@/components/ui/button";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";

import { useEmulator } from "@/hooks/useEmulator";

const DEFAULT_CODE = `
; ============================================
; flux-16 echo shell
; ============================================
; a simple interactive terminal that echoes
; back every character you type. demonstrates
; polling-based uart i/o and basic looping.
;
; memory map:
;   0xff00 - IVT (interrupt vector table)
;   0xff10 - UART_TX (write characters here)
;   0xff11 - UART_RX (read characters here)
;   0xff12 - UART_STAT (bit 1 = data ready)
; ============================================

.org 0x0000              ; start program at address 0x0000

main:
    ; --- setup stack pointer ---
    li SP, 0xfe00        ; initialize stack at top of user memory
                         ; (grows downward from 0xfe00)

    ; --- setup interrupt handler ---
    li r1, isr_ignore    ; load address of our interrupt handler
    li r2, IVT           ; load IVT address (0xff00)
    sw r1, 0(r2)         ; store handler address in ivt
                         ; now interrupts will jump to isr_ignore

    ; --- print prompt character '>' (ascii 62) ---
    li r1, 62            ; load '>' character
    li r2, UART_TX       ; load uart transmit register address
    sw r1, 0(r2)         ; write character to terminal
                         ; this prints our initial prompt

loop:
    ; --- check if character is available ---
    li r1, UART_STAT     ; load uart status register address
    lw r2, 0(r1)         ; read status byte
    li r4, 2             ; load mask for bit 1 (rx ready flag)
    and r2, r2, r4       ; check if bit 1 is set
    beq loop             ; if zero (no data), keep polling
                         ; this is a busy-wait loop

    ; --- read character from uart ---
    li r1, UART_RX       ; load uart receive register address
    lw r3, 0(r1)         ; read character into r3
                         ; reading consumes the character

    ; --- echo character back to terminal ---
    li r1, UART_TX       ; load uart transmit register address
    sw r3, 0(r1)         ; write character to output
                         ; user sees what they typed

    ; --- loop forever ---
    jmp loop             ; jump back to check for next character
                         ; this creates an infinite echo loop

isr_ignore:
    ; --- dummy interrupt handler ---
    sys 1                ; return from interrupt (rti)
                         ; we don't handle interrupts in this demo
                         ; but we need a handler installed anyway
`.trim();

export default function App() {
  const [sourceCode, setSourceCode] = useState(DEFAULT_CODE);
  const [viewMode, setViewMode] = useState<"WORKBENCH" | "TERMINAL" | "MANUAL">("WORKBENCH");

  const {
    cpu,
    state,
    output,
    isRunning,
    error,
    run,
    pause,
    step,
    reset,
    compileAndLoad,
    inputKey,
    clearOutput,
  } = useEmulator();

  // compile initial code only once on mount
  const hasCompiledInitial = useRef(false);
  useEffect(() => {
    if (!hasCompiledInitial.current) {
      compileAndLoad(sourceCode);
      hasCompiledInitial.current = true;
    }
  }, [compileAndLoad, sourceCode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isRunning) return;
      const target = e.target as HTMLElement;
      if (viewMode === "WORKBENCH" && (target.tagName === "TEXTAREA" || target.isContentEditable))
        return;
      if (["ArrowUp", "ArrowDown", "Space", "Backspace"].includes(e.code)) e.preventDefault();

      const char = e.key.length === 1 ? e.key.charCodeAt(0) : 0;
      if (e.key === "Enter") inputKey(10);
      else if (e.key === "Backspace") inputKey(8);
      else if (char > 0) inputKey(char);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRunning, inputKey, viewMode]);

  const handleAssemble = () => {
    compileAndLoad(sourceCode);
  };

  return (
    <div className="bg-background relative flex h-screen w-screen overflow-hidden p-2 sm:p-3 md:p-4">
      {/* animated background gradient */}
      <div className="pointer-events-none absolute inset-0 opacity-30">
        <div
          className="animate-gradient absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 80% 50% at 50% 0%, var(--primary) 0%, transparent 50%), 
                        radial-gradient(ellipse 60% 40% at 80% 70%, var(--accent) 0%, transparent 50%),
                        radial-gradient(ellipse 60% 40% at 20% 80%, var(--secondary) 0%, transparent 50%)`,
            backgroundSize: "200% 200%",
            animation: "gradient-shift 15s ease infinite",
          }}
        />
      </div>

      {/* main container */}
      <div className="border-primary/20 text-foreground relative z-10 flex h-full w-full overflow-hidden rounded-lg border-2 bg-black/80 font-mono shadow-lg backdrop-blur-sm">
        <Sidebar
          activeTab={
            viewMode === "TERMINAL" ? "terminal" : viewMode === "MANUAL" ? "manual" : "editor"
          }
          onTabChange={(t) => {
            if (t === "terminal") setViewMode("TERMINAL");
            if (t === "editor") setViewMode("WORKBENCH");
            if (t === "manual") setViewMode("MANUAL");
          }}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* top toolbar */}
          <header className="border-primary/10 flex h-14 shrink-0 items-center justify-between border-b bg-black/40 px-6 backdrop-blur-sm">
            <div className="flex items-center gap-4">
              <div className="text-muted-foreground flex items-center gap-2.5 font-mono text-sm font-bold tracking-wide">
                {viewMode === "WORKBENCH" ? (
                  <Code2 size={18} strokeWidth={2.5} className="text-primary" />
                ) : viewMode === "TERMINAL" ? (
                  <Monitor size={18} strokeWidth={2.5} className="text-primary" />
                ) : (
                  <FileText size={18} strokeWidth={2.5} className="text-primary" />
                )}
                <span className="lowercase">
                  {viewMode === "WORKBENCH"
                    ? "workbench"
                    : viewMode === "TERMINAL"
                      ? "terminal"
                      : "manual"}
                </span>
              </div>
              {error && (
                <div className="flex animate-pulse items-center gap-2 font-mono text-sm font-bold text-red-400">
                  <Bug size={16} /> <span className="lowercase">{error}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Button
                onClick={handleAssemble}
                variant="ghost"
                size="sm"
                className="text-primary hover:text-primary hover:bg-primary/10 group gap-2 lowercase transition-all duration-300"
              >
                <RefreshCw
                  size={16}
                  className="transition-transform duration-500 group-hover:rotate-180"
                />
                assemble
              </Button>

              <div className="bg-primary/20 h-6 w-px" />

              <Button
                onClick={step}
                disabled={isRunning}
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-primary group transition-all duration-300 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
                title="step"
              >
                <StepForward
                  size={20}
                  strokeWidth={2.5}
                  className="transition-transform duration-300 group-hover:translate-x-0.5"
                />
              </Button>

              <Button
                onClick={reset}
                variant="ghost"
                size="icon"
                className="group text-red-400 transition-all duration-300 hover:bg-red-500/5 hover:text-red-300"
                title="reset"
              >
                <RotateCcw
                  size={20}
                  strokeWidth={2.5}
                  className="transition-transform duration-500 group-hover:-rotate-180"
                />
              </Button>

              <Button
                onClick={isRunning ? pause : run}
                variant="ghost"
                size="sm"
                style={{
                  boxShadow: isRunning ? "0 0 10px rgba(239,68,68,0.4)" : "0 0 10px var(--primary)",
                }}
                className={`group min-w-[90px] gap-2 lowercase transition-all duration-300 ${
                  isRunning
                    ? "bg-red-500/90 text-white hover:bg-red-600 hover:text-white hover:shadow-[0_0_12px_rgba(239,68,68,0.5)]"
                    : "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground hover:shadow-[0_0_14px_var(--primary)]"
                }`}
              >
                {isRunning ? (
                  <>
                    <Pause size={16} fill="currentColor" strokeWidth={3} />
                    <span className="font-extrabold">pause</span>
                  </>
                ) : (
                  <>
                    <Play size={16} fill="currentColor" strokeWidth={3} />
                    <span className="font-extrabold">run</span>
                  </>
                )}
              </Button>
            </div>
          </header>

          {/* main content */}
          <div className="relative min-h-0 flex-1">
            {viewMode === "WORKBENCH" && (
              <div className="animate-in fade-in h-full duration-300">
                <ResizablePanelGroup direction="horizontal" className="h-full">
                  {/* left: editor */}
                  <ResizablePanel defaultSize={50} minSize={30}>
                    <div className="flex h-full flex-col">
                      <CodeEditor value={sourceCode} onChange={setSourceCode} />
                    </div>
                  </ResizablePanel>

                  <ResizableHandle className="bg-primary/10 hover:bg-primary active:bg-primary data-[resize-handle-active]:bg-primary w-1 transition-all duration-200" />

                  {/* right column */}
                  <ResizablePanel defaultSize={50} minSize={40}>
                    <ResizablePanelGroup direction="vertical">
                      {/* top right: terminal */}
                      <ResizablePanel defaultSize={40} minSize={25}>
                        <div className="flex h-full flex-col">
                          <Terminal output={output} isRunning={isRunning} onClear={clearOutput} />
                        </div>
                      </ResizablePanel>

                      <ResizableHandle className="bg-primary/10 hover:bg-primary active:bg-primary data-[resize-handle-active]:bg-primary h-1 transition-all duration-200" />

                      {/* bottom right: debugger */}
                      <ResizablePanel defaultSize={60} minSize={25}>
                        <Debugger cpu={cpu} state={state} />
                      </ResizablePanel>
                    </ResizablePanelGroup>
                  </ResizablePanel>
                </ResizablePanelGroup>
              </div>
            )}

            {viewMode === "TERMINAL" && (
              <div className="animate-in fade-in h-full w-full bg-black duration-300">
                <Terminal output={output} isRunning={isRunning} onClear={clearOutput} />
              </div>
            )}

            {viewMode === "MANUAL" && (
              <div className="animate-in fade-in h-full w-full duration-300">
                <Manual />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

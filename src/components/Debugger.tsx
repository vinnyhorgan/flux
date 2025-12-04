import { ArrowDownToLine, CircleDot, Play, ShieldCheck, ShieldOff } from "lucide-react";

import { CPU, type CPUState } from "../core/cpu";
import { disassemble } from "../core/disassembler";
import { MemoryViewer } from "./MemoryViewer";
import { Registers } from "./Registers";

/**
 * debugger panel props
 */
interface DebuggerProps {
  /** cpu instance for memory inspection */
  cpu: CPU;
  /** current cpu state snapshot */
  state: CPUState;
  /** set of breakpoint addresses */
  breakpoints: Set<number>;
  /** callback to toggle breakpoint at address */
  onToggleBreakpoint: (addr: number) => void;
  /** callback to clear all breakpoints */
  onClearBreakpoints: () => void;
}

/**
 * formats a number as 4-digit uppercase hex with 0x prefix
 */
const formatHex = (n: number): string => "0x" + n.toString(16).toUpperCase().padStart(4, "0");

/**
 * debugger component - displays cpu state and memory
 * shows program counter, flags, registers, and memory viewer
 */
export function Debugger({
  cpu,
  state,
  breakpoints,
  onToggleBreakpoint,
  onClearBreakpoints,
}: DebuggerProps) {
  const currentInstruction = cpu.memory[state.pc] ?? 0;
  const disasm = disassemble(currentInstruction);

  return (
    <div className="border-primary/10 flex h-full flex-col border-l bg-black/20 font-mono">
      {/* header */}
      <div className="border-primary/10 flex shrink-0 items-center justify-between border-b bg-black/40 px-4 py-3 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          {/* pc */}
          <div className="flex items-center gap-3">
            <Play size={16} fill="currentColor" className="text-primary shrink-0" />
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-xs font-bold tracking-wide lowercase">
                pc
              </span>
              <span className="text-primary text-xl font-bold drop-shadow-[0_0_8px_var(--primary)]">
                {formatHex(state.pc)}
              </span>
            </div>
          </div>

          {/* current instruction */}
          <div className="border-primary/10 flex items-center gap-2 border-l pl-4">
            <span className="bg-primary/10 text-primary w-36 truncate rounded px-2 py-1 text-center text-xs font-bold">
              {disasm}
            </span>
          </div>

          {/* sp */}
          <div className="border-primary/10 flex items-center gap-2 border-l pl-4">
            <ArrowDownToLine size={14} className="shrink-0 text-amber-400" />
            <span className="text-muted-foreground text-xs font-bold tracking-wide lowercase">
              sp
            </span>
            <span className="text-base font-bold text-amber-400">{formatHex(state.regs[14])}</span>
          </div>

          {/* breakpoints indicator */}
          {breakpoints.size > 0 && (
            <div className="border-primary/10 flex items-center gap-2 border-l pl-4">
              <button
                onClick={onClearBreakpoints}
                className="flex items-center gap-1.5 rounded bg-red-500/20 px-2.5 py-1 text-xs font-bold text-red-400 transition-all hover:bg-red-500/30"
              >
                <CircleDot size={12} />
                <span>{breakpoints.size} bp</span>
              </button>
            </div>
          )}

          {/* interrupt status */}
          <div className="border-primary/10 flex items-center gap-2 border-l pl-4">
            <div
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-bold lowercase transition-all duration-300 ${
                state.intEnabled
                  ? "bg-blue-500/20 text-blue-400"
                  : "bg-muted/20 text-muted-foreground/50"
              }`}
            >
              {state.intEnabled ? (
                <ShieldCheck size={13} strokeWidth={2.5} />
              ) : (
                <ShieldOff size={13} strokeWidth={2.5} className="opacity-50" />
              )}
              <span>int</span>
            </div>
            {state.intCount > 0 && (
              <span className="text-muted-foreground/50 font-mono text-xs">#{state.intCount}</span>
            )}
          </div>
        </div>

        {/* flags */}
        <div className="flex items-center gap-1.5">
          <div className="border-primary/10 flex items-center gap-1 rounded border bg-black/40 p-1">
            {["Z", "N", "C", "V"].map((flag) => (
              <span
                key={flag}
                className={`flex h-6 w-6 items-center justify-center rounded text-xs font-bold transition-all duration-300 ${
                  state.flags[flag.toLowerCase() as keyof typeof state.flags]
                    ? "bg-primary text-black"
                    : "text-muted-foreground/30 bg-black/40"
                } `}
              >
                {flag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* content area */}
      <div className="flex min-h-0 flex-1">
        {/* registers - fixed sidebar */}
        <div className="border-primary/10 w-36 shrink-0 border-r bg-black/30">
          <Registers state={state} />
        </div>

        {/* memory - main area */}
        <div className="min-w-0 flex-1">
          <MemoryViewer
            cpu={cpu}
            pc={state.pc}
            sp={state.regs[14]}
            breakpoints={breakpoints}
            onToggleBreakpoint={onToggleBreakpoint}
          />
        </div>
      </div>
    </div>
  );
}

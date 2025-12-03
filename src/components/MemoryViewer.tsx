import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ArrowDownToLine, CircleDot, ClipboardCopy, Code, MapPin, Search } from "lucide-react";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

import { CPU } from "../core/cpu";
import { disassemble } from "../core/disassembler";

interface MemoryViewerProps {
  cpu: CPU;
  pc: number;
  sp: number;
  breakpoints: Set<number>;
  onToggleBreakpoint: (addr: number) => void;
}

const ROW_HEIGHT = 32;
const BYTES_PER_ROW = 8;
const TOTAL_MEMORY = 65536;
const TOTAL_ROWS = TOTAL_MEMORY / BYTES_PER_ROW;

const formatHex = (n: number) => n.toString(16).toUpperCase().padStart(4, "0");

/** memoized memory cell to prevent unnecessary re-renders */
const MemoryCell = memo(function MemoryCell({
  addr,
  val,
  isPC,
  isSP,
  hasBreakpoint,
  onToggleBreakpoint,
}: {
  addr: number;
  val: number;
  isPC: boolean;
  isSP: boolean;
  hasBreakpoint: boolean;
  onToggleBreakpoint: (addr: number) => void;
}) {
  let bgClass = "bg-black/40";
  let textClass = "text-muted-foreground/50";

  if (val !== 0) {
    bgClass = "bg-primary/10";
    textClass = "text-primary";
  }

  if (hasBreakpoint) {
    bgClass = "bg-red-500/20 ring-2 ring-red-500";
    textClass = "text-red-400";
  }

  if (isPC) {
    bgClass = hasBreakpoint ? "bg-primary ring-2 ring-red-500" : "bg-primary";
    textClass = "text-black font-extrabold";
  } else if (isSP) {
    bgClass = hasBreakpoint ? "bg-amber-500 ring-2 ring-red-500" : "bg-amber-500";
    textClass = "text-black font-extrabold";
  }

  const disasm = disassemble(val);

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <span
          className={`flex h-6 cursor-context-menu items-center justify-center rounded font-mono text-xs font-bold transition-colors ${bgClass} ${textClass} hover:brightness-110`}
          title={`0x${formatHex(addr)}: ${disasm}`}
        >
          {formatHex(val)}
        </span>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        <div className="px-2 py-1.5 text-xs">
          <div className="text-muted-foreground">
            address: <span className="text-primary font-bold">0x{formatHex(addr)}</span>
          </div>
          <div className="text-muted-foreground">
            value: <span className="text-primary font-bold">0x{formatHex(val)}</span>
          </div>
          <div className="text-muted-foreground mt-1">
            <span className="font-bold text-amber-400">{disasm}</span>
          </div>
        </div>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => onToggleBreakpoint(addr)} className="gap-2">
          <CircleDot size={14} className={hasBreakpoint ? "text-red-400" : ""} />
          {hasBreakpoint ? "remove breakpoint" : "set breakpoint"}
        </ContextMenuItem>
        <ContextMenuItem
          onClick={() => navigator.clipboard.writeText(`0x${formatHex(addr)}`)}
          className="gap-2"
        >
          <ClipboardCopy size={14} />
          copy address
        </ContextMenuItem>
        <ContextMenuItem
          onClick={() => navigator.clipboard.writeText(`0x${formatHex(val)}`)}
          className="gap-2"
        >
          <ClipboardCopy size={14} />
          copy value
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => navigator.clipboard.writeText(disasm)} className="gap-2">
          <Code size={14} />
          copy disassembly
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
});

export function MemoryViewer({ cpu, pc, sp, breakpoints, onToggleBreakpoint }: MemoryViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [followMode, setFollowMode] = useState<"NONE" | "PC" | "SP">("PC");
  const [searchAddr, setSearchAddr] = useState("");
  const [viewHeight, setViewHeight] = useState(500);

  // auto-follow logic
  useEffect(() => {
    if (!containerRef.current) return;

    let targetAddr = -1;
    if (followMode === "PC") targetAddr = pc;
    if (followMode === "SP") targetAddr = sp;

    if (targetAddr !== -1) {
      const rowIndex = Math.floor(targetAddr / BYTES_PER_ROW);
      const containerHeight = containerRef.current.clientHeight;
      const targetTop = rowIndex * ROW_HEIGHT - containerHeight / 2 + ROW_HEIGHT / 2;

      containerRef.current.scrollTop = targetTop;
    }
  }, [pc, sp, followMode]);

  // jump to address logic
  const handleJump = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        const addr = parseInt(searchAddr, 16);
        if (!isNaN(addr) && addr >= 0 && addr < TOTAL_MEMORY) {
          setFollowMode("NONE");
          const rowIndex = Math.floor(addr / BYTES_PER_ROW);
          if (containerRef.current) {
            containerRef.current.scrollTop = rowIndex * ROW_HEIGHT;
          }
          setSearchAddr("");
        }
      }
    },
    [searchAddr]
  );

  // track container height for virtualization
  useEffect(() => {
    const updateHeight = () => {
      if (containerRef.current) {
        setViewHeight(containerRef.current.clientHeight);
      }
    };
    updateHeight();
    window.addEventListener("resize", updateHeight);
    return () => window.removeEventListener("resize", updateHeight);
  }, []);

  // memoized row data computation
  const { rows, offsetY } = useMemo(() => {
    const startIndex = Math.floor(scrollTop / ROW_HEIGHT);
    const visibleRowCount = Math.ceil(viewHeight / ROW_HEIGHT) + 2;

    const safeStart = Math.max(0, Math.min(startIndex, TOTAL_ROWS - visibleRowCount));
    const safeEnd = Math.min(TOTAL_ROWS, safeStart + visibleRowCount);

    const rows = [];
    for (let i = safeStart; i < safeEnd; i++) {
      const rowAddr = i * BYTES_PER_ROW;
      const cols = [];
      for (let c = 0; c < BYTES_PER_ROW; c++) {
        const addr = rowAddr + c;
        cols.push({ addr, val: cpu.peek(addr) });
      }
      rows.push({ addr: rowAddr, cols });
    }

    return { rows, offsetY: safeStart * ROW_HEIGHT };
  }, [scrollTop, viewHeight, cpu]);

  return (
    <div className="group relative flex h-full flex-col bg-black/20 font-mono text-sm">
      {/* toolbar */}
      <div className="border-primary/10 flex shrink-0 items-center justify-between border-b bg-black/40 px-3 py-2.5 backdrop-blur-sm">
        <div className="flex gap-2">
          <button
            onClick={() => setFollowMode("PC")}
            className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold tracking-wide lowercase transition-all duration-300 ${
              followMode === "PC"
                ? "bg-primary text-black"
                : "text-muted-foreground hover:text-primary hover:bg-primary/10 bg-black/40"
            }`}
          >
            <MapPin size={14} strokeWidth={2.5} /> pc
          </button>
          <button
            onClick={() => setFollowMode("SP")}
            className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold tracking-wide lowercase transition-all duration-300 ${
              followMode === "SP"
                ? "bg-amber-500 text-black"
                : "text-muted-foreground bg-black/40 hover:bg-amber-500/10 hover:text-amber-400"
            }`}
          >
            <ArrowDownToLine size={14} strokeWidth={2.5} /> sp
          </button>
        </div>

        {/* search bar */}
        <div className="group/search relative flex items-center">
          <Search
            size={14}
            className="text-muted-foreground group-focus-within/search:text-primary absolute left-2.5 transition-colors"
          />
          <input
            type="text"
            placeholder="goto 0x..."
            value={searchAddr}
            onChange={(e) => setSearchAddr(e.target.value)}
            onKeyDown={handleJump}
            className="border-primary/10 focus:border-primary/50 placeholder:text-muted-foreground/50 h-7 w-28 rounded border bg-black/40 pr-2 pl-8 font-mono text-xs font-bold text-white lowercase shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] transition-all duration-300 focus:w-32 focus:bg-black/60 focus:outline-none"
          />
        </div>
      </div>

      {/* virtual scroll container */}
      <div
        ref={containerRef}
        className="custom-scrollbar flex-1 overflow-y-scroll p-3"
        style={{ scrollbarGutter: "stable" }}
        onScroll={(e) => {
          setScrollTop(e.currentTarget.scrollTop);
        }}
        onWheel={() => setFollowMode("NONE")}
      >
        <div className="relative w-full" style={{ height: `${TOTAL_ROWS * ROW_HEIGHT}px` }}>
          <div
            className="absolute top-0 right-0 left-0"
            style={{ transform: `translateY(${offsetY}px)` }}
          >
            {rows.map((row) => (
              <div
                key={row.addr}
                className="hover:bg-primary/5 group flex h-[32px] items-center gap-3 rounded px-2 transition-colors"
              >
                {/* address */}
                <span className="text-muted-foreground/40 group-hover:text-muted-foreground/60 w-12 shrink-0 text-xs font-bold transition-colors select-none">
                  {formatHex(row.addr)}
                </span>

                {/* data bytes - grid layout */}
                <div className="grid flex-1 grid-cols-8 gap-1.5">
                  {row.cols.map((col) => (
                    <MemoryCell
                      key={col.addr}
                      addr={col.addr}
                      val={col.val}
                      isPC={col.addr === pc}
                      isSP={col.addr === sp}
                      hasBreakpoint={breakpoints.has(col.addr)}
                      onToggleBreakpoint={onToggleBreakpoint}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

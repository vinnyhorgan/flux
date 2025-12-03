import { useEffect, useRef, useState } from "react";

import { Anchor, Crosshair, Search } from "lucide-react";

import { CPU } from "../core/cpu";

interface MemoryViewerProps {
  cpu: CPU;
  pc: number;
  sp: number;
}

const ROW_HEIGHT = 32;
const BYTES_PER_ROW = 8;
const TOTAL_MEMORY = 65536;
const TOTAL_ROWS = TOTAL_MEMORY / BYTES_PER_ROW;

const formatHex = (n: number) => n.toString(16).toUpperCase().padStart(4, "0");

export function MemoryViewer({ cpu, pc, sp }: MemoryViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [followMode, setFollowMode] = useState<"NONE" | "PC" | "SP">("PC");
  const [searchAddr, setSearchAddr] = useState("");

  // auto-follow logic
  useEffect(() => {
    if (!containerRef.current) return;

    let targetAddr = -1;
    if (followMode === "PC") targetAddr = pc;
    if (followMode === "SP") targetAddr = sp;

    if (targetAddr !== -1) {
      const rowIndex = Math.floor(targetAddr / BYTES_PER_ROW);
      const viewHeight = containerRef.current.clientHeight;
      const targetTop = rowIndex * ROW_HEIGHT - viewHeight / 2 + ROW_HEIGHT / 2;

      containerRef.current.scrollTop = targetTop;
    }
  }, [pc, sp, followMode]);

  // jump to address logic
  const handleJump = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      // parse input as hex
      const addr = parseInt(searchAddr, 16);
      if (!isNaN(addr) && addr >= 0 && addr < TOTAL_MEMORY) {
        setFollowMode("NONE");

        // calculate scroll position
        const rowIndex = Math.floor(addr / BYTES_PER_ROW);
        if (containerRef.current) {
          containerRef.current.scrollTop = rowIndex * ROW_HEIGHT;
        }
        setSearchAddr(""); // clear input on success
      }
    }
  };

  // virtualization math - use state for view height to avoid ref access during render
  const [viewHeight, setViewHeight] = useState(500);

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

  const offsetY = safeStart * ROW_HEIGHT;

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
            <Crosshair size={14} strokeWidth={2.5} /> pc
          </button>
          <button
            onClick={() => setFollowMode("SP")}
            className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold tracking-wide lowercase transition-all duration-300 ${
              followMode === "SP"
                ? "bg-amber-500 text-black"
                : "text-muted-foreground bg-black/40 hover:bg-amber-500/10 hover:text-amber-400"
            }`}
          >
            <Anchor size={14} strokeWidth={2.5} /> sp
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
                  {row.cols.map((col) => {
                    let bgClass = "bg-black/40";
                    let textClass = "text-muted-foreground/50";

                    // highlight non-zero values
                    if (col.val !== 0) {
                      bgClass = "bg-primary/10";
                      textClass = "text-primary";
                    }

                    // pc highlight (green)
                    if (col.addr === pc) {
                      bgClass = "bg-primary";
                      textClass = "text-black font-extrabold";
                    }
                    // sp highlight (amber)
                    else if (col.addr === sp) {
                      bgClass = "bg-amber-500";
                      textClass = "text-black font-extrabold";
                    }

                    return (
                      <span
                        key={col.addr}
                        className={`flex h-6 items-center justify-center rounded font-mono text-xs font-bold transition-all duration-200 ${bgClass} ${textClass} hover:bg-primary/20`}
                        title={`0x${col.addr.toString(16).toUpperCase().padStart(4, "0")}`}
                      >
                        {formatHex(col.val)}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

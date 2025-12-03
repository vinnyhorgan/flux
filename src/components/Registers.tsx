import type { CPUState } from "../core/cpu";

/**
 * register display props
 */
interface RegistersProps {
  /** current cpu state with register values */
  state: CPUState;
}

/**
 * formats a number as 4-digit uppercase hex with 0x prefix
 */
const formatHex = (n: number): string => "0x" + n.toString(16).toUpperCase().padStart(4, "0");

/**
 * registers component - displays all 16 general-purpose registers
 * highlights the most recently modified register
 */
export function Registers({ state }: RegistersProps) {
  return (
    <div
      className="no-scrollbar h-full overflow-y-scroll p-2 font-mono text-xs"
      style={{ scrollbarGutter: "stable" }}
    >
      {/* header */}
      <div className="border-primary/10 mb-2 border-b pb-1.5">
        <span className="text-muted-foreground text-xs font-bold tracking-wide lowercase">
          registers
        </span>
      </div>

      <div className="flex flex-col gap-0.5">
        {state.regs.map((val, i) => {
          const isChanged = state.lastDest === i;

          let label = `r${i}`;
          if (i === 14) label = "sp";
          if (i === 15) label = "lr";

          return (
            <div
              key={i}
              className={`flex items-center justify-between gap-1 rounded px-1.5 py-0.5 transition-all duration-300 ${
                isChanged
                  ? "bg-primary/20 shadow-[0_0_8px_rgba(74,222,128,0.2)]"
                  : "hover:bg-white/5"
              } `}
            >
              <span
                className={`text-xs font-bold tracking-wide transition-colors ${isChanged ? "text-primary" : "text-muted-foreground"}`}
              >
                {label}
              </span>
              <span
                className={`text-xs font-bold transition-colors ${isChanged ? "text-white drop-shadow-[0_0_4px_var(--primary)]" : "text-primary/80"}`}
              >
                {formatHex(val)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

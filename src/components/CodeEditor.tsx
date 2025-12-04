import { useEffect, useRef, useState } from "react";

import { StreamLanguage } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";
import { createTheme } from "@uiw/codemirror-themes";
import CodeMirror, { EditorView } from "@uiw/react-codemirror";
import { Check, ChevronDown, Copy, FileCode } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { type Program, programs } from "../programs";

// --- flux-16 language definition ---
const registers = /^(r\d{1,2}|sp|lr)\b/i;

const systemConstants =
  /^(ivt|epc|eflags|uart_tx|uart_rx|uart_stat|vt_cursor_x|vt_cursor_y|vt_cmd|vt_width|vt_height|vt_clear|vt_clear_line|vt_home)\b/i;

const directives = /^\.(org|word|define|equ|ascii|asciiz|string|align|space|skip)\b/i;

const instructions = new RegExp(
  "^(" +
    // real instructions
    "add|sub|adc|and|or|xor|sra|sll|srl|lw|sw|addi|lui|jalr|sys|" +
    // branch base
    "b|" +
    // pseudo-ops
    "nop|mov|cmp|neg|jmp|call|ret|tst|clr|inc|dec|halt|rti|" +
    // macros
    "li|not|push|pop|" +
    // branch variants
    "beq|bne|bcs|bcc|bmi|bpl|bvs|bvc|bhi|bls|bge|blt|bgt|ble|bal" +
    ")\\b",
  "i"
);

const fluxAssembly = StreamLanguage.define({
  token(stream) {
    // skip whitespace
    if (stream.eatSpace()) return null;

    // comments
    if (stream.peek() === ";") {
      stream.skipToEnd();
      return "comment";
    }

    // string literals
    if (stream.peek() === '"') {
      stream.next();
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === '"') break;
        if (ch === "\\") stream.next(); // skip escaped char
      }
      return "string";
    }

    // character literals
    if (stream.peek() === "'") {
      stream.next();
      if (stream.peek() === "\\") {
        stream.next();
        stream.next();
      } else {
        stream.next();
      }
      if (stream.peek() === "'") stream.next();
      return "string";
    }

    // directives
    if (stream.match(directives)) return "keyword";

    // binary numbers
    if (stream.match(/^0b[01]+/i)) return "number";

    // hex numbers (0x or $)
    if (stream.match(/^0x[0-9a-fA-F]+/i)) return "number";
    if (stream.match(/^\$[0-9a-fA-F]+/)) return "number";

    // decimal numbers (including negative)
    if (stream.match(/^-?\d+/)) return "number";

    // label definitions (word followed by colon)
    if (stream.match(/^[a-zA-Z_][a-zA-Z0-9_]*:/)) return "labelName";

    // instructions (must check before general identifiers)
    if (stream.match(instructions)) return "typeName";

    // registers
    if (stream.match(registers)) return "variableName";

    // system constants
    if (stream.match(systemConstants)) return "atom";

    // label references / other identifiers
    if (stream.match(/^[a-zA-Z_][a-zA-Z0-9_]*/)) return "variableName.special";

    // operators for expressions
    if (stream.match(/^[+\-*/]/)) return "operator";

    // punctuation
    if (stream.match(/^[(),]/)) return "punctuation";

    // skip unknown character
    stream.next();
    return null;
  },
});

// --- color theme ---
const phosphorSyntax = createTheme({
  theme: "dark",
  settings: {
    background: "transparent",
    foreground: "var(--color-primary)",
    caret: "var(--color-primary)",
    selection: "var(--color-secondary)",
    selectionMatch: "var(--color-secondary)",
    gutterBackground: "transparent",
    gutterForeground: "var(--color-muted-foreground)",
    lineHighlight: "transparent",
  },
  styles: [
    // comments - muted green italic
    { tag: t.comment, color: "#4d7a4d", fontStyle: "italic" },
    // instructions - bright green bold
    { tag: t.typeName, color: "#33ff33", fontWeight: "bold" },
    // registers (r0-r15, sp, lr) - gold
    { tag: t.variableName, color: "#ffd700", fontWeight: "bold" },
    // label definitions - gold
    { tag: t.labelName, color: "#ffd700", fontWeight: "bold" },
    // label references - lighter gold
    { tag: t.special(t.variableName), color: "#d4a" },
    // system constants (IVT, UART_TX, etc) - cyan
    { tag: t.atom, color: "#22d3ee", fontWeight: "bold" },
    // numbers - blue
    { tag: t.number, color: "#60a5fa" },
    // directives (.org, .word) - purple
    { tag: t.keyword, color: "#c084fc", fontWeight: "bold" },
    // punctuation
    { tag: t.punctuation, color: "#6b7280" },
  ],
});

// --- editor structural theme ---
const editorTheme = EditorView.theme({
  "&": {
    height: "100%",
    fontSize: "16px",
    fontFamily: "'JetBrains Mono', monospace",
    fontVariantLigatures: "none",
  },
  ".cm-content": {
    fontFamily: "'JetBrains Mono', monospace",
  },
  ".cm-gutters": {
    fontFamily: "'JetBrains Mono', monospace",
    borderRight: "1px solid var(--color-border)",
    paddingRight: "4px",
    paddingLeft: "16px",
  },
  ".cm-line": {
    fontFamily: "'JetBrains Mono', monospace",
  },
  ".cm-cursor": {
    borderLeftColor: "var(--color-primary)",
    borderLeftWidth: "2px",
  },
  ".cm-activeLine": {
    backgroundColor: "rgba(51, 255, 51, 0.1)",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "transparent",
    color: "var(--color-primary)",
    fontWeight: "bold",
  },
  "&.cm-focused .cm-selectionBackground, ::selection": {
    backgroundColor: "rgba(51, 255, 51, 0.25) !important",
  },
  ".cm-scroller": {
    overflow: "auto",
  },
  ".cm-scroller::-webkit-scrollbar": {
    width: "14px",
    height: "14px",
    background: "rgba(0, 0, 0, 0.3)",
  },
  ".cm-scroller::-webkit-scrollbar-thumb": {
    background: "var(--color-primary)",
    border: "3px solid rgba(0, 0, 0, 0.3)",
    borderRadius: "2px",
  },
  ".cm-scroller::-webkit-scrollbar-thumb:hover": {
    filter: "brightness(1.2)",
  },
  ".cm-scroller::-webkit-scrollbar-corner": {
    background: "rgba(0, 0, 0, 0.3)",
  },
});

/**
 * code editor component props
 */
interface CodeEditorProps {
  /** current source code */
  value: string;
  /** callback when code changes */
  onChange: (val: string) => void;
}

/**
 * flux-16 assembly code editor
 *
 * features:
 * - syntax highlighting for flux-16 assembly
 * - line numbers and cursor position tracking
 * - local storage persistence
 * - copy to clipboard
 * - example program selector
 * - vim-style monospace display
 */
export function CodeEditor({ value, onChange }: CodeEditorProps) {
  const editorRef = useRef<EditorView | null>(null);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const [copied, setCopied] = useState(false);
  const [initialValue] = useState(value);
  const [pendingProgram, setPendingProgram] = useState<Program | null>(null);
  const hasLoadedFromStorage = useRef(false);
  const lastCursorUpdateRef = useRef(0);

  // derive line count and modified state from value (no state needed)
  const lineCount = value.split("\n").length;
  const isModified = value !== initialValue;

  // auto-save to localstorage with debounce
  useEffect(() => {
    if (!value || value === initialValue || !hasLoadedFromStorage.current) return;

    const timer = setTimeout(() => {
      try {
        localStorage.setItem("flux16-code", value);
      } catch {
        // silently fail if localstorage is unavailable
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [value, initialValue]);

  // load from localstorage on mount only
  useEffect(() => {
    try {
      const saved = localStorage.getItem("flux16-code");
      if (saved && saved.trim()) {
        onChange(saved);
      }
      hasLoadedFromStorage.current = true;
    } catch {
      hasLoadedFromStorage.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLoadProgram = (program: Program) => {
    if (isModified) {
      setPendingProgram(program);
    } else {
      onChange(program.source);
      localStorage.setItem("flux16-code", program.source);
    }
  };

  const confirmLoadProgram = () => {
    if (pendingProgram) {
      onChange(pendingProgram.source);
      localStorage.setItem("flux16-code", pendingProgram.source);
      setPendingProgram(null);
    }
  };

  return (
    <div className="flex h-full w-full flex-col">
      {/* header */}
      <div className="border-primary/10 flex h-10 shrink-0 items-center justify-between border-b bg-black/40 px-4 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <FileCode size={18} className="text-primary" />
          <div
            className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${isModified ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]" : "bg-primary/30"}`}
          />
        </div>

        <div className="flex items-center gap-3">
          {/* line count */}
          <div className="text-muted-foreground flex items-center gap-1.5 font-mono text-xs">
            <span className="text-primary font-bold">{lineCount}</span>
            <span>lines</span>
          </div>

          <div className="bg-primary/20 h-4 w-px" />

          {/* cursor position */}
          <div className="text-muted-foreground flex items-center gap-1.5 font-mono text-xs">
            <span className="text-primary font-bold">{cursorPos.line}</span>
            <span>:</span>
            <span className="text-primary font-bold">{cursorPos.col}</span>
          </div>

          <div className="bg-primary/20 h-4 w-px" />

          {/* copy button */}
          <button
            onClick={handleCopy}
            className="group hover:bg-primary/10 text-muted-foreground hover:text-primary rounded-md p-1.5 transition-all duration-300 hover:shadow-[0_0_8px_var(--primary)] active:scale-90"
            title="copy code"
          >
            {copied ? (
              <Check size={16} strokeWidth={2.5} className="text-primary" />
            ) : (
              <Copy
                size={16}
                strokeWidth={2.5}
                className="transition-transform duration-300 group-hover:scale-110"
              />
            )}
          </button>

          {/* program selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="text-muted-foreground hover:text-primary hover:bg-primary/10 flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-bold transition-all"
                title="load example program"
              >
                <span>examples</span>
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[420px]">
              <DropdownMenuLabel className="lowercase">example programs</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="grid grid-cols-2 gap-1 p-1">
                {programs.map((program) => (
                  <DropdownMenuItem
                    key={program.id}
                    onClick={() => handleLoadProgram(program)}
                    className="focus:bg-primary/20 focus:text-foreground flex cursor-pointer flex-col items-start gap-0.5 rounded-md p-2"
                  >
                    <span className="font-bold">{program.name}</span>
                    <span className="text-muted-foreground line-clamp-1 text-xs">
                      {program.description}
                    </span>
                  </DropdownMenuItem>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* confirmation dialog for loading program with unsaved changes */}
      <AlertDialog open={!!pendingProgram} onOpenChange={() => setPendingProgram(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="lowercase">load example program?</AlertDialogTitle>
            <AlertDialogDescription className="lowercase">
              you have unsaved changes. loading "{pendingProgram?.name}" will replace your current
              code. this action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="lowercase">cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmLoadProgram} className="lowercase">
              load program
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* editor */}
      <div className="relative min-h-0 flex-1 bg-black/20">
        <CodeMirror
          ref={editorRef}
          value={value}
          height="100%"
          theme={[editorTheme, phosphorSyntax]}
          extensions={[fluxAssembly]}
          onChange={onChange}
          onUpdate={(viewUpdate) => {
            // throttle cursor position updates to prevent infinite loops
            const now = Date.now();
            if (viewUpdate.view && now - lastCursorUpdateRef.current > 100) {
              const pos = viewUpdate.state.selection.main.head;
              const line = viewUpdate.state.doc.lineAt(pos);
              const newPos = {
                line: line.number,
                col: pos - line.from + 1,
              };

              // only update if actually changed
              setCursorPos((prev) => {
                if (prev.line === newPos.line && prev.col === newPos.col) {
                  return prev;
                }
                return newPos;
              });
              lastCursorUpdateRef.current = now;
            }
          }}
          className="h-full"
          basicSetup={{
            lineNumbers: true,
            foldGutter: true,
            highlightActiveLine: true,
            highlightActiveLineGutter: true,
            defaultKeymap: true,
            bracketMatching: true,
            closeBrackets: true,
            history: true,
            drawSelection: true,
            indentOnInput: true,
            syntaxHighlighting: true,
            searchKeymap: true,
            autocompletion: true,
          }}
        />
      </div>
    </div>
  );
}

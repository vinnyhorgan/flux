import {
  ADDR_EFLAGS,
  ADDR_EPC,
  ADDR_IVT,
  ADDR_UART_RX,
  ADDR_UART_STAT,
  ADDR_UART_TX,
  ADDR_VT_HEIGHT,
  ADDR_VT_WIDTH,
  BRANCH_ALIASES,
  Condition,
  INSTRUCTION_SET,
  Opcode,
  R_LINK,
  R_SP,
} from "./isa";

/**
 * symbol table maps label names to memory addresses
 */
type SymbolTable = Record<string, number>;

/**
 * assembler error with line number context
 * provides precise error location for debugging
 */
export class AssemblerError extends Error {
  public line: number;

  constructor(line: number, message: string) {
    super(`line ${line}: ${message}`);
    this.line = line;
  }
}

/**
 * pre-defined system constants available to all programs
 * these map to memory-mapped io registers and system addresses
 */
const SYSTEM_CONSTANTS: SymbolTable = {
  // uart (serial terminal)
  UART_TX: ADDR_UART_TX,
  UART_RX: ADDR_UART_RX,
  UART_STAT: ADDR_UART_STAT,
  // vt-16 terminal info (read-only)
  VT_WIDTH: ADDR_VT_WIDTH,
  VT_HEIGHT: ADDR_VT_HEIGHT,
  // escape sequence codes (for building vt-100 sequences)
  ESC: 27, // escape character
  // system
  IVT: ADDR_IVT,
  EPC: ADDR_EPC,
  EFLAGS: ADDR_EFLAGS,
};

/**
 * pseudo-instructions that expand to real instructions
 * these provide convenient shortcuts for common operations
 */
const PSEUDO_OPS: Record<string, boolean> = {
  NOP: true,
  MOV: true,
  CMP: true,
  NEG: true,
  TST: true,
  CLR: true,
  INC: true,
  DEC: true,
  RET: true,
  JMP: true,
  LJMP: true, // long jump to any address
  HALT: true,
  RTI: true,
  CALL: true,
  LCALL: true, // long call to any address
};

/**
 * parses a character literal like 'A' or '\n'
 * @returns ascii value or null if not a char literal
 */
function parseCharLiteral(str: string): number | null {
  // handle escaped characters
  if (str.length === 4 && str.startsWith("'\\") && str.endsWith("'")) {
    const escaped = str[2];
    switch (escaped) {
      case "N":
        return 10; // newline
      case "R":
        return 13; // carriage return
      case "T":
        return 9; // tab
      case "0":
        return 0; // null
      case "\\":
        return 92; // backslash
      case "'":
        return 39; // single quote
      default:
        return null;
    }
  }

  // handle regular characters like 'A'
  if (str.length === 3 && str.startsWith("'") && str.endsWith("'")) {
    return str.charCodeAt(1);
  }

  return null;
}

/**
 * parses a numeric literal (decimal, hex, or binary)
 * @returns parsed number or NaN if invalid
 */
function parseNumericLiteral(str: string): number {
  const up = str.toUpperCase();

  // binary: 0b1010
  if (up.startsWith("0B")) {
    const val = parseInt(up.substring(2), 2);
    return val;
  }

  // hex: 0x1A or $1A
  if (up.startsWith("0X")) {
    return parseInt(up.substring(2), 16);
  }
  if (up.startsWith("$")) {
    return parseInt(up.substring(1), 16);
  }

  // decimal (may be negative)
  return parseInt(str, 10);
}

/**
 * parses a string literal and returns array of ascii codes
 * supports escape sequences: \n \r \t \0 \\ \"
 */
function parseStringLiteral(str: string): number[] {
  if (!str.startsWith('"') || !str.endsWith('"')) {
    throw new Error(`invalid string literal: ${str}`);
  }

  const content = str.slice(1, -1);
  const result: number[] = [];

  for (let i = 0; i < content.length; i++) {
    if (content[i] === "\\") {
      i++;
      switch (content[i]) {
        case "n":
          result.push(10);
          break;
        case "r":
          result.push(13);
          break;
        case "t":
          result.push(9);
          break;
        case "0":
          result.push(0);
          break;
        case "\\":
          result.push(92);
          break;
        case '"':
          result.push(34);
          break;
        default:
          throw new Error(`unknown escape sequence: \\${content[i]}`);
      }
    } else {
      result.push(content.charCodeAt(i));
    }
  }

  return result;
}

/**
 * evaluates simple expressions like "label+2" or "SIZE*4"
 * supports: +, -, *, /
 */
function evaluateExpression(str: string, symbols: SymbolTable): number {
  // try simple value first
  const simple = resolveSimpleValue(str, symbols);
  if (!isNaN(simple)) return simple;

  // try addition: A+B
  const addMatch = str.match(/^(.+)\+(.+)$/);
  if (addMatch) {
    const left = evaluateExpression(addMatch[1], symbols);
    const right = evaluateExpression(addMatch[2], symbols);
    return (left + right) & 0xffff;
  }

  // try subtraction: A-B (but not negative numbers)
  const subMatch = str.match(/^(.+)-([^-].*)$/);
  if (subMatch && subMatch[1].length > 0) {
    const left = evaluateExpression(subMatch[1], symbols);
    const right = evaluateExpression(subMatch[2], symbols);
    return (left - right) & 0xffff;
  }

  // try multiplication: A*B
  const mulMatch = str.match(/^(.+)\*(.+)$/);
  if (mulMatch) {
    const left = evaluateExpression(mulMatch[1], symbols);
    const right = evaluateExpression(mulMatch[2], symbols);
    return (left * right) & 0xffff;
  }

  // try division: A/B
  const divMatch = str.match(/^(.+)\/(.+)$/);
  if (divMatch) {
    const left = evaluateExpression(divMatch[1], symbols);
    const right = evaluateExpression(divMatch[2], symbols);
    if (right === 0) throw new Error("division by zero");
    return Math.floor(left / right) & 0xffff;
  }

  throw new Error(`invalid expression '${str}'`);
}

/**
 * resolves a simple value: number, char literal, or symbol
 */
function resolveSimpleValue(str: string, symbols: SymbolTable): number {
  const up = str.toUpperCase();

  // check symbol table first
  if (up in symbols) return symbols[up];

  // try char literal
  const charVal = parseCharLiteral(up);
  if (charVal !== null) return charVal;

  // try numeric literal
  return parseNumericLiteral(str);
}

/**
 * calculates the number of machine words an instruction will consume
 * accounts for multi-word expansions of macros
 */
function getInstructionSize(parts: string[], rawLine: string, symbols: SymbolTable): number {
  const mnemonic = parts[0];

  if (mnemonic === ".WORD") return parts.length - 1;
  if (mnemonic === ".ORG") return 0;
  if (mnemonic === ".DEFINE" || mnemonic === ".EQU") return 0;
  if (mnemonic === ".ALIGN") return 0; // handled specially
  if (mnemonic === ".SPACE" || mnemonic === ".SKIP") {
    // use evaluateExpression to resolve symbols like .SPACE SIZE
    try {
      const count = evaluateExpression(parts[1], symbols);
      return isNaN(count) ? 0 : count;
    } catch {
      // if symbol not yet defined, try numeric literal
      const count = parseNumericLiteral(parts[1]);
      return isNaN(count) ? 0 : count;
    }
  }
  if (mnemonic === ".ASCII" || mnemonic === ".ASCIIZ" || mnemonic === ".STRING") {
    // extract string from raw line to preserve case and spaces
    const match = rawLine.match(/"([^"]*)"/);
    if (!match) return 0;
    const len = match[1].replace(/\\./g, "X").length; // escape sequences count as 1
    return mnemonic === ".ASCIIZ" || mnemonic === ".STRING" ? len + 1 : len;
  }

  if (["LI", "PUSH", "POP", "NOT"].includes(mnemonic)) return 2;
  if (mnemonic === "CALL") return 3;
  if (mnemonic === "LJMP") return 3; // long jump: LUI + ADDI + JALR
  if (mnemonic === "LCALL") return 5; // long call: LI lr (2) + LI temp (2) + JALR (1)
  if (mnemonic.endsWith(":")) return 0;
  return 1;
}

/**
 * tokenizes a line of assembly source
 * strips comments, normalizes whitespace, uppercases mnemonics
 * preserves string literals
 * @param line - raw assembly source line
 * @returns array of uppercase tokens
 */
function tokenize(line: string): string[] {
  // find comment start, but not inside character literals
  let commentIdx = -1;
  let inCharLiteral = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === "'" && !inCharLiteral) {
      inCharLiteral = true;
    } else if (line[i] === "'" && inCharLiteral) {
      inCharLiteral = false;
    } else if (line[i] === ";" && !inCharLiteral) {
      commentIdx = i;
      break;
    }
  }
  const text = commentIdx !== -1 ? line.substring(0, commentIdx) : line;
  return text
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((s) => s.toUpperCase());
}

/**
 * extracts a string literal from a raw line (preserves case)
 */
function extractStringLiteral(line: string): string | null {
  const match = line.match(/"([^"]*)"/);
  return match ? `"${match[1]}"` : null;
}

/**
 * assembles flux-16 assembly source code into machine code
 *
 * two-pass assembler:
 * 1. first pass: resolves labels and symbol definitions
 * 2. second pass: generates machine code with resolved addresses
 *
 * supported directives:
 * - .org ADDRESS - set program counter
 * - .define NAME VALUE - define constant (alias: .equ)
 * - .word V1, V2, ... - emit word values
 * - .ascii "string" - emit string as words (no null terminator)
 * - .asciiz "string" - emit null-terminated string (alias: .string)
 * - .align N - align to N-word boundary
 * - .space N - reserve N words of zero (alias: .skip)
 *
 * supported literals:
 * - decimal: 42, -10
 * - hex: 0x2A, $2A
 * - binary: 0b101010
 * - char: 'A', '\n'
 * - expressions: label+2, SIZE*4
 *
 * @param source - assembly source code as string
 * @returns binary machine code ready to load into cpu
 * @throws AssemblerError with line number on syntax or semantic errors
 */
export function assemble(source: string): Uint16Array {
  const lines = source.split("\n");
  const symbols: SymbolTable = { ...SYSTEM_CONSTANTS };
  const binary: number[] = [];

  // pass 1: symbol resolution & definitions
  let pc = 0;
  for (let i = 0; i < lines.length; i++) {
    const parts = tokenize(lines[i]);
    if (parts.length === 0) continue;

    const mnemonic = parts[0];

    // handle definitions (.define and .equ)
    if (mnemonic === ".DEFINE" || mnemonic === ".EQU") {
      if (parts.length < 3) throw new AssemblerError(i + 1, `incomplete ${mnemonic}`);
      const name = parts[1];
      const valStr = parts.slice(2).join("");

      // check for duplicate before evaluating
      if (symbols[name] !== undefined && !SYSTEM_CONSTANTS[name])
        throw new AssemblerError(i + 1, `duplicate symbol '${name}'`);

      // evaluate expression for value
      try {
        const val = evaluateExpression(valStr, symbols);
        symbols[name] = val;
      } catch {
        throw new AssemblerError(i + 1, `invalid value for constant '${name}'`);
      }
      continue;
    }

    // handle org
    if (mnemonic === ".ORG") {
      if (parts.length < 2) throw new AssemblerError(i + 1, "missing address for .ORG");
      const addr = parseNumericLiteral(parts[1]);
      if (isNaN(addr)) throw new AssemblerError(i + 1, "invalid .ORG address");
      pc = addr;
      continue;
    }

    // handle align (just count, don't know final alignment yet)
    if (mnemonic === ".ALIGN") {
      // will handle in pass 2
      continue;
    }

    if (mnemonic.endsWith(":")) {
      const label = mnemonic.slice(0, -1);
      if (symbols[label] !== undefined && !SYSTEM_CONSTANTS[label]) {
        throw new AssemblerError(i + 1, `duplicate label '${label}'`);
      }
      symbols[label] = pc;
      if (parts.length > 1) pc += getInstructionSize(parts.slice(1), lines[i], symbols);
    } else {
      pc += getInstructionSize(parts, lines[i], symbols);
    }
  }

  // pass 2: code generation
  pc = 0;
  for (let i = 0; i < lines.length; i++) {
    const parts = tokenize(lines[i]);
    if (parts.length === 0) continue;

    let mnemonic = parts[0];
    let args = parts.slice(1);

    if (mnemonic === ".DEFINE" || mnemonic === ".EQU") continue;

    if (mnemonic === ".ORG") {
      const target = parseNumericLiteral(args[0]);
      if (target < pc) throw new AssemblerError(i + 1, ".ORG cannot move backwards");
      while (pc < target) {
        binary.push(0);
        pc++;
      }
      continue;
    }

    if (mnemonic === ".ALIGN") {
      if (args.length < 1) throw new AssemblerError(i + 1, "missing alignment value for .ALIGN");
      const alignment = evaluateExpression(args[0], symbols);
      if (isNaN(alignment) || alignment < 1)
        throw new AssemblerError(i + 1, "invalid alignment value");
      while (pc % alignment !== 0) {
        binary.push(0);
        pc++;
      }
      continue;
    }

    if (mnemonic === ".SPACE" || mnemonic === ".SKIP") {
      if (args.length < 1) throw new AssemblerError(i + 1, `missing count for ${mnemonic}`);
      const count = evaluateExpression(args[0], symbols);
      if (isNaN(count) || count < 0) throw new AssemblerError(i + 1, "invalid space count");
      for (let j = 0; j < count; j++) {
        binary.push(0);
        pc++;
      }
      continue;
    }

    if (mnemonic.endsWith(":")) {
      if (args.length === 0) continue;
      mnemonic = args[0];
      args = args.slice(1);
    }

    try {
      // .word directive
      if (mnemonic === ".WORD") {
        for (const arg of args) {
          const val = evaluateExpression(arg, symbols);
          binary.push(val & 0xffff);
          pc++;
        }
        continue;
      }

      // .ascii directive (no null terminator)
      if (mnemonic === ".ASCII") {
        const strLit = extractStringLiteral(lines[i]);
        if (!strLit) throw new Error("missing string literal for .ASCII");
        const chars = parseStringLiteral(strLit);
        for (const c of chars) {
          binary.push(c & 0xffff);
          pc++;
        }
        continue;
      }

      // .asciiz / .string directive (null terminated)
      if (mnemonic === ".ASCIIZ" || mnemonic === ".STRING") {
        const strLit = extractStringLiteral(lines[i]);
        if (!strLit) throw new Error(`missing string literal for ${mnemonic}`);
        const chars = parseStringLiteral(strLit);
        for (const c of chars) {
          binary.push(c & 0xffff);
          pc++;
        }
        binary.push(0); // null terminator
        pc++;
        continue;
      }

      const instructions = encodeInstruction(mnemonic, args, pc, symbols);
      binary.push(...instructions);
      pc += instructions.length;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new AssemblerError(i + 1, message);
    }
  }

  return new Uint16Array(binary);
}

function encodeInstruction(
  mnemonic: string,
  args: string[],
  pc: number,
  symbols: SymbolTable
): number[] {
  // macros
  if (mnemonic === "LI") {
    const rd = parseReg(args[0]);
    const val = evaluateExpression(args[1], symbols);
    let upper = (val >>> 8) & 0xff;
    let lower = val & 0xff;

    if (lower > 127) {
      upper = (upper + 1) & 0xff;
      lower = lower - 256;
    }
    return [encodeJ(Opcode.LUI, rd, upper), encodeJ(Opcode.ADDI, rd, lower & 0xff)];
  }

  if (mnemonic === "NOT") {
    const rd = parseReg(args[0]);
    const rs = parseReg(args[1]);
    return [encodeR(Opcode.SUB, rd, 0, rs), encodeJ(Opcode.ADDI, rd, 0xff)];
  }

  if (mnemonic === "PUSH") {
    const rs = parseReg(args[0]);
    return [encodeJ(Opcode.ADDI, R_SP, 0xff), encodeI(Opcode.SW, rs, R_SP, 0)];
  }

  if (mnemonic === "POP") {
    const rd = parseReg(args[0]);
    return [encodeI(Opcode.LW, rd, R_SP, 0), encodeJ(Opcode.ADDI, R_SP, 1)];
  }

  // pseudo-ops
  if (PSEUDO_OPS[mnemonic]) {
    switch (mnemonic) {
      case "NOP":
        return [encodeR(Opcode.ADD, 0, 0, 0)];
      case "MOV":
        return [encodeR(Opcode.ADD, parseReg(args[0]), parseReg(args[1]), 0)];
      case "CMP":
        return [encodeR(Opcode.SUB, 0, parseReg(args[0]), parseReg(args[1]))];
      case "NEG":
        return [encodeR(Opcode.SUB, parseReg(args[0]), 0, parseReg(args[1]))];
      case "TST":
        return [encodeR(Opcode.AND, 0, parseReg(args[0]), parseReg(args[1]))];
      case "CLR":
        return [encodeR(Opcode.ADD, parseReg(args[0]), 0, 0)];
      case "INC":
        return [encodeJ(Opcode.ADDI, parseReg(args[0]), 1)];
      case "DEC":
        return [encodeJ(Opcode.ADDI, parseReg(args[0]), 0xff)];
      case "RET":
        return [encodeR(Opcode.JALR, 0, R_LINK, 0)];
      case "HALT":
        return [encodeJ(Opcode.SYS, 0, 0)];
      case "RTI":
        return [encodeJ(Opcode.SYS, 0, 1)];
      case "JMP": {
        const off = resolveOffset(args[0], symbols, pc);
        return [encodeB(Condition.AL, off)];
      }
      case "LJMP": {
        // long jump: li r13, target; jalr r0, r13
        // uses r13 as temp register (convention: r13 is scratch)
        const target = evaluateExpression(args[0], symbols);
        let upper = (target >>> 8) & 0xff;
        let lower = target & 0xff;
        if (lower > 127) {
          upper = (upper + 1) & 0xff;
          lower = lower - 256;
        }
        return [
          encodeJ(Opcode.LUI, 13, upper),
          encodeJ(Opcode.ADDI, 13, lower & 0xff),
          encodeR(Opcode.JALR, 0, 13, 0),
        ];
      }
      case "CALL": {
        // call label -> li lr, ret_addr; jmp label
        // call expands to 3 words: lui lr, hi; addi lr, lo; b target
        // return address is pc + 3 (instruction after the call)
        const target = evaluateExpression(args[0], symbols);
        const retAddr = pc + 3;
        let upper = (retAddr >>> 8) & 0xff;
        let lower = retAddr & 0xff;
        if (lower > 127) {
          upper = (upper + 1) & 0xff;
          lower = lower - 256;
        }
        // branch offset is relative to pc+2 (the branch instruction itself)
        const off = target - (pc + 2 + 1);
        if (off < -128 || off > 127) {
          throw new Error(`call target too far (offset ${off}). Use LCALL for far calls`);
        }
        return [
          encodeJ(Opcode.LUI, R_LINK, upper),
          encodeJ(Opcode.ADDI, R_LINK, lower & 0xff),
          encodeB(Condition.AL, off),
        ];
      }
      case "LCALL": {
        // long call: li lr, ret_addr; li r13, target; jalr r0, r13
        // expands to 5 words total
        const target = evaluateExpression(args[0], symbols);
        const retAddr = pc + 5;
        let retUpper = (retAddr >>> 8) & 0xff;
        let retLower = retAddr & 0xff;
        if (retLower > 127) {
          retUpper = (retUpper + 1) & 0xff;
          retLower = retLower - 256;
        }
        let targetUpper = (target >>> 8) & 0xff;
        let targetLower = target & 0xff;
        if (targetLower > 127) {
          targetUpper = (targetUpper + 1) & 0xff;
          targetLower = targetLower - 256;
        }
        return [
          encodeJ(Opcode.LUI, R_LINK, retUpper),
          encodeJ(Opcode.ADDI, R_LINK, retLower & 0xff),
          encodeJ(Opcode.LUI, 13, targetUpper),
          encodeJ(Opcode.ADDI, 13, targetLower & 0xff),
          encodeR(Opcode.JALR, 0, 13, 0),
        ];
      }
    }
  }

  // branch aliases
  if (BRANCH_ALIASES[mnemonic] !== undefined) {
    const cond = BRANCH_ALIASES[mnemonic];
    const off = resolveOffset(args[0], symbols, pc);
    return [encodeB(cond, off)];
  }

  // standard instructions
  const def = Object.values(INSTRUCTION_SET).find((d) => d.mnemonic === mnemonic);
  if (!def) throw new Error(`unknown opcode '${mnemonic}'`);
  const op = def.op;

  switch (def.type) {
    case "R":
      if (op === Opcode.JALR) return [encodeR(op, parseReg(args[0]), parseReg(args[1]), 0)];
      return [encodeR(op, parseReg(args[0]), parseReg(args[1]), parseReg(args[2]))];
    case "I": {
      if (op === Opcode.LW || op === Opcode.SW) {
        const { offset, reg } = parseMem(args[1], symbols);
        return [encodeI(op, parseReg(args[0]), reg, offset)];
      }
      // shifts (sll, sra, srl)
      const imm4 = evaluateExpression(args[2], symbols);
      if (imm4 < 0 || imm4 > 15) throw new Error(`immediate '${imm4}' out of range (0-15)`);
      return [encodeI(op, parseReg(args[0]), parseReg(args[1]), imm4)];
    }
    case "A": {
      // addi, lui
      const imm8 = evaluateExpression(args[1], symbols);
      if (imm8 < -128 || imm8 > 255)
        throw new Error(`immediate '${imm8}' out of range (-128 to 255)`);
      return [encodeJ(op, parseReg(args[0]), imm8 & 0xff)];
    }
    case "B":
      throw new Error(`use branch aliases (beq, bne) instead of bcc`);
    case "S": {
      const immSys = evaluateExpression(args[0], symbols);
      if (immSys < 0 || immSys > 255) throw new Error(`syscall immediate '${immSys}' out of range`);
      return [encodeJ(op, 0, immSys)];
    }
  }

  return [];
}

// parsing helpers
function parseReg(str: string): number {
  if (!str) throw new Error("missing register");
  const up = str.toUpperCase();
  if (up === "SP") return R_SP;
  if (up === "LR" || up === "LINK") return R_LINK;

  if (!up.startsWith("R")) throw new Error(`invalid register '${str}'`);
  const val = parseInt(up.substring(1));
  if (isNaN(val) || val < 0 || val > 15) throw new Error(`register ${str} invalid`);
  return val;
}

// memory parser with symbol support
function parseMem(str: string, symbols: SymbolTable): { offset: number; reg: number } {
  const match = str.match(/^(.+)\((R\d+|SP|LR|LINK)\)$/i);
  if (!match) throw new Error(`invalid memory syntax '${str}'. use offset(rx)`);

  const offsetStr = match[1];
  const regStr = match[2].toUpperCase();

  const offset = evaluateExpression(offsetStr, symbols);

  let reg = 0;
  if (regStr === "SP") reg = R_SP;
  else if (regStr === "LR" || regStr === "LINK") reg = R_LINK;
  else reg = parseInt(regStr.substring(1));

  if (offset < 0 || offset > 15)
    throw new Error(`offset ${offset} out of range (0-15) for memory access`);

  return { offset, reg };
}

function resolveOffset(str: string, symbols: SymbolTable, pc: number): number {
  const target = evaluateExpression(str, symbols);
  const offset = target - (pc + 1);
  if (offset < -128 || offset > 127) {
    throw new Error(`branch offset ${offset} out of range (-128 to 127). Use LJMP for far jumps`);
  }
  return offset;
}

// bit packing
function encodeR(op: number, rd: number, rs: number, rt: number): number {
  return ((op & 0xf) << 12) | ((rd & 0xf) << 8) | ((rs & 0xf) << 4) | (rt & 0xf);
}

function encodeI(op: number, rd: number, rs: number, imm: number): number {
  return ((op & 0xf) << 12) | ((rd & 0xf) << 8) | ((rs & 0xf) << 4) | (imm & 0xf);
}

function encodeJ(op: number, rd: number, imm: number): number {
  return ((op & 0xf) << 12) | ((rd & 0xf) << 8) | (imm & 0xff);
}

function encodeB(cond: number, imm: number): number {
  return ((Opcode.BCC & 0xf) << 12) | ((cond & 0xf) << 8) | (imm & 0xff);
}

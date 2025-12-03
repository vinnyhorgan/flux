import {
  ADDR_EFLAGS,
  ADDR_EPC,
  ADDR_IVT,
  ADDR_UART_RX,
  ADDR_UART_STAT,
  ADDR_UART_TX,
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
  UART_TX: ADDR_UART_TX,
  UART_RX: ADDR_UART_RX,
  UART_STAT: ADDR_UART_STAT,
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
  HALT: true,
  RTI: true,
};

/**
 * calculates the number of machine words an instruction will consume
 * accounts for multi-word expansions of macros
 */
const getInstructionSize = (parts: string[]): number => {
  const mnemonic = parts[0];
  if (mnemonic === ".WORD") return parts.length - 1;
  if (mnemonic === ".ORG") return 0;
  if (mnemonic === ".DEFINE") return 0;

  if (["LI", "PUSH", "POP", "NOT"].includes(mnemonic)) return 2;
  if (mnemonic.endsWith(":")) return 0;
  return 1;
};

/**
 * tokenizes a line of assembly source
 * strips comments, normalizes whitespace, uppercases mnemonics
 * @param line - raw assembly source line
 * @returns array of uppercase tokens
 */
const tokenize = (line: string): string[] => {
  const commentIdx = line.indexOf(";");
  const text = commentIdx !== -1 ? line.substring(0, commentIdx) : line;
  return text
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((s) => s.toUpperCase());
};

/**
 * assembles flux-16 assembly source code into machine code
 *
 * two-pass assembler:
 * 1. first pass: resolves labels and symbol definitions
 * 2. second pass: generates machine code with resolved addresses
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

    // handle definitions
    if (mnemonic === ".DEFINE") {
      if (parts.length < 3) throw new AssemblerError(i + 1, "incomplete .DEFINE");
      const name = parts[1];
      const valStr = parts[2];

      const val = parseInt(valStr);
      if (isNaN(val))
        throw new AssemblerError(i + 1, `invalid value '${valStr}' for constant '${name}'`);
      if (symbols[name] !== undefined)
        throw new AssemblerError(i + 1, `duplicate symbol '${name}'`);
      symbols[name] = val;
      continue;
    }

    // handle org
    if (mnemonic === ".ORG") {
      if (parts.length < 2) throw new AssemblerError(i + 1, "missing address for .ORG");
      const addr = parseInt(parts[1]);
      if (isNaN(addr)) throw new AssemblerError(i + 1, "invalid .ORG address");
      pc = addr;
      continue;
    }

    if (mnemonic.endsWith(":")) {
      const label = mnemonic.slice(0, -1);
      if (symbols[label] !== undefined && !SYSTEM_CONSTANTS[label]) {
        throw new AssemblerError(i + 1, `duplicate label '${label}'`);
      }
      symbols[label] = pc;
      if (parts.length > 1) pc += getInstructionSize(parts.slice(1));
    } else {
      pc += getInstructionSize(parts);
    }
  }

  // pass 2: code generation
  pc = 0;
  for (let i = 0; i < lines.length; i++) {
    const parts = tokenize(lines[i]);
    if (parts.length === 0) continue;

    let mnemonic = parts[0];
    let args = parts.slice(1);

    if (mnemonic === ".DEFINE") continue;

    if (mnemonic === ".ORG") {
      const target = parseInt(args[0]);
      if (target < pc) throw new AssemblerError(i + 1, ".ORG cannot move backwards");
      while (pc < target) {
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
      if (mnemonic === ".WORD") {
        for (const arg of args) {
          const val = resolveImm(arg, symbols);
          binary.push(val & 0xffff);
          pc++;
        }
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
    const val = resolveImm(args[1], symbols);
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
        return [encodeR(Opcode.JALR, 0, 15, 0)];
      case "HALT":
        return [encodeJ(Opcode.SYS, 0, 0)];
      case "RTI":
        return [encodeJ(Opcode.SYS, 0, 1)];
      case "JMP": {
        const off = resolveOffset(args[0], symbols, pc);
        return [encodeB(Condition.AL, off)];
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
        // use updated parsemem that supports symbols
        const { offset, reg } = parseMem(args[1], symbols);
        return [encodeI(op, parseReg(args[0]), reg, offset)];
      }
      // shifts (sll, sra, srl)
      const imm4 = resolveImm(args[2], symbols);
      if (imm4 < 0 || imm4 > 15) throw new Error(`immediate '${imm4}' out of range (0-15)`);
      return [encodeI(op, parseReg(args[0]), parseReg(args[1]), imm4)];
    }
    case "A": {
      // addi, lui
      const imm8 = resolveImm(args[1], symbols);
      if (imm8 < -128 || imm8 > 255)
        throw new Error(`immediate '${imm8}' out of range (-128 to 255)`);
      return [encodeJ(op, parseReg(args[0]), imm8 & 0xff)];
    }
    case "B":
      throw new Error(`use branch aliases (beq, bne) instead of bcc`);
    case "S": {
      const immSys = resolveImm(args[0], symbols);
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
  // regex modified to capture the first part as a string, allowing constants
  const match = str.match(/^(.+)\((R\d+|SP|LR|LINK)\)$/i);
  if (!match) throw new Error(`invalid memory syntax '${str}'. use offset(rx)`);

  const offsetStr = match[1];
  const regStr = match[2].toUpperCase();

  // resolve offset using resolveimm to handle numbers or symbols
  const offset = resolveImm(offsetStr, symbols);

  let reg = 0;
  if (regStr === "SP") reg = R_SP;
  else if (regStr === "LR" || regStr === "LINK") reg = R_LINK;
  else reg = parseInt(regStr.substring(1));

  if (offset < 0 || offset > 15)
    throw new Error(`offset ${offset} out of range (0-15) for memory access`);

  return { offset, reg };
}

function resolveImm(str: string, symbols: SymbolTable): number {
  const up = str.toUpperCase();
  if (up in symbols) return symbols[up];

  const val = parseInt(str);
  if (isNaN(val)) throw new Error(`invalid immediate '${str}'`);
  return val;
}

function resolveOffset(str: string, symbols: SymbolTable, pc: number): number {
  const target = resolveImm(str, symbols);
  const offset = target - (pc + 1);
  if (offset < -128 || offset > 127) throw new Error(`branch offset ${offset} out of range`);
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

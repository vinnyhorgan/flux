// flux-16 instruction set architecture

// a 16-bit risc architecture designed for educational value.
// orthogonality and explicitness are prioritized over density and hidden magic.

// specs
// word size: 16 bits
// endianness: little-endian
// addressing: word-addressable
// address space: 64kw (128kb)
// registers: 16 general-purpose registers (r0 - r15)
// status register: 4 flags (z, n, c, v) implicitly affected by arithmetic
// io: memory-mapped
// r0: zero register (always 0)
// r14: stack pointer (convention)
// r15: link register (for jumps and subroutines)

// todo: add in the future:
// - hayes modem emulation
// - block drive emulation
// - interval timer (pit)
// - audio device (simple beeper)
// - dma controller

export const MEMORY_SIZE = 65536; // 64k words
export const REGISTER_COUNT = 16;
export const R_ZERO = 0;
export const R_SP = 14; // convention
export const R_LINK = 15;

// --- memory map ---
// we map all system registers and io to the very top of memory.
// this leaves the bottom ~64k contiguous for user code.

// 1. interrupt vector table (ivt)
// the user stores the address of their interrupt handler here.
export const ADDR_IVT = 0xff00;

// 2. exception state
// the cpu saves the program counter here before jumping to ivt.
export const ADDR_EPC = 0xff01;
// the cpu saves the flags (z,n,c,v) here.
export const ADDR_EFLAGS = 0xff02;

// 3. io devices (vt-16 terminal)
// write-only: sends an ascii char to the display
export const ADDR_UART_TX = 0xff10;
// read-only: pops the next ascii char from the keyboard buffer
export const ADDR_UART_RX = 0xff11;
// read-only: status register
// bit 1: rx ready (1 if key is waiting, 0 if buffer empty)
export const ADDR_UART_STAT = 0xff12;

// 4. vt-16 terminal info (read-only)
// read-only: terminal width (columns) - 40
export const ADDR_VT_WIDTH = 0xff20;
// read-only: terminal height (rows) - 12
export const ADDR_VT_HEIGHT = 0xff21;

// opcode table (4 bits)
// arithmetic: add, sub, adc
// logic: and, or, xor, sra
// shift: sll, srl
// memory: lw, sw
// immediate: addi, lui
// control flow: bcc, jalr
// system: sys (halt/rti)
export enum Opcode {
  ADD = 0x0,
  SUB = 0x1,
  ADC = 0x2,
  AND = 0x3,
  OR = 0x4,
  XOR = 0x5,
  SRA = 0x6,
  SLL = 0x7,
  SRL = 0x8,
  LW = 0x9,
  SW = 0xa,
  ADDI = 0xb,
  LUI = 0xc,
  BCC = 0xd,
  JALR = 0xe,
  SYS = 0xf,
}

// condition codes for bcc (4 bits)
// eq, ne: zero flag
// cs, cc: carry flag
// mi, pl: negative flag
// vs, vc: overflow flag
// hi, ls: unsigned comparisons
// ge, lt, gt, le: signed comparisons
// al: always, nv: never
export enum Condition {
  EQ = 0x0,
  NE = 0x1,
  CS = 0x2,
  CC = 0x3,
  MI = 0x4,
  PL = 0x5,
  VS = 0x6,
  VC = 0x7,
  HI = 0x8,
  LS = 0x9,
  GE = 0xa,
  LT = 0xb,
  GT = 0xc,
  LE = 0xd,
  AL = 0xe,
  NV = 0xf,
}

/**
 * instruction formats:
 * - r-type: opcode(4) | rd(4) | rs(4) | rt(4)
 * - i-type: opcode(4) | rd(4) | rs(4) | imm4(4)
 * - a-type: opcode(4) | rd(4) | imm8(8)
 * - b-type: opcode(4) | cond(4) | imm8(8)
 * - s-type: opcode(4) | ignored(4) | imm8(8) syscall number
 * @public
 */
export type InstructionType = "R" | "I" | "A" | "B" | "S";

/** @public instruction definition for ISA documentation */
export interface InstructionDef {
  mnemonic: string;
  op: Opcode;
  type: InstructionType;
}

export const INSTRUCTION_SET: Record<Opcode, InstructionDef> = {
  [Opcode.ADD]: { mnemonic: "ADD", op: Opcode.ADD, type: "R" },
  [Opcode.SUB]: { mnemonic: "SUB", op: Opcode.SUB, type: "R" },
  [Opcode.ADC]: { mnemonic: "ADC", op: Opcode.ADC, type: "R" },

  [Opcode.AND]: { mnemonic: "AND", op: Opcode.AND, type: "R" },
  [Opcode.OR]: { mnemonic: "OR", op: Opcode.OR, type: "R" },
  [Opcode.XOR]: { mnemonic: "XOR", op: Opcode.XOR, type: "R" },

  [Opcode.SRA]: { mnemonic: "SRA", op: Opcode.SRA, type: "I" },

  [Opcode.SLL]: { mnemonic: "SLL", op: Opcode.SLL, type: "I" },
  [Opcode.SRL]: { mnemonic: "SRL", op: Opcode.SRL, type: "I" },

  [Opcode.LW]: { mnemonic: "LW", op: Opcode.LW, type: "I" },
  [Opcode.SW]: { mnemonic: "SW", op: Opcode.SW, type: "I" },

  [Opcode.ADDI]: { mnemonic: "ADDI", op: Opcode.ADDI, type: "A" },
  [Opcode.LUI]: { mnemonic: "LUI", op: Opcode.LUI, type: "A" },

  [Opcode.BCC]: { mnemonic: "B", op: Opcode.BCC, type: "B" },
  [Opcode.JALR]: { mnemonic: "JALR", op: Opcode.JALR, type: "R" },

  [Opcode.SYS]: { mnemonic: "SYS", op: Opcode.SYS, type: "S" },
};

// pseudo-instructions that expand to real instructions
/** @public pseudo-instruction definitions for documentation and tooling */
export interface PseudoOpDef {
  mnemonic: string;
  mapping: string;
}

/** @public pseudo-instruction mappings */
export const PSEUDO_OPS: Record<string, PseudoOpDef> = {
  // does nothing
  NOP: { mnemonic: "NOP", mapping: "ADD r0, r0, r0" },
  // copies value from rs to rd
  MOV: { mnemonic: "MOV", mapping: "ADD rd, rs, r0" },
  // compares rs and rt, sets flags accordingly
  CMP: { mnemonic: "CMP", mapping: "SUB r0, rs, rt" },
  // negates rs, stores in rd
  NEG: { mnemonic: "NEG", mapping: "SUB rd, r0, rs" },
  // unconditional jump to label (short range: ±127 words)
  JMP: { mnemonic: "JMP", mapping: "B AL, label" },
  // long unconditional jump to any address (uses r13 as temp)
  LJMP: { mnemonic: "LJMP", mapping: "LI r13, target; JALR r0, r13" },
  // call subroutine (saves return address in lr, short range)
  CALL: { mnemonic: "CALL", mapping: "LI lr, ret_addr; JMP label" },
  // long call subroutine (any address, uses r13 as temp)
  LCALL: { mnemonic: "LCALL", mapping: "LI lr, ret_addr; LI r13, target; JALR r0, r13" },
  // return from subroutine
  RET: { mnemonic: "RET", mapping: "JALR r0, r15" },
  // test rs and rt, sets flags accordingly
  TST: { mnemonic: "TST", mapping: "AND r0, rs, rt" },
  // clear rd (set to 0)
  CLR: { mnemonic: "CLR", mapping: "ADD rd, r0, r0" },
  // increment rd by 1
  INC: { mnemonic: "INC", mapping: "ADDI rd, 1" },
  // decrement rd by 1
  DEC: { mnemonic: "DEC", mapping: "ADDI rd, -1" },
  // stop execution
  HALT: { mnemonic: "HALT", mapping: "SYS 0" },
  // return from interrupt
  RTI: { mnemonic: "RTI", mapping: "SYS 1" },
};

/** @public macro definitions for assembler expansion */
export const MACROS = {
  LI: {
    mnemonic: "LI",
    description:
      "load 16-bit immediate into register. expands to LUI + ADDI (with sign correction)",
  },
  NOT: {
    mnemonic: "NOT",
    description: "bitwise NOT of register. expands to NEG rd, rs; DEC rd",
  },
  PUSH: {
    mnemonic: "PUSH",
    description: "push register onto stack. expands to ADDI sp, -1; SW rs, 0(sp)",
  },
  POP: {
    mnemonic: "POP",
    description: "pop register from stack. expands to LW rd, 0(sp); ADDI sp, 1",
  },
};

// branch aliases
export const BRANCH_ALIASES: Record<string, Condition> = {
  BEQ: Condition.EQ,
  BNE: Condition.NE,
  BCS: Condition.CS,
  BCC: Condition.CC,
  BMI: Condition.MI,
  BPL: Condition.PL,
  BVS: Condition.VS,
  BVC: Condition.VC,
  BHI: Condition.HI,
  BLS: Condition.LS,
  BGE: Condition.GE,
  BLT: Condition.LT,
  BGT: Condition.GT,
  BLE: Condition.LE,
  BAL: Condition.AL,
};

/** @public sign-extends an 8-bit value to 32 bits */
export function signExtend8(value: number): number {
  return value & 0x80 ? value | 0xffffff00 : value;
}

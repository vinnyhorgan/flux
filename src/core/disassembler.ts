import { Condition, Opcode } from "./isa";

const OPCODE_NAMES: Record<number, string> = {
  [Opcode.ADD]: "add",
  [Opcode.SUB]: "sub",
  [Opcode.ADC]: "adc",
  [Opcode.AND]: "and",
  [Opcode.OR]: "or",
  [Opcode.XOR]: "xor",
  [Opcode.SRA]: "sra",
  [Opcode.SLL]: "sll",
  [Opcode.SRL]: "srl",
  [Opcode.LW]: "lw",
  [Opcode.SW]: "sw",
  [Opcode.ADDI]: "addi",
  [Opcode.LUI]: "lui",
  [Opcode.BCC]: "b",
  [Opcode.JALR]: "jalr",
  [Opcode.SYS]: "sys",
};

const CONDITION_NAMES: Record<number, string> = {
  [Condition.EQ]: "eq",
  [Condition.NE]: "ne",
  [Condition.CS]: "cs",
  [Condition.CC]: "cc",
  [Condition.MI]: "mi",
  [Condition.PL]: "pl",
  [Condition.VS]: "vs",
  [Condition.VC]: "vc",
  [Condition.HI]: "hi",
  [Condition.LS]: "ls",
  [Condition.GE]: "ge",
  [Condition.LT]: "lt",
  [Condition.GT]: "gt",
  [Condition.LE]: "le",
  [Condition.AL]: "al",
  [Condition.NV]: "nv",
};

function regName(r: number): string {
  if (r === 0) return "r0";
  if (r === 14) return "sp";
  if (r === 15) return "lr";
  return `r${r}`;
}

function signExtend8(val: number): number {
  return val & 0x80 ? val - 256 : val;
}

/**
 * disassembles a single 16-bit instruction into human-readable assembly
 */
export function disassemble(instruction: number): string {
  const opcode = (instruction >> 12) & 0xf;
  const rd = (instruction >> 8) & 0xf;
  const rs = (instruction >> 4) & 0xf;
  const rt = instruction & 0xf;
  const imm8 = instruction & 0xff;
  const imm4 = instruction & 0xf;

  const op = OPCODE_NAMES[opcode] ?? "???";

  switch (opcode) {
    // r-type: add, sub, adc, and, or, xor
    case Opcode.ADD:
    case Opcode.SUB:
    case Opcode.ADC:
    case Opcode.AND:
    case Opcode.OR:
    case Opcode.XOR:
      // check for pseudo-ops
      if (opcode === Opcode.ADD && rd === 0 && rs === 0 && rt === 0) {
        return "nop";
      }
      if (opcode === Opcode.ADD && rt === 0) {
        return `mov ${regName(rd)}, ${regName(rs)}`;
      }
      if (opcode === Opcode.SUB && rd === 0) {
        return `cmp ${regName(rs)}, ${regName(rt)}`;
      }
      return `${op} ${regName(rd)}, ${regName(rs)}, ${regName(rt)}`;

    // shift: sll, srl, sra (rt is immediate shift amount)
    case Opcode.SLL:
    case Opcode.SRL:
    case Opcode.SRA:
      return `${op} ${regName(rd)}, ${regName(rs)}, ${rt}`;

    // memory: lw, sw
    case Opcode.LW:
    case Opcode.SW:
      return `${op} ${regName(rd)}, ${imm4}(${regName(rs)})`;

    // addi
    case Opcode.ADDI: {
      const simm = signExtend8(imm8);
      if (simm === 1) return `inc ${regName(rd)}`;
      if (simm === -1) return `dec ${regName(rd)}`;
      return `addi ${regName(rd)}, ${simm}`;
    }

    // lui
    case Opcode.LUI:
      return `lui ${regName(rd)}, 0x${imm8.toString(16)}`;

    // branch
    case Opcode.BCC: {
      const cond = CONDITION_NAMES[rd] ?? "??";
      const offset = signExtend8(imm8);
      const sign = offset >= 0 ? "+" : "";
      if (rd === Condition.AL) {
        return `b ${sign}${offset}`;
      }
      return `b${cond} ${sign}${offset}`;
    }

    // jalr
    case Opcode.JALR:
      if (rd === 0 && rs === 15) {
        return "ret";
      }
      if (rd === 0) {
        return `jmp ${regName(rs)}`;
      }
      return `jalr ${regName(rd)}, ${regName(rs)}`;

    // sys
    case Opcode.SYS:
      if (imm8 === 0) return "halt";
      if (imm8 === 1) return "rti";
      return `sys ${imm8}`;

    default:
      return `??? 0x${instruction.toString(16)}`;
  }
}

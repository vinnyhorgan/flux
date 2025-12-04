import {
  ADDR_EFLAGS,
  ADDR_EPC,
  ADDR_IVT,
  ADDR_UART_RX,
  ADDR_UART_STAT,
  ADDR_UART_TX,
  ADDR_VT_HEIGHT,
  ADDR_VT_WIDTH,
  Condition,
  MEMORY_SIZE,
  Opcode,
  REGISTER_COUNT,
  R_ZERO,
} from "./isa";

/**
 * cpu state snapshot for ui consumption
 * this is a read-only representation of the cpu's internal state
 */
export interface CPUState {
  /** general-purpose register values (r0-r15) */
  regs: number[];
  /** program counter - current instruction address */
  pc: number;
  /** status flags - zero, negative, carry, overflow */
  flags: { z: boolean; n: boolean; c: boolean; v: boolean };
  /** whether the cpu has halted execution */
  halted: boolean;
  /** whether interrupts are currently enabled */
  intEnabled: boolean;
  /** last modified register index for ui highlighting */
  lastDest: number | null;
  /** total number of interrupts handled */
  intCount: number;
}

/**
 * flux-16 cpu emulator
 *
 * implements a 16-bit risc architecture with:
 * - 64k word-addressable memory
 * - 16 general-purpose registers
 * - 4 status flags (z, n, c, v)
 * - memory-mapped io for terminal emulation
 * - interrupt support with vector table
 *
 * the cpu executes one instruction per step() call.
 * io operations are non-blocking and use stdin/stdout buffers.
 */
export class CPU {
  /** main memory - 64k 16-bit words */
  public memory: Uint16Array;

  /** general-purpose registers r0-r15 (r0 is hardwired to zero) */
  public registers: Uint16Array;

  /** program counter - points to next instruction */
  public pc: number;

  /** zero flag - set when result is zero */
  public z: boolean = false;

  /** negative flag - set when result's sign bit is 1 */
  public n: boolean = false;

  /** carry flag - set on unsigned overflow */
  public c: boolean = false;

  /** overflow flag - set on signed overflow */
  public v: boolean = false;

  /** halt flag - cpu stops executing when true */
  public halted: boolean = false;

  /** interrupt enable flag */
  public interruptsEnabled: boolean = true;

  /** pending interrupt queue */
  private interruptQueue: number[] = [];

  /** total interrupt count for debugging */
  public interruptCount: number = 0;

  /** output buffer for terminal display */
  public stdout: number[] = [];

  /** input buffer from keyboard */
  public stdin: number[] = [];

  /** tracks last modified register for ui highlighting */
  private lastRegister: number | null = null;

  /** terminal dimensions (set by ui) */
  public termWidth: number = 80;
  public termHeight: number = 15;

  constructor() {
    this.memory = new Uint16Array(MEMORY_SIZE);
    this.registers = new Uint16Array(REGISTER_COUNT);
    this.pc = 0;
  }

  /**
   * resets cpu to initial power-on state
   * clears all memory, registers, flags, and io buffers
   */
  reset(): void {
    this.memory.fill(0);
    this.registers.fill(0);
    this.pc = 0;
    this.z = false;
    this.n = false;
    this.c = false;
    this.v = false;
    this.halted = false;
    this.interruptsEnabled = true;
    this.interruptQueue = [];
    this.interruptCount = 0;
    this.stdout = [];
    this.stdin = [];
    this.lastRegister = null;
  }

  /**
   * loads a binary program into memory
   * automatically resets the cpu before loading
   * @param binary - assembled machine code to load
   */
  load(binary: Uint16Array): void {
    this.reset();
    for (let i = 0; i < binary.length; i++) {
      this.memory[i] = binary[i];
    }
  }

  // --- memory management ---

  /**
   * safe memory read for ui/debugging (non-destructive)
   * unlike read(), this never modifies state or consumes input
   * @param addr - memory address to peek at
   * @returns current value at address
   */
  public peek(addr: number): number {
    addr = addr & 0xffff;

    if (addr >= ADDR_IVT) {
      if (addr === ADDR_UART_STAT) return this.stdin.length > 0 ? 0x02 : 0x00;
      if (addr === ADDR_UART_RX) return this.stdin.length > 0 ? this.stdin[0] : 0;
      if (addr === ADDR_UART_TX) return 0; // write-only register
      if (addr === ADDR_VT_WIDTH) return this.termWidth;
      if (addr === ADDR_VT_HEIGHT) return this.termHeight;
      return this.memory[addr]; // ivt, epc, eflags, etc.
    }

    return this.memory[addr];
  }

  /**
   * reads a word from memory (with memory-mapped io side effects)
   * reading from uart_rx consumes the character
   */
  private read(addr: number): number {
    addr = addr & 0xffff;

    if (addr >= ADDR_IVT) {
      if (addr === ADDR_UART_STAT) {
        return this.stdin.length > 0 ? 0x02 : 0x00;
      }
      if (addr === ADDR_UART_RX) {
        return this.stdin.shift() || 0; // destructive read - consumes input
      }
      if (addr === ADDR_VT_WIDTH) return this.termWidth;
      if (addr === ADDR_VT_HEIGHT) return this.termHeight;
    }

    return this.memory[addr];
  }

  /**
   * writes a word to memory (with memory-mapped io side effects)
   * writing to uart_tx outputs the character
   * writing to vt registers controls terminal
   */
  private write(addr: number, val: number): void {
    addr = addr & 0xffff;
    val = val & 0xffff;

    if (addr >= ADDR_IVT) {
      if (addr === ADDR_UART_TX) {
        this.stdout.push(val & 0xff);
        return;
      }
      // vt_width and vt_height are read-only, ignore writes
      if (addr === ADDR_VT_WIDTH || addr === ADDR_VT_HEIGHT) {
        return;
      }
    }

    this.memory[addr] = val;
  }

  // --- core execution logic ---

  /**
   * writes to a register (r0 writes are ignored)
   * automatically tracks the write for ui highlighting
   */
  private setRegister(index: number, value: number): void {
    if (index === R_ZERO) return;
    this.registers[index] = value & 0xffff;
    this.lastRegister = index;
  }

  /**
   * reads from a register (r0 always returns 0)
   */
  private getRegister(index: number): number {
    return this.registers[index];
  }

  /**
   * sign-extends an 8-bit value to 32 bits for arithmetic
   */
  private signExtend8(value: number): number {
    return value & 0x80 ? value | 0xffffff00 : value;
  }

  /**
   * updates zero and negative flags based on result
   */
  private updateZN(result: number): void {
    const val = result & 0xffff;
    this.z = val === 0;
    this.n = (val & 0x8000) !== 0;
  }

  /**
   * queues an interrupt to be handled on next instruction
   * @param code - interrupt vector code
   */
  public triggerInterrupt(code: number): void {
    this.interruptQueue.push(code);
  }

  /**
   * executes one instruction
   * handles interrupts before normal instruction execution
   * does nothing if cpu is halted
   */
  public step(): void {
    if (this.halted) return;

    this.lastRegister = null; // reset tracking for this step

    if (this.interruptsEnabled && this.interruptQueue.length > 0) {
      this.handleInterrupt();
      return;
    }

    const instruction = this.read(this.pc);
    const op = (instruction >>> 12) & 0xf;
    const rd = (instruction >>> 8) & 0xf;
    const rs = (instruction >>> 4) & 0xf;
    const rt = instruction & 0xf;
    const imm4 = instruction & 0xf;
    const imm8 = instruction & 0xff;
    const cond = (instruction >>> 8) & 0xf;

    this.pc = (this.pc + 1) & 0xffff;

    switch (op) {
      case Opcode.ADD: {
        const valS = this.getRegister(rs);
        const valT = this.getRegister(rt);
        const res = valS + valT;
        this.setRegister(rd, res);
        this.updateZN(res);
        this.c = res > 0xffff;
        const s = valS & 0x8000;
        const t = valT & 0x8000;
        const r = res & 0x8000;
        this.v = s === t && s !== r;
        break;
      }
      case Opcode.SUB: {
        const valS = this.getRegister(rs);
        const valT = this.getRegister(rt);
        const res = valS - valT;
        this.setRegister(rd, res);
        this.updateZN(res);
        this.c = valS >= valT;
        const s = valS & 0x8000;
        const t = valT & 0x8000;
        const r = res & 0x8000;
        this.v = s !== t && s !== r;
        break;
      }
      case Opcode.ADC: {
        const valS = this.getRegister(rs);
        const valT = this.getRegister(rt);
        const carryIn = this.c ? 1 : 0;
        const res = valS + valT + carryIn;
        this.setRegister(rd, res);
        this.updateZN(res);
        this.c = res > 0xffff;
        const s = valS & 0x8000;
        const t = valT & 0x8000;
        const r = res & 0x8000;
        this.v = s === t && s !== r;
        break;
      }
      case Opcode.AND: {
        const res = this.getRegister(rs) & this.getRegister(rt);
        this.setRegister(rd, res);
        this.updateZN(res);
        break;
      }
      case Opcode.OR: {
        const res = this.getRegister(rs) | this.getRegister(rt);
        this.setRegister(rd, res);
        this.updateZN(res);
        break;
      }
      case Opcode.XOR: {
        const res = this.getRegister(rs) ^ this.getRegister(rt);
        this.setRegister(rd, res);
        this.updateZN(res);
        break;
      }
      case Opcode.SRA: {
        const valS = (this.getRegister(rs) << 16) >> 16;
        const res = valS >> imm4;
        this.setRegister(rd, res);
        this.updateZN(res);
        break;
      }
      case Opcode.SLL: {
        const res = this.getRegister(rs) << imm4;
        this.setRegister(rd, res);
        this.updateZN(res);
        break;
      }
      case Opcode.SRL: {
        const res = this.getRegister(rs) >>> imm4;
        this.setRegister(rd, res);
        this.updateZN(res);
        break;
      }
      case Opcode.LW: {
        const addr = (this.getRegister(rs) + imm4) & 0xffff;
        const val = this.read(addr);
        this.setRegister(rd, val);
        break;
      }
      case Opcode.SW: {
        const addr = (this.getRegister(rs) + imm4) & 0xffff;
        const val = this.getRegister(rd);
        this.write(addr, val);
        break;
      }
      case Opcode.ADDI: {
        const valD = this.getRegister(rd);
        const imm = this.signExtend8(imm8);
        const res = valD + imm;
        this.setRegister(rd, res);
        this.updateZN(res);
        this.c = res > 0xffff;
        const d = valD & 0x8000;
        const i = imm & 0x8000;
        const r = res & 0x8000;
        this.v = d === i && d !== r;
        break;
      }
      case Opcode.LUI: {
        const res = (imm8 << 8) & 0xffff;
        this.setRegister(rd, res);
        break;
      }
      case Opcode.BCC: {
        let shouldBranch = false;
        switch (cond) {
          case Condition.EQ:
            shouldBranch = this.z;
            break;
          case Condition.NE:
            shouldBranch = !this.z;
            break;
          case Condition.CS:
            shouldBranch = this.c;
            break;
          case Condition.CC:
            shouldBranch = !this.c;
            break;
          case Condition.MI:
            shouldBranch = this.n;
            break;
          case Condition.PL:
            shouldBranch = !this.n;
            break;
          case Condition.VS:
            shouldBranch = this.v;
            break;
          case Condition.VC:
            shouldBranch = !this.v;
            break;
          case Condition.HI:
            shouldBranch = this.c && !this.z;
            break;
          case Condition.LS:
            shouldBranch = !this.c || this.z;
            break;
          case Condition.GE:
            shouldBranch = this.n === this.v;
            break;
          case Condition.LT:
            shouldBranch = this.n !== this.v;
            break;
          case Condition.GT:
            shouldBranch = !this.z && this.n === this.v;
            break;
          case Condition.LE:
            shouldBranch = this.z || this.n !== this.v;
            break;
          case Condition.AL:
            shouldBranch = true;
            break;
          case Condition.NV:
            shouldBranch = false;
            break;
        }
        if (shouldBranch) {
          const offset = this.signExtend8(imm8);
          this.pc = (this.pc + offset) & 0xffff;
        }
        break;
      }
      case Opcode.JALR: {
        const returnAddr = this.pc;
        const target = this.getRegister(rs);
        this.setRegister(rd, returnAddr);
        this.pc = target;
        break;
      }
      case Opcode.SYS: {
        if (imm8 === 0) {
          this.halted = true;
        } else if (imm8 === 1) {
          this.returnFromInterrupt();
        }
        break;
      }
    }
  }

  /**
   * handles a pending interrupt
   * saves pc and flags, disables interrupts, jumps to handler
   */
  private handleInterrupt(): void {
    this.interruptQueue.shift();
    this.interruptsEnabled = false;
    this.interruptCount++;
    this.write(ADDR_EPC, this.pc);
    let flags = 0;
    if (this.z) flags |= 1;
    if (this.n) flags |= 2;
    if (this.c) flags |= 4;
    if (this.v) flags |= 8;
    this.write(ADDR_EFLAGS, flags);
    const handler = this.read(ADDR_IVT);
    this.pc = handler;
  }

  /**
   * returns from interrupt handler
   * restores pc, flags, and re-enables interrupts
   */
  private returnFromInterrupt(): void {
    this.pc = this.read(ADDR_EPC);
    const flags = this.read(ADDR_EFLAGS);
    this.z = (flags & 1) !== 0;
    this.n = (flags & 2) !== 0;
    this.c = (flags & 4) !== 0;
    this.v = (flags & 8) !== 0;
    this.interruptsEnabled = true;
  }

  /**
   * returns a snapshot of current cpu state for ui consumption
   * this is a non-destructive read-only operation
   */
  getState(): CPUState {
    return {
      regs: Array.from(this.registers),
      pc: this.pc,
      flags: { z: this.z, n: this.n, c: this.c, v: this.v },
      halted: this.halted,
      intEnabled: this.interruptsEnabled,
      lastDest: this.lastRegister,
      intCount: this.interruptCount,
    };
  }
}

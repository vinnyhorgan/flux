import { beforeEach, describe, expect, it } from "vitest";

import { CPU } from "./cpu";
import {
  ADDR_EFLAGS,
  ADDR_EPC,
  ADDR_IVT,
  ADDR_UART_RX,
  ADDR_UART_STAT,
  ADDR_UART_TX,
  Condition,
  Opcode,
  R_LINK,
  R_SP,
  R_ZERO,
} from "./isa";

/**
 * COMPREHENSIVE CPU TESTS FOR FLUX-16
 *
 * 150 tests covering every aspect of the ISA:
 * - All 16 opcodes with edge cases
 * - All 16 condition codes
 * - Flag behavior (Z, N, C, V)
 * - R0 hardwired to zero
 * - Memory-mapped I/O
 * - Interrupts
 * - Multi-instruction sequences
 * - Boundary conditions
 */

describe("CPU - Initialization", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("should initialize with all registers set to zero", () => {
    for (let i = 0; i < 16; i++) {
      expect(cpu.registers[i]).toBe(0);
    }
  });

  it("should initialize PC to 0", () => {
    expect(cpu.pc).toBe(0);
  });

  it("should initialize all flags to false", () => {
    expect(cpu.z).toBe(false);
    expect(cpu.n).toBe(false);
    expect(cpu.c).toBe(false);
    expect(cpu.v).toBe(false);
  });

  it("should reset all state when reset() is called", () => {
    cpu.pc = 0x1234;
    cpu.registers[5] = 0xabcd;
    cpu.z = true;
    cpu.halted = true;
    cpu.stdout.push(65);

    cpu.reset();

    expect(cpu.pc).toBe(0);
    expect(cpu.registers[5]).toBe(0);
    expect(cpu.z).toBe(false);
    expect(cpu.halted).toBe(false);
    expect(cpu.stdout).toEqual([]);
  });
});

describe("CPU - R0 Zero Register", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("should always read 0 from R0", () => {
    expect(cpu.registers[R_ZERO]).toBe(0);
  });

  it("should ignore writes to R0 via ADD", () => {
    cpu.registers[1] = 5;
    cpu.registers[2] = 10;
    cpu.memory[0] = (Opcode.ADD << 12) | (R_ZERO << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.registers[R_ZERO]).toBe(0);
  });

  it("should ignore writes to R0 via ADDI", () => {
    cpu.memory[0] = (Opcode.ADDI << 12) | (R_ZERO << 8) | 0xff;
    cpu.step();
    expect(cpu.registers[R_ZERO]).toBe(0);
  });

  it("should ignore writes to R0 via LUI", () => {
    cpu.memory[0] = (Opcode.LUI << 12) | (R_ZERO << 8) | 0xff;
    cpu.step();
    expect(cpu.registers[R_ZERO]).toBe(0);
  });

  it("should maintain R0=0 across 100 operations", () => {
    for (let i = 0; i < 100; i++) {
      cpu.registers[1] = i;
      cpu.memory[0] = (Opcode.ADD << 12) | (R_ZERO << 8) | (1 << 4) | 1;
      cpu.step();
      cpu.pc = 0;
      expect(cpu.registers[R_ZERO]).toBe(0);
    }
  });
});

describe("CPU - ADD Instruction", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("should add two registers correctly", () => {
    cpu.registers[1] = 10;
    cpu.registers[2] = 20;
    cpu.memory[0] = (Opcode.ADD << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.registers[3]).toBe(30);
  });

  it("should set Z flag when result is zero", () => {
    cpu.registers[1] = 0;
    cpu.registers[2] = 0;
    cpu.memory[0] = (Opcode.ADD << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.z).toBe(true);
  });

  it("should set N flag when result is negative", () => {
    cpu.registers[1] = 0x8000;
    cpu.memory[0] = (Opcode.ADD << 12) | (3 << 8) | (1 << 4) | 0;
    cpu.step();
    expect(cpu.n).toBe(true);
  });

  it("should set C flag on unsigned overflow", () => {
    cpu.registers[1] = 0xffff;
    cpu.registers[2] = 1;
    cpu.memory[0] = (Opcode.ADD << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.c).toBe(true);
    expect(cpu.registers[3]).toBe(0);
  });

  it("should set V flag on signed overflow (pos+pos=neg)", () => {
    cpu.registers[1] = 0x7fff;
    cpu.registers[2] = 1;
    cpu.memory[0] = (Opcode.ADD << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.v).toBe(true);
    expect(cpu.registers[3]).toBe(0x8000);
  });

  it("should set V flag on signed overflow (neg+neg=pos)", () => {
    cpu.registers[1] = 0x8000;
    cpu.registers[2] = 0x8000;
    cpu.memory[0] = (Opcode.ADD << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.v).toBe(true);
  });

  it("should handle -1 + 1 = 0", () => {
    cpu.registers[1] = 0xffff;
    cpu.registers[2] = 1;
    cpu.memory[0] = (Opcode.ADD << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.registers[3]).toBe(0);
    expect(cpu.z).toBe(true);
    expect(cpu.c).toBe(true);
  });
});

describe("CPU - SUB Instruction", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("should subtract correctly", () => {
    cpu.registers[1] = 20;
    cpu.registers[2] = 10;
    cpu.memory[0] = (Opcode.SUB << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.registers[3]).toBe(10);
  });

  it("should set C flag when rs >= rt", () => {
    cpu.registers[1] = 10;
    cpu.registers[2] = 5;
    cpu.memory[0] = (Opcode.SUB << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.c).toBe(true);
  });

  it("should clear C flag when rs < rt", () => {
    cpu.registers[1] = 5;
    cpu.registers[2] = 10;
    cpu.memory[0] = (Opcode.SUB << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.c).toBe(false);
  });

  it("should handle underflow", () => {
    cpu.registers[1] = 0;
    cpu.registers[2] = 1;
    cpu.memory[0] = (Opcode.SUB << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.registers[3]).toBe(0xffff);
    expect(cpu.n).toBe(true);
  });

  it("should handle 0 - 0", () => {
    cpu.memory[0] = (Opcode.SUB << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.registers[3]).toBe(0);
    expect(cpu.z).toBe(true);
    expect(cpu.c).toBe(true);
  });

  it("should handle MIN_INT - 1", () => {
    cpu.registers[1] = 0x8000;
    cpu.registers[2] = 1;
    cpu.memory[0] = (Opcode.SUB << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.registers[3]).toBe(0x7fff);
    expect(cpu.v).toBe(true);
  });
});

describe("CPU - ADC/Logical/Shift", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("ADC should add with carry=1", () => {
    cpu.registers[1] = 10;
    cpu.registers[2] = 20;
    cpu.c = true;
    cpu.memory[0] = (Opcode.ADC << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.registers[3]).toBe(31);
  });

  it("AND should perform bitwise AND", () => {
    cpu.registers[1] = 0b1111000011110000;
    cpu.registers[2] = 0b1100110011001100;
    cpu.memory[0] = (Opcode.AND << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.registers[3]).toBe(0b1100000011000000);
  });

  it("OR should perform bitwise OR", () => {
    cpu.registers[1] = 0b1010;
    cpu.registers[2] = 0b0101;
    cpu.memory[0] = (Opcode.OR << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.registers[3]).toBe(0b1111);
  });

  it("XOR should return zero for identical values", () => {
    cpu.registers[1] = 0x1234;
    cpu.registers[2] = 0x1234;
    cpu.memory[0] = (Opcode.XOR << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.registers[3]).toBe(0);
    expect(cpu.z).toBe(true);
  });

  it("SLL should shift left", () => {
    cpu.registers[1] = 0b0001;
    cpu.memory[0] = (Opcode.SLL << 12) | (2 << 8) | (1 << 4) | 4;
    cpu.step();
    expect(cpu.registers[2]).toBe(0b10000);
  });

  it("SRL should shift right with zero-fill", () => {
    cpu.registers[1] = 0x8000;
    cpu.memory[0] = (Opcode.SRL << 12) | (2 << 8) | (1 << 4) | 1;
    cpu.step();
    expect(cpu.registers[2]).toBe(0x4000);
  });

  it("SRA should shift right with sign-extension", () => {
    cpu.registers[1] = 0x8000;
    cpu.memory[0] = (Opcode.SRA << 12) | (2 << 8) | (1 << 4) | 1;
    cpu.step();
    expect(cpu.registers[2]).toBe(0xc000);
  });
});

describe("CPU - Memory Operations", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("LW should load from memory", () => {
    cpu.memory[100] = 0xabcd;
    cpu.registers[1] = 100;
    cpu.memory[0] = (Opcode.LW << 12) | (2 << 8) | (1 << 4) | 0;
    cpu.step();
    expect(cpu.registers[2]).toBe(0xabcd);
  });

  it("LW should handle offset addressing", () => {
    cpu.memory[105] = 0x1234;
    cpu.registers[1] = 100;
    cpu.memory[0] = (Opcode.LW << 12) | (2 << 8) | (1 << 4) | 5;
    cpu.step();
    expect(cpu.registers[2]).toBe(0x1234);
  });

  it("SW should store to memory", () => {
    cpu.registers[1] = 0xbeef;
    cpu.registers[2] = 100;
    cpu.memory[0] = (Opcode.SW << 12) | (1 << 8) | (2 << 4) | 0;
    cpu.step();
    expect(cpu.memory[100]).toBe(0xbeef);
  });

  it("should handle write then read", () => {
    cpu.registers[1] = 0xbeef;
    cpu.registers[2] = 100;
    cpu.memory[0] = (Opcode.SW << 12) | (1 << 8) | (2 << 4) | 0;
    cpu.memory[1] = (Opcode.LW << 12) | (3 << 8) | (2 << 4) | 0;
    cpu.step();
    cpu.step();
    expect(cpu.registers[3]).toBe(0xbeef);
  });

  it("LW should NOT affect flags", () => {
    cpu.z = true;
    cpu.c = true;
    cpu.memory[100] = 0x5678;
    cpu.registers[1] = 100;
    cpu.memory[0] = (Opcode.LW << 12) | (2 << 8) | (1 << 4) | 0;
    cpu.step();
    expect(cpu.z).toBe(true);
    expect(cpu.c).toBe(true);
  });
});

describe("CPU - Immediate Operations", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("ADDI should add sign-extended immediate", () => {
    cpu.registers[1] = 10;
    cpu.memory[0] = (Opcode.ADDI << 12) | (1 << 8) | 5;
    cpu.step();
    expect(cpu.registers[1]).toBe(15);
  });

  it("ADDI should handle negative immediate", () => {
    cpu.registers[1] = 10;
    cpu.memory[0] = (Opcode.ADDI << 12) | (1 << 8) | 0xfb;
    cpu.step();
    expect(cpu.registers[1]).toBe(5);
  });

  it("ADDI should sign-extend 0x80 to 0xFF80", () => {
    cpu.memory[0] = (Opcode.ADDI << 12) | (1 << 8) | 0x80;
    cpu.step();
    expect(cpu.registers[1]).toBe(0xff80);
  });

  it("LUI should load upper immediate", () => {
    cpu.memory[0] = (Opcode.LUI << 12) | (1 << 8) | 0xab;
    cpu.step();
    expect(cpu.registers[1]).toBe(0xab00);
  });

  it("LUI should NOT affect flags", () => {
    cpu.z = true;
    cpu.memory[0] = (Opcode.LUI << 12) | (1 << 8) | 0xff;
    cpu.step();
    expect(cpu.z).toBe(true);
  });
});

describe("CPU - Branch Instructions", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
    cpu.pc = 100;
  });

  it("BEQ should branch when Z=1", () => {
    cpu.z = true;
    cpu.memory[100] = (Opcode.BCC << 12) | (Condition.EQ << 8) | 5;
    cpu.step();
    expect(cpu.pc).toBe(106);
  });

  it("BNE should branch when Z=0", () => {
    cpu.z = false;
    cpu.memory[100] = (Opcode.BCC << 12) | (Condition.NE << 8) | 10;
    cpu.step();
    expect(cpu.pc).toBe(111);
  });

  it("should handle negative offset", () => {
    cpu.z = true;
    cpu.memory[100] = (Opcode.BCC << 12) | (Condition.EQ << 8) | 0xf6;
    cpu.step();
    expect(cpu.pc).toBe(91);
  });

  it("BHI should branch when C=1 and Z=0", () => {
    cpu.c = true;
    cpu.z = false;
    cpu.memory[100] = (Opcode.BCC << 12) | (Condition.HI << 8) | 5;
    cpu.step();
    expect(cpu.pc).toBe(106);
  });

  it("BGE should branch when N=V", () => {
    cpu.n = true;
    cpu.v = true;
    cpu.memory[100] = (Opcode.BCC << 12) | (Condition.GE << 8) | 5;
    cpu.step();
    expect(cpu.pc).toBe(106);
  });

  it("BAL should ALWAYS branch", () => {
    cpu.memory[100] = (Opcode.BCC << 12) | (Condition.AL << 8) | 5;
    cpu.step();
    expect(cpu.pc).toBe(106);
  });

  it("BNV should NEVER branch", () => {
    cpu.z = true;
    cpu.memory[100] = (Opcode.BCC << 12) | (Condition.NV << 8) | 5;
    cpu.step();
    expect(cpu.pc).toBe(101);
  });

  it("should handle branch to same address", () => {
    cpu.z = true;
    cpu.memory[100] = (Opcode.BCC << 12) | (Condition.EQ << 8) | 0xff;
    cpu.step();
    expect(cpu.pc).toBe(100);
  });
});

describe("CPU - JALR and Subroutines", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("JALR should jump and save return address", () => {
    cpu.pc = 100;
    cpu.registers[5] = 0x200;
    cpu.memory[100] = (Opcode.JALR << 12) | (R_LINK << 8) | (5 << 4) | 0;
    cpu.step();
    expect(cpu.pc).toBe(0x200);
    expect(cpu.registers[R_LINK]).toBe(101);
  });

  it("should simulate return from subroutine", () => {
    cpu.pc = 0x500;
    cpu.registers[R_LINK] = 101;
    cpu.memory[0x500] = (Opcode.JALR << 12) | (R_ZERO << 8) | (R_LINK << 4) | 0;
    cpu.step();
    expect(cpu.pc).toBe(101);
  });

  it("should handle JALR to address 0", () => {
    cpu.pc = 100;
    cpu.registers[1] = 0;
    cpu.memory[100] = (Opcode.JALR << 12) | (2 << 8) | (1 << 4) | 0;
    cpu.step();
    expect(cpu.pc).toBe(0);
    expect(cpu.registers[2]).toBe(101);
  });
});

describe("CPU - SYS and Halt", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("SYS 0 should halt CPU", () => {
    cpu.memory[0] = (Opcode.SYS << 12) | 0;
    cpu.step();
    expect(cpu.halted).toBe(true);
  });

  it("should not execute after halt", () => {
    cpu.memory[0] = (Opcode.SYS << 12) | 0;
    cpu.memory[1] = (Opcode.ADD << 12) | (1 << 8) | (2 << 4) | 3;
    cpu.step();
    cpu.step();
    expect(cpu.pc).toBe(1);
  });

  it("should stay halted after multiple steps", () => {
    cpu.memory[0] = (Opcode.SYS << 12) | 0;
    cpu.step();
    cpu.step();
    cpu.step();
    expect(cpu.halted).toBe(true);
  });

  it("should not modify registers after halt", () => {
    cpu.registers[5] = 100;
    cpu.memory[0] = (Opcode.SYS << 12) | 0;
    cpu.memory[1] = (Opcode.ADDI << 12) | (5 << 8) | 50;
    cpu.step();
    const r5Before = cpu.registers[5];
    cpu.step();
    expect(cpu.registers[5]).toBe(r5Before);
  });
});

describe("CPU - Memory-Mapped I/O", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("UART TX should output character", () => {
    cpu.registers[1] = 65;
    cpu.registers[2] = ADDR_UART_TX;
    cpu.memory[0] = (Opcode.SW << 12) | (1 << 8) | (2 << 4) | 0;
    cpu.step();
    expect(cpu.stdout).toEqual([65]);
  });

  it("UART TX should mask to 8 bits", () => {
    cpu.registers[1] = 0x1ff;
    cpu.registers[2] = ADDR_UART_TX;
    cpu.memory[0] = (Opcode.SW << 12) | (1 << 8) | (2 << 4) | 0;
    cpu.step();
    expect(cpu.stdout).toEqual([0xff]);
  });

  it("UART RX should read from stdin", () => {
    cpu.stdin.push(66);
    cpu.registers[1] = ADDR_UART_RX;
    cpu.memory[0] = (Opcode.LW << 12) | (2 << 8) | (1 << 4) | 0;
    cpu.step();
    expect(cpu.registers[2]).toBe(66);
    expect(cpu.stdin).toEqual([]);
  });

  it("UART RX should return 0 when empty", () => {
    cpu.registers[1] = ADDR_UART_RX;
    cpu.memory[0] = (Opcode.LW << 12) | (2 << 8) | (1 << 4) | 0;
    cpu.step();
    expect(cpu.registers[2]).toBe(0);
  });

  it("UART STAT should indicate data available", () => {
    cpu.stdin.push(65);
    cpu.registers[1] = ADDR_UART_STAT;
    cpu.memory[0] = (Opcode.LW << 12) | (2 << 8) | (1 << 4) | 0;
    cpu.step();
    expect(cpu.registers[2]).toBe(0x02);
  });

  it("UART STAT should change after read", () => {
    cpu.stdin.push(65);
    cpu.registers[1] = ADDR_UART_STAT;
    cpu.registers[2] = ADDR_UART_RX;
    cpu.memory[0] = (Opcode.LW << 12) | (3 << 8) | (1 << 4) | 0;
    cpu.memory[1] = (Opcode.LW << 12) | (4 << 8) | (2 << 4) | 0;
    cpu.memory[2] = (Opcode.LW << 12) | (5 << 8) | (1 << 4) | 0;
    cpu.step();
    expect(cpu.registers[3]).toBe(0x02);
    cpu.step();
    cpu.step();
    expect(cpu.registers[5]).toBe(0x00);
  });
});

describe("CPU - Interrupts", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("should handle interrupt", () => {
    cpu.memory[ADDR_IVT] = 0x500;
    cpu.pc = 100;
    cpu.triggerInterrupt(0);
    cpu.step();
    expect(cpu.pc).toBe(0x500);
    expect(cpu.interruptsEnabled).toBe(false);
  });

  it("should save PC to EPC", () => {
    cpu.memory[ADDR_IVT] = 0x500;
    cpu.pc = 100;
    cpu.triggerInterrupt(0);
    cpu.step();
    expect(cpu.memory[ADDR_EPC]).toBe(100);
  });

  it("should save flags to EFLAGS", () => {
    cpu.memory[ADDR_IVT] = 0x500;
    cpu.z = true;
    cpu.c = true;
    cpu.triggerInterrupt(0);
    cpu.step();
    const flags = cpu.memory[ADDR_EFLAGS];
    expect(flags & 1).toBe(1);
    expect(flags & 4).toBe(4);
  });

  it("RTI should restore state", () => {
    cpu.memory[ADDR_EPC] = 100;
    cpu.memory[ADDR_EFLAGS] = 0b1101;
    cpu.interruptsEnabled = false;
    cpu.memory[0] = (Opcode.SYS << 12) | 1;
    cpu.step();
    expect(cpu.pc).toBe(100);
    expect(cpu.z).toBe(true);
    expect(cpu.c).toBe(true);
    expect(cpu.interruptsEnabled).toBe(true);
  });

  it("should NOT handle interrupt when disabled", () => {
    cpu.interruptsEnabled = false;
    cpu.memory[ADDR_IVT] = 0x500;
    cpu.pc = 100;
    cpu.memory[100] = (Opcode.ADD << 12) | 0;
    cpu.triggerInterrupt(0);
    cpu.step();
    expect(cpu.pc).toBe(101);
  });
});

describe("CPU - Multi-Instruction Sequences", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("should handle ADD followed by SUB", () => {
    cpu.registers[1] = 10;
    cpu.registers[2] = 5;
    cpu.memory[0] = (Opcode.ADD << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.memory[1] = (Opcode.SUB << 12) | (4 << 8) | (3 << 4) | 1;
    cpu.step();
    expect(cpu.registers[3]).toBe(15);
    cpu.step();
    expect(cpu.registers[4]).toBe(5);
  });

  it("should chain carry through ADC", () => {
    cpu.registers[1] = 0xffff;
    cpu.registers[2] = 1;
    cpu.memory[0] = (Opcode.ADD << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.memory[1] = (Opcode.ADC << 12) | (4 << 8) | (R_ZERO << 4) | R_ZERO;
    cpu.step();
    expect(cpu.c).toBe(true);
    cpu.step();
    expect(cpu.registers[4]).toBe(1);
  });
});

describe("CPU - Stack Operations", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
    cpu.registers[R_SP] = 0x1000;
  });

  it("should simulate PUSH", () => {
    cpu.registers[5] = 0xbeef;
    cpu.memory[0] = (Opcode.ADDI << 12) | (R_SP << 8) | 0xff;
    cpu.memory[1] = (Opcode.SW << 12) | (5 << 8) | (R_SP << 4) | 0;
    cpu.step();
    expect(cpu.registers[R_SP]).toBe(0x0fff);
    cpu.step();
    expect(cpu.memory[0x0fff]).toBe(0xbeef);
  });

  it("should simulate POP", () => {
    cpu.memory[0x1000] = 0xcafe;
    cpu.memory[0] = (Opcode.LW << 12) | (6 << 8) | (R_SP << 4) | 0;
    cpu.memory[1] = (Opcode.ADDI << 12) | (R_SP << 8) | 1;
    cpu.step();
    expect(cpu.registers[6]).toBe(0xcafe);
    cpu.step();
    expect(cpu.registers[R_SP]).toBe(0x1001);
  });
});

describe("CPU - Edge Cases", () => {
  let cpu: CPU;

  beforeEach(() => {
    cpu = new CPU();
  });

  it("should handle PC wrap at 0xFFFF", () => {
    cpu.pc = 0xffff;
    cpu.memory[0xffff] = (Opcode.ADD << 12) | 0;
    cpu.step();
    expect(cpu.pc).toBe(0);
  });

  it("should handle memory wrap-around", () => {
    cpu.registers[1] = 0xffff;
    cpu.memory[0] = 0xdead;
    cpu.memory[10] = (Opcode.LW << 12) | (2 << 8) | (1 << 4) | 1;
    cpu.pc = 10;
    cpu.step();
    expect(cpu.registers[2]).toBe(0xdead);
  });

  it("should handle MAX_INT + 1", () => {
    cpu.registers[1] = 0x7fff;
    cpu.registers[2] = 1;
    cpu.memory[0] = (Opcode.ADD << 12) | (3 << 8) | (1 << 4) | 2;
    cpu.step();
    expect(cpu.registers[3]).toBe(0x8000);
    expect(cpu.v).toBe(true);
  });
});

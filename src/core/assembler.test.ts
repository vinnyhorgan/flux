import { describe, expect, it } from "vitest";

import { AssemblerError, assemble } from "./assembler";
import { Condition, Opcode } from "./isa";

/**
 * COMPREHENSIVE ASSEMBLER TESTS FOR FLUX-16
 *
 * Tests every aspect of the assembler:
 * - All instruction formats (R, I, A, B, S)
 * - All pseudo-ops
 * - All macros
 * - Label resolution
 * - Symbol definitions
 * - Directives (.ORG, .WORD, .DEFINE)
 * - Register aliases (SP, LR)
 * - Branch offsets
 * - Error handling
 */

describe("Assembler - Basic Instructions", () => {
  it("should assemble ADD instruction", () => {
    const binary = assemble("ADD r3, r1, r2");
    expect(binary.length).toBe(1);
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.ADD);
    expect((inst >> 8) & 0xf).toBe(3); // rd
    expect((inst >> 4) & 0xf).toBe(1); // rs
    expect(inst & 0xf).toBe(2); // rt
  });

  it("should assemble SUB instruction", () => {
    const binary = assemble("SUB r5, r3, r4");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.SUB);
    expect((inst >> 8) & 0xf).toBe(5);
  });

  it("should assemble AND instruction", () => {
    const binary = assemble("AND r1, r2, r3");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.AND);
  });

  it("should assemble OR instruction", () => {
    const binary = assemble("OR r1, r2, r3");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.OR);
  });

  it("should assemble XOR instruction", () => {
    const binary = assemble("XOR r1, r2, r3");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.XOR);
  });

  it("should assemble ADC instruction", () => {
    const binary = assemble("ADC r1, r2, r3");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.ADC);
  });
});

describe("Assembler - Shift Instructions", () => {
  it("should assemble SLL with immediate", () => {
    const binary = assemble("SLL r2, r1, 4");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.SLL);
    expect((inst >> 8) & 0xf).toBe(2); // rd
    expect((inst >> 4) & 0xf).toBe(1); // rs
    expect(inst & 0xf).toBe(4); // imm4
  });

  it("should assemble SRL with immediate", () => {
    const binary = assemble("SRL r2, r1, 8");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.SRL);
    expect(inst & 0xf).toBe(8);
  });

  it("should assemble SRA with immediate", () => {
    const binary = assemble("SRA r2, r1, 15");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.SRA);
    expect(inst & 0xf).toBe(15);
  });

  it("should reject shift amount > 15", () => {
    expect(() => assemble("SLL r1, r2, 16")).toThrow(AssemblerError);
  });

  it("should reject negative shift amount", () => {
    expect(() => assemble("SLL r1, r2, -1")).toThrow(AssemblerError);
  });
});

describe("Assembler - Memory Instructions", () => {
  it("should assemble LW with offset", () => {
    const binary = assemble("LW r2, 5(r1)");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.LW);
    expect((inst >> 8) & 0xf).toBe(2); // rd
    expect((inst >> 4) & 0xf).toBe(1); // rs
    expect(inst & 0xf).toBe(5); // offset
  });

  it("should assemble LW with zero offset", () => {
    const binary = assemble("LW r3, 0(r10)");
    const inst = binary[0];
    expect(inst & 0xf).toBe(0);
  });

  it("should assemble SW with offset", () => {
    const binary = assemble("SW r5, 3(r14)");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.SW);
    expect((inst >> 8) & 0xf).toBe(5);
    expect((inst >> 4) & 0xf).toBe(14);
    expect(inst & 0xf).toBe(3);
  });

  it("should reject offset > 15", () => {
    expect(() => assemble("LW r1, 16(r2)")).toThrow(AssemblerError);
  });

  it("should reject invalid memory syntax", () => {
    expect(() => assemble("LW r1, r2")).toThrow(AssemblerError);
    expect(() => assemble("LW r1, [r2]")).toThrow(AssemblerError);
  });
});

describe("Assembler - Immediate Instructions", () => {
  it("should assemble ADDI with positive immediate", () => {
    const binary = assemble("ADDI r1, 10");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.ADDI);
    expect((inst >> 8) & 0xf).toBe(1);
    expect(inst & 0xff).toBe(10);
  });

  it("should assemble ADDI with negative immediate", () => {
    const binary = assemble("ADDI r1, -5");
    const inst = binary[0];
    // -5 as 8-bit two's complement is 0xFB (251)
    expect(inst & 0xff).toBe(0xfb);
  });

  it("should assemble ADDI with max positive", () => {
    const binary = assemble("ADDI r1, 127");
    expect(binary[0] & 0xff).toBe(127);
  });

  it("should assemble ADDI with min negative", () => {
    const binary = assemble("ADDI r1, -128");
    expect(binary[0] & 0xff).toBe(0x80);
  });

  it("should assemble LUI", () => {
    const binary = assemble("LUI r3, 0xAB");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.LUI);
    expect((inst >> 8) & 0xf).toBe(3);
    expect(inst & 0xff).toBe(0xab);
  });

  it("should reject ADDI immediate out of range", () => {
    expect(() => assemble("ADDI r1, 256")).toThrow(AssemblerError);
    expect(() => assemble("ADDI r1, -129")).toThrow(AssemblerError);
  });
});

describe("Assembler - Branch Instructions", () => {
  it("should assemble BEQ with forward offset", () => {
    const source = `
      BEQ target
      NOP
      NOP
target: NOP
    `;
    const binary = assemble(source);
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.BCC);
    expect((inst >> 8) & 0xf).toBe(Condition.EQ);
    // offset should be 2 (PC at BEQ is 0, after fetch PC=1, target at 3, offset=3-1=2)
    expect(inst & 0xff).toBe(2);
  });

  it("should assemble BNE with backward offset", () => {
    const source = `
loop: NOP
      NOP
      BNE loop
    `;
    const binary = assemble(source);
    const inst = binary[2]; // third instruction
    expect((inst >> 12) & 0xf).toBe(Opcode.BCC);
    expect((inst >> 8) & 0xf).toBe(Condition.NE);
    // offset should be -3 (back to loop)
    const offset = inst & 0xff;
    expect(offset).toBe(0xfd); // -3 in 8-bit two's complement
  });

  it("should assemble all branch aliases", () => {
    const branches = [
      "BEQ",
      "BNE",
      "BCS",
      "BCC",
      "BMI",
      "BPL",
      "BVS",
      "BVC",
      "BHI",
      "BLS",
      "BGE",
      "BLT",
      "BGT",
      "BLE",
      "BAL",
    ];

    for (const branch of branches) {
      const source = `
        ${branch} target
target: NOP
      `;
      const binary = assemble(source);
      expect((binary[0] >> 12) & 0xf).toBe(Opcode.BCC);
    }
  });

  it("should reject branch offset out of range", () => {
    // Create a branch that's too far (> 127 instructions away)
    let source = "BEQ target\n";
    for (let i = 0; i < 130; i++) {
      source += "NOP\n";
    }
    source += "target: NOP";

    expect(() => assemble(source)).toThrow(AssemblerError);
  });

  it("should handle branch offset of 0 (next instruction)", () => {
    const source = `
      BEQ target
target: NOP
    `;
    const binary = assemble(source);
    expect(binary[0] & 0xff).toBe(0); // offset is 0
  });
});

describe("Assembler - JALR Instruction", () => {
  it("should assemble JALR", () => {
    const binary = assemble("JALR r15, r5");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.JALR);
    expect((inst >> 8) & 0xf).toBe(15); // rd (link register)
    expect((inst >> 4) & 0xf).toBe(5); // rs (target address)
  });

  it("should assemble JALR with link register alias", () => {
    const binary = assemble("JALR lr, r5");
    const inst = binary[0];
    expect((inst >> 8) & 0xf).toBe(15);
  });
});

describe("Assembler - SYS Instruction", () => {
  it("should assemble SYS 0 (halt)", () => {
    const binary = assemble("SYS 0");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.SYS);
    expect(inst & 0xff).toBe(0);
  });

  it("should assemble SYS 1 (RTI)", () => {
    const binary = assemble("SYS 1");
    const inst = binary[0];
    expect(inst & 0xff).toBe(1);
  });

  it("should reject SYS immediate out of range", () => {
    expect(() => assemble("SYS 256")).toThrow(AssemblerError);
    expect(() => assemble("SYS -1")).toThrow(AssemblerError);
  });
});

describe("Assembler - Pseudo-ops", () => {
  it("should expand NOP to ADD r0, r0, r0", () => {
    const binary = assemble("NOP");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.ADD);
    expect((inst >> 8) & 0xf).toBe(0);
    expect((inst >> 4) & 0xf).toBe(0);
    expect(inst & 0xf).toBe(0);
  });

  it("should expand MOV to ADD rd, rs, r0", () => {
    const binary = assemble("MOV r5, r3");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.ADD);
    expect((inst >> 8) & 0xf).toBe(5); // rd
    expect((inst >> 4) & 0xf).toBe(3); // rs
    expect(inst & 0xf).toBe(0); // rt = r0
  });

  it("should expand CMP to SUB r0, rs, rt", () => {
    const binary = assemble("CMP r5, r3");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.SUB);
    expect((inst >> 8) & 0xf).toBe(0); // rd = r0 (discard result)
    expect((inst >> 4) & 0xf).toBe(5);
    expect(inst & 0xf).toBe(3);
  });

  it("should expand NEG to SUB rd, r0, rs", () => {
    const binary = assemble("NEG r5, r3");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.SUB);
    expect((inst >> 8) & 0xf).toBe(5);
    expect((inst >> 4) & 0xf).toBe(0); // rs = r0
    expect(inst & 0xf).toBe(3);
  });

  it("should expand TST to AND r0, rs, rt", () => {
    const binary = assemble("TST r5, r3");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.AND);
    expect((inst >> 8) & 0xf).toBe(0);
  });

  it("should expand CLR to ADD rd, r0, r0", () => {
    const binary = assemble("CLR r5");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.ADD);
    expect((inst >> 8) & 0xf).toBe(5);
    expect((inst >> 4) & 0xf).toBe(0);
    expect(inst & 0xf).toBe(0);
  });

  it("should expand INC to ADDI rd, 1", () => {
    const binary = assemble("INC r5");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.ADDI);
    expect((inst >> 8) & 0xf).toBe(5);
    expect(inst & 0xff).toBe(1);
  });

  it("should expand DEC to ADDI rd, -1", () => {
    const binary = assemble("DEC r5");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.ADDI);
    expect((inst >> 8) & 0xf).toBe(5);
    expect(inst & 0xff).toBe(0xff); // -1 as 8-bit
  });

  it("should expand RET to JALR r0, r15", () => {
    const binary = assemble("RET");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.JALR);
    expect((inst >> 8) & 0xf).toBe(0);
    expect((inst >> 4) & 0xf).toBe(15);
  });

  it("should expand HALT to SYS 0", () => {
    const binary = assemble("HALT");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.SYS);
    expect(inst & 0xff).toBe(0);
  });

  it("should expand RTI to SYS 1", () => {
    const binary = assemble("RTI");
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.SYS);
    expect(inst & 0xff).toBe(1);
  });

  it("should expand JMP to B AL, target", () => {
    const source = `
      JMP target
      NOP
target: NOP
    `;
    const binary = assemble(source);
    const inst = binary[0];
    expect((inst >> 12) & 0xf).toBe(Opcode.BCC);
    expect((inst >> 8) & 0xf).toBe(Condition.AL);
    expect(inst & 0xff).toBe(1); // offset to target
  });
});

describe("Assembler - Macros", () => {
  it("should expand LI for small positive value", () => {
    const binary = assemble("LI r5, 0x1234");
    expect(binary.length).toBe(2); // LUI + ADDI

    // First: LUI r5, 0x12
    expect((binary[0] >> 12) & 0xf).toBe(Opcode.LUI);
    expect((binary[0] >> 8) & 0xf).toBe(5);
    expect(binary[0] & 0xff).toBe(0x12);

    // Second: ADDI r5, 0x34
    expect((binary[1] >> 12) & 0xf).toBe(Opcode.ADDI);
    expect((binary[1] >> 8) & 0xf).toBe(5);
    expect(binary[1] & 0xff).toBe(0x34);
  });

  it("should expand LI with sign correction for large lower byte", () => {
    // When lower byte > 127, it needs sign correction
    const binary = assemble("LI r5, 0x12FF");
    expect(binary.length).toBe(2);

    // Should be LUI r5, 0x13 (upper + 1 for sign correction)
    expect(binary[0] & 0xff).toBe(0x13);
    // ADDI r5, 0xFF
    expect(binary[1] & 0xff).toBe(0xff);
  });

  it("should expand NOT to NEG + DEC", () => {
    const binary = assemble("NOT r5, r3");
    expect(binary.length).toBe(2);

    // NEG r5, r3 = SUB r5, r0, r3
    expect((binary[0] >> 12) & 0xf).toBe(Opcode.SUB);
    expect((binary[0] >> 8) & 0xf).toBe(5);
    expect((binary[0] >> 4) & 0xf).toBe(0);
    expect(binary[0] & 0xf).toBe(3);

    // DEC r5 = ADDI r5, -1
    expect((binary[1] >> 12) & 0xf).toBe(Opcode.ADDI);
    expect(binary[1] & 0xff).toBe(0xff);
  });

  it("should expand PUSH to ADDI sp, -1 + SW", () => {
    const binary = assemble("PUSH r5");
    expect(binary.length).toBe(2);

    // ADDI sp, -1
    expect((binary[0] >> 12) & 0xf).toBe(Opcode.ADDI);
    expect((binary[0] >> 8) & 0xf).toBe(14); // SP
    expect(binary[0] & 0xff).toBe(0xff); // -1

    // SW r5, 0(sp)
    expect((binary[1] >> 12) & 0xf).toBe(Opcode.SW);
    expect((binary[1] >> 8) & 0xf).toBe(5);
    expect((binary[1] >> 4) & 0xf).toBe(14); // SP
    expect(binary[1] & 0xf).toBe(0);
  });

  it("should expand POP to LW + ADDI sp, 1", () => {
    const binary = assemble("POP r5");
    expect(binary.length).toBe(2);

    // LW r5, 0(sp)
    expect((binary[0] >> 12) & 0xf).toBe(Opcode.LW);
    expect((binary[0] >> 8) & 0xf).toBe(5);
    expect((binary[0] >> 4) & 0xf).toBe(14); // SP

    // ADDI sp, 1
    expect((binary[1] >> 12) & 0xf).toBe(Opcode.ADDI);
    expect((binary[1] >> 8) & 0xf).toBe(14);
    expect(binary[1] & 0xff).toBe(1);
  });
});

describe("Assembler - Labels", () => {
  it("should resolve forward label", () => {
    const source = `
      JMP target
      NOP
      NOP
target: HALT
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(4);
    // JMP should branch to instruction 3 (offset = 2)
    expect(binary[0] & 0xff).toBe(2);
  });

  it("should resolve backward label", () => {
    const source = `
start: NOP
       NOP
       JMP start
    `;
    const binary = assemble(source);
    // JMP is at PC=2, target is at PC=0, offset = 0 - (2+1) = -3
    const offset = binary[2] & 0xff;
    expect(offset).toBe(0xfd); // -3 in 8-bit two's complement
  });

  it("should allow label with instruction on same line", () => {
    const source = `loop: ADD r1, r2, r3`;
    const binary = assemble(source);
    expect(binary.length).toBe(1);
    expect((binary[0] >> 12) & 0xf).toBe(Opcode.ADD);
  });

  it("should reject duplicate labels", () => {
    const source = `
label: NOP
label: NOP
    `;
    expect(() => assemble(source)).toThrow(AssemblerError);
    expect(() => assemble(source)).toThrow(/duplicate label/i);
  });

  it("should reject undefined label", () => {
    expect(() => assemble("JMP undefined")).toThrow(AssemblerError);
  });
});

describe("Assembler - Directives", () => {
  it("should handle .WORD directive", () => {
    const binary = assemble(".WORD 0x1234, 0x5678, 0xABCD");
    expect(binary.length).toBe(3);
    expect(binary[0]).toBe(0x1234);
    expect(binary[1]).toBe(0x5678);
    expect(binary[2]).toBe(0xabcd);
  });

  it("should handle .ORG directive", () => {
    const source = `
      NOP
      .ORG 10
      NOP
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(11); // 1 NOP + 9 zeros + 1 NOP
    expect((binary[0] >> 12) & 0xf).toBe(Opcode.ADD); // first NOP (ADD r0,r0,r0)
    expect(binary[1]).toBe(0); // padding
    expect(binary[9]).toBe(0); // padding
    expect((binary[10] >> 12) & 0xf).toBe(Opcode.ADD); // second NOP
  });

  it("should reject .ORG moving backwards", () => {
    const source = `
      NOP
      NOP
      .ORG 0
    `;
    expect(() => assemble(source)).toThrow(AssemblerError);
    expect(() => assemble(source)).toThrow(/cannot move backwards/i);
  });

  it("should handle .DEFINE directive", () => {
    const source = `
      .DEFINE MYCONST 42
      ADDI r1, MYCONST
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(1);
    expect(binary[0] & 0xff).toBe(42);
  });

  it("should reject duplicate .DEFINE", () => {
    const source = `
      .DEFINE MYCONST 10
      .DEFINE MYCONST 20
    `;
    expect(() => assemble(source)).toThrow(AssemblerError);
    expect(() => assemble(source)).toThrow(/duplicate symbol/i);
  });

  it("should use .DEFINE in calculations", () => {
    const source = `
      .DEFINE OFFSET 5
      LW r1, OFFSET(r2)
    `;
    const binary = assemble(source);
    expect(binary[0] & 0xf).toBe(5);
  });
});

describe("Assembler - Register Aliases", () => {
  it("should accept SP as register alias", () => {
    const binary = assemble("ADD r1, sp, r2");
    const inst = binary[0];
    expect((inst >> 4) & 0xf).toBe(14);
  });

  it("should accept LR as link register alias", () => {
    const binary = assemble("JALR lr, r5");
    const inst = binary[0];
    expect((inst >> 8) & 0xf).toBe(15);
  });

  it("should accept LINK as link register alias", () => {
    const binary = assemble("JALR link, r5");
    const inst = binary[0];
    expect((inst >> 8) & 0xf).toBe(15);
  });

  it("should use SP in memory operations", () => {
    const binary = assemble("LW r1, 0(sp)");
    const inst = binary[0];
    expect((inst >> 4) & 0xf).toBe(14);
  });
});

describe("Assembler - System Constants", () => {
  it("should provide UART_TX constant", () => {
    const binary = assemble("LI r1, UART_TX");
    expect(binary.length).toBe(2);
  });

  it("should provide UART_RX constant", () => {
    const binary = assemble("LI r1, UART_RX");
    expect(binary.length).toBe(2);
  });

  it("should provide IVT constant", () => {
    const binary = assemble("LI r1, IVT");
    expect(binary.length).toBe(2);
  });
});

describe("Assembler - Comments", () => {
  it("should ignore line comments", () => {
    const binary = assemble("; This is a comment\nNOP");
    expect(binary.length).toBe(1);
  });

  it("should ignore inline comments", () => {
    const binary = assemble("NOP ; this is a comment");
    expect(binary.length).toBe(1);
  });

  it("should handle empty lines", () => {
    const source = `
      NOP
      
      
      NOP
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(2);
  });
});

describe("Assembler - Error Handling", () => {
  it("should report line numbers in errors", () => {
    const source = `
      NOP
      INVALID
      NOP
    `;
    try {
      assemble(source);
      expect.fail("Should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(AssemblerError);
      expect((err as AssemblerError).line).toBe(3);
    }
  });

  it("should reject invalid register numbers", () => {
    expect(() => assemble("ADD r16, r1, r2")).toThrow(AssemblerError);
    expect(() => assemble("ADD r-1, r1, r2")).toThrow(AssemblerError);
  });

  it("should reject missing operands", () => {
    expect(() => assemble("ADD r1, r2")).toThrow(AssemblerError);
    expect(() => assemble("ADD r1")).toThrow(AssemblerError);
    expect(() => assemble("ADD")).toThrow(AssemblerError);
  });

  it("should reject invalid instruction names", () => {
    expect(() => assemble("NOTANINSTRUCTION r1, r2, r3")).toThrow(AssemblerError);
  });

  it("should reject incomplete .DEFINE", () => {
    expect(() => assemble(".DEFINE MYCONST")).toThrow(AssemblerError);
    expect(() => assemble(".DEFINE")).toThrow(AssemblerError);
  });

  it("should reject incomplete .ORG", () => {
    expect(() => assemble(".ORG")).toThrow(AssemblerError);
  });

  it("should reject invalid .ORG address", () => {
    expect(() => assemble(".ORG notanumber")).toThrow(AssemblerError);
  });
});

describe("Assembler - Complex Programs", () => {
  it("should assemble a simple loop", () => {
    const source = `
      LI r1, 10
loop: DEC r1
      CMP r1, r0
      BNE loop
      HALT
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(6); // LI=2, DEC=1, CMP=1, BNE=1, HALT=1
  });

  it("should assemble subroutine call and return", () => {
    const source = `
      LI r5, func
      JALR lr, r5
      HALT
func: ADD r1, r2, r3
      RET
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(6); // LI=2, JALR=1, HALT=1, ADD=1, RET=1
  });

  it("should assemble stack operations", () => {
    const source = `
      PUSH r5
      PUSH r6
      POP r7
      POP r8
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(8); // each PUSH/POP expands to 2 instructions
  });

  it("should assemble with mixed labels and directives", () => {
    const source = `
      .DEFINE SIZE 100
      LI r1, SIZE
      LI r2, buffer
      LW r3, 0(r2)
      HALT
      .ORG 100
buffer: .WORD 0x1234
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(101);
    expect(binary[100]).toBe(0x1234);
  });
});

describe("Assembler - Case Insensitivity", () => {
  it("should accept lowercase instructions", () => {
    const binary = assemble("add r1, r2, r3");
    expect((binary[0] >> 12) & 0xf).toBe(Opcode.ADD);
  });

  it("should accept mixed case", () => {
    const binary = assemble("AdD r1, R2, r3");
    expect((binary[0] >> 12) & 0xf).toBe(Opcode.ADD);
  });

  it("should accept lowercase registers", () => {
    const binary = assemble("ADD r1, r2, r3");
    expect(binary.length).toBe(1);
  });

  it("should accept lowercase labels", () => {
    const source = `
      jmp target
target: halt
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(2);
  });
});

describe("Assembler - Character Literals", () => {
  it("should parse simple character literals", () => {
    const binary = assemble(".WORD 'A'");
    expect(binary[0]).toBe(65);
  });

  it("should parse escape sequence \\n", () => {
    const binary = assemble(".WORD '\\n'");
    expect(binary[0]).toBe(10);
  });

  it("should parse escape sequence \\r", () => {
    const binary = assemble(".WORD '\\r'");
    expect(binary[0]).toBe(13);
  });

  it("should parse escape sequence \\t", () => {
    const binary = assemble(".WORD '\\t'");
    expect(binary[0]).toBe(9);
  });

  it("should parse escape sequence \\0", () => {
    const binary = assemble(".WORD '\\0'");
    expect(binary[0]).toBe(0);
  });

  it("should use char literal in LI", () => {
    const binary = assemble("LI r1, 'X'");
    expect(binary.length).toBe(2);
    // 'X' = 88 = 0x58, upper=0, lower=88
    expect(binary[0] & 0xff).toBe(0); // LUI upper
    expect(binary[1] & 0xff).toBe(88); // ADDI lower
  });
});

describe("Assembler - Binary Literals", () => {
  it("should parse binary literal 0b1010", () => {
    const binary = assemble(".WORD 0b1010");
    expect(binary[0]).toBe(10);
  });

  it("should parse binary literal 0B11111111", () => {
    const binary = assemble(".WORD 0B11111111");
    expect(binary[0]).toBe(255);
  });

  it("should use binary literal in instructions", () => {
    const binary = assemble("ADDI r1, 0b00001111");
    expect(binary[0] & 0xff).toBe(15);
  });
});

describe("Assembler - Hex Literals with $", () => {
  it("should parse $FF as hex", () => {
    const binary = assemble(".WORD $FF");
    expect(binary[0]).toBe(255);
  });

  it("should parse $1234 as hex", () => {
    const binary = assemble(".WORD $1234");
    expect(binary[0]).toBe(0x1234);
  });
});

describe("Assembler - String Directives", () => {
  it("should handle .ASCII directive", () => {
    const binary = assemble('.ASCII "Hi"');
    expect(binary.length).toBe(2);
    expect(binary[0]).toBe(72); // 'H'
    expect(binary[1]).toBe(105); // 'i'
  });

  it("should handle .ASCIIZ directive with null terminator", () => {
    const binary = assemble('.ASCIIZ "Hi"');
    expect(binary.length).toBe(3);
    expect(binary[0]).toBe(72); // 'H'
    expect(binary[1]).toBe(105); // 'i'
    expect(binary[2]).toBe(0); // null
  });

  it("should handle .STRING as alias for .ASCIIZ", () => {
    const binary = assemble('.STRING "AB"');
    expect(binary.length).toBe(3);
    expect(binary[2]).toBe(0);
  });

  it("should handle escape sequences in strings", () => {
    const binary = assemble('.ASCII "A\\nB"');
    expect(binary.length).toBe(3);
    expect(binary[0]).toBe(65); // 'A'
    expect(binary[1]).toBe(10); // '\n'
    expect(binary[2]).toBe(66); // 'B'
  });
});

describe("Assembler - .EQU Directive", () => {
  it("should accept .EQU as alias for .DEFINE", () => {
    const source = `
      .EQU SIZE 10
      ADDI r1, SIZE
    `;
    const binary = assemble(source);
    expect(binary[0] & 0xff).toBe(10);
  });
});

describe("Assembler - .ALIGN Directive", () => {
  it("should align to 4-word boundary", () => {
    const source = `
      NOP
      .ALIGN 4
      NOP
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(5); // 1 + 3 padding + 1
    expect((binary[4] >> 12) & 0xf).toBe(Opcode.ADD); // NOP at position 4
  });

  it("should not add padding if already aligned", () => {
    const source = `
      NOP
      NOP
      .ALIGN 2
      NOP
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(3); // already at position 2, no padding needed
  });
});

describe("Assembler - .SPACE/.SKIP Directive", () => {
  it("should reserve N words with .SPACE", () => {
    const source = `
      NOP
      .SPACE 5
      NOP
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(7); // 1 + 5 zeros + 1
    expect(binary[1]).toBe(0);
    expect(binary[5]).toBe(0);
  });

  it("should accept .SKIP as alias for .SPACE", () => {
    const source = `
      NOP
      .SKIP 3
      NOP
    `;
    const binary = assemble(source);
    expect(binary.length).toBe(5);
  });

  it("should resolve symbols in .SPACE for correct label addresses", () => {
    const source = `
      .DEFINE SIZE 10
      LI r1, after_space
      HALT
      .SPACE SIZE
after_space:
      .WORD 0x1234
    `;
    const binary = assemble(source);
    // LI=2, HALT=1, SPACE=10, WORD=1 = 14 total
    expect(binary.length).toBe(14);
    // after_space should be at address 13
    // LI expands to LUI + ADDI, ADDI's immediate should be 13
    expect(binary[1] & 0xff).toBe(13);
    // the word should be at position 13
    expect(binary[13]).toBe(0x1234);
  });
});

describe("Assembler - Expression Evaluation", () => {
  it("should evaluate addition: label+2", () => {
    const source = `
      .DEFINE BASE 100
      LI r1, BASE+5
    `;
    const binary = assemble(source);
    // 105 = 0x69, upper=0, lower=105
    expect(binary[0] & 0xff).toBe(0);
    expect(binary[1] & 0xff).toBe(105);
  });

  it("should evaluate subtraction: label-2", () => {
    const source = `
      .DEFINE VAL 50
      LI r1, VAL-10
    `;
    const binary = assemble(source);
    expect(binary[1] & 0xff).toBe(40);
  });

  it("should evaluate multiplication: SIZE*4", () => {
    const source = `
      .DEFINE SIZE 10
      LI r1, SIZE*4
    `;
    const binary = assemble(source);
    expect(binary[1] & 0xff).toBe(40);
  });

  it("should evaluate division: TOTAL/2", () => {
    const source = `
      .DEFINE TOTAL 100
      LI r1, TOTAL/2
    `;
    const binary = assemble(source);
    expect(binary[1] & 0xff).toBe(50);
  });
});

describe("Assembler - CALL Pseudo-op", () => {
  it("should expand CALL to LI lr + JMP", () => {
    const source = `
      CALL func
      HALT
func: RET
    `;
    const binary = assemble(source);
    // CALL expands to 3 words: LUI lr, ADDI lr, B
    expect(binary.length).toBe(5); // CALL=3, HALT=1, RET=1
  });

  it("should set return address correctly", () => {
    const source = `
      CALL func
      HALT
func: RET
    `;
    const binary = assemble(source);
    // CALL is at PC 0, so return address is PC+3 = 3
    // LUI lr, 0 (upper byte of 3)
    expect((binary[0] >> 8) & 0xf).toBe(15); // lr = r15
    // ADDI lr, 3 (lower byte of 3)
    expect(binary[1] & 0xff).toBe(3);
  });
});

describe("Assembler - Long Jump Instructions", () => {
  it("should expand LJMP to LI r13 + JALR", () => {
    const source = `
      LJMP target
      HALT
target: HALT
    `;
    const binary = assemble(source);
    // LJMP expands to 3 words: LUI r13, ADDI r13, JALR
    expect(binary.length).toBe(5); // LJMP=3, HALT=1, HALT=1

    // First instruction: LUI r13, upper(4)
    expect((binary[0] >> 12) & 0xf).toBe(Opcode.LUI);
    expect((binary[0] >> 8) & 0xf).toBe(13); // r13

    // Second instruction: ADDI r13, lower(4)
    expect((binary[1] >> 12) & 0xf).toBe(Opcode.ADDI);
    expect((binary[1] >> 8) & 0xf).toBe(13); // r13

    // Third instruction: JALR r0, r13
    expect((binary[2] >> 12) & 0xf).toBe(Opcode.JALR);
    expect((binary[2] >> 8) & 0xf).toBe(0); // rd = r0
    expect((binary[2] >> 4) & 0xf).toBe(13); // rs = r13
  });

  it("should handle LJMP to far address", () => {
    const source = `
      .org 0x0000
      LJMP far_target
      .org 0x1000
far_target: HALT
    `;
    const binary = assemble(source);
    // Target is at 0x1000, LI should load that address
    // LUI r13, 0x10
    expect(binary[0] & 0xff).toBe(0x10);
    // ADDI r13, 0x00
    expect(binary[1] & 0xff).toBe(0x00);
  });

  it("should expand LCALL to LI lr + LI r13 + JALR", () => {
    const source = `
      LCALL far_func
      HALT
      .org 0x0500
far_func: RET
    `;
    const binary = assemble(source);
    // LCALL expands to 5 words
    // Return address is PC+5 = 5 (0x0005)

    // First two instructions: LI lr, 5
    expect((binary[0] >> 8) & 0xf).toBe(15); // lr = r15
    expect((binary[1] >> 8) & 0xf).toBe(15); // lr = r15

    // Next two instructions: LI r13, 0x0500
    expect((binary[2] >> 8) & 0xf).toBe(13); // r13
    expect((binary[3] >> 8) & 0xf).toBe(13); // r13
    expect(binary[2] & 0xff).toBe(0x05); // upper byte

    // Last instruction: JALR r0, r13
    expect((binary[4] >> 12) & 0xf).toBe(Opcode.JALR);
  });
});

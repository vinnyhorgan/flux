import { describe, expect, it } from "vitest";

import { assemble } from "../core/assembler";
import { CPU } from "../core/cpu";
import { programs } from "./index";

describe("example programs", () => {
  describe("assembly", () => {
    for (const program of programs) {
      it(`${program.id} should assemble without errors`, () => {
        expect(() => assemble(program.source)).not.toThrow();
      });
    }
  });

  describe("execution", () => {
    it("hello-world should print 'hello world'", () => {
      const program = programs.find((p) => p.id === "hello-world")!;
      const binary = assemble(program.source);
      const cpu = new CPU();
      cpu.load(binary);

      // run until halt (max 10000 steps to prevent infinite loop)
      for (let i = 0; i < 10000 && !cpu.halted; i++) {
        cpu.step();
      }

      expect(cpu.halted).toBe(true);
      const output = cpu.stdout.map((c) => String.fromCharCode(c)).join("");
      expect(output).toBe("hello world");
    });

    it("counter should print digits 0-9 with newlines", () => {
      const program = programs.find((p) => p.id === "counter")!;
      const binary = assemble(program.source);
      const cpu = new CPU();
      cpu.load(binary);

      for (let i = 0; i < 10000 && !cpu.halted; i++) {
        cpu.step();
      }

      expect(cpu.halted).toBe(true);
      const output = cpu.stdout.map((c) => String.fromCharCode(c)).join("");
      expect(output).toBe("0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n");
    });

    it("echo should start and wait for input", () => {
      const program = programs.find((p) => p.id === "echo")!;
      const binary = assemble(program.source);
      const cpu = new CPU();
      cpu.load(binary);

      // run for a bit - should print prompt and then poll
      for (let i = 0; i < 1000; i++) {
        cpu.step();
      }

      // should not halt (infinite loop)
      expect(cpu.halted).toBe(false);

      // should have printed the prompt '>'
      const output = cpu.stdout.map((c) => String.fromCharCode(c)).join("");
      expect(output).toBe(">");
    });

    it("echo should echo typed characters", () => {
      const program = programs.find((p) => p.id === "echo")!;
      const binary = assemble(program.source);
      const cpu = new CPU();
      cpu.load(binary);

      // run until prompt is printed
      for (let i = 0; i < 1000; i++) {
        cpu.step();
      }

      // send a character
      cpu.stdin.push(65); // 'A'

      // run more to process the input
      for (let i = 0; i < 1000; i++) {
        cpu.step();
      }

      const output = cpu.stdout.map((c) => String.fromCharCode(c)).join("");
      expect(output).toBe(">A");
    });

    it("fibonacci should print first 10 fibonacci numbers", () => {
      const program = programs.find((p) => p.id === "fibonacci")!;
      const binary = assemble(program.source);
      const cpu = new CPU();
      cpu.load(binary);

      for (let i = 0; i < 100000 && !cpu.halted; i++) {
        cpu.step();
      }

      expect(cpu.halted).toBe(true);
      const output = cpu.stdout.map((c) => String.fromCharCode(c)).join("");
      // fibonacci: 0, 1, 1, 2, 3, 5, 8, 13, 21, 34
      expect(output).toBe("0\n1\n1\n2\n3\n5\n8\n13\n21\n34\n");
    });
  });
});

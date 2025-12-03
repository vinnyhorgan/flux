# FLUX-16 PROGRAMMER'S REFERENCE GUIDE

**Version 1.0**  
_Your Gateway to 16-Bit Computing_

---

## TABLE OF CONTENTS

1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
3. [System Architecture](#system-architecture)
4. [Instruction Set Reference](#instruction-set-reference)
5. [Memory Map](#memory-map)
6. [Programming Techniques](#programming-techniques)
7. [Example Programs](#example-programs)
8. [Troubleshooting](#troubleshooting)

---

## INTRODUCTION

Welcome to the FLUX-16 computer system! This manual is your complete guide to programming the FLUX-16, a 16-bit RISC architecture designed for clarity, simplicity, and educational value.

### What is FLUX-16?

FLUX-16 is a minimalist 16-bit computer with:

- **16 general-purpose registers** (r0-r15)
- **64K words** of addressable memory (128KB total)
- **Memory-mapped I/O** for simple device access
- **Interrupt system** for responsive programs
- **Orthogonal instruction set** - every operation works the same way

### Philosophy

Unlike complex modern processors, FLUX-16 prioritizes:

- **Explicitness** over hidden behavior
- **Orthogonality** over special cases
- **Simplicity** over raw performance

---

## GETTING STARTED

### Your First Program

Let's write "Hello, World!" to the terminal:

```asm
; Hello World Program
; Demonstrates basic I/O and string output

.org 0x0000

main:
    LI r1, hello_msg    ; Load address of string

print_loop:
    LW r2, 0(r1)        ; Load character from memory
    BEQ done            ; If zero, we're done
    SW r2, 0xFF10(r0)   ; Write to UART TX
    ADDI r1, 1          ; Move to next character
    JMP print_loop      ; Continue

done:
    HALT                ; Stop execution

hello_msg:
    .string "Hello, World!\n"
```

### The Assemble-Run Cycle

1. **Write** your assembly code in the editor
2. **Assemble** - Press the button to compile to machine code
3. **Run** - Execute your program and see output
4. **Debug** - Use step mode to watch execution

---

## SYSTEM ARCHITECTURE

### Register Set

FLUX-16 has 16 registers, each 16 bits wide:

| Register   | Name    | Purpose                           |
| ---------- | ------- | --------------------------------- |
| **r0**     | ZERO    | Always reads as 0, writes ignored |
| **r1-r13** | General | Your workspace                    |
| **r14**    | SP      | Stack Pointer (by convention)     |
| **r15**    | LINK    | Return address for subroutines    |

> **TIP:** r0 being hardwired to zero is incredibly useful! You can use it to load zero into any register, or to discard results you don't need.

### Status Flags

Four condition flags track the result of operations:

- **Z (Zero)** - Set when result is 0
- **N (Negative)** - Set when bit 15 is 1
- **C (Carry)** - Set on unsigned overflow
- **V (Overflow)** - Set on signed overflow

These flags are automatically set by arithmetic and logic operations. Use them with conditional branches to make decisions.

### Word Size & Endianness

- **Word:** 16 bits (2 bytes)
- **Endianness:** Little-endian
- **Addressing:** Word-addressable (addresses point to words, not bytes)

---

## INSTRUCTION SET REFERENCE

### Arithmetic Operations

#### ADD - Add Registers

```
ADD rd, rs, rt
```

Adds `rs` and `rt`, stores result in `rd`. Sets Z, N, C, V flags.

**Example:**

```asm
ADD r3, r1, r2    ; r3 = r1 + r2
```

#### SUB - Subtract Registers

```
SUB rd, rs, rt
```

Subtracts `rt` from `rs`, stores in `rd`. Sets Z, N, C, V flags.

**Example:**

```asm
SUB r4, r5, r6    ; r4 = r5 - r6
CMP r1, r2        ; Same as SUB r0, r1, r2 (result discarded)
```

#### ADC - Add with Carry

```
ADC rd, rs, rt
```

Adds `rs`, `rt`, and carry flag. Used for multi-word arithmetic.

**Example:**

```asm
; 32-bit addition (r1:r2 + r3:r4 -> r5:r6)
ADD r6, r2, r4    ; Add low words
ADC r5, r1, r3    ; Add high words with carry
```

#### ADDI - Add Immediate

```
ADDI rd, imm8
```

Adds signed 8-bit immediate to `rd`. Sets Z, N, C, V flags.

**Example:**

```asm
ADDI r1, 5        ; r1 = r1 + 5
ADDI r2, -10      ; r2 = r2 - 10
INC r3            ; r3 = r3 + 1 (pseudo-op)
DEC r4            ; r4 = r4 - 1 (pseudo-op)
```

### Logic Operations

#### AND - Bitwise AND

```
AND rd, rs, rt
```

Performs bitwise AND. Sets Z, N flags.

#### OR - Bitwise OR

```
OR rd, rs, rt
```

Performs bitwise OR. Sets Z, N flags.

#### XOR - Bitwise XOR

```
XOR rd, rs, rt
```

Performs bitwise exclusive OR. Sets Z, N flags.

**Example:**

```asm
AND r1, r2, r3    ; r1 = r2 & r3
TST r4, r5        ; Test bits (AND r0, r4, r5)
XOR r6, r6, r6    ; Clear r6 to zero
```

### Shift Operations

#### SLL - Shift Left Logical

```
SLL rd, rs, imm4
```

Shifts `rs` left by `imm4` bits, stores in `rd`. Sets Z, N flags.

#### SRL - Shift Right Logical

```
SRL rd, rs, imm4
```

Shifts `rs` right by `imm4` bits (zero-fill). Sets Z, N flags.

#### SRA - Shift Right Arithmetic

```
SRA rd, rs, imm4
```

Shifts `rs` right by `imm4` bits (sign-extend). Sets Z, N flags.

**Example:**

```asm
SLL r1, r2, 1     ; Multiply r2 by 2
SRL r3, r4, 2     ; Unsigned divide r4 by 4
SRA r5, r6, 3     ; Signed divide r6 by 8
```

### Memory Operations

#### LW - Load Word

```
LW rd, offset(rs)
```

Loads word from memory at `rs + offset` into `rd`.

#### SW - Store Word

```
SW rd, offset(rs)
```

Stores `rd` to memory at `rs + offset`.

**Example:**

```asm
LW r1, 0(r2)      ; r1 = mem[r2]
LW r3, 5(r4)      ; r3 = mem[r4 + 5]
SW r5, 0(r6)      ; mem[r6] = r5
SW r7, -2(r8)     ; mem[r8 - 2] = r7
```

#### LUI - Load Upper Immediate

```
LUI rd, imm8
```

Loads `imm8` into upper byte of `rd`, clears lower byte.

**Example:**

```asm
LUI r1, 0x12      ; r1 = 0x1200
ADDI r1, 0x34     ; r1 = 0x1234
```

### Control Flow

#### BCC - Branch on Condition

```
B{condition} offset
```

Branches to `PC + offset` if condition is true.

**Conditions:**

- **BEQ** - Branch if Equal (Z = 1)
- **BNE** - Branch if Not Equal (Z = 0)
- **BCS** - Branch if Carry Set (C = 1)
- **BCC** - Branch if Carry Clear (C = 0)
- **BMI** - Branch if Minus (N = 1)
- **BPL** - Branch if Plus (N = 0)
- **BVS** - Branch if Overflow (V = 1)
- **BVC** - Branch if No Overflow (V = 0)
- **BHI** - Branch if Higher (unsigned >) (C=1 and Z=0)
- **BLS** - Branch if Lower/Same (unsigned ≤) (C=0 or Z=1)
- **BGE** - Branch if Greater/Equal (signed ≥) (N = V)
- **BLT** - Branch if Less Than (signed <) (N ≠ V)
- **BGT** - Branch if Greater Than (signed >) (Z=0 and N=V)
- **BLE** - Branch if Less/Equal (signed ≤) (Z=1 or N≠V)
- **BAL** - Branch Always
- **JMP** - Jump (same as BAL, pseudo-op)

**Example:**

```asm
CMP r1, r2        ; Compare r1 and r2
BEQ equal         ; Branch if equal
BGT greater       ; Branch if r1 > r2
BLT less          ; Branch if r1 < r2
```

#### JALR - Jump and Link Register

```
JALR rd, rs
```

Saves return address in `rd`, jumps to address in `rs`.

**Example:**

```asm
; Call subroutine
LI r1, my_func
JALR r15, r1      ; r15 = return address, jump to my_func

my_func:
    ; ... function code ...
    RET           ; JALR r0, r15 (return)
```

### System Operations

#### HALT

```
HALT
```

Stops CPU execution. Use at end of programs.

#### RTI - Return from Interrupt

```
RTI
```

Returns from interrupt handler, restores PC and flags.

---

## MEMORY MAP

FLUX-16 has 65,536 words (128KB) of memory, organized as follows:

```
0x0000 ┌─────────────────────┐
       │                     │
       │   User Program      │
       │   & Data            │
       │                     │
       │   (64K - 256 words) │
       │                     │
0xFEFF └─────────────────────┘
0xFF00 ┌─────────────────────┐
       │ Interrupt Vector    │
0xFF01 │ Exception PC (EPC)  │
0xFF02 │ Exception Flags     │
       ├─────────────────────┤
0xFF10 │ UART TX (write)     │
0xFF11 │ UART RX (read)      │
0xFF12 │ UART Status (read)  │
       ├─────────────────────┤
0xFF13 │                     │
  :    │   Reserved for      │
  :    │   Future Devices    │
0xFFFF └─────────────────────┘
```

### Memory-Mapped I/O

#### UART (Terminal)

**0xFF10 - UART_TX (Write Only)**
Write a character code (0-255) to transmit to terminal.

**0xFF11 - UART_RX (Read Only)**
Read next character from keyboard buffer. Reading consumes the character.

**0xFF12 - UART_STAT (Read Only)**
Status register:

- Bit 1: RX Ready (1 = character waiting, 0 = buffer empty)

**Example:**

```asm
; Output character
LI r1, 'A'
SW r1, 0xFF10(r0)

; Input character (polling)
wait_char:
    LW r1, 0xFF12(r0)    ; Read status
    ANDI r1, 0x02        ; Check bit 1
    BEQ wait_char        ; Loop if not ready
    LW r2, 0xFF11(r0)    ; Read character
```

#### Interrupt System

**0xFF00 - IVT (Interrupt Vector Table)**
Store the address of your interrupt handler here.

**0xFF01 - EPC (Exception Program Counter)**
CPU saves PC here when interrupt occurs.

**0xFF02 - EFLAGS (Exception Flags)**
CPU saves condition flags here when interrupt occurs.

**Example:**

```asm
; Setup interrupt handler
LI r1, keyboard_isr
SW r1, 0xFF00(r0)      ; Set IVT

keyboard_isr:
    ; Handle interrupt
    LW r1, 0xFF11(r0)   ; Read character
    ; ... process input ...
    RTI                 ; Return from interrupt
```

---

## PROGRAMMING TECHNIQUES

### Stack Operations

Use r14 as stack pointer (grows downward):

```asm
; Initialize stack
LI r14, 0xFF00        ; Top of user memory

; Push register
PUSH r1               ; Expands to: ADDI r14, -1; SW r1, 0(r14)

; Pop register
POP r2                ; Expands to: LW r2, 0(r14); ADDI r14, 1
```

### Subroutines

```asm
main:
    ; Save registers we'll use
    PUSH r1
    PUSH r2

    ; Call subroutine
    LI r1, my_sub
    JALR r15, r1

    ; Restore registers
    POP r2
    POP r1
    HALT

my_sub:
    ; Function code here
    ; r15 contains return address
    RET               ; Returns to caller
```

### Multi-word Arithmetic

```asm
; 32-bit addition: (r1:r2) = (r3:r4) + (r5:r6)
ADD r2, r4, r6        ; Add low words
ADC r1, r3, r5        ; Add high words with carry
```

### Conditional Execution

```asm
; if (r1 > r2) { r3 = r4 + r5; }
CMP r1, r2
BLE skip
ADD r3, r4, r5
skip:
    ; continue...
```

### Loops

```asm
; for (r1 = 10; r1 > 0; r1--)
LI r1, 10
loop:
    ; ... loop body ...
    DEC r1
    BNE loop
```

---

## EXAMPLE PROGRAMS

### Echo Shell with Interrupt-Driven I/O

```asm
; Interrupt-driven terminal echo
; Demonstrates ISR, keyboard input, screen output

.org 0x0000

main:
    ; Setup interrupt handler
    LI r1, keyboard_isr
    SW r1, 0xFF00(r0)

    ; Initialize stack
    LI r14, 0xFF00

    ; Print prompt
    LI r1, prompt
    JALR r15, r1

idle_loop:
    ; CPU idles here, interrupts do the work
    JMP idle_loop

keyboard_isr:
    ; Read the character that triggered interrupt
    LW r1, 0xFF11(r0)

    ; Echo it back
    SW r1, 0xFF10(r0)

    ; Check for newline
    LI r2, 10
    CMP r1, r2
    BNE isr_done

    ; Print prompt after newline
    PUSH r15
    LI r1, prompt
    JALR r15, r1
    POP r15

isr_done:
    RTI

; Subroutine: Print null-terminated string
; Input: r1 = string address
; Clobbers: r1, r2
print_str:
    PUSH r3
    MOV r3, r1
print_loop:
    LW r2, 0(r3)
    BEQ print_done
    SW r2, 0xFF10(r0)
    ADDI r3, 1
    JMP print_loop
print_done:
    POP r3
    RET

prompt:
    .string "> "
```

### Fibonacci Sequence

```asm
; Calculate Fibonacci numbers
; Prints first N fibonacci numbers

.org 0x0000

main:
    LI r14, 0xFF00        ; Initialize stack
    LI r10, 10            ; Count (N=10)

    ; First two numbers
    CLR r1                ; fib(0) = 0
    LI r2, 1              ; fib(1) = 1

    ; Print first number
    MOV r3, r1
    PUSH r1
    PUSH r2
    LI r1, print_num
    JALR r15, r1
    POP r2
    POP r1

    DEC r10               ; Decrement count

fib_loop:
    ; Calculate next: r3 = r1 + r2
    ADD r3, r1, r2

    ; Print it
    PUSH r1
    PUSH r2
    PUSH r3
    MOV r3, r3            ; Number to print in r3
    LI r1, print_num
    JALR r15, r1
    POP r3
    POP r2
    POP r1

    ; Shift: r1=r2, r2=r3
    MOV r1, r2
    MOV r2, r3

    ; Loop
    DEC r10
    BNE fib_loop

    HALT

; Subroutine: Print number in r3
print_num:
    ; Convert to decimal and print
    ; (simplified - in reality need division)
    PUSH r4
    PUSH r5

    ; ... digit conversion code ...

    ; Print newline
    LI r4, 10
    SW r4, 0xFF10(r0)

    POP r5
    POP r4
    RET
```

### Memory Fill Pattern

```asm
; Fill memory with pattern

.org 0x0000

main:
    LI r1, 0x1000         ; Start address
    LI r2, 0x2000         ; End address
    LI r3, 0xABCD         ; Pattern

fill_loop:
    SW r3, 0(r1)          ; Write pattern
    ADDI r1, 1            ; Next address
    CMP r1, r2            ; Check if done
    BLT fill_loop

    HALT
```

---

## TROUBLESHOOTING

### Common Mistakes

**Forgetting r0 is read-only**

```asm
ADD r0, r1, r2        ; ❌ r0 stays 0
ADD r3, r1, r2        ; ✅ Result in r3
```

**Branch offset too large**
Branches have ±127 word range. For longer jumps:

```asm
; ❌ Too far
BEQ distant_label

; ✅ Use intermediate jump
BNE skip
JMP distant_label
skip:
```

**Forgetting to initialize stack**

```asm
main:
    LI r14, 0xFF00        ; ✅ Must initialize SP
    PUSH r1               ; Now safe
```

**Reading/Writing wrong MMIO address**

```asm
LW r1, 0xFF10(r0)     ; ❌ UART_TX is write-only
LW r1, 0xFF11(r0)     ; ✅ UART_RX is readable
```

**Not handling interrupts properly**

```asm
my_isr:
    ; ... handler code ...
    RET                 ; ❌ Use RTI, not RET!

my_isr:
    ; ... handler code ...
    RTI                 ; ✅ Restores flags and PC
```

### Debugging Tips

1. **Use Step Mode** - Execute one instruction at a time
2. **Watch Registers** - Monitor register panel for changes
3. **Check Flags** - Ensure conditions are what you expect
4. **Memory Viewer** - Follow PC and SP, inspect data
5. **Start Simple** - Test small pieces before combining

### Performance Tips

1. **Use r0** - It's free and always available
2. **Minimize Loads/Stores** - Keep data in registers
3. **Shift vs Multiply** - Shifts are single instruction
4. **Inline Short Subroutines** - Call overhead adds up
5. **Unroll Loops** - For tight inner loops

---

## APPENDIX: INSTRUCTION ENCODING

All instructions are 16 bits, organized by type:

**R-Type:** `[op:4][rd:4][rs:4][rt:4]`  
Used by: ADD, SUB, ADC, AND, OR, XOR, JALR

**I-Type:** `[op:4][rd:4][rs:4][imm4:4]`  
Used by: SLL, SRL, SRA, LW, SW

**A-Type:** `[op:4][rd:4][imm8:8]`  
Used by: ADDI, LUI

**B-Type:** `[op:4][cond:4][imm8:8]`  
Used by: BCC (all branch instructions)

**S-Type:** `[op:4][unused:4][imm8:8]`  
Used by: SYS (HALT, RTI)

---

## QUICK REFERENCE CARD

```
┌─────────────────────────────────────────┐
│  FLUX-16 QUICK REFERENCE                │
├─────────────────────────────────────────┤
│ ARITHMETIC                              │
│  ADD   rd, rs, rt    rd = rs + rt       │
│  SUB   rd, rs, rt    rd = rs - rt       │
│  ADC   rd, rs, rt    rd = rs + rt + C   │
│  ADDI  rd, imm8      rd = rd + imm8     │
├─────────────────────────────────────────┤
│ LOGIC                                   │
│  AND   rd, rs, rt    rd = rs & rt       │
│  OR    rd, rs, rt    rd = rs | rt       │
│  XOR   rd, rs, rt    rd = rs ^ rt       │
├─────────────────────────────────────────┤
│ SHIFT                                   │
│  SLL   rd, rs, imm   rd = rs << imm     │
│  SRL   rd, rs, imm   rd = rs >>> imm    │
│  SRA   rd, rs, imm   rd = rs >> imm     │
├─────────────────────────────────────────┤
│ MEMORY                                  │
│  LW    rd, off(rs)   rd = mem[rs+off]   │
│  SW    rd, off(rs)   mem[rs+off] = rd   │
│  LUI   rd, imm8      rd = imm8 << 8     │
├─────────────────────────────────────────┤
│ BRANCH (after CMP)                      │
│  BEQ / BNE          = / ≠               │
│  BGT / BLE          > / ≤ (signed)      │
│  BLT / BGE          < / ≥ (signed)      │
│  BHI / BLS          > / ≤ (unsigned)    │
│  BCS / BCC          carry set/clear     │
├─────────────────────────────────────────┤
│ CONTROL                                 │
│  JALR  rd, rs       rd=PC+1; PC=rs      │
│  HALT               Stop execution      │
│  RTI                Return from ISR     │
├─────────────────────────────────────────┤
│ PSEUDO-OPS                              │
│  MOV   rd, rs       rd = rs             │
│  CMP   rs, rt       Compare (set flags) │
│  JMP   label        Unconditional jump  │
│  RET                Return from call    │
│  NOP                No operation        │
│  CLR   rd           rd = 0              │
│  INC/DEC rd         rd += 1 / rd -= 1   │
│  PUSH/POP rd        Stack operations    │
│  LI    rd, imm16    Load 16-bit imm     │
├─────────────────────────────────────────┤
│ REGISTERS                               │
│  r0    Always zero (ZERO)               │
│  r1-13 General purpose                  │
│  r14   Stack Pointer (SP)               │
│  r15   Link Register (LR)               │
├─────────────────────────────────────────┤
│ FLAGS                                   │
│  Z     Zero (result = 0)                │
│  N     Negative (bit 15 = 1)            │
│  C     Carry (unsigned overflow)        │
│  V     Overflow (signed overflow)       │
├─────────────────────────────────────────┤
│ MEMORY MAP                              │
│  0x0000-0xFEFF    User memory           │
│  0xFF00           Interrupt Vector      │
│  0xFF01           Exception PC          │
│  0xFF02           Exception Flags       │
│  0xFF10           UART TX (write)       │
│  0xFF11           UART RX (read)        │
│  0xFF12           UART Status (read)    │
└─────────────────────────────────────────┘
```

---

**FLUX-16 Programmer's Reference Guide v1.0**  
_© 2025 - Made with ♥ for learning_

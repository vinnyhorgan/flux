# flux-16 programmer's manual

**congratulations!** you are now the proud owner of the flux-16 personal computer. this manual will guide you through the exciting world of 16-bit computing.

---

## welcome to flux-16

the flux-16 is a 16-bit risc computer designed for education, experimentation, and the pure joy of programming. like the legendary machines of the 80s, the flux-16 puts you in complete control. every byte of memory, every register, every instruction—it's all yours.

**what makes flux-16 special:**

- **transparent architecture** — no hidden state, no black boxes
- **immediate feedback** — see your code execute in real-time
- **authentic experience** — green phosphor crt, warm-up glow, scanlines
- **complete control** — from boot to interrupt handlers, you own it

---

## part i: the machine

### chapter 1: architecture overview

the flux-16 is built around a clean, orthogonal design:

```
┌─────────────────────────────────────────────────────────┐
│                        cpu                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │ registers│  │   alu    │  │  control │              │
│  │  r0-r15  │  │ +−×÷&|^  │  │   unit   │              │
│  └──────────┘  └──────────┘  └──────────┘              │
│       │              │              │                   │
│       └──────────────┴──────────────┘                   │
│                      │                                  │
└──────────────────────┼──────────────────────────────────┘
                       │ 16-bit data bus
┌──────────────────────┼──────────────────────────────────┐
│                   memory                                │
│              64k words (128kb)                          │
│  ┌────────────────────────────────────────────────┐    │
│  │ 0x0000                              0xfeff     │    │
│  │              user memory                       │    │
│  └────────────────────────────────────────────────┘    │
│  ┌────────────────────────────────────────────────┐    │
│  │ 0xff00-0xff02: system registers                │    │
│  │ 0xff10-0xff12: uart terminal                   │    │
│  └────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
```

**key specifications:**

| property      | value              |
| ------------- | ------------------ |
| word size     | 16 bits            |
| address space | 64k words (128kb)  |
| endianness    | little-endian      |
| registers     | 16 general-purpose |
| addressing    | word-addressable   |
| i/o           | memory-mapped      |

### chapter 2: registers

the cpu has 16 general-purpose registers, each 16 bits wide:

```
┌─────────────────────────────────────────────────────────┐
│  r0   │ zero register — always reads as 0, writes ignored │
├─────────────────────────────────────────────────────────┤
│  r1   │ general purpose                                 │
│  r2   │ general purpose                                 │
│  r3   │ general purpose                                 │
│  ...  │ ...                                             │
│  r13  │ general purpose                                 │
├─────────────────────────────────────────────────────────┤
│  r14  │ stack pointer (sp) — grows downward             │
│  r15  │ link register (lr) — stores return addresses    │
└─────────────────────────────────────────────────────────┘
```

**why r0 is special:**

r0 is hardwired to zero. this isn't a limitation—it's a feature:

```asm
mov r1, r0          ; clear r1 (r1 = 0)
cmp r5, r0          ; test if r5 is zero
sub r0, r1, r2      ; compute r1-r2, discard result, keep flags
```

**register aliases:**

- `sp` — alias for r14 (stack pointer)
- `lr` — alias for r15 (link register)

### chapter 3: status flags

four status flags track the result of arithmetic operations:

```
┌───┬───┬───┬───┐
│ z │ n │ c │ v │
└───┴───┴───┴───┘
  │   │   │   │
  │   │   │   └── overflow: signed overflow occurred
  │   │   └────── carry: unsigned overflow occurred
  │   └────────── negative: result has bit 15 set
  └────────────── zero: result is exactly zero
```

flags are updated by: `add`, `sub`, `adc`, `and`, `or`, `xor`

**using flags for comparisons:**

```asm
cmp r1, r2          ; computes r1 - r2, sets flags

; after cmp, branches test:
beq label           ; r1 == r2 (z=1)
bne label           ; r1 != r2 (z=0)
blt label           ; r1 < r2  (signed)
bge label           ; r1 >= r2 (signed)
bhi label           ; r1 > r2  (unsigned)
bls label           ; r1 <= r2 (unsigned)
```

### chapter 4: memory map

the 64k word address space is organized as:

```
0x0000 ┌─────────────────────────────────┐
       │                                 │
       │         user memory             │
       │        (65,280 words)           │
       │                                 │
       │   your code and data go here   │
       │                                 │
0xfeff └─────────────────────────────────┘
0xff00 ┌─────────────────────────────────┐
       │  ivt    interrupt vector table  │
0xff01 │  epc    saved program counter   │
0xff02 │  eflags saved flags             │
0xff03 └─────────────────────────────────┘
       │        (reserved)               │
0xff10 ┌─────────────────────────────────┐
       │  uart_tx   terminal output      │
0xff11 │  uart_rx   terminal input       │
0xff12 │  uart_stat terminal status      │
0xff13 └─────────────────────────────────┘
       │        (reserved)               │
0xffff └─────────────────────────────────┘
```

**system constants** (predefined in assembler):

| name      | address | purpose                          |
| --------- | ------- | -------------------------------- |
| IVT       | 0xff00  | interrupt vector table           |
| EPC       | 0xff01  | exception program counter        |
| EFLAGS    | 0xff02  | exception flags                  |
| UART_TX   | 0xff10  | write here to output character   |
| UART_RX   | 0xff11  | read here to get input character |
| UART_STAT | 0xff12  | bit 1: input available           |

### vt-16 terminal control

the vt-16 terminal is controlled via **escape sequences** sent to UART_TX, following the vt-100 standard. the terminal has a fixed **40×12** character display.

**escape sequences:**

| sequence       | name            | effect                           |
| -------------- | --------------- | -------------------------------- |
| `ESC[H`        | cursor home     | move cursor to position (1,1)    |
| `ESC[row;colH` | cursor position | move cursor to (row, col)        |
| `ESC[2J`       | clear screen    | clear entire screen, cursor home |
| `ESC[K`        | clear to eol    | clear from cursor to end of line |
| `ESC[2K`       | clear line      | clear entire current line        |
| `ESC[nA`       | cursor up       | move cursor up n rows            |
| `ESC[nB`       | cursor down     | move cursor down n rows          |
| `ESC[nC`       | cursor forward  | move cursor right n columns      |
| `ESC[nD`       | cursor back     | move cursor left n columns       |

**note:** ESC is ascii 27 (0x1b). row and col are 1-indexed.

**example: clear screen and position cursor:**

```asm
; clear screen: send ESC [ 2 J
clear_screen:
  li r1, 27           ; ESC
  li r2, UART_TX
  sw r1, 0(r2)
  li r1, '['
  sw r1, 0(r2)
  li r1, '2'
  sw r1, 0(r2)
  li r1, 'J'
  sw r1, 0(r2)
  ret

; move cursor to row 5, col 10: send ESC [ 5 ; 1 0 H
goto_5_10:
  li r1, 27           ; ESC
  li r2, UART_TX
  sw r1, 0(r2)
  li r1, '['
  sw r1, 0(r2)
  li r1, '5'
  sw r1, 0(r2)
  li r1, ';'
  sw r1, 0(r2)
  li r1, '1'
  sw r1, 0(r2)
  li r1, '0'
  sw r1, 0(r2)
  li r1, 'H'
  sw r1, 0(r2)
  ret
```

**control characters:**

| char | code | effect                    |
| ---- | ---- | ------------------------- |
| LF   | 10   | newline (move down + cr)  |
| CR   | 13   | carriage return (col = 0) |
| BS   | 8    | backspace (move left)     |

---

## part ii: the instruction set

### chapter 5: instruction formats

every instruction is exactly 16 bits. there are five formats:

**r-type (register):** `opcode[4] | rd[4] | rs[4] | rt[4]`

```
┌────────┬────────┬────────┬────────┐
│ opcode │   rd   │   rs   │   rt   │
│  4 bit │  4 bit │  4 bit │  4 bit │
└────────┴────────┴────────┴────────┘
```

**i-type (immediate 4-bit):** `opcode[4] | rd[4] | rs[4] | imm4[4]`

```
┌────────┬────────┬────────┬────────┐
│ opcode │   rd   │   rs   │  imm4  │
│  4 bit │  4 bit │  4 bit │  4 bit │
└────────┴────────┴────────┴────────┘
```

**a-type (immediate 8-bit):** `opcode[4] | rd[4] | imm8[8]`

```
┌────────┬────────┬─────────────────┐
│ opcode │   rd   │      imm8       │
│  4 bit │  4 bit │     8 bit       │
└────────┴────────┴─────────────────┘
```

**b-type (branch):** `opcode[4] | cond[4] | offset[8]`

```
┌────────┬────────┬─────────────────┐
│ opcode │  cond  │     offset      │
│  4 bit │  4 bit │  8 bit signed   │
└────────┴────────┴─────────────────┘
```

**s-type (system):** `opcode[4] | unused[4] | imm8[8]`

```
┌────────┬────────┬─────────────────┐
│ opcode │ unused │      imm8       │
│  4 bit │  4 bit │     8 bit       │
└────────┴────────┴─────────────────┘
```

### chapter 6: arithmetic instructions

**r-type arithmetic:**

| instruction      | operation        | flags |
| ---------------- | ---------------- | ----- |
| `add rd, rs, rt` | rd = rs + rt     | znvc  |
| `sub rd, rs, rt` | rd = rs - rt     | znvc  |
| `adc rd, rs, rt` | rd = rs + rt + c | znvc  |

**examples:**

```asm
add r3, r1, r2      ; r3 = r1 + r2
sub r4, r4, r1      ; r4 = r4 - r1
adc r5, r5, r0      ; r5 = r5 + carry (add carry to r5)
```

**a-type immediate:**

| instruction     | operation                | flags |
| --------------- | ------------------------ | ----- |
| `addi rd, imm8` | rd = rd + sign_ext(imm8) | znvc  |
| `lui rd, imm8`  | rd = imm8 << 8           | —     |

**examples:**

```asm
addi r1, 5          ; r1 = r1 + 5
addi r2, -1         ; r2 = r2 - 1 (same as dec)
lui r3, 0x12        ; r3 = 0x1200
```

### chapter 7: logical instructions

| instruction      | operation     | flags |
| ---------------- | ------------- | ----- |
| `and rd, rs, rt` | rd = rs & rt  | zn    |
| `or rd, rs, rt`  | rd = rs \| rt | zn    |
| `xor rd, rs, rt` | rd = rs ^ rt  | zn    |

**examples:**

```asm
and r1, r2, r3      ; r1 = r2 & r3 (bitwise and)
or r4, r4, r5       ; r4 = r4 | r5 (set bits)
xor r6, r6, r6      ; r6 = 0 (xor with self clears)
```

### chapter 8: shift instructions

| instruction        | operation                    | flags |
| ------------------ | ---------------------------- | ----- |
| `sll rd, rs, imm4` | rd = rs << imm4 (logical)    | —     |
| `srl rd, rs, imm4` | rd = rs >> imm4 (logical)    | —     |
| `sra rd, rs, imm4` | rd = rs >> imm4 (arithmetic) | —     |

**logical vs arithmetic shift:**

```
logical right (srl):   fills with 0
  1111_0000 >> 2  =  0011_1100

arithmetic right (sra): fills with sign bit
  1111_0000 >> 2  =  1111_1100  (preserves negative)
```

**examples:**

```asm
sll r1, r2, 4       ; r1 = r2 * 16 (shift left 4)
srl r3, r3, 1       ; r3 = r3 / 2 (unsigned)
sra r4, r4, 1       ; r4 = r4 / 2 (signed, preserves sign)
```

### chapter 9: memory instructions

| instruction       | operation              |
| ----------------- | ---------------------- |
| `lw rd, imm4(rs)` | rd = memory[rs + imm4] |
| `sw rd, imm4(rs)` | memory[rs + imm4] = rd |

**the offset is 4 bits (0-15):**

```asm
lw r1, 0(r2)        ; load from address in r2
lw r3, 5(r4)        ; load from r4 + 5
sw r5, 0(sp)        ; store r5 at stack pointer
sw r6, 1(r7)        ; store r6 at r7 + 1
```

**accessing structures:**

```asm
; struct point { x, y, z }
; r1 = pointer to point
lw r2, 0(r1)        ; r2 = point.x
lw r3, 1(r1)        ; r3 = point.y
lw r4, 2(r1)        ; r4 = point.z
```

### chapter 10: control flow

**unconditional:**

| instruction   | operation            |
| ------------- | -------------------- |
| `jalr rd, rs` | rd = pc + 1; pc = rs |

**conditional branches:**

| mnemonic | condition              | flags tested |
| -------- | ---------------------- | ------------ |
| `beq`    | equal                  | z = 1        |
| `bne`    | not equal              | z = 0        |
| `blt`    | less than (signed)     | n ≠ v        |
| `bge`    | greater/equal (signed) | n = v        |
| `bgt`    | greater than (signed)  | z=0 & n=v    |
| `ble`    | less/equal (signed)    | z=1 \| n≠v   |
| `bcs`    | carry set              | c = 1        |
| `bcc`    | carry clear            | c = 0        |
| `bhi`    | higher (unsigned)      | c=1 & z=0    |
| `bls`    | lower/same (unsigned)  | c=0 \| z=1   |
| `bmi`    | minus                  | n = 1        |
| `bpl`    | plus                   | n = 0        |
| `bvs`    | overflow set           | v = 1        |
| `bvc`    | overflow clear         | v = 0        |
| `bal`    | always                 | (always)     |

**branch range:** ±127 words from current pc

**examples:**

```asm
cmp r1, r2
beq equal           ; jump if r1 == r2
blt less            ; jump if r1 < r2 (signed)
bhi higher          ; jump if r1 > r2 (unsigned)

; simple loop
    li r1, 10
loop:
    dec r1
    bne loop        ; repeat while r1 != 0
```

### chapter 11: system instructions

| instruction | operation             |
| ----------- | --------------------- |
| `sys 0`     | halt execution        |
| `sys 1`     | return from interrupt |

---

## part iii: the assembler

### chapter 12: source file format

```asm
; comments start with semicolon

.equ CONSTANT 100       ; define a constant

.org 0x0000             ; set origin address

label:                  ; labels end with colon
    instruction         ; instructions are indented (convention)
    instruction

data:
    .word 1, 2, 3       ; data words
    .string "hello"     ; string data
```

### chapter 13: numeric literals

the assembler supports multiple number formats:

```asm
; decimal
.word 42
.word -10

; hexadecimal (two styles)
.word 0xFF
.word $FF

; binary
.word 0b10101010

; character literals
.word 'A'               ; = 65
.word '\n'              ; = 10 (newline)
.word '\r'              ; = 13 (carriage return)
.word '\t'              ; = 9 (tab)
.word '\0'              ; = 0 (null)
.word '\\'              ; = 92 (backslash)
.word '\''              ; = 39 (single quote)
```

### chapter 14: expressions

the assembler evaluates simple arithmetic expressions:

```asm
.equ BASE 0x1000
.equ SIZE 100

li r1, BASE+SIZE        ; = 0x1064
li r2, SIZE*2           ; = 200
li r3, BASE-16          ; = 0x0FF0
li r4, SIZE/10          ; = 10
```

**supported operators:** `+`, `-`, `*`, `/`

expressions can reference labels and constants:

```asm
.equ HEADER_SIZE 4
.equ DATA_SIZE 100

li r1, data+HEADER_SIZE ; point past header

data:
    .space HEADER_SIZE
    .space DATA_SIZE
```

### chapter 15: directives

**`.org address`** — set the program counter

```asm
.org 0x0000             ; code starts at 0
    ; ... code ...

.org 0x1000             ; data at 0x1000
data:
    .word 1, 2, 3
```

**`.equ name value`** — define a constant (alias: `.define`)

```asm
.equ SCREEN_WIDTH 80
.equ NEWLINE '\n'
.define BUFFER_SIZE 256  ; same as .equ
```

**`.word val1, val2, ...`** — emit word values

```asm
numbers:
    .word 1, 2, 3, 4, 5
    .word 0xDEAD, 0xBEEF
    .word 'H', 'i', '!', 0
```

**`.ascii "string"`** — emit string (no null terminator)

```asm
greeting:
    .ascii "hello"      ; 5 words: 'h', 'e', 'l', 'l', 'o'
```

**`.asciiz "string"`** / **`.string "string"`** — emit null-terminated string

```asm
message:
    .string "hello"     ; 6 words: 'h', 'e', 'l', 'l', 'o', 0
```

**escape sequences in strings:**

```asm
.string "line1\nline2"  ; embedded newline
.string "tab\there"     ; embedded tab
.string "quote: \""     ; escaped quote
```

**`.space n`** / **`.skip n`** — reserve n words (initialized to 0)

```asm
buffer:
    .space 100          ; reserve 100 words
```

**`.align n`** — align to n-word boundary

```asm
    .word 1
    .align 4            ; pad to next 4-word boundary
aligned_data:
    .word 2             ; guaranteed at address divisible by 4
```

### chapter 16: pseudo-instructions

pseudo-instructions are convenient shortcuts that expand to real instructions:

**data movement:**

| pseudo       | expansion                 | description           |
| ------------ | ------------------------- | --------------------- |
| `nop`        | `add r0, r0, r0`          | no operation          |
| `mov rd, rs` | `add rd, rs, r0`          | copy register         |
| `clr rd`     | `add rd, r0, r0`          | clear register        |
| `li rd, imm` | `lui rd, hi; addi rd, lo` | load 16-bit immediate |

**arithmetic shortcuts:**

| pseudo       | expansion                     | description               |
| ------------ | ----------------------------- | ------------------------- |
| `inc rd`     | `addi rd, 1`                  | increment by 1            |
| `dec rd`     | `addi rd, -1`                 | decrement by 1            |
| `neg rd, rs` | `sub rd, r0, rs`              | negate (two's complement) |
| `not rd, rs` | `sub rd, r0, rs; addi rd, -1` | bitwise not               |

**comparison:**

| pseudo       | expansion        | description           |
| ------------ | ---------------- | --------------------- |
| `cmp ra, rb` | `sub r0, ra, rb` | compare (set flags)   |
| `tst ra, rb` | `and r0, ra, rb` | test bits (set flags) |

**control flow:**

| pseudo       | expansion               | description            |
| ------------ | ----------------------- | ---------------------- |
| `jmp label`  | `bal label`             | unconditional jump     |
| `call label` | `li lr, ret; jmp label` | call subroutine        |
| `ret`        | `jalr r0, lr`           | return from subroutine |
| `halt`       | `sys 0`                 | stop execution         |
| `rti`        | `sys 1`                 | return from interrupt  |

**stack operations:**

| pseudo    | expansion                   | description     |
| --------- | --------------------------- | --------------- |
| `push rs` | `addi sp, -1; sw rs, 0(sp)` | push onto stack |
| `pop rd`  | `lw rd, 0(sp); addi sp, 1`  | pop from stack  |

### chapter 17: the call/ret pattern

the `call` pseudo-instruction makes subroutine calls easy:

```asm
main:
    li r1, 42
    call print_number   ; saves return address in lr
    call print_newline
    halt

print_number:
    ; ... implementation ...
    ret                 ; returns to caller

print_newline:
    li r1, '\n'
    li r2, UART_TX
    sw r1, 0(r2)
    ret
```

**nested calls require saving lr:**

```asm
outer:
    push lr             ; save return address
    call inner          ; would overwrite lr
    pop lr
    ret

inner:
    ; ... no nested calls, lr is safe ...
    ret
```

---

## part iv: programming

### chapter 18: your first program

```asm
; hello world for flux-16

.org 0x0000

main:
    li r1, message      ; pointer to string

print_loop:
    lw r2, 0(r1)        ; load character
    cmp r2, r0          ; is it null?
    beq done            ; yes, we're done

    li r3, UART_TX      ; terminal output register
    sw r2, 0(r3)        ; send character

    inc r1              ; next character
    jmp print_loop

done:
    halt

message:
    .string "hello world"
```

**to run:**

1. type the code in the editor
2. press **assemble** (or ctrl+enter)
3. press **run**
4. watch "hello world" appear on the terminal!

### chapter 19: working with the stack

the stack grows downward from high memory:

```
high addresses
    ┌─────────┐
    │ (empty) │  ← sp points here initially
    ├─────────┤
    │ pushed  │  ← after push, sp moves down
    ├─────────┤
    │ pushed  │
    └─────────┘
low addresses
```

**initialize the stack:**

```asm
main:
    li sp, 0xFE00       ; stack at top of user memory
```

**using push/pop:**

```asm
; save registers before modifying
    push r1
    push r2
    push r3

    ; ... do work that uses r1, r2, r3 ...

; restore in reverse order!
    pop r3
    pop r2
    pop r1
```

### chapter 20: loops

**counting loop:**

```asm
    li r1, 10           ; counter
loop:
    ; do something 10 times
    dec r1
    bne loop            ; repeat while r1 != 0
```

**loop with index:**

```asm
    li r1, 0            ; index
    li r2, 10           ; limit
loop:
    cmp r1, r2
    beq done            ; exit when index == limit

    ; do something with index r1

    inc r1
    jmp loop
done:
```

**while loop:**

```asm
; while (condition) { body }
while:
    ; test condition
    cmp r1, r2
    bge end_while       ; exit if r1 >= r2

    ; body
    inc r1

    jmp while
end_while:
```

### chapter 21: conditionals

**if-then:**

```asm
    cmp r1, r2
    bne skip            ; skip if r1 != r2

    ; code for r1 == r2

skip:
```

**if-then-else:**

```asm
    cmp r1, r2
    bge else            ; jump to else if r1 >= r2

    ; code for r1 < r2
    jmp endif

else:
    ; code for r1 >= r2

endif:
```

### chapter 22: subroutines

**simple subroutine:**

```asm
; multiply r1 by 2, return in r1
double:
    add r1, r1, r1
    ret

main:
    li r1, 21
    call double         ; r1 = 42
    halt
```

**subroutine with local variables:**

```asm
; compute factorial of r1, return in r1
factorial:
    push lr             ; save return address
    push r2             ; save r2

    cmp r1, r0          ; base case: 0! = 1
    bne recurse
    li r1, 1
    jmp fact_done

recurse:
    mov r2, r1          ; save n
    dec r1              ; n - 1
    call factorial      ; factorial(n-1) in r1

    ; multiply r1 by r2 (simple loop)
    mov r3, r1          ; save factorial(n-1)
    li r1, 0
mult_loop:
    cmp r2, r0
    beq fact_done
    add r1, r1, r3
    dec r2
    jmp mult_loop

fact_done:
    pop r2
    pop lr
    ret
```

### chapter 23: terminal i/o

**output a character:**

```asm
print_char:
    ; r1 = character to print
    li r2, UART_TX
    sw r1, 0(r2)
    ret
```

**output a string:**

```asm
print_string:
    ; r1 = pointer to null-terminated string
    push lr
    push r3
    li r3, UART_TX

print_loop:
    lw r2, 0(r1)
    cmp r2, r0
    beq print_done
    sw r2, 0(r3)
    inc r1
    jmp print_loop

print_done:
    pop r3
    pop lr
    ret
```

**input a character (polling):**

```asm
read_char:
    ; returns character in r1
    li r2, UART_STAT

wait_input:
    lw r3, 0(r2)
    li r4, 0b10         ; rx ready bit
    and r3, r3, r4
    beq wait_input      ; wait until data available

    li r2, UART_RX
    lw r1, 0(r2)
    ret
```

### chapter 24: printing numbers

**print a single digit (0-9):**

```asm
print_digit:
    ; r1 = digit (0-9)
    li r2, '0'
    add r1, r1, r2      ; convert to ascii
    li r2, UART_TX
    sw r1, 0(r2)
    ret
```

**print a hex digit (0-15):**

```asm
print_hex_digit:
    ; r1 = value (0-15)
    li r2, 10
    cmp r1, r2
    blt is_decimal

    ; 10-15 -> 'a'-'f'
    li r2, 'a'-10
    add r1, r1, r2
    jmp do_print

is_decimal:
    ; 0-9 -> '0'-'9'
    li r2, '0'
    add r1, r1, r2

do_print:
    li r2, UART_TX
    sw r1, 0(r2)
    ret
```

---

## part v: advanced topics

### chapter 25: interrupts

when an interrupt occurs:

1. cpu saves pc to EPC (0xff01)
2. cpu saves flags to EFLAGS (0xff02)
3. cpu jumps to address stored at IVT (0xff00)

**interrupt handler structure:**

```asm
.org 0xff00
    .word handler       ; interrupt vector

.org 0x0000
main:
    ; ... your code ...

handler:
    push r1             ; save registers
    push r2

    ; handle interrupt
    li r1, UART_RX
    lw r2, 0(r1)        ; read character
    ; ... process it ...

    pop r2              ; restore registers
    pop r1
    rti                 ; return from interrupt
```

### chapter 26: self-modifying code

since code and data share memory, you can modify code at runtime:

```asm
    ; modify the immediate in an instruction
    li r1, 0x1234
    li r2, patch_target
    sw r1, 0(r2)        ; overwrite instruction

patch_target:
    li r3, 0            ; this will become li r3, 0x1234
```

**warning:** self-modifying code is powerful but dangerous. use sparingly!

### chapter 27: optimization tips

**use registers, avoid memory:**

```asm
; slow (memory access)
    lw r1, 0(r2)
    addi r1, 1
    sw r1, 0(r2)

; fast (register only)
    inc r3              ; keep value in register
```

**unroll small loops:**

```asm
; slow (loop overhead)
    li r1, 4
loop:
    add r2, r2, r3
    dec r1
    bne loop

; fast (unrolled)
    add r2, r2, r3
    add r2, r2, r3
    add r2, r2, r3
    add r2, r2, r3
```

**use shifts for multiply/divide by powers of 2:**

```asm
sll r1, r2, 2           ; r1 = r2 * 4
srl r3, r4, 3           ; r3 = r4 / 8 (unsigned)
```

---

## part vi: reference

### chapter 28: instruction encoding

| opcode | mnemonic | format | encoding              |
| ------ | -------- | ------ | --------------------- |
| 0x0    | add      | r      | `0000 dddd ssss tttt` |
| 0x1    | sub      | r      | `0001 dddd ssss tttt` |
| 0x2    | adc      | r      | `0010 dddd ssss tttt` |
| 0x3    | and      | r      | `0011 dddd ssss tttt` |
| 0x4    | or       | r      | `0100 dddd ssss tttt` |
| 0x5    | xor      | r      | `0101 dddd ssss tttt` |
| 0x6    | sra      | i      | `0110 dddd ssss iiii` |
| 0x7    | sll      | i      | `0111 dddd ssss iiii` |
| 0x8    | srl      | i      | `1000 dddd ssss iiii` |
| 0x9    | lw       | i      | `1001 dddd ssss iiii` |
| 0xa    | sw       | i      | `1010 dddd ssss iiii` |
| 0xb    | addi     | a      | `1011 dddd iiiiiiii`  |
| 0xc    | lui      | a      | `1100 dddd iiiiiiii`  |
| 0xd    | bcc      | b      | `1101 cccc iiiiiiii`  |
| 0xe    | jalr     | r      | `1110 dddd ssss 0000` |
| 0xf    | sys      | s      | `1111 0000 iiiiiiii`  |

### chapter 29: condition codes

| code | mnemonic | meaning           | test         |
| ---- | -------- | ----------------- | ------------ |
| 0x0  | eq       | equal             | z = 1        |
| 0x1  | ne       | not equal         | z = 0        |
| 0x2  | cs       | carry set         | c = 1        |
| 0x3  | cc       | carry clear       | c = 0        |
| 0x4  | mi       | minus             | n = 1        |
| 0x5  | pl       | plus              | n = 0        |
| 0x6  | vs       | overflow          | v = 1        |
| 0x7  | vc       | no overflow       | v = 0        |
| 0x8  | hi       | higher (unsigned) | c & !z       |
| 0x9  | ls       | lower/same        | !c \| z      |
| 0xa  | ge       | greater/equal     | n = v        |
| 0xb  | lt       | less than         | n ≠ v        |
| 0xc  | gt       | greater than      | !z & (n = v) |
| 0xd  | le       | less/equal        | z \| (n ≠ v) |
| 0xe  | al       | always            | 1            |
| 0xf  | —        | (reserved)        | —            |

### chapter 30: ascii reference

```
   0 nul   16 dle   32 sp    48 0     64 @     80 P     96  `    112 p
   1 soh   17 dc1   33 !     49 1     65 A     81 Q     97  a    113 q
   2 stx   18 dc2   34 "     50 2     66 B     82 R     98  b    114 r
   3 etx   19 dc3   35 #     51 3     67 C     83 S     99  c    115 s
   4 eot   20 dc4   36 $     52 4     68 D     84 T    100  d    116 t
   5 enq   21 nak   37 %     53 5     69 E     85 U    101  e    117 u
   6 ack   22 syn   38 &     54 6     70 F     86 V    102  f    118 v
   7 bel   23 etb   39 '     55 7     71 G     87 W    103  g    119 w
   8 bs    24 can   40 (     56 8     72 H     88 X    104  h    120 x
   9 ht    25 em    41 )     57 9     73 I     89 Y    105  i    121 y
  10 lf    26 sub   42 *     58 :     74 J     90 Z    106  j    122 z
  11 vt    27 esc   43 +     59 ;     75 K     91 [    107  k    123 {
  12 ff    28 fs    44 ,     60 <     76 L     92 \    108  l    124 |
  13 cr    29 gs    45 -     61 =     77 M     93 ]    109  m    125 }
  14 so    30 rs    46 .     62 >     78 N     94 ^    110  n    126 ~
  15 si    31 us    47 /     63 ?     79 O     95 _    111  o    127 del

useful codes:
  10 (0x0a) = newline      '\n'
  13 (0x0d) = carriage return '\r'
   9 (0x09) = tab          '\t'
   0 (0x00) = null         '\0'
  32 (0x20) = space        ' '
```

---

## appendix: quick reference card

```
═══════════════════════════════════════════════════════════════
                    flux-16 quick reference
═══════════════════════════════════════════════════════════════

registers
─────────
r0        zero (always 0)       r14/sp    stack pointer
r1-r13    general purpose       r15/lr    link register

flags: z (zero), n (negative), c (carry), v (overflow)

arithmetic                      logic
──────────                      ─────
add  rd, rs, rt                 and  rd, rs, rt
sub  rd, rs, rt                 or   rd, rs, rt
adc  rd, rs, rt                 xor  rd, rs, rt
addi rd, imm8                   sll  rd, rs, imm4
lui  rd, imm8                   srl  rd, rs, imm4
                                sra  rd, rs, imm4

memory                          control
──────                          ───────
lw   rd, imm4(rs)               jalr rd, rs
sw   rd, imm4(rs)               sys  imm8

branches (after cmp ra, rb)
───────────────────────────
beq  =     bne  ≠      blt  <     bge  ≥     bgt  >     ble  ≤
bhi  > (u) bls  ≤ (u)  bcs  c=1   bcc  c=0   bal  always

pseudo-instructions
───────────────────
nop             mov rd, rs      li rd, imm16    clr rd
inc rd          dec rd          neg rd, rs      not rd, rs
cmp ra, rb      tst ra, rb      jmp label       call label
ret             halt            rti
push rs         pop rd

directives
──────────
.org addr       .equ name val   .define name val
.word v1,v2     .ascii "str"    .asciiz "str"   .string "str"
.space n        .skip n         .align n

literals
────────
42              decimal         -10             negative
0xFF  $FF       hexadecimal     0b1010          binary
'A'             character       '\n' '\t' '\0'  escapes

i/o addresses
─────────────
UART_TX   0xff10  write to output char
UART_RX   0xff11  read to get input char
UART_STAT 0xff12  bit 1: input available

vt-16 terminal (40×12 characters)
─────────────────────────────────
control via escape sequences to UART_TX:

ESC[H       cursor home (1,1)
ESC[r;cH    cursor to row r, col c
ESC[2J      clear screen
ESC[K       clear to end of line
ESC[2K      clear entire line
ESC[nA/B/C/D cursor up/down/right/left

control chars: LF(10)=newline CR(13)=return BS(8)=backspace
═══════════════════════════════════════════════════════════════
```

---

_flux-16 programmer's manual_
_revision 2.0 — december 2025_
_crafted with love for hackers everywhere_

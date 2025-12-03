# flux-16 programmer's manual

**congratulations!** you are now the proud owner of the flux-16 personal computer. this manual will guide you through the exciting world of 16-bit computing.

---

## welcome to flux-16

the flux-16 is a 16-bit risc computer designed for education, experimentation, and the pure joy of programming. like the legendary commodore 64, the flux-16 puts you in complete control of the machine. every byte of memory, every register, every instruction—it's all yours.

**what makes flux-16 special:**

- **transparent architecture** - no hidden state, no black boxes
- **immediate feedback** - see your code execute in real-time
- **authentic experience** - green phosphor crt, warm-up glow, scanlines
- **complete control** - from boot to interrupt handlers, you control it all

this manual contains everything you need to become a flux-16 master.

---

## chapter 1: getting started

### your first program

let's write the classic "hello world" program. type this into the editor:

```asm
.org 0x0000

start:
    li r1, hello         ; load address of string
    li r2, 0xff10        ; uart transmit register

loop:
    lw r3, 0(r1)         ; load character
    beq r3, r0, done     ; if zero, we're done
    sw r3, 0(r2)         ; send to uart
    addi r1, r1, 1       ; next character
    b loop               ; repeat

done:
    halt

hello:
    .word 'h', 'e', 'l', 'l', 'o', '\n', 0
```

**to run your program:**

1. click **compile** (or press ctrl+enter)
2. click **run** to start execution
3. watch your message appear on the terminal!

congratulations! you just programmed a 16-bit computer.

---

## chapter 2: understanding the machine

### the cpu

the flux-16 cpu is a 16-bit risc processor with:

- **16 general-purpose registers** (r0-r15)
- **64k words of memory** (128kb total)
- **4 status flags** (zero, negative, carry, overflow)
- **memory-mapped io** for terminal communication
- **interrupt support** for keyboard input

### registers

```
r0     : always zero (hardwired)
r1-r13 : general purpose
r14    : stack pointer (sp) - grows downward
r15    : link register (lr) - stores return address
```

**special note about r0:**
r0 always reads as zero. writing to r0 does nothing. this makes r0 perfect for comparisons and as a "discard" destination.

### status flags

```
z : zero flag      - set when result is zero
n : negative flag  - set when result is negative (bit 15 = 1)
c : carry flag     - set on unsigned overflow
v : overflow flag  - set on signed overflow
```

flags are automatically updated by arithmetic instructions (add, sub, adc, and, or, xor).

### memory map

```
0x0000 - 0xfeff : user memory (65,280 words)
0xff00 - 0xff0f : interrupt vector table
0xff10 - 0xff12 : uart registers
0xff13 - 0xffff : reserved
```

### uart (terminal) registers

```
0xff10 : uart_tx    - write to transmit character
0xff11 : uart_rx    - read to receive character
0xff12 : uart_stat  - bit 0: rx buffer not empty
```

---

## chapter 3: the instruction set

flux-16 uses five instruction formats. every instruction is 16 bits wide.

### r-type: register operations

**format:** `opcode(4) | rd(4) | ra(4) | rb(4)`

```
add  rd, ra, rb    ; rd = ra + rb
sub  rd, ra, rb    ; rd = ra - rb
adc  rd, ra, rb    ; rd = ra + rb + carry
and  rd, ra, rb    ; rd = ra & rb
or   rd, ra, rb    ; rd = ra | rb
xor  rd, ra, rb    ; rd = ra ^ rb
sll  rd, ra, rb    ; rd = ra << rb
srl  rd, ra, rb    ; rd = ra >> rb (logical)
sra  rd, ra, rb    ; rd = ra >> rb (arithmetic)
```

**examples:**

```asm
add r1, r2, r3     ; r1 = r2 + r3
sub r4, r4, r1     ; r4 = r4 - r1 (subtract r1 from r4)
and r5, r5, r6     ; r5 = r5 & r6 (bitwise and)
```

### i-type: immediate operations

**format:** `opcode(4) | rd(4) | ra(4) | imm(4)`

```
addi rd, ra, imm   ; rd = ra + imm (sign-extended)
```

**example:**

```asm
addi r1, r1, 1     ; increment r1
addi r2, r0, -5    ; r2 = -5 (using r0 as zero)
```

### a-type: load/store

**format:** `opcode(4) | rd(4) | ra(4) | offset(4)`

```
lw  rd, offset(ra)    ; rd = memory[ra + offset]
sw  rd, offset(ra)    ; memory[ra + offset] = rd
```

**examples:**

```asm
lw r1, 0(r2)       ; load word from address in r2
sw r3, 4(r4)       ; store r3 at address r4+4
lw r5, -2(r6)      ; load from r6-2 (negative offset)
```

### b-type: branches

**format:** `opcode(4) | cond(4) | offset(8)`

```
beq  label    ; branch if equal (z = 1)
bne  label    ; branch if not equal (z = 0)
blt  label    ; branch if less than (signed)
bge  label    ; branch if greater or equal (signed)
bgt  label    ; branch if greater than (signed)
ble  label    ; branch if less or equal (signed)
bcs  label    ; branch if carry set (unsigned overflow)
bcc  label    ; branch if carry clear
bmi  label    ; branch if minus (n = 1)
bpl  label    ; branch if plus (n = 0)
bvs  label    ; branch if overflow set
bvc  label    ; branch if overflow clear
bhi  label    ; branch if higher (unsigned >)
bls  label    ; branch if lower or same (unsigned ≤)
bal  label    ; branch always (unconditional)
```

**note:** branches can reach ±127 words from current position.

### s-type: special operations

```
lui  rd, imm      ; load upper immediate (rd = imm << 8)
jalr rd, ra       ; jump and link register (rd = pc, pc = ra)
sys  imm          ; system call
```

### pseudo-instructions

these expand to real instructions:

```
nop              → add r0, r0, r0
mov  rd, ra      → add rd, ra, r0
li   rd, imm     → lui + addi (for 16-bit constants)
b    label       → bal label
jmp  ra          → jalr r0, ra
ret              → jalr r0, r15
push ra          → sw ra, -1(r14); addi r14, r14, -1
pop  rd          → addi r14, r14, 1; lw rd, -1(r14)
cmp  ra, rb      → sub r0, ra, rb (sets flags)
tst  ra          → and r0, ra, ra (sets flags)
neg  rd, ra      → sub rd, r0, ra
not  rd, ra      → xor rd, ra, -1
clr  rd          → add rd, r0, r0
inc  rd          → addi rd, rd, 1
dec  rd          → addi rd, rd, -1
halt             → sys 0
rti              → sys 1 (return from interrupt)
```

---

## chapter 4: assembly language

### assembler directives

```
.org address     ; set origin (starting address)
.word value      ; emit 16-bit word
.space n         ; reserve n words of space
.text            ; code section (default)
.data            ; data section
```

### labels

labels mark addresses in your program:

```asm
start:           ; labels end with colon
    add r1, r2, r3
    b start      ; infinite loop
```

### constants

the assembler provides built-in constants:

```
uart_tx    = 0xff10
uart_rx    = 0xff11
uart_stat  = 0xff12
```

### comments

```asm
; this is a comment - everything after ; is ignored
add r1, r2, r3   ; comments can follow instructions
```

### number formats

```
42        ; decimal
0x2a      ; hexadecimal
0b101010  ; binary (if supported)
'a'       ; character (ascii value)
```

---

## chapter 5: programming techniques

### using the stack

the stack grows downward from high memory. r14 is the stack pointer.

```asm
; saving registers
push r1
push r2

; doing work
add r1, r2, r3

; restoring registers
pop r2
pop r1
```

**stack discipline:**
always pop in reverse order! the stack is last-in-first-out (lifo).

### subroutines

use jalr to call subroutines:

```asm
main:
    li r1, 42
    jalr r15, multiply    ; call multiply, save return address in r15
    halt

multiply:
    add r1, r1, r1        ; r1 = r1 * 2
    jalr r0, r15          ; return (jump to address in r15)
```

**better pattern with stack:**

```asm
main:
    push r15              ; save return address
    jalr r15, subroutine
    pop r15
    ret

subroutine:
    push r15              ; save our return address
    push r1               ; save registers we'll modify

    ; do work here

    pop r1                ; restore registers
    pop r15
    ret
```

### loops

**counting loop:**

```asm
    li r1, 10         ; counter
loop:
    ; do something
    dec r1            ; decrement
    bne loop          ; continue if not zero
```

**infinite loop:**

```asm
forever:
    ; do something
    b forever
```

### conditional execution

```asm
    cmp r1, r2        ; compare r1 and r2
    bge else          ; if r1 >= r2, jump to else

    ; code for r1 < r2
    b endif

else:
    ; code for r1 >= r2

endif:
    ; continue
```

---

## chapter 6: input/output

### polling-based output

the simplest way to output text:

```asm
print_char:
    li r2, uart_tx
    sw r1, 0(r2)      ; send character in r1
    ret

print_string:
    ; r1 = address of null-terminated string
    push r15
    push r3
    li r3, uart_tx

print_loop:
    lw r2, 0(r1)      ; load character
    beq r2, r0, print_done
    sw r2, 0(r3)      ; send it
    addi r1, r1, 1
    b print_loop

print_done:
    pop r3
    pop r15
    ret
```

### polling-based input

reading from the terminal:

```asm
read_char:
    li r1, uart_stat
    li r2, uart_rx

wait:
    lw r3, 0(r1)      ; check status
    andi r3, r3, 1    ; mask bit 0
    beq r3, r0, wait  ; wait until data available

    lw r1, 0(r2)      ; read character
    ret
```

### interrupt-driven input

set up interrupt vector table:

```asm
.org 0xff00
    .word 0           ; vector 0: reset
    .word kbd_handler ; vector 1: keyboard

.org 0x0000
start:
    li r1, 0xff00
    sw r1, 0(r0)      ; set ivt pointer (not needed if at 0xff00)

    ; enable interrupts (implementation-specific)

main_loop:
    ; do work
    b main_loop

kbd_handler:
    push r1
    push r2

    li r1, uart_rx
    lw r2, 0(r1)      ; read character

    ; process character

    pop r2
    pop r1
    rti               ; return from interrupt
```

---

## chapter 7: example programs

### fibonacci sequence

```asm
.org 0x0000

start:
    li r1, 0          ; fib(0)
    li r2, 1          ; fib(1)
    li r3, 10         ; count
    li r4, uart_tx

fib_loop:
    sw r1, 0(r4)      ; output current number
    add r5, r1, r2    ; next = current + previous
    mov r1, r2        ; shift values
    mov r2, r5
    dec r3
    bne fib_loop

    halt
```

### memory fill

```asm
; fill memory with a pattern
.org 0x0000

start:
    li r1, 0x1000     ; start address
    li r2, 0x2000     ; end address
    li r3, 0xdead     ; pattern

fill_loop:
    sw r3, 0(r1)      ; write pattern
    addi r1, r1, 1    ; next address
    cmp r1, r2        ; reached end?
    blt fill_loop

    halt
```

### echo with transform

```asm
; read characters and echo them uppercase
.org 0x0000

start:
    li r1, uart_rx
    li r2, uart_tx
    li r3, uart_stat

echo_loop:
    ; wait for input
wait_input:
    lw r4, 0(r3)
    andi r4, r4, 1
    beq r4, r0, wait_input

    ; read character
    lw r4, 0(r1)

    ; convert to uppercase (if lowercase letter)
    li r5, 'a'
    cmp r4, r5
    blt not_lower
    li r5, 'z'
    cmp r4, r5
    bgt not_lower

    ; is lowercase, convert
    addi r4, r4, -32

not_lower:
    ; echo it
    sw r4, 0(r2)
    b echo_loop
```

---

## chapter 8: debugging

### the debugger

the flux-16 includes a powerful visual debugger:

**register view:**

- watch all 16 registers update in real-time
- pc (program counter) shows current instruction address
- sp (stack pointer) shows top of stack
- flags show zero, negative, carry, overflow

**memory view:**

- scroll through entire 64k word address space
- pc highlighted in green
- sp highlighted in amber
- non-zero values highlighted
- follow modes: track pc or sp automatically

**controls:**

- **run** - execute until halt or breakpoint
- **pause** - suspend execution
- **step** - execute one instruction
- **reset** - restart from address 0x0000

### debugging tips

**tip 1: use step mode**

when something goes wrong, step through instruction by instruction. watch registers change.

**tip 2: watch the stack**

switch memory view to "follow sp" mode. watch the stack grow and shrink as you push/pop.

**tip 3: strategic halts**

add `halt` instructions at checkpoints to pause and inspect state.

**tip 4: use r13 for debugging**

r13 can be a "debug register" - store values there to check calculations.

---

## chapter 9: advanced topics

### optimizing for speed

**technique 1: register allocation**

keep frequently-used values in registers, not memory.

**technique 2: loop unrolling**

```asm
; slow
loop:
    add r1, r1, 1
    dec r2
    bne loop

; faster (unrolled)
loop:
    add r1, r1, 1
    add r1, r1, 1
    add r1, r1, 1
    add r1, r1, 1
    addi r2, r2, -4
    bne loop
```

**technique 3: avoid memory**

memory access is slower than register operations.

### writing position-independent code

avoid absolute addresses:

```asm
; bad (position-dependent)
    li r1, 0x1000
    lw r2, 0(r1)

; good (position-independent)
    jalr r1, get_data
get_data:
    lw r2, 0(r1)      ; load from address after call
```

### implementing data structures

**array access:**

```asm
; array[index]
; r1 = base address, r2 = index
    add r3, r1, r2    ; calculate address
    lw r4, 0(r3)      ; load element
```

**struct access:**

```asm
; struct { x, y, z }
; r1 = struct pointer
    lw r2, 0(r1)      ; x
    lw r3, 1(r1)      ; y
    lw r4, 2(r1)      ; z
```

---

## chapter 10: the architecture

### instruction encoding

every instruction is exactly 16 bits:

**r-type:** `[opcode:4][rd:4][ra:4][rb:4]`

```
add r3, r1, r2
= 0001 0011 0001 0010
```

**i-type:** `[opcode:4][rd:4][ra:4][imm:4]`

```
addi r1, r1, 5
= 0010 0001 0001 0101
```

### cpu cycle

1. **fetch:** load instruction from memory[pc]
2. **decode:** determine operation and operands
3. **execute:** perform operation
4. **writeback:** store result in destination register
5. **update pc:** advance to next instruction

### pipelining (conceptual)

the flux-16 emulator doesn't pipeline, but real hardware might:

```
clock:  1    2    3    4    5
inst1:  F    D    E    W
inst2:       F    D    E    W
inst3:            F    D    E    W
```

this is why nops exist - to fill pipeline bubbles.

---

## chapter 11: reference tables

### opcode reference

| opcode | mnemonic | format | operation                  |
| ------ | -------- | ------ | -------------------------- |
| 0x0    | add      | r-type | rd = ra + rb               |
| 0x1    | sub      | r-type | rd = ra - rb               |
| 0x2    | adc      | r-type | rd = ra + rb + c           |
| 0x3    | and      | r-type | rd = ra & rb               |
| 0x4    | or       | r-type | rd = ra \| rb              |
| 0x5    | xor      | r-type | rd = ra ^ rb               |
| 0x6    | sll      | r-type | rd = ra << rb              |
| 0x7    | srl      | r-type | rd = ra >> rb (logical)    |
| 0x8    | sra      | r-type | rd = ra >> rb (arithmetic) |
| 0x9    | lw       | a-type | rd = mem[ra + offset]      |
| 0xa    | sw       | a-type | mem[ra + offset] = rd      |
| 0xb    | addi     | i-type | rd = ra + imm              |
| 0xc    | lui      | s-type | rd = imm << 8              |
| 0xd    | jalr     | s-type | rd = pc; pc = ra           |
| 0xe    | branch   | b-type | conditional branch         |
| 0xf    | sys      | s-type | system call                |

### condition codes

| code | mnemonic | meaning                | flags        |
| ---- | -------- | ---------------------- | ------------ |
| 0x0  | beq      | equal                  | z = 1        |
| 0x1  | bne      | not equal              | z = 0        |
| 0x2  | bcs      | carry set              | c = 1        |
| 0x3  | bcc      | carry clear            | c = 0        |
| 0x4  | bmi      | minus                  | n = 1        |
| 0x5  | bpl      | plus                   | n = 0        |
| 0x6  | bvs      | overflow set           | v = 1        |
| 0x7  | bvc      | overflow clear         | v = 0        |
| 0x8  | bhi      | higher (unsigned)      | c=1 && z=0   |
| 0x9  | bls      | lower/same (unsigned)  | c=0 \|\| z=1 |
| 0xa  | bge      | greater/equal (signed) | n = v        |
| 0xb  | blt      | less than (signed)     | n ≠ v        |
| 0xc  | bgt      | greater than (signed)  | z=0 && n=v   |
| 0xd  | ble      | less/equal (signed)    | z=1 \|\| n≠v |
| 0xe  | bal      | always                 | 1            |
| 0xf  | reserved | -                      | -            |

### system calls

| imm | name | operation             |
| --- | ---- | --------------------- |
| 0   | halt | stop execution        |
| 1   | rti  | return from interrupt |

---

## chapter 12: troubleshooting

### common mistakes

**mistake: forgot to initialize stack pointer**

```asm
; wrong
start:
    push r1    ; undefined behavior!

; right
start:
    li r14, 0xfffe    ; initialize sp
    push r1            ; now safe
```

**mistake: infinite loop without halt**

```asm
; wrong (cpu will run forever)
start:
    b start

; right (if intentional)
start:
    b start

; right (if you want to stop)
start:
    ; do work
    halt
```

**mistake: modifying r0**

```asm
; wrong
    add r0, r1, r2    ; r0 stays zero!

; right
    add r3, r1, r2    ; use any register except r0
```

**mistake: forgetting to save r15**

```asm
; wrong
subroutine:
    jalr r15, other    ; destroys return address!
    ret                ; returns to wrong place

; right
subroutine:
    push r15           ; save return address
    jalr r15, other
    pop r15
    ret
```

### error messages

**"undefined label: xyz"**

you referenced a label that doesn't exist. check spelling.

**"invalid register"**

register names are r0-r15, sp, lr. case-insensitive.

**"immediate value out of range"**

4-bit immediates: -8 to 7
8-bit immediates: -128 to 127
use `li` pseudo-instruction for larger values.

**"syntax error"**

check instruction format. most instructions are: `mnemonic dest, src1, src2`

---

## chapter 13: the philosophy

### why flux-16 exists

modern computers are amazing but opaque. you press a key, and millions of transistors do... something. debugging tools show you what, but not why. frameworks abstract the machine away.

flux-16 brings back the joy of understanding everything.

### learning by doing

the best way to learn flux-16:

1. **type the examples** - don't copy-paste, type them
2. **break things** - change instructions, see what happens
3. **use the debugger** - step through, watch registers
4. **write your own** - implement something from scratch
5. **read code** - study the examples, understand every line

### the retro aesthetic

the green phosphor glow isn't just nostalgia—it's functional. the scanlines, the warmup, the monospace font—they put you in the mindset of when computers were tools you could master, not black boxes.

---

## appendix a: quick reference card

```
registers:  r0-r15, sp(r14), lr(r15)
memory:     64k words (word = 16 bits)
flags:      z, n, c, v

arithmetic:
  add  rd, ra, rb      and  rd, ra, rb
  sub  rd, ra, rb      or   rd, ra, rb
  adc  rd, ra, rb      xor  rd, ra, rb
  addi rd, ra, imm

shifts:
  sll  rd, ra, rb      srl  rd, ra, rb
  sra  rd, ra, rb

memory:
  lw   rd, offset(ra)
  sw   rd, offset(ra)
  lui  rd, imm

branches:
  beq bne blt bge bgt ble
  bcs bcc bmi bpl bvs bvc
  bhi bls bal

control:
  jalr rd, ra
  sys  imm

pseudo-ops:
  nop  mov  li   b    jmp  ret
  push pop  cmp  tst  neg  not
  clr  inc  dec  halt rti

directives:
  .org  .word  .space  .text  .data

uart:
  0xff10: uart_tx (write)
  0xff11: uart_rx (read)
  0xff12: uart_stat (bit 0 = data available)
```

---

## appendix b: ascii table

```
dec hex char | dec hex char | dec hex char | dec hex char
---------------------------------------------------------
 32  20  sp  |  48  30  0   |  64  40  @   |  80  50  p
 33  21  !   |  49  31  1   |  65  41  a   |  81  51  q
 34  22  "   |  50  32  2   |  66  42  b   |  82  52  r
 35  23  #   |  51  33  3   |  67  43  c   |  83  53  s
 36  24  $   |  52  34  4   |  68  44  d   |  84  54  t
 37  25  %   |  53  35  5   |  69  45  e   |  85  55  u
 38  26  &   |  54  36  6   |  70  46  f   |  86  56  v
 39  27  '   |  55  37  7   |  71  47  g   |  87  57  w
 40  28  (   |  56  38  8   |  72  48  h   |  88  58  x
 41  29  )   |  57  39  9   |  73  49  i   |  89  59  y
 42  2a  *   |  58  3a  :   |  74  4a  j   |  90  5a  z
 43  2b  +   |  59  3b  ;   |  75  4b  k   |  91  5b  [
 44  2c  ,   |  60  3c  <   |  76  4c  l   |  92  5c  \
 45  2d  -   |  61  3d  =   |  77  4d  m   |  93  5d  ]
 46  2e  .   |  62  3e  >   |  78  4e  n   |  94  5e  ^
 47  2f  /   |  63  3f  ?   |  79  4f  o   |  95  5f  _

special:
  10 (0x0a) : newline (\n)
  13 (0x0d) : carriage return (\r)
   0 (0x00) : null (string terminator)
```

---

## appendix c: common patterns

### print newline

```asm
    li r1, 10
    li r2, uart_tx
    sw r1, 0(r2)
```

### print hex digit

```asm
print_hex:
    ; r1 = digit (0-15)
    li r2, 10
    cmp r1, r2
    blt is_digit
    addi r1, r1, 55    ; 'a' - 10
    b print_it
is_digit:
    addi r1, r1, 48    ; '0'
print_it:
    li r2, uart_tx
    sw r1, 0(r2)
    ret
```

### delay loop

```asm
delay:
    ; r1 = delay count
delay_loop:
    dec r1
    bne delay_loop
    ret
```

### memory copy

```asm
memcpy:
    ; r1 = dest, r2 = src, r3 = count
copy_loop:
    beq r3, r0, copy_done
    lw r4, 0(r2)
    sw r4, 0(r1)
    addi r1, r1, 1
    addi r2, r2, 1
    dec r3
    b copy_loop
copy_done:
    ret
```

---

## closing thoughts

you now have everything you need to master the flux-16. from simple output to interrupt handlers, from subroutines to optimizations—it's all at your fingertips.

remember: computing is not magic. every instruction, every register change, every memory access—it all follows simple rules. the flux-16 makes those rules visible.

**happy hacking!**

---

_flux-16 programmer's manual_  
_revision 1.0 - december 2025_  
_crafted with love for hackers everywhere_

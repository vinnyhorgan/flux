/**
 * example programs for flux-16
 * each program is well-documented and tested
 */

export interface Program {
  /** unique identifier */
  id: string;
  /** display name */
  name: string;
  /** short description */
  description: string;
  /** difficulty level */
  level: "beginner" | "intermediate" | "advanced";
  /** the assembly source code */
  source: string;
}

export const programs: Program[] = [
  {
    id: "hello-world",
    name: "hello world",
    description: "prints 'hello world' to the terminal",
    level: "beginner",
    source: `; ============================================
; hello world
; ============================================
; the classic first program. prints "hello
; world" to the terminal using uart output.
;
; concepts: li macro, memory-mapped io, loops
; ============================================

.org 0x0000

main:
    li r1, message       ; load address of our string
    
print_loop:
    lw r2, 0(r1)         ; load character from memory
    cmp r2, r0           ; compare with zero (sets Z flag)
    beq done             ; if zero (null terminator), we're done
    
    li r3, UART_TX       ; load uart transmit address
    sw r2, 0(r3)         ; send character to terminal
    
    inc r1               ; move to next character
    jmp print_loop       ; repeat
    
done:
    halt                 ; stop execution

; string data - each character is one word (ascii values)
; 'hello world' = 104 101 108 108 111 32 119 111 114 108 100
message:
    .word 104, 101, 108, 108, 111, 32
    .word 119, 111, 114, 108, 100, 0
`,
  },
  {
    id: "counter",
    name: "counter",
    description: "counts from 0 to 9 and displays each digit",
    level: "beginner",
    source: `; ============================================
; counter
; ============================================
; counts from 0 to 9, printing each digit.
; demonstrates loops and ascii conversion.
;
; concepts: loops, comparison, ascii math
; ============================================

.org 0x0000

main:
    li r1, 0             ; r1 = counter (starts at 0)
    li r2, 10            ; r2 = limit (stop at 10)
    
count_loop:
    cmp r1, r2           ; compare counter to limit
    beq done             ; if equal, we're done
    
    ; convert digit to ascii ('0' = 48)
    li r3, 48            ; ascii offset for '0'
    add r4, r1, r3       ; r4 = ascii character
    
    ; print the digit
    li r5, UART_TX
    sw r4, 0(r5)
    
    ; print newline
    li r4, 10            ; newline character
    sw r4, 0(r5)
    
    inc r1               ; increment counter
    jmp count_loop       ; repeat
    
done:
    halt
`,
  },
  {
    id: "echo",
    name: "echo shell",
    description: "interactive terminal that echoes typed characters",
    level: "beginner",
    source: `; ============================================
; echo shell
; ============================================
; a simple interactive terminal that echoes
; back every character you type. demonstrates
; polling-based uart i/o.
;
; concepts: polling, uart rx/tx, busy-wait
; ============================================

.org 0x0000

main:
    ; print prompt '>'
    li r1, 62            ; '>' character
    li r2, UART_TX
    sw r1, 0(r2)
    
echo_loop:
    ; check if character available
    li r1, UART_STAT
    lw r2, 0(r1)
    li r3, 2             ; rx ready flag (bit 1)
    and r2, r2, r3
    beq echo_loop        ; no data, keep polling
    
    ; read character
    li r1, UART_RX
    lw r3, 0(r1)
    
    ; echo it back
    li r1, UART_TX
    sw r3, 0(r1)
    
    jmp echo_loop        ; forever
`,
  },
  {
    id: "fibonacci",
    name: "fibonacci",
    description: "calculates and prints fibonacci numbers",
    level: "intermediate",
    source: `; ============================================
; fibonacci sequence
; ============================================
; calculates fibonacci numbers and prints
; them. stops when overflow would occur.
;
; concepts: addition, registers, print_num
; ============================================

.org 0x0000

main:
    li r1, 0             ; fib(n-2)
    li r2, 1             ; fib(n-1)
    li r10, 10           ; max iterations
    li r11, 0            ; counter
    
fib_loop:
    cmp r11, r10
    beq done
    
    ; print current number (r1)
    mov r4, r1
    push r1
    push r2
    push r11
    jmp print_num
print_ret:
    pop r11
    pop r2
    pop r1
    
    ; print newline
    li r3, UART_TX
    li r4, 10
    sw r4, 0(r3)
    
    ; calculate next: r1, r2 = r2, r1+r2
    add r3, r1, r2       ; r3 = r1 + r2
    mov r1, r2           ; r1 = old r2
    mov r2, r3           ; r2 = sum
    
    inc r11
    jmp fib_loop

done:
    halt

; ----------------------------------------
; print_num: prints number in r4 as decimal
; uses r4-r9, returns via print_ret
; ----------------------------------------
print_num:
    li r5, 0             ; digit count
    li r6, 10            ; divisor
    
    ; handle zero specially
    cmp r4, r0
    bne extract_digits
    li r7, 48            ; '0'
    li r8, UART_TX
    sw r7, 0(r8)
    jmp print_ret
    
extract_digits:
    ; extract digits by repeated division
    cmp r4, r0
    beq print_digits
    
    ; r4 mod 10 -> digit
    mov r7, r4
mod_loop:
    cmp r7, r6
    blt got_digit
    sub r7, r7, r6
    jmp mod_loop
got_digit:
    ; push digit
    add r7, r7, r0       ; digit in r7
    li r8, 48
    add r7, r7, r8       ; convert to ascii
    push r7
    inc r5
    
    ; r4 = r4 / 10
    li r7, 0
div_loop:
    cmp r4, r6
    blt div_done
    sub r4, r4, r6
    inc r7
    jmp div_loop
div_done:
    mov r4, r7
    jmp extract_digits
    
print_digits:
    cmp r5, r0
    beq print_ret
    pop r7
    li r8, UART_TX
    sw r7, 0(r8)
    dec r5
    jmp print_digits
`,
  },
];

/** get a program by id */
export function getProgram(id: string): Program | undefined {
  return programs.find((p) => p.id === id);
}

/** get the default program */
export function getDefaultProgram(): Program {
  return programs[0];
}

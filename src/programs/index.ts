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
; concepts: li, .string, memory-mapped io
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

; string data (null-terminated)
message:
  .string "hello world"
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
; concepts: loops, comparison, char literals
; ============================================

.org 0x0000

.equ ZERO_CHAR 48    ; ascii code for '0'
.equ NEWLINE   10    ; newline character
.equ MAX_COUNT 10    ; count from 0 to 9

main:
  li r1, 0             ; r1 = counter (starts at 0)
  li r2, MAX_COUNT     ; r2 = limit

count_loop:
  cmp r1, r2           ; compare counter to limit
  beq done             ; if equal, we're done

  ; convert digit to ascii
  li r3, ZERO_CHAR     ; ascii offset for '0'
  add r4, r1, r3       ; r4 = ascii character

  ; print the digit
  li r5, UART_TX
  sw r4, 0(r5)

  ; print newline
  li r4, NEWLINE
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

.equ PROMPT    62    ; '>' character
.equ RX_READY  0b10  ; bit 1 = rx ready flag

main:
  ; print prompt
  li r1, PROMPT
  li r2, UART_TX
  sw r1, 0(r2)

echo_loop:
  ; check if character available
  li r1, UART_STAT
  lw r2, 0(r1)
  li r3, RX_READY      ; rx ready flag (bit 1)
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
; them using a subroutine for number output.
;
; concepts: call/ret, stack, subroutines
; ============================================

.org 0x0000

.equ MAX_ITER  10    ; number of fibonacci values
.equ NEWLINE   10

main:
  li sp, $FE00        ; initialize stack
  li r1, 0            ; fib(n-2)
  li r2, 1            ; fib(n-1)
  li r10, MAX_ITER    ; iteration limit
  li r11, 0           ; counter

fib_loop:
  cmp r11, r10
  beq done

  ; print current number (r1)
  mov r4, r1
  push r1
  push r2
  push r11
  call print_num
  pop r11
  pop r2
  pop r1

  ; print newline
  li r3, UART_TX
  li r4, NEWLINE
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
  ret

extract_digits:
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
  li r8, 48            ; '0'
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
  beq print_num_done
  pop r7
  li r8, UART_TX
  sw r7, 0(r8)
  dec r5
  jmp print_digits

print_num_done:
  ret
`,
  },
  {
    id: "primes",
    name: "prime sieve",
    description: "finds prime numbers using sieve of eratosthenes",
    level: "intermediate",
    source: `; ============================================
; prime sieve
; ============================================
; finds all prime numbers up to 30 using
; the sieve of eratosthenes algorithm.
;
; concepts: arrays, nested loops, algorithms
; ============================================

.org 0x0000

.equ LIMIT     30        ; find primes up to this
.equ SPACE     32

main:
  li sp, $FE00

  ; initialize sieve (1 = potentially prime)
  li r1, sieve
  li r2, LIMIT
  li r3, 1
init:
  sw r3, 0(r1)
  inc r1
  dec r2
  bne init

  ; mark 0 and 1 as not prime
  li r1, sieve
  sw r0, 0(r1)
  sw r0, 1(r1)

  ; sieve algorithm
  li r1, 2               ; current number
sieve_loop:
  li r2, LIMIT
  cmp r1, r2
  bge print_results

  ; check if r1 is prime
  li r2, sieve
  add r2, r2, r1
  lw r3, 0(r2)
  cmp r3, r0
  beq next_num           ; not prime, skip

  ; mark multiples
  add r4, r1, r1         ; start at 2*r1
mark:
  li r5, LIMIT
  cmp r4, r5
  bge next_num

  li r5, sieve
  add r5, r5, r4
  sw r0, 0(r5)           ; mark not prime

  add r4, r4, r1
  jmp mark

next_num:
  inc r1
  jmp sieve_loop

print_results:
  li r1, msg
  li r2, UART_TX
msg_loop:
  lw r3, 0(r1)
  cmp r3, r0
  beq print_primes
  sw r3, 0(r2)
  inc r1
  jmp msg_loop

print_primes:
  li r10, 2              ; start from 2
pp_loop:
  li r1, LIMIT
  cmp r10, r1
  bge done

  li r1, sieve
  add r1, r1, r10
  lw r2, 0(r1)
  cmp r2, r0
  beq pp_next

  ; print this prime
  mov r4, r10
  push r10
  call print_num
  pop r10

  li r1, SPACE
  li r2, UART_TX
  sw r1, 0(r2)

pp_next:
  inc r10
  jmp pp_loop

done:
  li r1, 10              ; newline
  li r2, UART_TX
  sw r1, 0(r2)
  halt

; print_num: print r4 as decimal
print_num:
  li r5, 0
  li r6, 10
  cmp r4, r0
  bne pn_ext
  li r7, 48
  li r8, UART_TX
  sw r7, 0(r8)
  ret
pn_ext:
  cmp r4, r0
  beq pn_pr
  mov r7, r4
pn_mod:
  cmp r7, r6
  blt pn_got
  sub r7, r7, r6
  jmp pn_mod
pn_got:
  li r8, 48
  add r7, r7, r8
  push r7
  inc r5
  li r7, 0
pn_div:
  cmp r4, r6
  blt pn_dd
  sub r4, r4, r6
  inc r7
  jmp pn_div
pn_dd:
  mov r4, r7
  jmp pn_ext
pn_pr:
  cmp r5, r0
  beq pn_dn
  pop r7
  li r8, UART_TX
  sw r7, 0(r8)
  dec r5
  jmp pn_pr
pn_dn:
  ret

msg:
  .string "primes: "

.align 4
sieve:
  .space LIMIT
`,
  },
  {
    id: "sorting",
    name: "bubble sort",
    description: "sorts an array using bubble sort algorithm",
    level: "intermediate",
    source: `; ============================================
; bubble sort
; ============================================
; sorts an array of numbers and displays
; before/after results.
;
; concepts: arrays, sorting, nested loops
; ============================================

.org 0x0000

.equ SIZE      8
.equ SPACE     32
.equ NEWLINE   10

main:
  li sp, $FE00

  ; print "before:"
  li r1, msg_before
  li r2, UART_TX
pb_loop:
  lw r3, 0(r1)
  cmp r3, r0
  beq print_before
  sw r3, 0(r2)
  inc r1
  jmp pb_loop

print_before:
  li r10, 0
pb_arr:
  li r1, SIZE
  cmp r10, r1
  beq do_sort

  li r1, array
  add r1, r1, r10
  lw r4, 0(r1)
  push r10
  call print_num
  pop r10

  li r1, SPACE
  li r2, UART_TX
  sw r1, 0(r2)
  inc r10
  jmp pb_arr

do_sort:
  li r1, NEWLINE
  li r2, UART_TX
  sw r1, 0(r2)

  ; bubble sort
  li r10, SIZE
  dec r10              ; n-1 passes
outer:
  cmp r10, r0
  beq print_after_msg

  li r11, 0            ; inner index
  li r12, SIZE
  sub r12, r12, r10    ; inner limit
inner:
  cmp r11, r12
  bge next_pass

  li r1, array
  add r1, r1, r11
  lw r2, 0(r1)         ; arr[i]
  lw r3, 1(r1)         ; arr[i+1]

  cmp r2, r3
  ble no_swap

  ; swap
  sw r3, 0(r1)
  sw r2, 1(r1)

no_swap:
  inc r11
  jmp inner

next_pass:
  dec r10
  jmp outer

print_after_msg:
  li r1, msg_after
  li r2, UART_TX
pa_loop:
  lw r3, 0(r1)
  cmp r3, r0
  beq print_after
  sw r3, 0(r2)
  inc r1
  jmp pa_loop

print_after:
  li r10, 0
pa_arr:
  li r1, SIZE
  cmp r10, r1
  beq done

  li r1, array
  add r1, r1, r10
  lw r4, 0(r1)
  push r10
  call print_num
  pop r10

  li r1, SPACE
  li r2, UART_TX
  sw r1, 0(r2)
  inc r10
  jmp pa_arr

done:
  li r1, NEWLINE
  li r2, UART_TX
  sw r1, 0(r2)
  halt

; print_num
print_num:
  li r5, 0
  li r6, 10
  cmp r4, r0
  bne pn_ext
  li r7, 48
  li r8, UART_TX
  sw r7, 0(r8)
  ret
pn_ext:
  cmp r4, r0
  beq pn_pr
  mov r7, r4
pn_mod:
  cmp r7, r6
  blt pn_got
  sub r7, r7, r6
  jmp pn_mod
pn_got:
  li r8, 48
  add r7, r7, r8
  push r7
  inc r5
  li r7, 0
pn_div:
  cmp r4, r6
  blt pn_dd
  sub r4, r4, r6
  inc r7
  jmp pn_div
pn_dd:
  mov r4, r7
  jmp pn_ext
pn_pr:
  cmp r5, r0
  beq pn_dn
  pop r7
  li r8, UART_TX
  sw r7, 0(r8)
  dec r5
  jmp pn_pr
pn_dn:
  ret

msg_before:
  .string "before: "
msg_after:
  .string "after:  "

array:
  .word 64, 25, 12, 22, 11, 90, 42, 7
`,
  },
  {
    id: "animation",
    name: "spinning bar",
    description: "ascii spinner animation",
    level: "intermediate",
    source: `; ============================================
; spinning bar animation
; ============================================
; a simple spinner animation that uses
; carriage return to overwrite the line.
;
; concepts: carriage return, animation
; ============================================

.org 0x0000

.equ WAIT_COUNT 150

main:
  ; hide cursor: ESC[?25l
  li r1, UART_TX
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91             ; '['
  sw r2, 0(r1)
  li r2, 63             ; '?'
  sw r2, 0(r1)
  li r2, 50             ; '2'
  sw r2, 0(r1)
  li r2, 53             ; '5'
  sw r2, 0(r1)
  li r2, 108            ; 'l'
  sw r2, 0(r1)

  ; print header
  li r1, header
  li r2, UART_TX
header_loop:
  lw r3, 0(r1)
  cmp r3, r0
  beq spin_start
  sw r3, 0(r2)
  inc r1
  jmp header_loop

spin_start:
  li r10, 0              ; frame counter

spin_loop:
  ; carriage return to start of line
  li r1, UART_TX
  li r2, 13              ; carriage return
  sw r2, 0(r1)

  ; print "loading "
  li r3, load_msg
pr_load:
  lw r2, 0(r3)
  cmp r2, r0
  beq pr_spin
  sw r2, 0(r1)
  inc r3
  jmp pr_load

pr_spin:
  ; get current frame mod 4
  mov r2, r10
  li r3, 0b11
  and r2, r2, r3         ; r2 = frame % 4

  ; print spinner character
  li r3, frames
  add r3, r3, r2
  lw r4, 0(r3)
  sw r4, 0(r1)

  ; delay loop
  li r5, WAIT_COUNT
wait_outer:
  li r6, 100
wait_inner:
  dec r6
  bne wait_inner
  dec r5
  bne wait_outer

  inc r10
  jmp spin_loop

header:
  .string "vt-16 spinner demo\\n\\n"

load_msg:
  .string "loading "

frames:
  .word 124, 47, 45, 92
`,
  },
  {
    id: "bounce",
    name: "bouncing ball",
    description: "ball bounces using clear screen",
    level: "intermediate",
    source: `; ============================================
; bouncing ball
; ============================================
; watch a ball bounce around! uses clear
; screen escape sequence for animation.
;
; concepts: escape sequences, animation
; ============================================

.org 0x0000

.equ WIDTH     80
.equ HEIGHT    15
.equ WAIT      30

main:
  ; initial position
  li r10, 40             ; x
  li r11, 7              ; y
  li r12, 1              ; dx
  li r13, 1              ; dy

  ; hide cursor: ESC[?25l
  li r1, UART_TX
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91             ; '['
  sw r2, 0(r1)
  li r2, 63             ; '?'
  sw r2, 0(r1)
  li r2, 50             ; '2'
  sw r2, 0(r1)
  li r2, 53             ; '5'
  sw r2, 0(r1)
  li r2, 108            ; 'l'
  sw r2, 0(r1)

anim_loop:
  ; clear screen: ESC[2J ESC[H
  li r1, UART_TX
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91              ; '['
  sw r2, 0(r1)
  li r2, 50              ; '2'
  sw r2, 0(r1)
  li r2, 74              ; 'J'
  sw r2, 0(r1)
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91              ; '['
  sw r2, 0(r1)
  li r2, 72              ; 'H'
  sw r2, 0(r1)

  ; print y newlines to position vertically
  mov r3, r11
print_rows:
  cmp r3, r0
  beq print_col
  li r2, 10              ; newline
  sw r2, 0(r1)
  dec r3
  jmp print_rows

print_col:
  ; print x spaces to position horizontally
  mov r3, r10
print_spaces:
  cmp r3, r0
  beq print_ball
  li r2, 32              ; space
  sw r2, 0(r1)
  dec r3
  jmp print_spaces

print_ball:
  li r2, 111             ; 'o'
  sw r2, 0(r1)

  ; move cursor to home so it doesn't flash around
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91              ; '['
  sw r2, 0(r1)
  li r2, 72              ; 'H'
  sw r2, 0(r1)

  ; update position
  add r10, r10, r12
  add r11, r11, r13

  ; bounce off left wall (x <= 0)
  cmp r10, r0
  bgt check_right
  li r10, 0
  neg r12, r12
check_right:
  ; bounce off right wall (x >= WIDTH-1)
  li r1, WIDTH
  dec r1
  cmp r10, r1
  blt check_top
  mov r10, r1
  neg r12, r12
check_top:
  ; bounce off top wall (y <= 0)
  cmp r11, r0
  bgt check_bottom
  li r11, 0
  neg r13, r13
check_bottom:
  ; bounce off bottom wall (y >= HEIGHT-1)
  li r1, HEIGHT
  dec r1
  cmp r11, r1
  blt do_delay
  mov r11, r1
  neg r13, r13

do_delay:
  li r1, UART_TX
  li r5, WAIT
wait_outer:
  li r6, 300
wait_inner:
  dec r6
  bne wait_inner
  dec r5
  bne wait_outer

  jmp anim_loop
`,
  },
  {
    id: "mandelbrot",
    name: "mandelbrot",
    description: "ascii fractal renderer",
    level: "advanced",
    source: `; ============================================
; mandelbrot set renderer
; ============================================
; renders mandelbrot using ascii characters
; simplified fixed-point (4.4 format)
; ============================================

.org 0x0000

main:
  li sp, $FE00

  ; hide cursor: ESC[?25l
  li r1, UART_TX
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91             ; '['
  sw r2, 0(r1)
  li r2, 63             ; '?'
  sw r2, 0(r1)
  li r2, 50             ; '2'
  sw r2, 0(r1)
  li r2, 53             ; '5'
  sw r2, 0(r1)
  li r2, 108            ; 'l'
  sw r2, 0(r1)

  li r1, UART_TX
  li r10, 0              ; y = 0..14

yloop:
  li r2, 15
  cmp r10, r2
  bge done
  li r11, 0              ; x = 0..59

xloop:
  li r2, 60
  cmp r11, r2
  bge newline

  ; map to complex plane: c = (cx, cy)
  ; cx = (x - 45) * 2  range: -90 to 30 (in 4.4: -5.6 to 1.9)
  ; cy = (y - 7) * 4   range: -28 to 32 (in 4.4: -1.75 to 2)
  mov r4, r11
  li r2, 45
  sub r4, r4, r2
  sll r4, r4, 1          ; cx in fixed 4.4

  mov r5, r10
  li r2, 7
  sub r5, r5, r2
  sll r5, r5, 2          ; cy in fixed 4.4

  ; iterate z = z^2 + c
  li r6, 0               ; zx
  li r7, 0               ; zy
  li r8, 0               ; iter

iter:
  li r2, 15
  cmp r8, r2
  bge print

  ; zx^2 >> 4
  mov r2, r6
  mov r3, r6
  li r9, 0
  cmp r2, r0
  bge sq1p
  neg r2, r2
sq1p:
  cmp r3, r0
  bge sq1q
  neg r3, r3
sq1q:
  li r12, 0
sq1m:
  cmp r3, r0
  beq sq1d
  add r12, r12, r2
  dec r3
  jmp sq1m
sq1d:
  srl r12, r12, 4        ; zx^2

  ; zy^2 >> 4
  mov r2, r7
  mov r3, r7
  cmp r2, r0
  bge sq2p
  neg r2, r2
sq2p:
  cmp r3, r0
  bge sq2q
  neg r3, r3
sq2q:
  li r13, 0
sq2m:
  cmp r3, r0
  beq sq2d
  add r13, r13, r2
  dec r3
  jmp sq2m
sq2d:
  srl r13, r13, 4        ; zy^2

  ; check |z|^2 > 4 (64 in 4.4)
  add r14, r12, r13
  li r2, 64
  cmp r14, r2
  bge print

  ; zx*zy >> 4, then *2
  mov r2, r6
  mov r3, r7
  li r14, 0
  cmp r2, r0
  bge mxyp
  neg r2, r2
  inc r14
mxyp:
  cmp r3, r0
  bge mxyq
  neg r3, r3
  inc r14
mxyq:
  li r15, 0
mxym:
  cmp r3, r0
  beq mxyd
  add r15, r15, r2
  dec r3
  jmp mxym
mxyd:
  srl r15, r15, 3        ; zx*zy*2 >> 4
  li r2, 1
  and r14, r14, r2
  beq mxys
  neg r15, r15
mxys:
  ; new zy = 2*zx*zy + cy
  add r15, r15, r5
  ; new zx = zx^2 - zy^2 + cx
  sub r6, r12, r13
  add r6, r6, r4
  mov r7, r15

  inc r8
  jmp iter

print:
  li r2, chars
  add r2, r2, r8
  lw r2, 0(r2)
  sw r2, 0(r1)
  inc r11
  ljmp xloop

newline:
  li r2, 10
  sw r2, 0(r1)
  inc r10
  ljmp yloop

done:
  halt

chars:
  .word 32, 46, 44, 58, 59, 43, 61, 120
  .word 88, 36, 38, 35, 64, 37, 77, 77
`,
  },
  {
    id: "snake",
    name: "moving dot",
    description: "simple game - move a dot with wasd keys",
    level: "intermediate",
    source: `; ============================================
; moving dot
; ============================================
; use wasd keys to move a dot around the
; screen. uses clear screen for simplicity.
;
; concepts: input, game loop
; ============================================

.org 0x0000

.equ WIDTH     80
.equ HEIGHT    14        ; 15 rows minus 1 for help text
.equ RX_READY  0b10

main:
  ; initial position (center)
  li r10, 40             ; x
  li r11, 7              ; y

  ; hide cursor: ESC[?25l
  li r1, UART_TX
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91             ; '['
  sw r2, 0(r1)
  li r2, 63             ; '?'
  sw r2, 0(r1)
  li r2, 50             ; '2'
  sw r2, 0(r1)
  li r2, 53             ; '5'
  sw r2, 0(r1)
  li r2, 108            ; 'l'
  sw r2, 0(r1)

game_loop:
  ; clear screen
  li r1, UART_TX
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91              ; '['
  sw r2, 0(r1)
  li r2, 50              ; '2'
  sw r2, 0(r1)
  li r2, 74              ; 'J'
  sw r2, 0(r1)
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91              ; '['
  sw r2, 0(r1)
  li r2, 72              ; 'H'
  sw r2, 0(r1)

  ; print instructions
  li r3, help
pr_help:
  lw r2, 0(r3)
  cmp r2, r0
  beq draw_pos
  sw r2, 0(r1)
  inc r3
  jmp pr_help

draw_pos:
  ; print y newlines
  mov r3, r11
  inc r3                 ; offset for help line
pr_rows:
  cmp r3, r0
  beq pr_col
  li r2, 10
  sw r2, 0(r1)
  dec r3
  jmp pr_rows

pr_col:
  ; print x spaces
  mov r3, r10
pr_sp:
  cmp r3, r0
  beq pr_dot
  li r2, 32
  sw r2, 0(r1)
  dec r3
  jmp pr_sp

pr_dot:
  li r2, 79              ; 'O'
  sw r2, 0(r1)

wait_input:
  li r1, UART_STAT
  lw r2, 0(r1)
  li r3, RX_READY
  and r2, r2, r3
  beq wait_input

  li r1, UART_RX
  lw r2, 0(r1)

  ; check wasd
  li r3, 119             ; 'w'
  cmp r2, r3
  bne not_w
  cmp r11, r0
  beq game_loop          ; at top, can't go up
  dec r11
  jmp game_loop
not_w:
  li r3, 115             ; 's'
  cmp r2, r3
  bne not_s
  li r4, HEIGHT
  dec r4                 ; max y = HEIGHT - 1
  cmp r11, r4
  bge game_loop          ; at bottom, can't go down
  inc r11
  jmp game_loop
not_s:
  li r3, 97              ; 'a'
  cmp r2, r3
  bne not_a
  cmp r10, r0
  beq game_loop          ; at left, can't go left
  dec r10
  jmp game_loop
not_a:
  li r3, 100             ; 'd'
  cmp r2, r3
  bne game_loop
  li r4, WIDTH
  dec r4                 ; max x = WIDTH - 1
  cmp r10, r4
  bge game_loop          ; at right, can't go right
  inc r10
  jmp game_loop

help:
  .string "wasd to move"
`,
  },
  {
    id: "hexdump",
    name: "memory hexdump",
    description: "displays memory in hexadecimal format",
    level: "advanced",
    source: `; ============================================
; memory hexdump
; ============================================
; dumps the first 32 words of memory in hex
; format - see your own program's machine
; code!
;
; concepts: hex conversion, formatting
; ============================================

.org 0x0000

.equ DUMP_SIZE  32
.equ NEWLINE    10
.equ SPACE      32
.equ COLON      58

main:
  ; print header
  li r1, msg
  li r2, UART_TX
msg_loop:
  lw r3, 0(r1)
  cmp r3, r0
  beq start_dump
  sw r3, 0(r2)
  inc r1
  jmp msg_loop

start_dump:
  li r10, 0            ; address
  li r11, DUMP_SIZE

dump_loop:
  cmp r10, r11
  bge done

  ; new line every 8 words
  mov r1, r10
  li r2, 0b111
  and r1, r1, r2
  cmp r1, r0
  bne skip_addr

  ; newline (except first)
  cmp r10, r0
  beq no_nl
  li r1, NEWLINE
  li r2, UART_TX
  sw r1, 0(r2)
no_nl:

  ; print address
  mov r4, r10
  li r5, 4
addr_loop:
  cmp r5, r0
  beq addr_done
  srl r6, r4, 12
  li r7, 0xf
  and r6, r6, r7
  li r7, 10
  cmp r6, r7
  blt addr_dec
  li r7, 87            ; 'a' - 10
  add r6, r6, r7
  jmp addr_pr
addr_dec:
  li r7, 48            ; '0'
  add r6, r6, r7
addr_pr:
  li r7, UART_TX
  sw r6, 0(r7)
  sll r4, r4, 4
  dec r5
  jmp addr_loop

addr_done:
  li r1, COLON
  li r2, UART_TX
  sw r1, 0(r2)
  li r1, SPACE
  sw r1, 0(r2)

skip_addr:
  ; print word
  lw r4, 0(r10)
  li r5, 4
word_loop:
  cmp r5, r0
  beq word_done
  srl r6, r4, 12
  li r7, 0xf
  and r6, r6, r7
  li r7, 10
  cmp r6, r7
  blt word_dec
  li r7, 87            ; 'a' - 10
  add r6, r6, r7
  jmp word_pr
word_dec:
  li r7, 48            ; '0'
  add r6, r6, r7
word_pr:
  li r7, UART_TX
  sw r6, 0(r7)
  sll r4, r4, 4
  dec r5
  jmp word_loop

word_done:
  li r1, SPACE
  li r2, UART_TX
  sw r1, 0(r2)

  inc r10
  jmp dump_loop

done:
  li r1, NEWLINE
  li r2, UART_TX
  sw r1, 0(r2)
  halt

msg:
  .string "hexdump:\\n"
`,
  },
  {
    id: "pong",
    name: "pong",
    description: "classic pong - w/s keys",
    level: "advanced",
    source: `; ============================================
; pong - classic arcade game
; ============================================
; w/s to move left paddle
; simple AI controls right paddle
; first to miss loses!
; ============================================

.org 0x0000
jmp main

; --- interrupt handler ---
.org 0x0010
isr:
  push r1
  push r2
  push r3
  li r1, UART_RX
  lw r2, 0(r1)
  ; check 'w' (move up)
  li r3, 119
  cmp r2, r3
  bne chk_s
  li r1, p1y
  lw r2, 0(r1)
  cmp r2, r0
  beq iret
  dec r2
  sw r2, 0(r1)
  jmp iret
chk_s:
  ; check 's' (move down)
  li r3, 115
  cmp r2, r3
  bne iret
  li r1, p1y
  lw r2, 0(r1)
  li r3, 11
  cmp r2, r3
  bge iret
  inc r2
  sw r2, 0(r1)
iret:
  pop r3
  pop r2
  pop r1
  rti

; --- main program ---
main:
  li sp, $FE00
  ; setup interrupt
  li r1, isr
  li r2, IVT
  sw r1, 0(r2)

  ; hide cursor: ESC[?25l
  li r1, UART_TX
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91             ; '['
  sw r2, 0(r1)
  li r2, 63             ; '?'
  sw r2, 0(r1)
  li r2, 50             ; '2'
  sw r2, 0(r1)
  li r2, 53             ; '5'
  sw r2, 0(r1)
  li r2, 108            ; 'l'
  sw r2, 0(r1)

loop:
  ; === clear screen ===
  li r1, UART_TX
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91
  sw r2, 0(r1)
  li r2, 50
  sw r2, 0(r1)
  li r2, 74
  sw r2, 0(r1)
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91
  sw r2, 0(r1)
  li r2, 72
  sw r2, 0(r1)

  ; === draw field (15 rows) ===
  li r1, UART_TX
  li r3, p1y
  lw r3, 0(r3)           ; left paddle y
  li r4, p2y
  lw r4, 0(r4)           ; right paddle y
  li r5, 0               ; row counter
draw:
  li r6, 15
  cmp r5, r6
  bge upd

  ; left paddle (col 0)
  cmp r5, r3
  blt lp_no
  mov r6, r3
  li r7, 3
  add r6, r6, r7
  cmp r5, r6
  bge lp_no
  li r2, 91              ; '['
  jmp lp_out
lp_no:
  li r2, 32
lp_out:
  sw r2, 0(r1)

  ; middle field (76 spaces for 80-col terminal)
  li r6, 76
mid:
  cmp r6, r0
  beq rpad
  li r2, 32
  sw r2, 0(r1)
  dec r6
  jmp mid

rpad:
  ; right paddle (col 77)
  cmp r5, r4
  blt rp_no
  mov r6, r4
  li r7, 3
  add r6, r6, r7
  cmp r5, r6
  bge rp_no
  li r2, 93              ; ']'
  jmp rp_out
rp_no:
  li r2, 32
rp_out:
  sw r2, 0(r1)
  li r2, 10
  sw r2, 0(r1)
  inc r5
  jmp draw

upd:
  ; === draw ball ===
  li r2, ESC
  sw r2, 0(r1)
  li r2, 91
  sw r2, 0(r1)
  ; row
  li r3, by
  lw r3, 0(r3)
  inc r3
  li r4, 10
  cmp r3, r4
  blt br1
  li r2, 49
  sw r2, 0(r1)
  sub r3, r3, r4
br1:
  li r4, 48
  add r3, r3, r4
  sw r3, 0(r1)
  li r2, 59
  sw r2, 0(r1)
  ; col
  li r3, bx
  lw r3, 0(r3)
  inc r3
  li r4, 0
bc_t:
  li r5, 10
  cmp r3, r5
  blt bc_o
  sub r3, r3, r5
  inc r4
  jmp bc_t
bc_o:
  cmp r4, r0
  beq bc_u
  li r5, 48
  add r4, r4, r5
  sw r4, 0(r1)
bc_u:
  li r4, 48
  add r3, r3, r4
  sw r3, 0(r1)
  li r2, 72
  sw r2, 0(r1)
  li r2, 111
  sw r2, 0(r1)

  ; === update ball ===
  li r2, bx
  lw r3, 0(r2)
  li r2, by
  lw r4, 0(r2)
  li r2, dx
  lw r5, 0(r2)
  li r2, dy
  lw r6, 0(r2)
  add r3, r3, r5
  add r4, r4, r6

  ; top/bottom bounce
  cmp r4, r0
  bgt no_top
  li r4, 1
  neg r6, r6
no_top:
  li r7, 14
  cmp r4, r7
  blt no_bot
  li r4, 13
  neg r6, r6
no_bot:

  ; left paddle hit (x=1)
  li r7, 1
  cmp r3, r7
  bgt no_lp
  li r7, p1y
  lw r7, 0(r7)
  cmp r4, r7
  blt reset
  mov r8, r7
  li r9, 3
  add r8, r8, r9
  cmp r4, r8
  bge reset
  li r3, 2
  neg r5, r5
  jmp save
no_lp:

  ; right paddle hit (x=76)
  li r7, 76
  cmp r3, r7
  blt save
  li r7, p2y
  lw r7, 0(r7)
  cmp r4, r7
  blt reset
  mov r8, r7
  li r9, 3
  add r8, r8, r9
  cmp r4, r8
  bge reset
  li r3, 75
  neg r5, r5
  jmp save

reset:
  li r3, 39
  li r4, 7
  li r5, 1
  li r6, 1

save:
  li r2, bx
  sw r3, 0(r2)
  li r2, by
  sw r4, 0(r2)
  li r2, dx
  sw r5, 0(r2)
  li r2, dy
  sw r6, 0(r2)

  ; === AI: move right paddle toward ball ===
  li r2, p2y
  lw r7, 0(r2)
  inc r7                 ; paddle center
  li r3, by
  lw r3, 0(r3)
  cmp r3, r7
  beq ai_done
  blt ai_up
  ; move down
  lw r7, 0(r2)
  li r8, 11
  cmp r7, r8
  bge ai_done
  inc r7
  sw r7, 0(r2)
  jmp ai_done
ai_up:
  lw r7, 0(r2)
  cmp r7, r0
  beq ai_done
  dec r7
  sw r7, 0(r2)
ai_done:

  ; === delay ===
  li r7, 25
d1:
  li r8, 250
d2:
  dec r8
  bne d2
  dec r7
  bne d1

  ljmp loop

; --- data ---
bx: .word 39
by: .word 7
dx: .word 1
dy: .word 1
p1y: .word 6
p2y: .word 6
`,
  },
  {
    id: "typewriter",
    name: "typewriter",
    description: "interrupt-driven echo demo",
    level: "advanced",
    source: `; ============================================
; typewriter - interrupt echo demo
; ============================================
; demonstrates keyboard interrupts.
; characters you type appear instantly.
; ============================================

.org 0x0000
jmp main

.org 0x0010
isr:
  push r1
  push r2
  li r1, UART_RX
  lw r2, 0(r1)
  li r1, UART_TX
  sw r2, 0(r1)
  pop r2
  pop r1
  rti

main:
  li sp, $FE00
  li r1, isr
  li r2, IVT
  sw r1, 0(r2)
  li r1, msg
  li r2, UART_TX
pr:
  lw r3, 0(r1)
  cmp r3, r0
  beq wt
  sw r3, 0(r2)
  inc r1
  jmp pr
wt:
  jmp wt

msg:
  .string "typewriter ready...\\ntype anything:\\n"
`,
  },
  {
    id: "calc",
    name: "adder",
    description: "adds two single-digit numbers",
    level: "advanced",
    source: `; ============================================
; simple adder
; ============================================
; enter two single digits, see their sum
; ============================================

.org 0x0000
main:
  li sp, $FE00
  li r1, m1
  li r2, UART_TX
p1:
  lw r3, 0(r1)
  cmp r3, r0
  beq g1
  sw r3, 0(r2)
  inc r1
  jmp p1
g1:
  li r1, UART_STAT
w1:
  lw r2, 0(r1)
  li r3, 2
  and r2, r2, r3
  beq w1
  li r1, UART_RX
  lw r10, 0(r1)
  li r1, UART_TX
  sw r10, 0(r1)
  li r2, 48
  sub r10, r10, r2
  li r1, m2
p2:
  lw r3, 0(r1)
  cmp r3, r0
  beq g2
  li r2, UART_TX
  sw r3, 0(r2)
  inc r1
  jmp p2
g2:
  li r1, UART_STAT
w2:
  lw r2, 0(r1)
  li r3, 2
  and r2, r2, r3
  beq w2
  li r1, UART_RX
  lw r11, 0(r1)
  li r1, UART_TX
  sw r11, 0(r1)
  li r2, 48
  sub r11, r11, r2
  add r10, r10, r11
  li r1, m3
p3:
  lw r3, 0(r1)
  cmp r3, r0
  beq pr
  li r2, UART_TX
  sw r3, 0(r2)
  inc r1
  jmp p3
pr:
  li r2, UART_TX
  li r5, 10
  cmp r10, r5
  blt pd
  li r6, 49
  sw r6, 0(r2)
  sub r10, r10, r5
pd:
  li r5, 48
  add r10, r10, r5
  sw r10, 0(r2)
  li r5, 10
  sw r5, 0(r2)
  halt
m1:
  .string "a: "
m2:
  .string "\\nb: "
m3:
  .string "\\na+b="
`,
  },
  {
    id: "forth",
    name: "mini forth",
    description: "forth calculator: 3 4 + . (try it!)",
    level: "advanced",
    source: `; ============================================
; mini forth interpreter
; ============================================
; a stack-based calculator
; numbers: 0-99, ops: + - * .
; example: 3 4 + .   =>  7
; uses interrupts for keyboard input
; ============================================

.org 0x0000
jmp main

.org 0x0010
isr:
  push r1
  push r2
  push r3
  li r1, UART_RX
  lw r2, 0(r1)
  li r1, UART_TX
  sw r2, 0(r1)
  ; store in buffer
  li r1, bufptr
  lw r3, 0(r1)
  sw r2, 0(r3)
  inc r3
  sw r3, 0(r1)
  ; check for enter
  li r1, 10
  cmp r2, r1
  bne ir2
  li r1, ready
  li r2, 1
  sw r2, 0(r1)
ir2:
  pop r3
  pop r2
  pop r1
  rti

main:
  li sp, $FE00
  li r1, isr
  li r2, IVT
  sw r1, 0(r2)
  li r1, msg
  li r2, UART_TX
pm:
  lw r3, 0(r1)
  cmp r3, r0
  beq rp
  sw r3, 0(r2)
  inc r1
  jmp pm
rp:
  ; reset buffer
  li r1, bufptr
  li r2, buf
  sw r2, 0(r1)
  li r1, ready
  sw r0, 0(r1)
  ; print prompt
  li r1, UART_TX
  li r2, 62
  sw r2, 0(r1)
  li r2, 32
  sw r2, 0(r1)
wt:
  li r1, ready
  lw r2, 0(r1)
  cmp r2, r0
  beq wt
  ; process line
  li r1, UART_TX
  li r2, 10
  sw r2, 0(r1)
  li r10, buf
tk:
  lw r2, 0(r10)
  cmp r2, r0
  beq rp_jmp
  li r3, 10
  cmp r2, r3
  beq rp_jmp
  li r3, 32
  cmp r2, r3
  bne ns
  inc r10
  jmp tk
ns:
  li r3, 48
  cmp r2, r3
  blt nn
  li r3, 58
  cmp r2, r3
  blt dn
nn:
  li r3, 43
  cmp r2, r3
  bne na
  pop r4
  pop r5
  add r4, r5, r4
  push r4
  inc r10
  jmp tk
na:
  li r3, 45
  cmp r2, r3
  bne nb
  pop r4
  pop r5
  sub r4, r5, r4
  push r4
  inc r10
  jmp tk
nb:
  li r3, 42
  cmp r2, r3
  bne nc
  pop r4
  pop r5
  li r6, 0
ml:
  cmp r4, r0
  beq mx
  add r6, r6, r5
  dec r4
  jmp ml
mx:
  push r6
  inc r10
  jmp tk
nc:
  li r3, 46
  cmp r2, r3
  bne uk
  pop r4
  ; print number (0-99)
  li r5, 10
  cmp r4, r5
  blt p1
  li r5, 49
  li r1, UART_TX
  sw r5, 0(r1)
  li r5, 10
  sub r4, r4, r5
p1:
  li r5, 48
  add r4, r4, r5
  li r1, UART_TX
  sw r4, 0(r1)
  li r4, 32
  sw r4, 0(r1)
  inc r10
  jmp tk
uk:
  inc r10
  jmp tk
dn:
  li r4, 0
nm:
  lw r2, 0(r10)
  li r3, 48
  cmp r2, r3
  blt nx
  li r3, 58
  cmp r2, r3
  bge nx
  mov r5, r4
  li r6, 9
nl:
  cmp r6, r0
  beq nd
  add r4, r4, r5
  dec r6
  jmp nl
nd:
  li r3, 48
  sub r2, r2, r3
  add r4, r4, r2
  inc r10
  jmp nm
nx:
  push r4
  jmp tk
rp_jmp:
  ljmp rp
msg:
  .string "forth"
bufptr:
  .word buf
ready:
  .word 0
buf:
  .space 24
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

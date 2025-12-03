# flux-16 emulator

> a retro-futuristic 16-bit computer emulator crafted with obsessive attention to detail

flux-16 is an educational 16-bit risc computer emulator that celebrates the aesthetic of 1980s computing while embracing modern web technologies. experience the nostalgia of green phosphor crt terminals, hear the satisfaction of mechanical keyboards, and feel the joy of bare-metal programming—all from your browser.

---

## philosophy

this project embodies a simple truth: **computing was better when you could see the pixels and hear the disk drives.** when programs were small enough to understand completely. when a single person could comprehend the entire system from transistors to text editor.

> "what i cannot create, i do not understand." — richard feynman

> "perfection is achieved not when there is nothing more to add, but when there is nothing left to take away." — antoine de saint-exupéry

flux-16 is a meditation on that lost simplicity. every line of code, every animation, every design choice is intentional. code is art. minimalism is beautiful.

---

## features

### authentic retro aesthetics

- **phosphor green crt** - authentic glow, scanlines, screen curvature
- **warm-up animation** - simulates electron gun heating
- **monospace zen** - jetbrains mono and vt323 fonts
- **dark ambient palette** - easy on the eyes during late-night coding sessions
- **no skeuomorphism** - just raw computational power

### educational architecture

- **16-bit risc cpu** - simple, orthogonal instruction set
- **64k word memory** - word-addressable for simplicity
- **16 registers** - including zero register, stack pointer, link register
- **4 status flags** - zero, negative, carry, overflow
- **memory-mapped io** - uart terminal for input/output
- **interrupt system** - keyboard interrupts with vector table
- **two-pass assembler** - labels, macros, pseudo-ops

### developer experience

- **syntax-highlighted editor** - custom flux-16 assembly language support
- **live debugger** - watch registers, flags, memory in real-time
- **step-through execution** - debug one instruction at a time
- **comprehensive manual** - complete instruction reference with examples
- **instant feedback** - assemble and run in milliseconds

---

## tech stack

this is a state-of-the-art late 2025 web application:

- **typescript 5.9** - strict type safety, zero `any` types
- **react 19** - latest ui framework with strict mode
- **vite 7** - lightning-fast build tool
- **tailwind css 4** - utility-first styling with oklch colors
- **codemirror 6** - powerful code editor component
- **shadcn/ui** - beautiful accessible components
- **pnpm** - fast, disk space efficient package manager
- **eslint 9** - latest flat config format
- **prettier 3** - opinionated code formatting
- **husky + lint-staged** - pre-commit hooks for quality

---

## quick start

```bash
# install dependencies
pnpm install

# start development server
pnpm run dev

# build for production
pnpm run build

# preview production build
pnpm run preview

# run linter and type checker
pnpm run lint

# fix linting issues
pnpm run lint:fix

# format code
pnpm run format

# check formatting
pnpm run format:check

# type check only
pnpm run typecheck
```

---

## project structure

```
flux/
├── src/
│   ├── core/              # emulation layer (pure typescript)
│   │   ├── isa.ts         # instruction set architecture definition
│   │   ├── cpu.ts         # cpu emulator with fetch-decode-execute
│   │   └── assembler.ts   # two-pass assembler
│   ├── components/        # react ui components
│   │   ├── App.tsx        # main application orchestrator
│   │   ├── CodeEditor.tsx # syntax-highlighted assembly editor
│   │   ├── Terminal.tsx   # crt terminal with authentic effects
│   │   ├── Debugger.tsx   # live cpu state inspector
│   │   ├── Manual.tsx     # comprehensive programmer's guide
│   │   └── ui/            # shadcn/ui components
│   ├── hooks/             # react hooks
│   │   └── useEmulator.tsx # bridge between cpu and react
│   ├── lib/               # utilities
│   │   └── utils.ts       # helper functions
│   ├── index.css          # global styles and crt effects
│   └── main.tsx           # react entry point
├── public/                # static assets
├── MANUAL.md              # complete programmer's reference
├── README.md              # you are here
├── LICENSE                # mit license
└── package.json           # project dependencies
```

---

## architecture deep dive

### core emulation layer

**isa.ts** - the bible  
defines the complete flux-16 specification: registers, memory map, opcodes, condition codes, instruction formats. this single file documents the entire machine.

**cpu.ts** - the heart  
implements the fetch-decode-execute cycle. handles memory-mapped io, interrupts, flag updates. every operation is explicit and visible. no hidden state.

**assembler.ts** - the bridge  
two-pass assembler that parses flux-16 assembly into machine code. supports labels, pseudo-ops, macros, and helpful error messages with line numbers.

### react ui layer

**App.tsx** - the orchestrator  
coordinates editor, terminal, debugger, and sidebar. manages execution state and keyboard input routing. keeps everything in sync.

**CodeEditor.tsx** - the workshop  
codemirror-based editor with custom flux-16 syntax highlighting. features local storage persistence, copy-to-clipboard, line numbers, cursor tracking.

**Terminal.tsx** - the display  
authentic green phosphor terminal with scanlines, screen curvature, warm-up glow effect, and auto-scrolling. feels like a real vt100.

**Debugger.tsx** - the microscope  
real-time view of program counter, flags, registers, and memory. scroll-follow modes for tracking pc and sp. essential for understanding execution.

**Manual.tsx** - the teacher  
comprehensive programmer's guide rendered from markdown. complete technical reference with examples. inspired by the legendary commodore 64 manual.

### custom hook

**useEmulator.tsx** - the glue  
bridges the pure typescript cpu with react state management. handles execution loop, output buffering, throttled ui updates for smooth 60fps performance.

---

## flux-16 specifications

| feature             | specification                                     |
| ------------------- | ------------------------------------------------- |
| word size           | 16 bits                                           |
| addressable memory  | 64k words (128kb)                                 |
| registers           | 16 general-purpose (r0-r15)                       |
| status flags        | z (zero), n (negative), c (carry), v (overflow)   |
| instruction formats | 5 formats: r-type, i-type, a-type, b-type, s-type |
| opcodes             | 16 core instructions                              |
| io model            | memory-mapped uart at 0xff10-0xff12               |
| interrupts          | hardware interrupt support with ivt at 0xff00     |
| endianness          | little-endian                                     |
| special registers   | r0 (zero), r14 (sp), r15 (lr)                     |

---

## design principles

### simplicity over complexity

the isa is intentionally minimal. no pipeline, no cache, no branch prediction. just pure, understandable logic. you can hold the entire architecture in your head.

### explicitness over magic

no hidden state, no implicit behavior. every flag update is visible. every memory access is explicit. what you see is what you get.

### aesthetics matter

code should be beautiful. interfaces should be satisfying. animations should feel right. we spent as much time on the glow effect as on the cpu implementation.

### education first

this emulator exists to teach. the code is heavily documented. the manual is comprehensive. the example programs are pedagogical.

### lowercase everywhere

all comments, logs, ui text, and documentation use lowercase for aesthetic consistency. uppercase is used only where naming conventions require it (camelcase, pascalcase).

---

## code quality

### type safety

- **strict typescript** - zero `any` types, full type inference
- **jsdoc everywhere** - every public api documented
- **prop validation** - all react components use strict interfaces
- **no eslint disables** - no `@ts-ignore`, no shortcuts

### react best practices

- **proper hook dependencies** - no missing dependencies
- **cleanup functions** - all timers and listeners cleaned up
- **ref stability** - refs used correctly to avoid re-renders
- **memoization** - callbacks wrapped in usecallback where appropriate

### performance optimization

- **throttled state updates** - max 20 state updates/sec to prevent ui thrashing
- **output buffer limiting** - auto-trim to 4096 characters
- **requestanimationframe loop** - smooth 60fps execution at ~300k ops/sec
- **memory-efficient rendering** - virtualized memory viewer

### code style

- **lowercase everything** - comments, logs, ui text—all lowercase
- **descriptive naming** - no abbreviations except standard ones (pc, sp)
- **single responsibility** - each module does one thing well
- **zero hacks** - pure clean code

---

## example programs

the default program is a simple echo shell demonstrating polling-based uart io. more examples in the programmer's manual:

- interrupt-driven keyboard input
- stack manipulation and subroutines
- arithmetic and logical operations
- memory manipulation
- control flow patterns
- fibonacci sequence generator
- memory fill utilities

---

## color palette

```css
--phosphor-green: #4ade80 /* primary text and glow */ --terminal-bg: #0a0a0a
  /* near-black background */ --error-red: #ef4444 /* error states */ --warning-amber: #f59e0b
  /* warnings */ --info-cyan: #06b6d4 /* info states */;
```

all colors use oklch color space for perceptually uniform brightness and beautiful gradients.

---

## contributing

this is a passion project built with love. if you appreciate the craft and want to contribute:

1. **respect the aesthetic** - maintain the retro-futuristic vibe
2. **write beautiful code** - clarity over cleverness
3. **document everything** - future you will thank you
4. **all lowercase** - comments, logs, ui text, markdown
5. **test thoroughly** - don't break the emulation
6. **follow conventions** - use the existing patterns
7. **no unnecessary files** - every file must serve a purpose

run `pnpm run lint` before committing. pre-commit hooks will enforce formatting.

---

## learning resources

### understanding the isa

start with `src/core/isa.ts` - it's heavily commented and defines the entire machine specification.

### how the cpu works

read `src/core/cpu.ts` - the `step()` method is the heart of the emulator. follow the execution flow.

### assembly language

open the programmer's manual in the app - it contains the complete instruction reference with examples.

### react integration

study `src/hooks/useEmulator.tsx` - it shows how to bridge imperative code (the cpu) with declarative react.

---

## acknowledgments

inspired by:

- the commodore 64 and its legendary manual
- the risc-v instruction set philosophy
- the aesthetic of early unix systems
- the joy of programming in assembly language
- richard feynman's approach to understanding through creation
- antoine de saint-exupéry's philosophy of perfection

built with obsessive attention to detail by someone who believes software can be art.

---

## license

mit - build cool stuff, learn things, share knowledge.

see [LICENSE](./LICENSE) for full text.

---

_"program as if the whole world is reading your code. because someday, someone will."_

**— the flux-16 philosophy**

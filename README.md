# flux-16 emulator

**a retro-futuristic 16-bit computer emulator with a soul**

flux-16 is an educational 16-bit risc computer emulator that celebrates the aesthetic of 1980s computing while embracing modern web technologies. experience the nostalgia of green phosphor crt terminals, hear the satisfaction of mechanical keyboards, and feel the joy of bare-metal programming—all from your browser.

---

## 🎨 artistic vision

flux-16 isn't just an emulator—it's a love letter to the golden age of computing when programmers had intimate control over their machines. every pixel, every animation, every design choice is intentional:

- **retro crt aesthetics**: authentic phosphor green glow, scanlines, screen curvature
- **minimal brutalism**: no skeuomorphism, just raw computational power
- **tactile feedback**: buttons that respond, animations that satisfy
- **monospace zen**: jetbrains mono and vt323 fonts for maximum readability
- **dark ambient palette**: easy on the eyes during late-night coding sessions

this is computing as art. this is what happens when you care about craft.

---

## 🏗️ architecture

### core emulation layer (`src/core/`)

**`isa.ts`** - instruction set architecture  
defines the flux-16 specification: 16 registers, 4 flags, memory map, instruction formats, opcodes, and condition codes. this is the bible of the machine.

**`cpu.ts`** - central processing unit  
implements the fetch-decode-execute cycle with full interrupt support, memory-mapped io, and cycle-accurate flag updates. ~400 lines of pure logic.

**`assembler.ts`** - two-pass assembler  
parses flux-16 assembly into machine code. supports labels, pseudo-ops, macros, and system constants. provides helpful error messages with line numbers.

### react ui layer (`src/components/`)

**`App.tsx`** - main application orchestrator  
coordinates the editor, terminal, debugger, and sidebar. manages execution state and keyboard input routing.

**`CodeEditor.tsx`** - syntax-highlighted assembly editor  
codemirror-based editor with custom flux-16 syntax highlighting, line numbers, cursor tracking, and local storage persistence.

**`Terminal.tsx`** - crt terminal display  
authentic green phosphor terminal with scanlines, screen curvature, warm-up glow effect, and auto-scrolling.

**`Debugger.tsx`** - live state inspection  
real-time view of program counter, flags, registers, and memory. includes scroll-follow modes for tracking pc and sp.

**`Manual.tsx`** - comprehensive programmer's guide  
c64-style manual rendered from markdown. complete technical reference with examples.

### custom hook (`src/hooks/`)

**`useEmulator.tsx`** - react integration layer  
bridges the pure typescript cpu with react state management. handles execution loop, output buffering, throttled ui updates, and memory management.

---

## 🧠 technical highlights

### performance optimization

- **throttled state updates**: max 20 state updates/sec to prevent ui thrashing
- **output buffer limiting**: auto-trim to 4096 characters
- **requestanimationframe loop**: smooth 60fps execution at ~300k ops/sec
- **memory-efficient rendering**: virtualized memory viewer

### type safety

- **strict typescript**: zero `any` types, full type inference
- **jsdoc everywhere**: every public api is documented
- **prop validation**: all react components use strict interfaces

### react best practices

- **proper hook dependencies**: no eslint warnings
- **cleanup functions**: all timers and listeners cleaned up
- **ref stability**: refs used correctly to avoid re-renders
- **memoization**: callbacks wrapped in useCallback where appropriate

### code style

- **lowercase everything**: comments, logs, ui text—all lowercase for aesthetic consistency
- **descriptive naming**: no abbreviations except standard ones (pc, sp, etc.)
- **single responsibility**: each module does one thing well
- **zero hacks**: no `@ts-ignore`, no eslint disables, pure clean code

---

## 🎯 flux-16 specifications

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

## 💚 design philosophy

### simplicity over complexity

the isa is intentionally minimal. no pipeline, no cache, no branch prediction. just pure, understandable logic. you can hold the entire architecture in your head.

### explicitness over magic

no hidden state, no implicit behavior. every flag update is visible. every memory access is explicit. what you see is what you get.

### aesthetics matter

code should be beautiful. interfaces should be satisfying. animations should feel right. we spent as much time on the glow effect as on the cpu implementation.

### education first

this emulator exists to teach. the code is heavily documented. the manual is comprehensive. the example programs are pedagogical.

---

## 🚀 getting started

```bash
# install dependencies
pnpm install

# start dev server
pnpm run dev

# build for production
pnpm run build

# check types
pnpm run tsc
```

---

## 📚 example programs

the default program is a simple echo shell demonstrating polling-based uart io. more examples in the programmer's manual:

- interrupt-driven keyboard input
- stack manipulation and subroutines
- arithmetic and logical operations
- memory manipulation
- control flow patterns

---

## 🛠️ tech stack

- **typescript 5.7** - type-safe javascript
- **react 19** - ui framework
- **vite** - build tool
- **tailwind css** - utility-first styling
- **codemirror 6** - code editor
- **shadcn/ui** - component primitives
- **lucide-react** - icon system

---

## 🎓 learning resources

### understanding the isa

start with `src/core/isa.ts` - it's heavily commented and defines the entire machine specification.

### how the cpu works

read `src/core/cpu.ts` - the `step()` method is the heart of the emulator. follow the execution flow.

### assembly language

open the programmer's manual in the app - it contains the complete instruction reference with examples.

### react integration

study `src/hooks/useEmulator.tsx` - it shows how to bridge imperative code (the cpu) with declarative react.

---

## 🎨 color palette

```css
--phosphor-green: #4ade80 /* primary text and glow */ --terminal-bg: #0a0a0a
  /* near-black background */ --error-red: #ef4444 /* error states */ --warning-amber: #f59e0b
  /* warnings */ --info-cyan: #06b6d4 /* info states */;
```

---

## 🤝 contributing

this is a passion project built with love. if you appreciate the craft and want to contribute:

1. **respect the aesthetic** - maintain the retro-futuristic vibe
2. **write beautiful code** - clarity over cleverness
3. **document everything** - future you will thank you
4. **all lowercase** - comments, logs, ui text
5. **test thoroughly** - don't break the emulation

---

## 📜 license

mit - build cool stuff, learn things, share knowledge

---

## 💭 philosophy

> "computing was better when you could see the pixels and hear the disk drives. when programs were small enough to understand completely. when a single person could comprehend the entire system from transistors to text editor. flux-16 is a meditation on that lost simplicity."

---

## 🙏 acknowledgments

inspired by:

- the commodore 64 and its legendary manual
- the risc-v instruction set philosophy
- the aesthetic of early unix systems
- the joy of programming in assembly language

built with obsessive attention to detail by someone who believes software can be art.

---

_"program as if the whole world is reading your code. because someday, someone will."_

**— the flux-16 philosophy**

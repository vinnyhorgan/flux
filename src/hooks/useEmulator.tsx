import { useCallback, useEffect, useRef, useState } from "react";

import { assemble } from "../core/assembler";
import { CPU, type CPUState } from "../core/cpu";

/**
 * cpu execution speed configuration
 * 5000 instructions per frame at 60fps = ~300k ops/sec
 * this provides smooth execution while maintaining ui responsiveness
 */
const INSTRUCTIONS_PER_FRAME = 5000;

/**
 * emulator state and control hook
 * provides a clean react interface to the cpu emulator
 *
 * features:
 * - automatic state synchronization
 * - throttled ui updates for performance
 * - output buffer management
 * - error handling
 * - keyboard input integration
 * - breakpoint support
 *
 * @returns emulator control interface and current state
 */
export const useEmulator = () => {
  // lazy initialization - cpu is created once and never changes
  const cpuRef = useRef<CPU>(new CPU());
  const cpu = cpuRef.current;

  const [state, setState] = useState<CPUState>(() => cpu.getState());
  const [output, setOutput] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [breakpoints, setBreakpoints] = useState<Set<number>>(new Set());
  const lastStateUpdateRef = useRef(0);

  const syncState = useCallback(() => {
    const cpu = cpuRef.current;

    // handle output - always process immediately
    if (cpu.stdout.length > 0) {
      const newChars = cpu.stdout.splice(0);
      setOutput((prev) => {
        const combined = [...prev, ...newChars];
        return combined.length > 4096 ? combined.slice(-4096) : combined;
      });
    }

    // throttle state updates to max once per 50ms
    const now = Date.now();
    if (now - lastStateUpdateRef.current > 50) {
      setState(cpu.getState());
      lastStateUpdateRef.current = now;
    }
  }, []);

  // main execution loop
  useEffect(() => {
    if (!isRunning || cpu.halted) return;

    let frameId: number;

    const tick = () => {
      if (cpu.halted) {
        syncState();
        setIsRunning(false);
        setState(cpu.getState());
        return;
      }

      try {
        for (let i = 0; i < INSTRUCTIONS_PER_FRAME; i++) {
          if (cpu.halted) break;

          // check breakpoint before executing
          if (breakpoints.has(cpu.pc)) {
            syncState();
            setIsRunning(false);
            setState(cpu.getState());
            return;
          }

          cpu.step();
        }

        // always sync output after execution batch - must happen before checking halt
        if (cpu.stdout.length > 0) {
          const newChars = cpu.stdout.splice(0);
          setOutput((prev) => {
            const combined = [...prev, ...newChars];
            return combined.length > 4096 ? combined.slice(-4096) : combined;
          });
        }

        if (cpu.halted) {
          // program finished - force final state update
          setState(cpu.getState());
          setIsRunning(false);
        } else {
          // throttle state updates
          const now = Date.now();
          if (now - lastStateUpdateRef.current > 50) {
            setState(cpu.getState());
            lastStateUpdateRef.current = now;
          }
          frameId = requestAnimationFrame(tick);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError("runtime error: " + message);
        setIsRunning(false);
      }
    };

    // run first tick immediately to avoid one-frame delay
    tick();

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [isRunning, cpu, breakpoints, syncState]);

  const run = useCallback(() => {
    if (!cpu.halted) {
      setIsRunning(true);
    }
  }, [cpu]);

  const pause = useCallback(() => {
    setIsRunning(false);
    syncState();
  }, [syncState]);

  /**
   * executes a single instruction step
   * immediately syncs output and state (no throttling)
   * useful for debugging and manual stepping
   */
  const step = useCallback(() => {
    if (cpu.halted) return;
    try {
      cpu.step();

      // force immediate state sync when stepping (no throttle)
      if (cpu.stdout.length > 0) {
        const newChars = cpu.stdout.splice(0);
        setOutput((prev) => {
          const combined = [...prev, ...newChars];
          return combined.length > 4096 ? combined.slice(-4096) : combined;
        });
      }
      setState(cpu.getState());
      lastStateUpdateRef.current = Date.now();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    }
  }, [cpu]);

  /**
   * resets the cpu and clears all state
   * stops execution if running
   */
  const reset = useCallback(() => {
    pause();
    cpu.reset();
    setOutput([]);
    setState(cpu.getState());
    setError(null);
  }, [pause, cpu]);

  /**
   * assembles source code and loads it into cpu
   * automatically resets cpu before loading
   * @param source - assembly source code
   * @returns true on success, false on error (error set in state)
   */
  const compileAndLoad = useCallback(
    (source: string): boolean => {
      try {
        reset();
        const binary = assemble(source);
        cpu.load(binary);
        setState(cpu.getState());
        setError(null);
        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        return false;
      }
    },
    [reset, cpu]
  );

  /**
   * sends a character to the cpu's input buffer
   * triggers a keyboard interrupt (vector 1)
   * @param char - ascii character code
   */
  const inputKey = useCallback(
    (char: number): void => {
      cpu.stdin.push(char);
      cpu.triggerInterrupt(1);
    },
    [cpu]
  );

  /**
   * clears the terminal output buffer
   * does not affect cpu state or memory
   */
  const clearOutput = useCallback(() => {
    setOutput([]);
  }, []);

  /**
   * toggles a breakpoint at the specified address
   */
  const toggleBreakpoint = useCallback((addr: number) => {
    setBreakpoints((prev) => {
      const next = new Set(prev);
      if (next.has(addr)) {
        next.delete(addr);
      } else {
        next.add(addr);
      }
      return next;
    });
  }, []);

  /**
   * clears all breakpoints
   */
  const clearBreakpoints = useCallback(() => {
    setBreakpoints(new Set());
  }, []);

  useEffect(() => {
    return () => {
      setIsRunning(false);
    };
  }, []);

  return {
    cpu,
    state,
    output,
    error,
    isRunning,
    breakpoints,
    run,
    pause,
    step,
    reset,
    compileAndLoad,
    inputKey,
    clearOutput,
    toggleBreakpoint,
    clearBreakpoints,
  };
};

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
 *
 * @returns emulator control interface and current state
 */
export const useEmulator = () => {
  const cpuRef = useRef<CPU>(new CPU());

  const [state, setState] = useState<CPUState>(() => cpuRef.current.getState());
  const [output, setOutput] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const lastOutputLengthRef = useRef(0);
  const lastStateUpdateRef = useRef(0);

  const syncState = useCallback(() => {
    const cpu = cpuRef.current;

    // handle output - always process immediately
    if (cpu.stdout.length > 0) {
      const newChars = cpu.stdout.splice(0);

      setOutput((prev) => {
        const combined = [...prev, ...newChars];
        const trimmed = combined.length > 4096 ? combined.slice(-4096) : combined;

        if (trimmed.length === lastOutputLengthRef.current) {
          return prev;
        }
        lastOutputLengthRef.current = trimmed.length;
        return trimmed;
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
    if (!isRunning || cpuRef.current.halted) return;

    let frameId: number;

    const tick = () => {
      const cpu = cpuRef.current;
      if (cpu.halted) {
        setIsRunning(false);
        return;
      }

      try {
        for (let i = 0; i < INSTRUCTIONS_PER_FRAME; i++) {
          if (cpu.halted) break;
          cpu.step();
        }
        syncState();

        if (!cpu.halted) {
          frameId = requestAnimationFrame(tick);
        } else {
          setIsRunning(false);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError("runtime error: " + message);
        setIsRunning(false);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [isRunning, syncState]);

  const run = useCallback(() => {
    if (!cpuRef.current.halted) {
      setIsRunning(true);
    }
  }, []);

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
    const cpu = cpuRef.current;
    if (cpu.halted) return;
    try {
      cpu.step();

      // force immediate state sync when stepping (no throttle)
      if (cpu.stdout.length > 0) {
        const newChars = cpu.stdout.splice(0);

        setOutput((prev) => {
          const combined = [...prev, ...newChars];
          const trimmed = combined.length > 4096 ? combined.slice(-4096) : combined;
          lastOutputLengthRef.current = trimmed.length;
          return trimmed;
        });
      }
      setState(cpu.getState());
      lastStateUpdateRef.current = Date.now();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    }
  }, []);

  /**
   * resets the cpu and clears all state
   * stops execution if running
   */
  const reset = useCallback(() => {
    pause();
    cpuRef.current.reset();
    setOutput([]);
    setState(cpuRef.current.getState());
    setError(null);
  }, [pause]);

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
        cpuRef.current.load(binary);
        setState(cpuRef.current.getState());
        setError(null);
        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        return false;
      }
    },
    [reset]
  );

  /**
   * sends a character to the cpu's input buffer
   * triggers a keyboard interrupt (vector 1)
   * @param char - ascii character code
   */
  const inputKey = useCallback((char: number): void => {
    cpuRef.current.stdin.push(char);
    cpuRef.current.triggerInterrupt(1);
  }, []);

  useEffect(() => {
    return () => {
      setIsRunning(false);
    };
  }, []);

  return {
    cpu: cpuRef.current,
    state,
    output,
    error,
    isRunning,
    run,
    pause,
    step,
    reset,
    compileAndLoad,
    inputKey,
  };
};

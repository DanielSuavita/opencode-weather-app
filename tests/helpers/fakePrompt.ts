import type { Prompt } from "../../src/presentation/input.ts";

export function createFakePrompt(answers: Array<string | null>): Prompt {
  const queue = [...answers];

  return {
    ask: async (): Promise<string | null> => queue.shift() ?? null,
    isClosed: (): boolean => false,
    close: (): void => {},
  };
}

export interface CapturedLogs<T> {
  result: T;
  logs: string[];
}

export async function captureLogs<T>(
  fn: () => Promise<T>,
): Promise<CapturedLogs<T>> {
  const originalLog = console.log;
  const logs: string[] = [];

  console.log = (...args: unknown[]) => {
    logs.push(args.map((arg) => String(arg)).join(" "));
  };

  try {
    const result = await fn();
    return { result, logs };
  } finally {
    console.log = originalLog;
  }
}

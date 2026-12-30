import { createInterface } from "node:readline/promises";
import { showError, showMessage } from "./output.ts";

export interface Prompt {
  ask(question: string): Promise<string | null>;
  isClosed(): boolean;
  close(): void;
}

export function createPrompt(): Prompt {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: Boolean(process.stdin.isTTY && process.stdout.isTTY),
  });
  const bufferedLines: string[] = [];
  const waiting: Array<(line: string | null) => void> = [];
  let closed = false;

  rl.on("line", (line) => {
    const resolve = waiting.shift();

    if (resolve) {
      resolve(line);
    } else {
      bufferedLines.push(line);
    }
  });

  rl.on("close", () => {
    closed = true;

    if (waiting.length > 0) {
      process.stdout.write("\n");
    }

    while (waiting.length > 0) {
      waiting.shift()?.(null);
    }
  });

  rl.on("SIGINT", () => {
    process.stdout.write("\n");
    rl.close();
    process.exit(0);
  });

  return {
    ask(question: string): Promise<string | null> {
      if (bufferedLines.length > 0) {
        process.stdout.write(question);
        return Promise.resolve(bufferedLines.shift() ?? "");
      }

      if (closed) {
        return Promise.resolve(null);
      }

      rl.setPrompt(question);
      rl.prompt();

      return new Promise((resolve) => {
        waiting.push(resolve);
      });
    },
    isClosed(): boolean {
      return closed && bufferedLines.length === 0;
    },
    close(): void {
      if (!closed) {
        rl.close();
      }
    },
  };
}

export function parseNumberedChoice(raw: string, max: number): number | null {
  const trimmed = raw.trim();

  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const value = Number(trimmed);

  if (!Number.isSafeInteger(value) || value < 0 || value > max) {
    return null;
  }

  return value;
}

export async function chooseFromList(
  prompt: Prompt,
  count: number,
  question: string,
  cancelMessage: string,
): Promise<number | null> {
  while (true) {
    const answer = await prompt.ask(question);

    if (answer === null) {
      return null;
    }

    const choice = parseNumberedChoice(answer, count);

    if (choice === null) {
      showError(
        `  Opción no válida. Elige un número entre 0 y ${count}.`,
      );
      continue;
    }

    if (choice === 0) {
      showMessage(`  ${cancelMessage}`);
      return null;
    }

    return choice - 1;
  }
}

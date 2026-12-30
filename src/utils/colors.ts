export type AnsiColor = "cyan" | "yellow" | "green" | "red";

const CODES: Record<AnsiColor, string> = {
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  red: "\x1b[31m",
};

const RESET = "\x1b[39m";

export function supportsColor(): boolean {
  if (process.env.NO_COLOR) {
    return false;
  }

  const forceColor = process.env.FORCE_COLOR;

  if (forceColor !== undefined) {
    return forceColor !== "0";
  }

  if (process.env.TERM === "dumb") {
    return false;
  }

  return Boolean(process.stdout.isTTY);
}

export function paint(text: string, color: AnsiColor): string {
  if (!supportsColor()) {
    return text;
  }

  return `${CODES[color]}${text}${RESET}`;
}

export function cyan(text: string): string {
  return paint(text, "cyan");
}

export function yellow(text: string): string {
  return paint(text, "yellow");
}

export function green(text: string): string {
  return paint(text, "green");
}

export function red(text: string): string {
  return paint(text, "red");
}

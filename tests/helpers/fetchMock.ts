export type FetchHandler = (input: unknown, init?: unknown) => Promise<Response>;

let originalFetch: typeof globalThis.fetch | undefined;
let requestHandler: FetchHandler = async () =>
  new Response(null, { status: 204 });
let lastUrlValue: URL | undefined;

function toUrl(input: unknown): URL | undefined {
  if (input instanceof URL) {
    return input;
  }

  if (input instanceof Request) {
    return new URL(input.url);
  }

  if (typeof input === "string") {
    try {
      return new URL(input);
    } catch {
      return undefined;
    }
  }

  return undefined;
}

export function installFetchMock(): void {
  originalFetch = globalThis.fetch;
  lastUrlValue = undefined;
  requestHandler = async () => new Response(null, { status: 204 });

  globalThis.fetch = (async (input: unknown, init?: unknown) => {
    lastUrlValue = toUrl(input);
    return requestHandler(input, init);
  }) as typeof globalThis.fetch;
}

export function uninstallFetchMock(): void {
  if (originalFetch) {
    globalThis.fetch = originalFetch;
    originalFetch = undefined;
  }
}

export function mockJsonResponse(status: number, body: unknown): void {
  requestHandler = async () =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
}

export function mockRawResponse(status: number, body: string): void {
  requestHandler = async () => new Response(body, { status });
}

export function mockFetchError(error: unknown): void {
  requestHandler = async () => {
    throw error;
  };
}

export function getLastRequestUrl(): URL | undefined {
  return lastUrlValue;
}

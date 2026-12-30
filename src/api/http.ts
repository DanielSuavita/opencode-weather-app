import { REQUEST_TIMEOUT_MS } from "../utils/constants.ts";

export class OpenMeteoError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "OpenMeteoError";
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTimeoutOrAbort(error: unknown): boolean {
  return (
    isRecord(error) &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  );
}

export async function requestJson(url: URL): Promise<unknown> {
  let response: Response;

  try {
    response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "weather-cli/1.0",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (isTimeoutOrAbort(error)) {
      throw new OpenMeteoError(
        "la solicitud tardó demasiado; inténtalo de nuevo",
        { cause: error },
      );
    }

    throw new OpenMeteoError(
      "no se pudo conectar con OpenMeteo; revisa tu conexión a internet",
      { cause: error },
    );
  }

  if (!response.ok) {
    throw new OpenMeteoError(
      `OpenMeteo respondió con un error (HTTP ${response.status})`,
    );
  }

  try {
    return await response.json();
  } catch (error) {
    if (isTimeoutOrAbort(error)) {
      throw new OpenMeteoError(
        "la solicitud tardó demasiado; inténtalo de nuevo",
        { cause: error },
      );
    }

    throw new OpenMeteoError("la respuesta de OpenMeteo no es válida", {
      cause: error,
    });
  }
}

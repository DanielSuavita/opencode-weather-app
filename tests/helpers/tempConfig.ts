import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export interface TempConfigEnv {
  dir: string;
  file: string;
  cleanup: () => Promise<void>;
}

export async function setupTempConfig(): Promise<TempConfigEnv> {
  const previous = process.env.WEATHER_CLI_CONFIG_FILE;
  const dir = await mkdtemp(join(tmpdir(), "weather-cli-tests-"));
  const file = join(dir, "config.json");
  process.env.WEATHER_CLI_CONFIG_FILE = file;

  return {
    dir,
    file,
    cleanup: async () => {
      if (previous === undefined) {
        delete process.env.WEATHER_CLI_CONFIG_FILE;
      } else {
        process.env.WEATHER_CLI_CONFIG_FILE = previous;
      }

      await rm(dir, { recursive: true, force: true });
    },
  };
}

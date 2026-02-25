import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

export interface CliConfig {
  version: string;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  outputFormat: 'json' | 'table' | 'plain';
  colors: boolean;
  timestamps: boolean;
  defaultTimeout: number;
  apiBaseUrl: string;
  customFields: Record<string, unknown>;
}

export const DEFAULT_CONFIG: CliConfig = {
  version: '1.0.0',
  logLevel: 'info',
  outputFormat: 'plain',
  colors: true,
  timestamps: false,
  defaultTimeout: 30000,
  apiBaseUrl: '',
  customFields: {},
};

const CONFIG_DIR = '.cli-tool';
const CONFIG_FILE = 'config.json';

function deepMerge<T extends object>(target: T, source: Partial<T>): T {
  const result = { ...target } as Record<string, unknown>;
  for (const key of Object.keys(source) as (keyof T)[]) {
    const sourceVal = source[key];
    if (sourceVal === undefined) {
      continue;
    }
    const targetVal = result[key as string];
    if (
      sourceVal !== null &&
      typeof sourceVal === 'object' &&
      !Array.isArray(sourceVal) &&
      targetVal !== null &&
      typeof targetVal === 'object' &&
      !Array.isArray(targetVal)
    ) {
      result[key as string] = deepMerge(
        targetVal as Record<string, unknown>,
        sourceVal as Record<string, unknown>
      );
    } else {
      result[key as string] = sourceVal;
    }
  }
  return result as T;
}

export function getConfigPath(): string {
  const home = os.homedir();
  return path.join(home, CONFIG_DIR, CONFIG_FILE);
}

export function getConfig(): CliConfig {
  const configPath = getConfigPath();
  try {
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error(
        `Config file is malformed at ${configPath}: root must be an object`
      );
    }
    return deepMerge(
      { ...DEFAULT_CONFIG },
      parsed as Partial<CliConfig>
    ) as CliConfig;
  } catch (err) {
    const error = err as NodeJS.ErrnoException;
    if (error.code === 'ENOENT') {
      return { ...DEFAULT_CONFIG };
    }
    if (error instanceof SyntaxError) {
      throw new Error(
        `Config file is malformed at ${configPath}: ${error.message}`
      );
    }
    throw err;
  }
}

export function setConfig(updates: Partial<CliConfig>): CliConfig {
  const current = getConfig();
  const merged = deepMerge(current, updates);
  const configPath = getConfigPath();
  const configDir = path.dirname(configPath);
  fs.mkdirSync(configDir, { recursive: true });
  const tmpPath = `${configPath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(merged, null, 2), 'utf-8');
  fs.renameSync(tmpPath, configPath);
  return merged;
}

export function resetConfig(): CliConfig {
  const configPath = getConfigPath();
  try {
    fs.unlinkSync(configPath);
  } catch (err) {
    const error = err as NodeJS.ErrnoException;
    if (error.code !== 'ENOENT') {
      throw err;
    }
  }
  return { ...DEFAULT_CONFIG };
}

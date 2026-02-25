import chalk from 'chalk';

export interface Logger {
  info(message: string, ...args: unknown[]): void;
  success(message: string, ...args: unknown[]): void;
  warning(message: string, ...args: unknown[]): void;
  error(message: string, ...args: unknown[]): void;
  debug(message: string, ...args: unknown[]): void;
}

let timestampsEnabled: boolean = process.env.LOGGER_TIMESTAMP === 'true';

function getTimestamp(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `[${hh}:${mm}:${ss}]`;
}

function formatPrefix(prefix: string): string {
  return timestampsEnabled ? `${getTimestamp()} ${prefix}` : prefix;
}

export const logger: Logger = {
  info(message: string, ...args: unknown[]): void {
    console.log(formatPrefix(chalk.cyan.bold('[INFO]')), message, ...args);
  },
  success(message: string, ...args: unknown[]): void {
    console.log(formatPrefix(chalk.green.bold('[SUCCESS]')), message, ...args);
  },
  warning(message: string, ...args: unknown[]): void {
    console.log(formatPrefix(chalk.yellow.bold('[WARNING]')), message, ...args);
  },
  error(message: string, ...args: unknown[]): void {
    console.error(formatPrefix(chalk.red.bold('[ERROR]')), message, ...args);
  },
  debug(message: string, ...args: unknown[]): void {
    if (process.env.DEBUG === 'true') {
      console.log(formatPrefix(chalk.dim('[DEBUG]')), message, ...args);
    }
  },
};

export function setTimestamp(enabled: boolean): void {
  timestampsEnabled = enabled;
}

import chalk from 'chalk';
import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * Custom error class for CLI-specific errors.
 * Carries an exit code so process.exit can reflect the failure type.
 *
 * Exit code conventions:
 *  1 — General error
 *  2 — Misuse / invalid arguments
 *  3 — File/IO error
 *  4 — Validation error
 */
export class CLIError extends Error {
  public readonly exitCode: number;

  constructor(message: string, exitCode: number = 1) {
    super(message);
    this.name = 'CLIError';
    this.exitCode = exitCode;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Formats and displays an error to stderr using Chalk, then exits the process.
 *
 * - CLIError instances use their own exitCode
 * - Unknown/generic errors exit with code 1
 * - In verbose mode (DEBUG=true env var), prints the full stack trace
 */
export function handleError(error: unknown): never {
  let message: string;
  let exitCode: number;

  if (error instanceof CLIError) {
    message = error.message;
    exitCode = error.exitCode;
  } else if (error instanceof Error) {
    message = error.message;
    exitCode = 1;
  } else {
    message = String(error);
    exitCode = 1;
  }

  process.stderr.write(chalk.red.bold('✖ Error: ') + chalk.red(message) + '\n');

  if (process.env['DEBUG'] === 'true' && error instanceof Error && error.stack) {
    process.stderr.write(chalk.dim(error.stack) + '\n');
  }

  process.exit(exitCode);
}

/**
 * Validates that a file path exists and is accessible.
 * Throws CLIError (exitCode 3) if the path does not exist or is not readable.
 *
 * @param filePath - Absolute or relative file path to validate
 * @param label - Human-readable label used in error messages (e.g. "Config file")
 * @returns Resolved absolute path if valid
 */
export function validateFilePath(
  filePath: string,
  label: string = 'File'
): string {
  const resolved = path.resolve(filePath);

  try {
    fs.accessSync(resolved, fs.constants.R_OK);
  } catch {
    throw new CLIError(
      `${label} not found or not readable: "${resolved}"`,
      3
    );
  }

  return resolved;
}

/**
 * Validates that a string value is non-empty (not blank/whitespace-only).
 * Throws CLIError (exitCode 4) if the value is empty.
 *
 * @param value - The string to validate
 * @param label - Human-readable label used in error messages (e.g. "Name")
 * @returns The trimmed string if valid
 */
export function validateNonEmpty(
  value: string,
  label: string = 'Value'
): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new CLIError(`${label} must not be empty.`, 4);
  }
  return trimmed;
}

/**
 * Validates that a value is one of the allowed choices.
 * Throws CLIError (exitCode 2) if the value is not in the allowed list.
 * Case-insensitive by default.
 *
 * @param value - The value to validate
 * @param choices - Array of allowed string values
 * @param label - Human-readable label used in error messages (e.g. "Format")
 * @param caseSensitive - Whether comparison is case-sensitive (default: false)
 * @returns The original value if valid
 */
export function validateChoice(
  value: string,
  choices: readonly string[],
  label: string = 'Option',
  caseSensitive: boolean = false
): string {
  const normalize = (s: string): string =>
    caseSensitive ? s : s.toLowerCase();
  const normalizedValue = normalize(value);
  const isValid = choices.some((c) => normalize(c) === normalizedValue);

  if (!isValid) {
    throw new CLIError(
      `Invalid ${label} "${value}". Must be one of: ${choices.map((c) => `"${c}"`).join(', ')}.`,
      2
    );
  }

  return value;
}

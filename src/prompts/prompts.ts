import inquirer, { type QuestionCollection } from 'inquirer';
import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * Thrown when the user cancels a prompt (e.g. Ctrl+C).
 */
export class UserCancelledError extends Error {
  constructor(message: string = 'User cancelled the operation') {
    super(message);
    this.name = 'UserCancelledError';
  }
}

function isCancellation(error: unknown): boolean {
  if (error instanceof Error) {
    return (
      error.name === 'ExitPromptError' ||
      error.message.includes('User force closed') ||
      error.message.includes('cancelled')
    );
  }
  return false;
}

/**
 * Prompts the user for a yes/no confirmation.
 * @param message - Prompt message
 * @param defaultValue - Default value when user presses Enter (default: false)
 * @returns The chosen boolean
 * @throws UserCancelledError when user cancels (e.g. Ctrl+C)
 */
export async function confirmPrompt(
  message: string,
  defaultValue: boolean = false
): Promise<boolean> {
  try {
    const result = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'value',
        message,
        default: defaultValue,
      },
    ] as QuestionCollection<{ value: boolean }>);
    return result.value;
  } catch (error) {
    if (isCancellation(error)) {
      throw new UserCancelledError();
    }
    throw error;
  }
}

/**
 * Prompts the user for a single-line text input.
 * @param message - Prompt message
 * @param options - Optional defaultValue, validate, transformer
 * @returns The entered string
 * @throws UserCancelledError when user cancels
 */
export async function inputPrompt(
  message: string,
  options?: {
    defaultValue?: string;
    validate?: (
      value: string
    ) => boolean | string | Promise<boolean | string>;
    transformer?: (value: string) => string;
  }
): Promise<string> {
  try {
    const question: Record<string, unknown> = {
      type: 'input',
      name: 'value',
      message,
    };
    if (options?.defaultValue !== undefined) {
      question.default = options.defaultValue;
    }
    if (options?.validate !== undefined) {
      question.validate = options.validate;
    }
    if (options?.transformer !== undefined) {
      question.transformer = options.transformer;
    }
    const result = await inquirer.prompt([question] as QuestionCollection<{
      value: string;
    }>);
    return result.value;
  } catch (error) {
    if (isCancellation(error)) {
      throw new UserCancelledError();
    }
    throw error;
  }
}

/**
 * Prompts the user to select one option from a list.
 * @param message - Prompt message
 * @param choices - Array of choice objects or strings (strings become { name, value })
 * @param options - Optional defaultValue, pageSize
 * @returns The selected value (type T)
 * @throws UserCancelledError when user cancels
 */
export async function selectPrompt<T = string>(
  message: string,
  choices: Array<
    | { name: string; value: T; disabled?: boolean | string }
    | string
  >,
  options?: { defaultValue?: T; pageSize?: number }
): Promise<T> {
  const normalizedChoices = choices.map(
    (choice): { name: string; value: T } =>
      typeof choice === 'string'
        ? ({ name: choice, value: choice as unknown as T } as {
            name: string;
            value: T;
          })
        : ({ name: choice.name, value: choice.value, disabled: choice.disabled } as {
            name: string;
            value: T;
            disabled?: boolean | string;
          })
  );
  try {
    const result = await inquirer.prompt([
      {
        type: 'list',
        name: 'value',
        message,
        choices: normalizedChoices,
        default: options?.defaultValue,
        pageSize: options?.pageSize,
      },
    ] as QuestionCollection<{ value: T }>);
    return result.value;
  } catch (error) {
    if (isCancellation(error)) {
      throw new UserCancelledError();
    }
    throw error;
  }
}

/**
 * Prompts the user to select multiple options from a list.
 * @param message - Prompt message
 * @param choices - Array of choice objects or strings; objects may have checked
 * @param options - Optional validate, pageSize, minChoices
 * @returns Array of selected values (type T[])
 * @throws UserCancelledError when user cancels
 */
export async function multiSelectPrompt<T = string>(
  message: string,
  choices: Array<
    | {
        name: string;
        value: T;
        checked?: boolean;
        disabled?: boolean | string;
      }
    | string
  >,
  options?: {
    validate?: (selected: T[]) => boolean | string;
    pageSize?: number;
    minChoices?: number;
  }
): Promise<T[]> {
  const normalizedChoices = choices.map(
    (choice): { name: string; value: T; checked?: boolean; disabled?: boolean | string } =>
      typeof choice === 'string'
        ? { name: choice, value: choice as unknown as T }
        : {
            name: choice.name,
            value: choice.value,
            checked: choice.checked,
            disabled: choice.disabled,
          }
  );
  const minChoices = options?.minChoices;
  const builtInValidate = (selected: T[]): boolean | string => {
    if (minChoices !== undefined && selected.length < minChoices) {
      return `Please select at least ${minChoices} option(s).`;
    }
    if (options?.validate) {
      return options.validate(selected);
    }
    return true;
  };
  try {
    const result = await inquirer.prompt([
      {
        type: 'checkbox',
        name: 'value',
        message,
        choices: normalizedChoices,
        validate: builtInValidate,
        pageSize: options?.pageSize,
      },
    ] as QuestionCollection<{ value: T[] }>);
    return result.value;
  } catch (error) {
    if (isCancellation(error)) {
      throw new UserCancelledError();
    }
    throw error;
  }
}

/**
 * Prompts the user for a password (masked input).
 * @param message - Prompt message
 * @param options - Optional mask character (default '*'), validate
 * @returns The entered password string
 * @throws UserCancelledError when user cancels
 */
export async function passwordPrompt(
  message: string,
  options?: {
    mask?: string | boolean;
    validate?: (
      value: string
    ) => boolean | string | Promise<boolean | string>;
  }
): Promise<string> {
  try {
    const question: Record<string, unknown> = {
      type: 'password',
      name: 'value',
      message,
      mask: options?.mask ?? '*',
    };
    if (options?.validate !== undefined) {
      question.validate = options.validate;
    }
    const result = await inquirer.prompt([question] as QuestionCollection<{
      value: string;
    }>);
    return result.value;
  } catch (error) {
    if (isCancellation(error)) {
      throw new UserCancelledError();
    }
    throw error;
  }
}

/**
 * Prompts the user for a file path, with optional existence and extension validation.
 * @param message - Prompt message
 * @param options - Optional defaultValue, mustExist, allowedExtensions
 * @returns The resolved absolute path
 * @throws UserCancelledError when user cancels
 */
export async function filePathPrompt(
  message: string,
  options?: {
    defaultValue?: string;
    mustExist?: boolean;
    allowedExtensions?: string[];
  }
): Promise<string> {
  const validate = (value: string): boolean | string => {
    const resolved = path.resolve(value);
    if (options?.mustExist === true && !fs.existsSync(resolved)) {
      return `Path does not exist: ${resolved}`;
    }
    if (
      options?.allowedExtensions !== undefined &&
      options.allowedExtensions.length > 0
    ) {
      const ext = path.extname(resolved).toLowerCase();
      const allowed = options.allowedExtensions.map((e) =>
        e.startsWith('.') ? e.toLowerCase() : `.${e.toLowerCase()}`
      );
      if (!allowed.includes(ext)) {
        return `File must have one of these extensions: ${allowed.join(', ')}`;
      }
    }
    return true;
  };
  const raw = await inputPrompt(message, {
    defaultValue: options?.defaultValue,
    validate,
  });
  return path.resolve(raw);
}

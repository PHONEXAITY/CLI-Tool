import type { Command } from 'commander';
import chalk from 'chalk';
import {
  getConfig,
  setConfig,
  resetConfig,
  type CliConfig,
} from '../config/configManager';
import {
  handleError,
  CLIError,
  validateNonEmpty,
} from '../utils/errorHandler';
import { confirmPrompt } from '../prompts';

const TOP_LEVEL_KEYS: (keyof CliConfig)[] = [
  'version',
  'logLevel',
  'outputFormat',
  'colors',
  'timestamps',
  'defaultTimeout',
  'apiBaseUrl',
  'customFields',
];

function getConfigValue(config: CliConfig, key: string): unknown {
  if (key === 'customFields') {
    return config.customFields;
  }
  if (TOP_LEVEL_KEYS.includes(key as keyof CliConfig)) {
    return config[key as keyof CliConfig];
  }
  if (Object.prototype.hasOwnProperty.call(config.customFields, key)) {
    return config.customFields[key];
  }
  return undefined;
}

function parseValue(value: string): string | number | boolean {
  const trimmed = value.trim();
  if (trimmed === 'true') {
    return true;
  }
  if (trimmed === 'false') {
    return false;
  }
  const num = Number(trimmed);
  if (!Number.isNaN(num) && String(num) === trimmed) {
    return num;
  }
  return value;
}

function setConfigValue(
  key: string,
  value: string | number | boolean
): Partial<CliConfig> {
  if (key === 'customFields') {
    throw new CLIError('Cannot set "customFields" directly. Use a custom key.');
  }
  if (TOP_LEVEL_KEYS.includes(key as keyof CliConfig) && key !== 'customFields') {
    const updates: Partial<CliConfig> = {};
    if (key === 'logLevel') {
      const allowed = ['debug', 'info', 'warn', 'error'];
      const v = String(value).toLowerCase();
      if (!allowed.includes(v)) {
        throw new CLIError(`logLevel must be one of: ${allowed.join(', ')}`);
      }
      updates.logLevel = v as CliConfig['logLevel'];
    } else if (key === 'outputFormat') {
      const allowed = ['json', 'table', 'plain'];
      const v = String(value).toLowerCase();
      if (!allowed.includes(v)) {
        throw new CLIError(`outputFormat must be one of: ${allowed.join(', ')}`);
      }
      updates.outputFormat = v as CliConfig['outputFormat'];
    } else if (key === 'colors' || key === 'timestamps') {
      updates[key] = Boolean(value);
    } else if (key === 'defaultTimeout') {
      const n = Number(value);
      if (Number.isNaN(n) || n < 0) {
        throw new CLIError('defaultTimeout must be a non-negative number');
      }
      updates.defaultTimeout = n;
    } else if (key === 'version' || key === 'apiBaseUrl') {
      (updates as Record<string, unknown>)[key] = String(value);
    }
    return updates;
  }
  const config = getConfig();
  return {
    customFields: { ...config.customFields, [key]: value },
  };
}

function getAllEntries(config: CliConfig): Array<{ key: string; value: unknown }> {
  const entries: Array<{ key: string; value: unknown }> = [];
  for (const k of TOP_LEVEL_KEYS) {
    if (k === 'customFields') {
      for (const [ck, cv] of Object.entries(config.customFields)) {
        entries.push({ key: `customFields.${ck}`, value: cv });
      }
    } else {
      entries.push({ key: k, value: config[k] });
    }
  }
  return entries;
}

function registerGetSubcommand(configCmd: Command): void {
  configCmd
    .command('get <key>')
    .description('Get a configuration value by key')
    .action(async (key: string) => {
      try {
        const k = validateNonEmpty(key, 'Key');
        const config = getConfig();
        const value = getConfigValue(config, k);
        if (value === undefined || value === null) {
          console.log(
            chalk.yellow('No value set for key: ') + chalk.bold(k)
          );
        } else {
          const display =
            typeof value === 'object'
              ? JSON.stringify(value)
              : String(value);
          console.log(
            chalk.green('✔') +
              ' ' +
              chalk.bold(k) +
              chalk.gray(' = ') +
              chalk.cyan(display)
          );
        }
      } catch (err) {
        handleError(err);
      }
    });
}

function registerSetSubcommand(configCmd: Command): void {
  configCmd
    .command('set <key> <value>')
    .description('Set a configuration value')
    .action(async (key: string, value: string) => {
      try {
        const k = validateNonEmpty(key, 'Key');
        const parsed = parseValue(value);
        const updates = setConfigValue(k, parsed);
        setConfig(updates);
        const display =
          typeof parsed === 'object' ? JSON.stringify(parsed) : String(parsed);
        console.log(
          chalk.green('✔ Config updated: ') +
            chalk.bold(k) +
            chalk.gray(' = ') +
            chalk.cyan(display)
        );
      } catch (err) {
        handleError(err);
      }
    });
}

function registerListSubcommand(configCmd: Command): void {
  configCmd
    .command('list')
    .description('List all configuration values')
    .action(async () => {
      try {
        const config = getConfig();
        const entries = getAllEntries(config);
        if (entries.length === 0) {
          console.log(chalk.yellow('No configuration values set.'));
          return;
        }
        console.log(chalk.bold.underline('Current Configuration:'));
        for (const { key, value } of entries) {
          const display =
            typeof value === 'object' ? JSON.stringify(value) : String(value);
          console.log(
            chalk.gray(`  ${key}`) + chalk.gray(' = ') + chalk.cyan(display)
          );
        }
      } catch (err) {
        handleError(err);
      }
    });
}

function registerResetSubcommand(configCmd: Command): void {
  configCmd
    .command('reset')
    .description('Reset all configuration to defaults')
    .action(async () => {
      try {
        const confirmed = await confirmPrompt(
          '⚠ This will reset ALL configuration to defaults. Are you sure?',
          false
        );
        if (!confirmed) {
          console.log(chalk.yellow('Reset cancelled.'));
          return;
        }
        resetConfig();
        console.log(
          chalk.green('✔ Configuration has been reset to defaults.')
        );
      } catch (err) {
        handleError(err);
      }
    });
}

export function registerConfigCommand(program: Command): void {
  const configCmd = program
    .command('config')
    .description('Manage CLI configuration settings');

  registerGetSubcommand(configCmd);
  registerSetSubcommand(configCmd);
  registerListSubcommand(configCmd);
  registerResetSubcommand(configCmd);
}

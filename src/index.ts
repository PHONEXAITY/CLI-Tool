#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { logger } from './utils/logger';
import { createInitCommand } from './commands/init';
import { registerConfigCommand } from './commands/config';

// Load package.json (CommonJS)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pkg = require('../package.json') as {
  name: string;
  version: string;
  description: string;
};

const program = new Command();

program
  .name(pkg.name)
  .version(pkg.version, '-V, --version', 'Output the current version')
  .description(pkg.description)
  .option('-v, --verbose', 'Enable verbose/debug output', false)
  .option('--no-color', 'Disable colored terminal output');

program.addCommand(createInitCommand());
registerConfigCommand(program);

// Unknown command handler
program.on('command:*', (operands: string[]) => {
  const unknown = operands[0];
  console.error(
    chalk.red(`\n  error: unknown command '${unknown}'\n`) +
      chalk.dim(
        `  Run '${pkg.name} --help' for a list of available commands.\n`
      )
  );
  process.exitCode = 1;
});

// Process-level error guards
process.on('uncaughtException', (err: Error) => {
  logger.error(`Uncaught exception: ${err.message}`);
  if (process.env['NODE_ENV'] !== 'production') {
    console.error(err.stack);
  }
  process.exit(1);
});

process.on('unhandledRejection', (reason: unknown) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  logger.error(`Unhandled rejection: ${message}`);
  process.exit(1);
});

// Entry point
(async () => {
  await program.parseAsync(process.argv);

  const opts = program.opts<{ verbose: boolean; color: boolean }>();

  if (opts.verbose) {
    process.env['DEBUG'] = 'true';
  }

  if (opts.color === false) {
    chalk.level = 0;
  }
})().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  logger.error(`Fatal: ${message}`);
  process.exit(1);
});

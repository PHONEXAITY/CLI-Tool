import { Command } from 'commander';
import chalk from 'chalk';
import * as path from 'node:path';
import {
  getConfigPath,
  setConfig,
  type CliConfig,
} from '../config/configManager';
import { logger } from '../utils/logger';
import { fileExists } from '../utils/fileUtils';
import {
  confirmPrompt,
  inputPrompt,
  selectPrompt,
  UserCancelledError,
} from '../prompts';
import {
  startSpinner,
  succeedSpinner,
  failSpinner,
} from '../utils/spinner';
import { validateNonEmpty } from '../utils/errorHandler';

interface InitOptions {
  yes?: boolean;
  name?: string;
}

interface InitConfig {
  projectName: string;
  outputFormat: 'json' | 'table' | 'plain';
  verbose: boolean;
}

function configExists(): Promise<boolean> {
  return fileExists(getConfigPath());
}

function buildConfigUpdates(init: InitConfig): Partial<CliConfig> {
  return {
    outputFormat: init.outputFormat,
    logLevel: init.verbose ? 'debug' : 'info',
    customFields: {
      projectName: init.projectName,
    },
  };
}

export function createInitCommand(): Command {
  const command = new Command('init');

  command
    .description('Initialize a new project configuration interactively')
    .option('-y, --yes', 'Skip prompts and use default values')
    .option('--name <name>', 'Project name (skips that prompt)')
    .action(async (options: InitOptions) => {
      await runInit(options);
    });

  return command;
}

async function runInit(options: InitOptions): Promise<void> {
  try {
    const configPath = getConfigPath();

    const exists = await configExists();
    if (exists) {
      const overwrite = await confirmPrompt(
        'A config already exists. Overwrite?',
        false
      );
      if (!overwrite) {
        logger.info('Init cancelled. Config left unchanged.');
        return;
      }
    }

    let projectName: string;
    let outputFormat: 'json' | 'table' | 'plain';
    let verbose: boolean;

    if (options.yes === true) {
      projectName = path.basename(process.cwd());
      outputFormat = 'plain';
      verbose = false;
    } else {
      const defaultName = path.basename(process.cwd());
      const nameInput =
        options.name !== undefined
          ? options.name.trim()
          : await inputPrompt('Project name', { defaultValue: defaultName });
      projectName = validateNonEmpty(nameInput, 'Project name');

      outputFormat = await selectPrompt<'json' | 'table' | 'plain'>(
        'Output format',
        [
          { name: 'JSON', value: 'json' },
          { name: 'Table', value: 'table' },
          { name: 'Plain text', value: 'plain' },
        ],
        { defaultValue: 'plain' }
      );

      verbose = await confirmPrompt('Enable verbose output?', false);
    }

    const initConfig: InitConfig = {
      projectName,
      outputFormat,
      verbose,
    };

    const spinner = startSpinner('Writing configuration...');
    try {
      setConfig(buildConfigUpdates(initConfig));
      succeedSpinner(spinner, 'Configuration written successfully');
    } catch (err) {
      failSpinner(spinner, 'Failed to write configuration');
      throw err;
    }

    console.log('');
    console.log(chalk.bold.cyan('✔ Project initialized!'));
    console.log('');
    console.log(`  ${chalk.dim('Project:')}  ${chalk.white(initConfig.projectName)}`);
    console.log(`  ${chalk.dim('Format:')}   ${chalk.white(initConfig.outputFormat)}`);
    console.log(`  ${chalk.dim('Verbose:')}  ${chalk.white(initConfig.verbose ? 'yes' : 'no')}`);
    console.log('');
    console.log(chalk.dim(`Config saved to: ${configPath}`));
  } catch (err: unknown) {
    if (err instanceof UserCancelledError) {
      logger.info('Init cancelled.');
      return;
    }
    const message = err instanceof Error ? err.message : String(err);
    logger.error(`Init failed: ${message}`);
    process.exit(1);
  }
}

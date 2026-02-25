import ora from 'ora';

export type SpinnerInstance = ReturnType<typeof ora>;

export function startSpinner(text: string): SpinnerInstance {
  const spinner = ora({
    text,
    isSilent: !process.stdout.isTTY && process.env.NODE_ENV !== 'test',
  });
  spinner.start();
  return spinner;
}

export function stopSpinner(spinner: SpinnerInstance): void {
  spinner.stop();
}

export function succeedSpinner(spinner: SpinnerInstance, text?: string): void {
  spinner.succeed(text);
}

export function failSpinner(spinner: SpinnerInstance, text?: string): void {
  spinner.fail(text);
}

export function updateSpinner(spinner: SpinnerInstance, text: string): void {
  spinner.text = text;
}

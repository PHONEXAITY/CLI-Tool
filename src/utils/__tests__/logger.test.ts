import { logger, setTimestamp } from '../logger';

jest.mock('chalk', () => {
  const identity = (s: string): string => s;
  return {
    __esModule: true,
    default: {
      cyan: { bold: identity },
      green: { bold: identity },
      yellow: { bold: identity },
      red: { bold: identity },
      dim: identity,
    },
  };
});

const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

describe('logger', () => {
  const savedDebug = process.env.DEBUG;

  afterEach(() => {
    logSpy.mockClear();
    errorSpy.mockClear();
    setTimestamp(false);
    process.env.DEBUG = savedDebug;
  });

  it('info() writes to stdout with [INFO] prefix', () => {
    logger.info('hello');
    expect(logSpy).toHaveBeenCalledWith('[INFO]', 'hello');
  });

  it('success() writes to stdout with [SUCCESS] prefix', () => {
    logger.success('done');
    expect(logSpy).toHaveBeenCalledWith('[SUCCESS]', 'done');
  });

  it('warning() writes to stdout with [WARNING] prefix', () => {
    logger.warning('careful');
    expect(logSpy).toHaveBeenCalledWith('[WARNING]', 'careful');
  });

  it('error() writes to stderr with [ERROR] prefix', () => {
    logger.error('failed');
    expect(errorSpy).toHaveBeenCalledWith('[ERROR]', 'failed');
  });

  it('debug() only outputs when process.env.DEBUG === "true"', () => {
    process.env.DEBUG = 'true';
    logger.debug('debug msg');
    expect(logSpy).toHaveBeenCalledWith('[DEBUG]', 'debug msg');
  });

  it('debug() does NOT output when DEBUG is not set', () => {
    delete process.env.DEBUG;
    logger.debug('debug msg');
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('timestamp is prepended when setTimestamp(true) is called', () => {
    setTimestamp(true);
    logger.info('with time');
    expect(logSpy).toHaveBeenCalledTimes(1);
    const firstArg = logSpy.mock.calls[0][0] as string;
    expect(firstArg).toMatch(/^\[\d{2}:\d{2}:\d{2}\] \[INFO\]$/);
    expect(logSpy.mock.calls[0][1]).toBe('with time');
  });

  it('timestamp is NOT prepended when setTimestamp(false) is called', () => {
    setTimestamp(false);
    logger.info('no time');
    expect(logSpy).toHaveBeenCalledWith('[INFO]', 'no time');
  });

  it('additional args are logged alongside message', () => {
    logger.info('count', 1, { foo: 'bar' });
    expect(logSpy).toHaveBeenCalledWith('[INFO]', 'count', 1, { foo: 'bar' });
  });
});

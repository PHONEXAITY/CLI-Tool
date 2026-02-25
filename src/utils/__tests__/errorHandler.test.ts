import * as path from 'node:path';
import {
  CLIError,
  handleError,
  validateFilePath,
  validateNonEmpty,
  validateChoice,
} from '../errorHandler';

describe('CLIError', () => {
  it('should be an instance of Error', () => {
    const err = new CLIError('something went wrong');
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(CLIError);
  });

  it('should have name "CLIError"', () => {
    const err = new CLIError('test');
    expect(err.name).toBe('CLIError');
  });

  it('should default exitCode to 1', () => {
    const err = new CLIError('test');
    expect(err.exitCode).toBe(1);
  });

  it('should accept a custom exitCode', () => {
    const err = new CLIError('file missing', 3);
    expect(err.exitCode).toBe(3);
    expect(err.message).toBe('file missing');
  });

  it('should maintain proper prototype chain', () => {
    const err = new CLIError('chain test');
    expect(Object.getPrototypeOf(err)).toBe(CLIError.prototype);
  });
});

describe('handleError', () => {
  let processExitSpy: jest.SpyInstance;
  let stderrSpy: jest.SpyInstance;

  beforeEach(() => {
    processExitSpy = jest
      .spyOn(process, 'exit')
      .mockImplementation((() => {}) as never);
    stderrSpy = jest.spyOn(process.stderr, 'write').mockImplementation(() => true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete process.env['DEBUG'];
  });

  it('should call process.exit with CLIError exitCode', () => {
    const err = new CLIError('bad input', 2);
    handleError(err);
    expect(processExitSpy).toHaveBeenCalledWith(2);
  });

  it('should call process.exit with 1 for generic Error', () => {
    handleError(new Error('oops'));
    expect(processExitSpy).toHaveBeenCalledWith(1);
  });

  it('should call process.exit with 1 for unknown thrown value', () => {
    handleError('string error');
    expect(processExitSpy).toHaveBeenCalledWith(1);
  });

  it('should write to stderr', () => {
    handleError(new CLIError('visible error'));
    expect(stderrSpy).toHaveBeenCalled();
    const output = stderrSpy.mock.calls.flat().join('');
    expect(output).toContain('visible error');
  });

  it('should print stack trace when DEBUG=true', () => {
    process.env['DEBUG'] = 'true';
    const err = new Error('debug mode');
    handleError(err);
    const output = stderrSpy.mock.calls.flat().join('');
    expect(output).toContain('Error: debug mode');
  });
});

describe('validateFilePath', () => {
  it('should return resolved absolute path for a valid file', () => {
    const thisFile = __filename;
    const result = validateFilePath(thisFile, 'Test file');
    expect(path.isAbsolute(result)).toBe(true);
    expect(result).toBe(path.resolve(thisFile));
  });

  it('should throw CLIError with exitCode 3 for a non-existent file', () => {
    expect(() =>
      validateFilePath('/non/existent/file.txt', 'Config')
    ).toThrow(CLIError);
    try {
      validateFilePath('/non/existent/file.txt', 'Config');
    } catch (e) {
      expect(e).toBeInstanceOf(CLIError);
      expect((e as CLIError).exitCode).toBe(3);
      expect((e as CLIError).message).toContain('Config');
    }
  });

  it('should include the resolved path in the error message', () => {
    try {
      validateFilePath('missing.json', 'Schema');
    } catch (e) {
      expect((e as CLIError).message).toContain('missing.json');
    }
  });
});

describe('validateNonEmpty', () => {
  it('should return trimmed value for a valid string', () => {
    expect(validateNonEmpty('  hello  ', 'Name')).toBe('hello');
  });

  it('should throw CLIError with exitCode 4 for empty string', () => {
    expect(() => validateNonEmpty('', 'Name')).toThrow(CLIError);
    try {
      validateNonEmpty('', 'Name');
    } catch (e) {
      expect((e as CLIError).exitCode).toBe(4);
    }
  });

  it('should throw CLIError for whitespace-only string', () => {
    expect(() => validateNonEmpty('   ', 'Field')).toThrow(CLIError);
  });

  it('should include label in error message', () => {
    try {
      validateNonEmpty('', 'Username');
    } catch (e) {
      expect((e as CLIError).message).toContain('Username');
    }
  });
});

describe('validateChoice', () => {
  const choices = ['json', 'yaml', 'toml'] as const;

  it('should return the value when it is a valid choice', () => {
    expect(validateChoice('json', choices, 'Format')).toBe('json');
  });

  it('should be case-insensitive by default', () => {
    expect(validateChoice('JSON', choices, 'Format')).toBe('JSON');
    expect(validateChoice('YAML', choices, 'Format')).toBe('YAML');
  });

  it('should throw CLIError with exitCode 2 for an invalid choice', () => {
    expect(() => validateChoice('xml', choices, 'Format')).toThrow(CLIError);
    try {
      validateChoice('xml', choices, 'Format');
    } catch (e) {
      expect((e as CLIError).exitCode).toBe(2);
    }
  });

  it('should include invalid value and valid choices in error message', () => {
    try {
      validateChoice('csv', choices, 'Format');
    } catch (e) {
      const msg = (e as CLIError).message;
      expect(msg).toContain('csv');
      expect(msg).toContain('json');
      expect(msg).toContain('yaml');
      expect(msg).toContain('toml');
    }
  });

  it('should be case-sensitive when caseSensitive=true', () => {
    expect(() =>
      validateChoice('JSON', choices, 'Format', true)
    ).toThrow(CLIError);
    expect(validateChoice('json', choices, 'Format', true)).toBe('json');
  });
});

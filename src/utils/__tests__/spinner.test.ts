import {
  startSpinner,
  stopSpinner,
  succeedSpinner,
  failSpinner,
  updateSpinner,
} from '../spinner';

const mockStart = jest.fn();
const mockStop = jest.fn();
const mockSucceed = jest.fn();
const mockFail = jest.fn();

const createMockSpinner = (): { start: jest.Mock; stop: jest.Mock; succeed: jest.Mock; fail: jest.Mock; text: string } => {
  const inst = {
    text: '',
    start: mockStart,
    stop: mockStop,
    succeed: mockSucceed,
    fail: mockFail,
  };
  mockStart.mockReturnValue(inst);
  mockStop.mockReturnValue(inst);
  mockSucceed.mockReturnValue(inst);
  mockFail.mockReturnValue(inst);
  return inst;
};

jest.mock('ora', () => jest.fn(() => createMockSpinner()));

describe('spinner', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('startSpinner creates and starts an ora instance with given text', () => {
    const spinner = startSpinner('Loading...');
    expect(require('ora')).toHaveBeenCalledWith(
      expect.objectContaining({ text: 'Loading...' })
    );
    expect(mockStart).toHaveBeenCalled();
    expect(spinner).toBeDefined();
  });

  it('stopSpinner calls .stop() on the instance', () => {
    const spinner = startSpinner('x');
    stopSpinner(spinner);
    expect(mockStop).toHaveBeenCalled();
  });

  it('succeedSpinner calls .succeed() with optional text', () => {
    const spinner = startSpinner('x');
    succeedSpinner(spinner, 'Done');
    expect(mockSucceed).toHaveBeenCalledWith('Done');
  });

  it('failSpinner calls .fail() with optional text', () => {
    const spinner = startSpinner('x');
    failSpinner(spinner, 'Failed');
    expect(mockFail).toHaveBeenCalledWith('Failed');
  });

  it('updateSpinner updates the .text property', () => {
    const spinner = startSpinner('old');
    expect((spinner as { text: string }).text).toBe('');
    updateSpinner(spinner, 'new');
    expect((spinner as { text: string }).text).toBe('new');
  });
});

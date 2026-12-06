import {
  debounce,
  formatTimestamp,
  generateId,
  retryWithBackoff,
  sleep,
  throttle,
} from '../lib/utils';

describe('utils', () => {
  describe('debounce', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('delays execution until wait elapses', () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 100);
      debounced('a');
      expect(fn).not.toHaveBeenCalled();
      vi.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledWith('a');
    });

    it('only executes the last call in a burst', () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 100);
      debounced('first');
      vi.advanceTimersByTime(50);
      debounced('second');
      vi.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith('second');
    });
  });

  describe('throttle', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('executes immediately then suppresses calls within the limit', () => {
      const fn = vi.fn();
      const throttled = throttle(fn, 1000);
      throttled('a');
      throttled('b');
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith('a');
      vi.advanceTimersByTime(1000);
      throttled('c');
      expect(fn).toHaveBeenCalledTimes(2);
      expect(fn).toHaveBeenLastCalledWith('c');
    });
  });

  describe('formatTimestamp', () => {
    it('returns "Just now" for recent timestamps', () => {
      expect(formatTimestamp(new Date().toISOString())).toBe('Just now');
    });

    it('returns minutes ago', () => {
      const d = new Date(Date.now() - 5 * 60000).toISOString();
      expect(formatTimestamp(d)).toBe('5m ago');
    });

    it('returns hours ago', () => {
      const d = new Date(Date.now() - 3 * 3600000).toISOString();
      expect(formatTimestamp(d)).toBe('3h ago');
    });

    it('returns days ago', () => {
      const d = new Date(Date.now() - 2 * 86400000).toISOString();
      expect(formatTimestamp(d)).toBe('2d ago');
    });

    it('returns a locale date for old timestamps', () => {
      const d = new Date(Date.now() - 30 * 86400000).toISOString();
      expect(formatTimestamp(d)).not.toContain('ago');
    });
  });

  describe('generateId', () => {
    it('generates unique string ids', () => {
      const a = generateId();
      const b = generateId();
      expect(typeof a).toBe('string');
      expect(a).not.toBe(b);
    });
  });

  describe('sleep', () => {
    it('resolves after the given delay', async () => {
      const start = Date.now();
      await sleep(20);
      expect(Date.now() - start).toBeGreaterThanOrEqual(15);
    });
  });

  describe('retryWithBackoff', () => {
    it('returns result on first success', async () => {
      const fn = vi.fn().mockResolvedValue('ok');
      await expect(retryWithBackoff(fn, 3, 1)).resolves.toBe('ok');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('retries on failure and eventually succeeds', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new Error('fail1'))
        .mockRejectedValueOnce(new Error('fail2'))
        .mockResolvedValue('recovered');
      await expect(retryWithBackoff(fn, 3, 1)).resolves.toBe('recovered');
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('throws the last error after exhausting retries', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('always fails'));
      await expect(retryWithBackoff(fn, 2, 1)).rejects.toThrow('always fails');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('handles zero/negative maxRetries by attempting once', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('nope'));
      await expect(retryWithBackoff(fn, 0, 1)).rejects.toThrow('nope');
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });
});

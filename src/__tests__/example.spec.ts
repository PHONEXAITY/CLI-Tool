describe('Jest Configuration', () => {
  it('should be configured correctly', () => {
    expect(true).toBe(true);
  });

  it('should support TypeScript types', () => {
    const value: string = 'hello';
    expect(value).toBe('hello');
  });
});

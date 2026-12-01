import {
  normalizeOptionalBooleanEnvValue,
  normalizeOptionalCsvEnvValue,
  normalizeOptionalEnvValue,
  normalizeRequiredEnvValue,
  stripWrappingQuotes,
} from './env.helper';

describe('env.helper', () => {
  it('strips matching wrapper quotes and trims whitespace', () => {
    expect(stripWrappingQuotes(' "hello" ')).toBe('hello');
    expect(stripWrappingQuotes(" 'world' ")).toBe('world');
  });

  it('keeps plain values unchanged', () => {
    expect(stripWrappingQuotes('http://localhost:3000')).toBe(
      'http://localhost:3000',
    );
  });

  it('normalizes optional empty values to undefined', () => {
    expect(normalizeOptionalEnvValue('""')).toBeUndefined();
    expect(normalizeOptionalEnvValue(" '' ")).toBeUndefined();
    expect(normalizeOptionalEnvValue('   ')).toBeUndefined();
  });

  it('preserves non-string values for zod preprocess compatibility', () => {
    expect(normalizeRequiredEnvValue(undefined)).toBeUndefined();
    expect(normalizeOptionalEnvValue(null)).toBeNull();
  });

  it('normalizes optional boolean values from common env formats', () => {
    expect(normalizeOptionalBooleanEnvValue('true')).toBe(true);
    expect(normalizeOptionalBooleanEnvValue('0')).toBe(false);
    expect(normalizeOptionalBooleanEnvValue('')).toBeUndefined();
  });

  it('splits optional CSV env values into trimmed arrays', () => {
    expect(
      normalizeOptionalCsvEnvValue(
        ' https://doanhkhoa.me , https://staging.doanhkhoa.me ',
      ),
    ).toEqual(['https://doanhkhoa.me', 'https://staging.doanhkhoa.me']);
    expect(normalizeOptionalCsvEnvValue('')).toBeUndefined();
  });
});

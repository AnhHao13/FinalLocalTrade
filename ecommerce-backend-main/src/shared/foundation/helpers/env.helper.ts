export const stripWrappingQuotes = (value: string) => {
  const trimmed = value.trim();

  if (trimmed.length < 2) {
    return trimmed;
  }

  const firstChar = trimmed[0];
  const lastChar = trimmed[trimmed.length - 1];
  const hasMatchingQuotes =
    (firstChar === '"' && lastChar === '"') ||
    (firstChar === "'" && lastChar === "'");

  return hasMatchingQuotes ? trimmed.slice(1, -1).trim() : trimmed;
};

export const normalizeRequiredEnvValue = (value: unknown) => {
  if (typeof value !== 'string') {
    return value;
  }

  return stripWrappingQuotes(value);
};

export const normalizeOptionalEnvValue = (value: unknown) => {
  const normalizedValue = normalizeRequiredEnvValue(value);

  if (normalizedValue === '') {
    return undefined;
  }

  return normalizedValue;
};

const TRUE_ENV_VALUES = new Set(['1', 'true', 'yes', 'on']);
const FALSE_ENV_VALUES = new Set(['0', 'false', 'no', 'off']);

export const normalizeOptionalBooleanEnvValue = (value: unknown) => {
  const normalizedValue = normalizeOptionalEnvValue(value);

  if (typeof normalizedValue !== 'string') {
    return normalizedValue;
  }

  const loweredValue = normalizedValue.toLowerCase();

  if (TRUE_ENV_VALUES.has(loweredValue)) {
    return true;
  }

  if (FALSE_ENV_VALUES.has(loweredValue)) {
    return false;
  }

  return normalizedValue;
};

export const normalizeOptionalCsvEnvValue = (value: unknown) => {
  const normalizedValue = normalizeOptionalEnvValue(value);

  if (typeof normalizedValue !== 'string') {
    return normalizedValue;
  }

  return normalizedValue
    .split(',')
    .map((item) => stripWrappingQuotes(item).trim())
    .filter(Boolean);
};

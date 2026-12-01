/**
 * Normalize arbitrary values to types accepted by RedisService.
 *
 * RedisService serializes objects to JSON and primitive values to strings.
 * Returning an empty string for nullish values keeps write semantics explicit
 * while avoiding unsafe casts in callers.
 */
export const toRedisStorableValue = (
  value: unknown,
): string | number | boolean | object => {
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value;
  }

  return value === null || value === undefined ? '' : (value as object);
};

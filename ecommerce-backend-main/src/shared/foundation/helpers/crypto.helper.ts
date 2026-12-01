import { randomBytes, randomInt } from 'crypto';

/**
 * Generate a 6-digit OTP code.
 * Uses cryptographically secure random numbers.
 */
export const generateOTP = (): string => {
  return randomInt(0, 1000000).toString().padStart(6, '0');
};

/**
 * Generate a random password that satisfies the PASSWORD_REGEX constraint.
 * Contains: uppercase, lowercase, digit, special char.
 * @param length Password length (default: 12)
 */
export const generateRandomPassword = (length = 12): string => {
  const minLength = 8;
  const effectiveLength = Math.max(length, minLength);

  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lower = 'abcdefghijklmnopqrstuvwxyz';
  const digits = '0123456789';
  const special = '!@#$%^&*';
  const all = upper + lower + digits + special;

  // Ensure at least one of each required character type
  const required = [
    upper[randomInt(0, upper.length)],
    lower[randomInt(0, lower.length)],
    digits[randomInt(0, digits.length)],
    special[randomInt(0, special.length)],
  ];

  // Fill remaining with random chars
  const remaining = Array.from(
    randomBytes(effectiveLength - required.length),
  ).map((b) => all[b % all.length]);

  // Shuffle using Fisher-Yates
  const chars = [...required, ...remaining];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
};

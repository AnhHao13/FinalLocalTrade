import z from 'zod';

/**
 * Password strength regex
 *
 * Requires:
 * - At least one lowercase letter
 * - At least one uppercase letter
 * - At least one digit
 * - At least one special character (@$!%*?&)
 * - 6-100 characters total
 */
export const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{6,100}$/;

const DANGEROUS_HTML = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /javascript:/gi,
  /on\w+\s*=/gi,
  /data:/gi,
  /<iframe/gi,
  /<object/gi,
  /<embed/gi,
];

function stripDangerous(str: string): string {
  let result = str;
  for (const pattern of DANGEROUS_HTML) {
    result = result.replace(pattern, '');
  }
  return result;
}

export const zodSanitize = {
  email: () =>
    z
      .string()
      .email()
      .transform((v) => v.trim().toLowerCase()),

  string: (maxLength = 500) =>
    z
      .string()
      .max(maxLength)
      .transform((v) => stripDangerous(v.trim())),

  phone: () =>
    z
      .string()
      .transform((v) => v.replace(/[\s\-()]/g, ''))
      .refine(
        (v) => /^(\+?\d{9,15}|0[1-9]\d{8,10})$/.test(v),
        'Validation.InvalidPhone',
      ),

  uuid: () =>
    z
      .string()
      .uuid()
      .transform((v) => v.toLowerCase()),

  int: (min?: number, max?: number) => {
    let schema = z.coerce.number().int();
    if (min !== undefined) schema = schema.min(min);
    if (max !== undefined) schema = schema.max(max);
    return schema;
  },

  password: (minLength = 6) => z.string().min(minLength).max(100),

  strongPassword: () =>
    z
      .string()
      .min(6)
      .max(100)
      .regex(PASSWORD_REGEX, 'Validation.PasswordTooWeak'),
};

export const emailSchema = zodSanitize.email();
export const safeStringSchema = zodSanitize.string();
export const phoneSchema = zodSanitize.phone();
export const uuidSchema = zodSanitize.uuid();
export const passwordSchema = zodSanitize.strongPassword();

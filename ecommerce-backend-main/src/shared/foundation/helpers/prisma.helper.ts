import { Prisma } from 'generated/prisma/client';

/**
 * Type guard: checks if an error is a Prisma known request error.
 */
export function isPrismaKnownError(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  const code =
    typeof error === 'object' && error !== null
      ? (error as Record<string, unknown>).code
      : undefined;

  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof code === 'string'
  );
}

/**
 * Type guard: unique constraint violation (P2002).
 */
export function isUniqueConstraintPrismaError(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return isPrismaKnownError(error) && error.code === 'P2002';
}

/**
 * Type guard: record not found (P2025).
 */
export function isNotFoundPrismaError(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return isPrismaKnownError(error) && error.code === 'P2025';
}

/**
 * Type guard: foreign key constraint violation (P2003).
 */
export function isForeignKeyConstraintPrismaError(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return isPrismaKnownError(error) && error.code === 'P2003';
}

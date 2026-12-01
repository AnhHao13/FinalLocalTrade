import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { UserStatus } from 'src/shared/foundation';
import { zodSanitize } from 'src/shared/foundation';

/**
 * Admin update user — all fields optional.
 * Does not include password (use separate endpoint) or email (immutable after creation).
 */
export const UpdateUserRequestSchema = z
  .object({
    name: z.string().min(1).max(100).optional(),
    phoneNumber: zodSanitize.phone().optional(),
    avatar: z.string().nullable().optional(),
    roleId: z.number().positive().optional(),
    roleIds: z.array(z.number().positive()).min(1).optional(),
    status: z
      .enum([UserStatus.ACTIVE, UserStatus.INACTIVE, UserStatus.BLOCKED])
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.roleId !== undefined && data.roleIds !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Validation.Invalid',
        path: ['roleIds'],
      });
    }
  })
  .strict();

export type UpdateUserRequestType = z.infer<typeof UpdateUserRequestSchema>;

export class UpdateUserRequestDto extends createZodDto(
  UpdateUserRequestSchema,
) {}

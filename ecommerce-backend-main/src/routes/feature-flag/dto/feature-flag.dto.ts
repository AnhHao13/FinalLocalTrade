import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

const UpdateFeatureFlagSchema = z.object({
  isEnabled: z.boolean(),
});

const FeatureFlagKeyParamSchema = z.object({
  key: z.string().min(1).max(100),
});

export class UpdateFeatureFlagDto extends createZodDto(UpdateFeatureFlagSchema) {}
export class FeatureFlagKeyParamDto extends createZodDto(FeatureFlagKeyParamSchema) {}

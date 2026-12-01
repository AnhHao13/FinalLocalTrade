import z from 'zod';
import { createZodDto } from 'nestjs-zod';

export const EmptyRequestSchema = z.object({});

export type EmptyRequestType = z.infer<typeof EmptyRequestSchema>;

export class EmptyRequestDto extends createZodDto(EmptyRequestSchema) {}

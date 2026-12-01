import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

const ContentBlockSchema = z.object({
  type: z.enum(['paragraph', 'heading', 'image', 'video', 'quote', 'code', 'list']),
  data: z.record(z.string(), z.unknown()),
});

const BlogTranslationSchema = z.object({
  languageId: z.string().min(2).max(10),
  title: z.string().min(1).max(500),
  content: z.array(ContentBlockSchema),
  metaTitle: z.string().max(200).optional(),
  metaDescription: z.string().max(500).optional(),
  excerpt: z.string().max(500).optional(),
});

const CreateBlogSchema = z.object({
  slug: z.string().min(1).max(500).regex(/^[a-z0-9-]+$/),
  coverImage: z.string().url().optional(),
  categoryId: z.number().int().positive().optional(),
  tagIds: z.array(z.number().int().positive()).optional(),
  translations: z.array(BlogTranslationSchema).optional(),
});

const UpdateBlogSchema = CreateBlogSchema.partial();

const GetBlogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  categoryId: z.coerce.number().int().positive().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
});

const BlogIdParamSchema = z.object({
  blogId: z.coerce.number().int().positive(),
});

const BlogSlugParamSchema = z.object({
  slug: z.string().min(1),
});

export class CreateBlogDto extends createZodDto(CreateBlogSchema) {}
export class UpdateBlogDto extends createZodDto(UpdateBlogSchema) {}
export class GetBlogsQueryDto extends createZodDto(GetBlogsQuerySchema) {}
export class BlogIdParamDto extends createZodDto(BlogIdParamSchema) {}
export class BlogSlugParamDto extends createZodDto(BlogSlugParamSchema) {}

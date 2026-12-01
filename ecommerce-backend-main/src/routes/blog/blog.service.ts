import { HttpException, Injectable, Logger } from '@nestjs/common';
import { Prisma } from 'generated/prisma/client';
import { RoleName } from 'src/shared/foundation';
import { envConfig } from 'src/shared/platform';
import type { AccessTokenPayload } from 'src/shared/foundation';
import { CreateBlogDto, GetBlogsQueryDto, UpdateBlogDto } from './dto/blog.dto';
import { BlogRepository } from './blog.repo';
import { BlogErrors } from './blog.exception';

@Injectable()
export class BlogService {
  private readonly logger = new Logger(BlogService.name);

  constructor(private readonly blogRepo: BlogRepository) {}

  // ─── Public: published blogs ──────────────────────────────────────────────

  findAll(query: GetBlogsQueryDto) {
    return this.blogRepo.findAllPublished(query);
  }

  async findBySlug(slug: string) {
    const blog = await this.blogRepo.findBySlugAndIncrementView(slug);

    if (!blog) {
      throw BlogErrors.NotFound();
    }

    return blog;
  }

  // ─── Admin: all blogs ─────────────────────────────────────────────────────

  findAllAdmin(query: GetBlogsQueryDto) {
    return this.blogRepo.findAllAdmin(query);
  }

  // ─── Create ───────────────────────────────────────────────────────────────

  create(dto: CreateBlogDto, userId: number) {
    return this.blogRepo.createBlog(dto, userId);
  }

  // ─── Update ───────────────────────────────────────────────────────────────

  async update(blogId: number, dto: UpdateBlogDto, actor: AccessTokenPayload) {
    const blog = await this.findOrThrow(blogId);
    this.assertCanManageBlog(blog.authorId, actor);
    return this.blogRepo.updateBlog(blogId, dto, actor.userId);
  }

  // ─── Publish ──────────────────────────────────────────────────────────────

  async publish(blogId: number, actor: AccessTokenPayload) {
    const blog = await this.findOrThrow(blogId);
    this.assertCanManageBlog(blog.authorId, actor);
    return this.blogRepo.publishBlog(blogId);
  }

  // ─── Delete ───────────────────────────────────────────────────────────────

  async delete(blogId: number, actor: AccessTokenPayload) {
    const blog = await this.findOrThrow(blogId);
    this.assertCanManageBlog(blog.authorId, actor);
    return this.blogRepo.softDeleteBlog(blogId);
  }

  // ─── AI Translate ─────────────────────────────────────────────────────────

  async aiTranslate(blogId: number, targetLang: string) {
    const blog = await this.blogRepo.findByIdWithTranslation(blogId);
    if (!blog || !blog.translations.length) {
      throw BlogErrors.NoTranslationFound();
    }

    const apiKey = envConfig.OPENAI_API_KEY;
    if (!apiKey) {
      throw BlogErrors.TranslationFailed();
    }

    const source = blog.translations[0];
    const sourceContent = JSON.stringify(source.content);

    try {
      const response = await fetch(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: envConfig.OPENAI_MODEL,
            messages: [
              {
                role: 'system',
                content: `Translate the following blog content blocks JSON to ${targetLang}. Preserve JSON structure, only translate text values. Return valid JSON only.`,
              },
              { role: 'user', content: sourceContent },
            ],
            temperature: 0.3,
          }),
        },
      );

      if (!response.ok) {
        this.logger.warn(
          `OpenAI translate failed with status=${response.status} blogId=${blogId}`,
        );
        throw BlogErrors.TranslationFailed();
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };

      const rawContent = data.choices?.[0]?.message?.content;
      if (!rawContent) {
        throw BlogErrors.InvalidTranslationPayload();
      }

      const translatedContent = JSON.parse(rawContent) as unknown;

      return this.blogRepo.upsertTranslation(
        blogId,
        targetLang,
        `${source.title} (${targetLang})`,
        translatedContent as Prisma.InputJsonValue,
      );
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      if (error instanceof SyntaxError) {
        throw BlogErrors.InvalidTranslationPayload();
      }

      this.logger.error(
        `Failed to translate blogId=${blogId} to ${targetLang}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw BlogErrors.TranslationFailed();
    }
  }

  // ─── Categories ───────────────────────────────────────────────────────────

  getCategories() {
    return this.blogRepo.getCategories();
  }

  createCategory(name: string, slug: string) {
    return this.blogRepo.createCategory(name, slug);
  }

  private async findOrThrow(blogId: number) {
    const blog = await this.blogRepo.findById(blogId);
    if (!blog) throw BlogErrors.NotFound();
    return blog;
  }

  private assertCanManageBlog(authorId: number, actor: AccessTokenPayload) {
    const isAdmin =
      actor.roleName === RoleName.Admin ||
      actor.roleNames.includes(RoleName.Admin);

    if (isAdmin || actor.userId === authorId) {
      return;
    }

    throw BlogErrors.Forbidden();
  }
}

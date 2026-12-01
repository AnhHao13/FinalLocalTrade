import { Injectable } from '@nestjs/common';
import { Prisma } from 'generated/prisma/client';
import { PrismaService } from 'src/shared/platform';
import { BlogStatus } from 'src/shared/foundation';
import { CreateBlogDto, GetBlogsQueryDto, UpdateBlogDto } from './dto/blog.dto';

@Injectable()
export class BlogRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAllPublished(query: GetBlogsQueryDto) {
    return this.prisma.blog.findMany({
      where: {
        status: BlogStatus.PUBLISHED,
        deletedAt: null,
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      },
      include: {
        translations: { take: 1 },
        category: true,
        tags: true,
        author: { select: { id: true, name: true, avatar: true } },
      },
      orderBy: { publishedAt: 'desc' },
      take: query.limit ?? 20,
      skip: ((query.page ?? 1) - 1) * (query.limit ?? 20),
    });
  }

  findBySlug(slug: string) {
    return this.prisma.blog.findFirst({
      where: { slug, status: BlogStatus.PUBLISHED, deletedAt: null },
      include: {
        translations: true,
        category: true,
        tags: true,
        author: { select: { id: true, name: true, avatar: true } },
      },
    });
  }

  async findBySlugAndIncrementView(slug: string) {
    return this.prisma.$transaction(async (tx) => {
      const blog = await tx.blog.findFirst({
        where: { slug, status: BlogStatus.PUBLISHED, deletedAt: null },
        include: {
          translations: true,
          category: true,
          tags: true,
          author: { select: { id: true, name: true, avatar: true } },
        },
      });

      if (!blog) {
        return null;
      }

      const updated = await tx.blog.updateMany({
        where: {
          id: blog.id,
          deletedAt: null,
          status: BlogStatus.PUBLISHED,
        },
        data: { viewCount: { increment: 1 } },
      });

      if (updated.count === 0) {
        return null;
      }

      return { ...blog, viewCount: blog.viewCount + 1 };
    });
  }

  incrementViewCount(id: number) {
    return this.prisma.blog.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });
  }

  findAllAdmin(query: GetBlogsQueryDto) {
    return this.prisma.blog.findMany({
      where: {
        deletedAt: null,
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        ...(query.status ? { status: query.status as BlogStatus } : {}),
      },
      include: {
        translations: { take: 1 },
        category: true,
        author: { select: { id: true, name: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: query.limit ?? 20,
      skip: ((query.page ?? 1) - 1) * (query.limit ?? 20),
    });
  }

  createBlog(dto: CreateBlogDto, userId: number) {
    return this.prisma.blog.create({
      data: {
        slug: dto.slug,
        coverImage: dto.coverImage ?? null,
        categoryId: dto.categoryId ?? null,
        authorId: userId,
        createdById: userId,
        translations: dto.translations
          ? {
              createMany: {
                data: dto.translations.map((t) => ({
                  languageId: t.languageId,
                  title: t.title,
                  content: t.content as Prisma.InputJsonValue,
                  metaTitle: t.metaTitle ?? null,
                  metaDescription: t.metaDescription ?? null,
                  excerpt: t.excerpt ?? null,
                })),
              },
            }
          : undefined,
        tags: dto.tagIds
          ? { connect: dto.tagIds.map((id) => ({ id })) }
          : undefined,
      },
      include: { translations: true, tags: true },
    });
  }

  findById(blogId: number) {
    return this.prisma.blog.findFirst({
      where: { id: blogId, deletedAt: null },
    });
  }

  findByIdWithTranslation(blogId: number) {
    return this.prisma.blog.findFirst({
      where: { id: blogId },
      include: { translations: { take: 1 } },
    });
  }

  updateBlog(blogId: number, dto: UpdateBlogDto, userId: number) {
    return this.prisma.blog.update({
      where: { id: blogId },
      data: {
        slug: dto.slug ?? undefined,
        coverImage: dto.coverImage,
        categoryId: dto.categoryId,
        updatedById: userId,
        tags: dto.tagIds
          ? { set: dto.tagIds.map((id) => ({ id })) }
          : undefined,
      },
    });
  }

  publishBlog(blogId: number) {
    return this.prisma.blog.update({
      where: { id: blogId },
      data: { status: BlogStatus.PUBLISHED, publishedAt: new Date() },
    });
  }

  softDeleteBlog(blogId: number) {
    return this.prisma.blog.update({
      where: { id: blogId },
      data: { deletedAt: new Date(), status: BlogStatus.ARCHIVED },
    });
  }

  upsertTranslation(
    blogId: number,
    languageId: string,
    title: string,
    translatedContent: Prisma.InputJsonValue,
  ) {
    return this.prisma.blogTranslation.upsert({
      where: { blogId_languageId: { blogId, languageId } },
      create: {
        blogId,
        languageId,
        title,
        content: translatedContent,
      },
      update: { content: translatedContent },
    });
  }

  getCategories() {
    return this.prisma.blogCategory.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { blogs: true } } },
      orderBy: { name: 'asc' },
    });
  }

  createCategory(name: string, slug: string) {
    return this.prisma.blogCategory.create({
      data: { name, slug: slug.toLowerCase().replace(/\s+/g, '-') },
    });
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import {
  ActiveUser,
  CreatedMessage,
  IsPublic,
  OkMessage,
} from 'src/shared/http';
import type { AccessTokenPayload } from 'src/shared/foundation';
import { BLOG_SUCCESS } from './blog.constants';

import { BlogService } from './blog.service';
import {
  CreateBlogDto,
  UpdateBlogDto,
  GetBlogsQueryDto,
  BlogIdParamDto,
  BlogSlugParamDto,
} from './dto/blog.dto';

@Controller()
export class BlogController {
  constructor(private readonly blogService: BlogService) {}

  // ─── Public endpoints ────────────────────────────────────────────────────

  @Get('blogs')
  @IsPublic()
  getBlogs(@Query() query: GetBlogsQueryDto) {
    return this.blogService.findAll(query);
  }

  @Get('blogs/:slug')
  @IsPublic()
  getBlog(@Param() params: BlogSlugParamDto) {
    return this.blogService.findBySlug(params.slug);
  }

  // ─── Admin / Author endpoints ────────────────────────────────────────────

  @Get('admin/blogs')
  getAllBlogs(@Query() query: GetBlogsQueryDto) {
    return this.blogService.findAllAdmin(query);
  }

  @Post('admin/blogs')
  @CreatedMessage(BLOG_SUCCESS.CREATED)
  createBlog(
    @Body() body: CreateBlogDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.blogService.create(body, user.userId);
  }

  @Patch('admin/blogs/:blogId')
  @OkMessage(BLOG_SUCCESS.UPDATED)
  updateBlog(
    @Param() params: BlogIdParamDto,
    @Body() body: UpdateBlogDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.blogService.update(params.blogId, body, user);
  }

  @Post('admin/blogs/:blogId/publish')
  @CreatedMessage(BLOG_SUCCESS.PUBLISHED)
  publishBlog(
    @Param() params: BlogIdParamDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.blogService.publish(params.blogId, user);
  }

  @Delete('admin/blogs/:blogId')
  @OkMessage(BLOG_SUCCESS.DELETED)
  deleteBlog(
    @Param() params: BlogIdParamDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.blogService.delete(params.blogId, user);
  }

  // ─── AI-assisted content ─────────────────────────────────────────────────

  @Post('admin/blogs/:blogId/translate')
  @CreatedMessage(BLOG_SUCCESS.TRANSLATED)
  translateBlog(
    @Param() params: BlogIdParamDto,
    @Query('targetLang') targetLang: string,
  ) {
    return this.blogService.aiTranslate(params.blogId, targetLang);
  }

  // ─── Blog categories ─────────────────────────────────────────────────────

  @Get('blog-categories')
  @IsPublic()
  getCategories() {
    return this.blogService.getCategories();
  }

  @Post('admin/blog-categories')
  createCategory(@Body() body: { name: string; slug: string }) {
    return this.blogService.createCategory(body.name, body.slug);
  }
}

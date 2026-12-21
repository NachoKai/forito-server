import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from "@nestjs/common";

import { PostsService } from "./posts.service";
import { CreatePostDto } from "./dto/create-post.dto";
import { UpdatePostDto } from "./dto/update-post.dto";
import { AddCommentDto } from "./dto/add-comment.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { OptionalJwtAuthGuard } from "../auth/guards/optional-jwt-auth.guard";
import { CurrentUser } from "../auth/decorators/user.decorator";

@Controller("posts")
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get("top")
  @UseGuards(OptionalJwtAuthGuard)
  getAllPosts(@CurrentUser() user: any) {
    return this.postsService.getAllPosts(user?.userId);
  }

  @Get("search")
  @UseGuards(OptionalJwtAuthGuard)
  getPostsBySearch(
    @Query("searchQuery") searchQuery: string | undefined,
    @Query("tags") tags: string | undefined,
    @CurrentUser() user: any
  ) {
    return this.postsService.getPostsBySearch(searchQuery, tags, user?.userId);
  }

  @Get("creator")
  @UseGuards(OptionalJwtAuthGuard)
  getPostsByCreator(@Query("id") id: string, @CurrentUser() user: any) {
    return this.postsService.getPostsByCreator(id, user?.userId);
  }

  @Get("saved")
  @UseGuards(JwtAuthGuard)
  getSavedPosts(@CurrentUser() user: any) {
    return this.postsService.getSavedPosts(user.userId);
  }

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  getPosts(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @CurrentUser() user: any
  ) {
    return this.postsService.getPosts(page, user?.userId);
  }

  @Get(":id")
  @UseGuards(OptionalJwtAuthGuard)
  getPost(@Param("id") id: string, @CurrentUser() user: any) {
    return this.postsService.getPost(id, user?.userId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  createPost(@Body() createPostDto: CreatePostDto, @CurrentUser() user: any) {
    return this.postsService.createPost(createPostDto, user.userId);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard)
  updatePost(
    @Param("id") id: string,
    @Body() updatePostDto: UpdatePostDto,
    @CurrentUser() user: any
  ) {
    return this.postsService.updatePost(id, updatePostDto, user.userId);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  deletePost(@Param("id") id: string, @CurrentUser() user: any) {
    return this.postsService.deletePost(id, user.userId);
  }

  @Patch(":id/likePost")
  @UseGuards(JwtAuthGuard)
  likePost(@Param("id") id: string, @CurrentUser() user: any) {
    return this.postsService.likePost(id, user.userId);
  }

  @Patch(":id/savePost")
  @UseGuards(JwtAuthGuard)
  savePost(@Param("id") id: string, @CurrentUser() user: any) {
    return this.postsService.savePost(id, user.userId);
  }

  @Post(":id/addComment")
  @UseGuards(JwtAuthGuard)
  addComment(
    @Param("id") id: string,
    @Body() addCommentDto: AddCommentDto,
    @CurrentUser() user: any
  ) {
    return this.postsService.addComment(id, addCommentDto, user.userId);
  }

  @Delete(":id/:commentId")
  @UseGuards(JwtAuthGuard)
  deleteComment(
    @Param("id") id: string,
    @Param("commentId") commentId: string,
    @CurrentUser() user: any
  ) {
    return this.postsService.deleteComment(id, commentId, user.userId);
  }
}

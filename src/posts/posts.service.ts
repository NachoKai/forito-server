import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { FilterQuery, Model, Types } from "mongoose";

import { Post, PostDocument } from "./schemas/post.schema";
import { CreatePostDto } from "./dto/create-post.dto";
import { UpdatePostDto } from "./dto/update-post.dto";
import { AddCommentDto } from "./dto/add-comment.dto";
import { escapeRegExp } from "../utils/escapeRegExp";

@Injectable()
export class PostsService {
  constructor(@InjectModel(Post.name) private postModel: Model<PostDocument>) {}

  private visibilityFilter(userId?: string): FilterQuery<PostDocument> {
    if (!userId) {
      return { privacy: { $ne: "private" } };
    }

    return {
      $or: [{ privacy: { $ne: "private" } }, { privacy: "private", creator: userId }],
    };
  }

  async getAllPosts(userId?: string) {
    const posts = await this.postModel.find(this.visibilityFilter(userId)).sort({ _id: -1 }).lean();
    return {
      data: posts,
      count: posts?.length,
    };
  }

  async getPosts(page: number, userId?: string) {
    const POSTS_LIMIT = 6;
    const startIndex = (Number(page) - 1) * POSTS_LIMIT;
    const filter = this.visibilityFilter(userId);

    const [total, posts] = await Promise.all([
      this.postModel.countDocuments(filter),
      this.postModel.find(filter).sort({ _id: -1 }).limit(POSTS_LIMIT).skip(startIndex).lean(),
    ]);

    return {
      data: posts,
      currentPage: Number(page),
      numberOfPages: !isNaN(total) && total > 0 ? Math.ceil(total / POSTS_LIMIT) : 0,
      count: total,
    };
  }

  async getPostsBySearch(searchQuery?: string, tags?: string, userId?: string) {
    if (!searchQuery && !tags) {
      return { data: [] };
    }

    const safeSearchQuery = escapeRegExp(searchQuery || "");
    const title = searchQuery ? new RegExp(safeSearchQuery, "i") : null;
    const posts = await this.postModel
      .find({
        $and: [
          this.visibilityFilter(userId),
          { $or: [{ title }, { tags: { $in: tags?.split(",") || [] } }] },
        ],
      })
      .lean();

    return { data: posts };
  }

  async getPost(id: string, userId?: string) {
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      throw new BadRequestException("Invalid post ID");
    }

    const post = await this.postModel.findOne({ _id: id, ...this.visibilityFilter(userId) }).lean();
    if (!post) {
      throw new NotFoundException("Post not found");
    }

    return post;
  }

  async createPost(createPostDto: CreatePostDto, userId: string) {
    const newPost = new this.postModel({
      ...createPostDto,
      creator: userId,
      createdAt: new Date().toISOString(),
    });

    await newPost.save();
    return newPost;
  }

  async updatePost(id: string, updatePostDto: UpdatePostDto, userId?: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException("No post found.");
    }

    const updatedPost = {
      _id: id,
      name: updatePostDto.name.trim(),
      creator: updatePostDto.creator.trim(),
      title: updatePostDto.title.trim(),
      message: updatePostDto.message.trim(),
      tags: updatePostDto.tags.map((tag) => tag.trim()),
      selectedFile: updatePostDto.selectedFile,
      alt: updatePostDto.alt.trim(),
      privacy: updatePostDto.privacy,
      likes: updatePostDto.likes,
      saves: updatePostDto.saves,
      comments: updatePostDto.comments,
      createdAt: updatePostDto.createdAt,
      updatedAt: new Date().toISOString(),
    };

    const post = await this.postModel
      .findOneAndUpdate({ _id: id, ...this.visibilityFilter(userId) }, updatedPost, { new: true })
      .lean();
    if (!post) {
      throw new NotFoundException("Post not found");
    }

    return updatedPost;
  }

  async deletePost(id: string, userId?: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException("No post found.");
    }

    const post = await this.postModel
      .findOneAndDelete({ _id: id, ...this.visibilityFilter(userId) })
      .lean();
    if (!post) {
      throw new NotFoundException("Post not found");
    }

    return { message: "Post deleted successfully." };
  }

  async likePost(id: string, userId: string) {
    if (!userId) {
      throw new UnauthorizedException("Unauthorized");
    }

    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException("No post found.");
    }

    const post = await this.postModel.findOne({ _id: id, ...this.visibilityFilter(userId) }).lean();

    if (!post) {
      throw new BadRequestException("Post not found.");
    }

    const index = post?.likes?.findIndex((id) => id === String(userId));

    if (index === -1) {
      post?.likes?.push(userId);
    } else {
      post.likes = post?.likes.filter((id) => id !== String(userId));
    }

    const updatedPost = await this.postModel.findByIdAndUpdate(id, post, { new: true }).lean();

    return updatedPost;
  }

  async savePost(id: string, userId: string) {
    if (!userId) {
      throw new UnauthorizedException("Unauthorized");
    }

    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException("No post found.");
    }

    const post = await this.postModel.findOne({ _id: id, ...this.visibilityFilter(userId) }).lean();

    if (!post) {
      throw new BadRequestException("Post not found.");
    }

    const index = post?.saves?.findIndex((id) => id === String(userId));

    if (index === -1) {
      post?.saves?.push(userId);
    } else {
      post.saves = post?.saves?.filter((id) => id !== String(userId));
    }

    const updatedPost = await this.postModel.findByIdAndUpdate(id, post, { new: true }).lean();

    return updatedPost;
  }

  async addComment(id: string, addCommentDto: AddCommentDto, userId?: string) {
    const post = await this.postModel.findOne({ _id: id, ...this.visibilityFilter(userId) }).lean();

    if (!post) {
      throw new NotFoundException("Post not found.");
    }

    post?.comments?.push(addCommentDto.value);
    const updatedPost = await this.postModel.findByIdAndUpdate(id, post, { new: true }).lean();

    return updatedPost;
  }

  async deleteComment(id: string, commentId: string, userId?: string) {
    const post = await this.postModel.findOne({ _id: id, ...this.visibilityFilter(userId) }).lean();

    if (!post) {
      throw new NotFoundException("Post not found.");
    }

    post.comments = post?.comments?.filter((comment) => comment.commentId !== commentId);

    const updatedPost = await this.postModel.findByIdAndUpdate(id, post, { new: true }).lean();

    return updatedPost;
  }

  async getPostsByCreator(creatorId: string, userId?: string) {
    const posts = await this.postModel
      .find({
        $and: [{ creator: { $eq: creatorId } }, this.visibilityFilter(userId)],
      })
      .lean();
    return { data: posts, count: posts?.length };
  }

  async getSavedPosts(userId: string) {
    const posts = await this.postModel
      .find({
        $and: [{ saves: { $eq: userId } }, this.visibilityFilter(userId)],
      })
      .lean();
    return { data: posts, count: posts?.length };
  }
}

import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";

import { User, UserDocument } from "./schemas/user.schema";
import { UsersRepository } from "./repositories/users.repository";
import { Post, PostDocument } from "../posts/schemas/post.schema";
import { SetBirthdayDto } from "./dto/set-birthday.dto";
import { SetNameDto } from "./dto/set-name.dto";
import { SetEmailDto } from "./dto/set-email.dto";
import { AddNotificationDto } from "./dto/add-notification.dto";
import { UpdateNotificationsDto } from "./dto/update-notifications.dto";

const NOTIFICATION_TYPES = ["like", "comment", "save"];

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Post.name) private postModel: Model<PostDocument>,
    private usersRepository: UsersRepository
  ) {}

  async getUser(id: string) {
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      throw new BadRequestException("Invalid user ID");
    }

    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  async setBirthday(id: string, setBirthdayDto: SetBirthdayDto) {
    const { birthday } = setBirthdayDto;

    if (!birthday || !/^\d{4}\/\d{2}\/\d{2}$/.test(birthday)) {
      throw new BadRequestException(
        "Invalid birthday provided. Please provide a valid date in the format yyyy/mm/dd."
      );
    }

    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException("Invalid user ID");
    }

    const updatedUser = await this.usersRepository.findByIdAndUpdate(id, {
      birthday: new Date(birthday),
    });

    if (!updatedUser) {
      throw new NotFoundException("User doesn't exist.");
    }

    return updatedUser;
  }

  async setName(id: string, setNameDto: SetNameDto) {
    const { firstName, lastName } = setNameDto;

    if (!firstName || typeof firstName !== "string") {
      throw new BadRequestException("Invalid first name provided.");
    }

    if (lastName && typeof lastName !== "string") {
      throw new BadRequestException("Invalid last name provided.");
    }

    const updateObject = { name: firstName };

    if (lastName) {
      updateObject.name = `${firstName} ${lastName}`;
    }

    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException("Invalid user ID");
    }

    const updatedUser = await this.usersRepository.findByIdAndUpdate(id, updateObject);

    if (!updatedUser) {
      throw new NotFoundException("User doesn't exist.");
    }

    return updatedUser;
  }

  async setEmail(id: string, setEmailDto: SetEmailDto) {
    const { email } = setEmailDto;
    const existingUser = await this.usersRepository.findByEmail(email.email);

    if (existingUser) {
      throw new ConflictException("User already exists.");
    }

    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException("Invalid user ID");
    }

    const updatedUser = await this.usersRepository.findByIdAndUpdate(id, { email: email.email });

    if (!updatedUser) {
      throw new NotFoundException("User doesn't exist.");
    }

    return updatedUser;
  }

  private assertCanAccessNotifications(id: string, requesterId?: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException("Invalid user ID");
    }

    if (!requesterId || String(requesterId) !== id) {
      throw new ForbiddenException("You can only access your own notifications.");
    }
  }

  async getNotifications(id: string, requesterId?: string) {
    this.assertCanAccessNotifications(id, requesterId);

    const user = await this.usersRepository.findById(id);

    if (!user) {
      throw new NotFoundException("User doesn't exist.");
    }

    return user.notifications || [];
  }

  async addNotification(id: string, addNotificationDto: AddNotificationDto, requesterId?: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException("Invalid user ID");
    }

    if (!requesterId) {
      throw new ForbiddenException("You can't add notifications.");
    }

    if (String(requesterId) === id) {
      throw new BadRequestException("You can't notify yourself.");
    }

    const notification = addNotificationDto?.notification;

    const isValidNotification =
      notification &&
      typeof notification === "object" &&
      typeof notification._id === "string" &&
      notification._id.length > 0 &&
      typeof notification.postId === "string" &&
      Types.ObjectId.isValid(notification.postId) &&
      NOTIFICATION_TYPES.includes(notification.type) &&
      typeof notification.username === "string" &&
      typeof notification.read === "boolean" &&
      !Number.isNaN(new Date(notification.createdAt).valueOf());

    if (!isValidNotification) {
      throw new BadRequestException("Invalid notification.");
    }

    const user = await this.usersRepository.findById(id);

    if (!user) {
      throw new NotFoundException("User doesn't exist.");
    }

    const post = await this.postModel.findById(notification.postId).lean();

    if (!post) {
      throw new NotFoundException("Post not found.");
    }

    if (post.creator !== id) {
      throw new ForbiddenException("Notification target is not the post creator.");
    }

    // Atomic push so concurrent likes/comments don't overwrite each other.
    const updatedUser = await this.userModel
      .findByIdAndUpdate(id, { $push: { notifications: notification } }, { new: true })
      .lean();

    return updatedUser;
  }

  async updateNotifications(
    id: string,
    updateNotificationsDto: UpdateNotificationsDto,
    requesterId?: string
  ) {
    this.assertCanAccessNotifications(id, requesterId);

    const user = await this.usersRepository.findById(id);

    if (!user) {
      throw new NotFoundException("User doesn't exist.");
    }

    const readUpdates = (updateNotificationsDto.notifications || []).filter(
      (notification) =>
        notification &&
        typeof notification._id === "string" &&
        typeof notification.read === "boolean"
    );

    if (readUpdates.length > 0) {
      // Only flip the read flag of matching entries so notifications added
      // concurrently aren't overwritten by a stale copy of the whole array.
      await this.userModel.bulkWrite(
        readUpdates.map((notification) => ({
          updateOne: {
            filter: { _id: new Types.ObjectId(id), "notifications._id": notification._id },
            update: { $set: { "notifications.$.read": notification.read } },
          },
        }))
      );
    }

    return this.usersRepository.findById(id);
  }
}

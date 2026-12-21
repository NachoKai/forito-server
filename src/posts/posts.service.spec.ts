import { BadRequestException, NotFoundException } from "@nestjs/common";

import { PostsService } from "./posts.service";

const POST_ID = "507f1f77bcf86cd799439011";
const CREATOR_ID = "creator-1";
const OTHER_USER_ID = "other-user";

const createQuery = (result: any = null) => ({
  sort: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  lean: jest.fn().mockResolvedValue(result),
});

const createModelMock = () => ({
  find: jest.fn(),
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findOneAndDelete: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  countDocuments: jest.fn(),
});

const createService = () => {
  const model = createModelMock();
  const service = new PostsService(model as any);
  return { model, service };
};

describe("PostsService privacy filtering", () => {
  it("filters private posts from getPosts for anonymous users", async () => {
    const { model, service } = createService();
    model.countDocuments.mockResolvedValue(1);
    model.find.mockReturnValue(createQuery([]));

    await service.getPosts(1);

    expect(model.countDocuments).toHaveBeenCalledWith({
      privacy: { $ne: "private" },
    });
    expect(model.find).toHaveBeenCalledWith({
      privacy: { $ne: "private" },
    });
  });

  it("allows creators to see their own private posts in getPosts", async () => {
    const { model, service } = createService();
    model.countDocuments.mockResolvedValue(0);
    model.find.mockReturnValue(createQuery([]));

    await service.getPosts(1, CREATOR_ID);

    expect(model.countDocuments).toHaveBeenCalledWith({
      $or: [{ privacy: { $ne: "private" } }, { privacy: "private", creator: CREATOR_ID }],
    });
  });

  it("hides private posts from getAllPosts for other users", async () => {
    const { model, service } = createService();
    model.find.mockReturnValue(createQuery([]));

    await service.getAllPosts(OTHER_USER_ID);

    expect(model.find).toHaveBeenCalledWith({
      $or: [{ privacy: { $ne: "private" } }, { privacy: "private", creator: OTHER_USER_ID }],
    });
  });

  it("filters private posts from search results while keeping search criteria", async () => {
    const { model, service } = createService();
    model.find.mockReturnValue(createQuery([]));

    await service.getPostsBySearch("test", "tag", OTHER_USER_ID);

    expect(model.find).toHaveBeenCalledWith({
      $and: [
        {
          $or: [{ privacy: { $ne: "private" } }, { privacy: "private", creator: OTHER_USER_ID }],
        },
        {
          $or: [{ title: expect.any(RegExp) }, { tags: { $in: ["tag"] } }],
        },
      ],
    });
  });

  it("filters private posts from creator listings", async () => {
    const { model, service } = createService();
    model.find.mockReturnValue(createQuery([]));

    await service.getPostsByCreator(CREATOR_ID, OTHER_USER_ID);

    expect(model.find).toHaveBeenCalledWith({
      $and: [
        { creator: { $eq: CREATOR_ID } },
        {
          $or: [{ privacy: { $ne: "private" } }, { privacy: "private", creator: OTHER_USER_ID }],
        },
      ],
    });
  });

  it("filters private posts from saved posts", async () => {
    const { model, service } = createService();
    model.find.mockReturnValue(createQuery([]));

    await service.getSavedPosts(OTHER_USER_ID);

    expect(model.find).toHaveBeenCalledWith({
      $and: [
        { saves: { $eq: OTHER_USER_ID } },
        {
          $or: [{ privacy: { $ne: "private" } }, { privacy: "private", creator: OTHER_USER_ID }],
        },
      ],
    });
  });

  it("returns not found when fetching a private post as another user", async () => {
    const { model, service } = createService();
    model.findOne.mockReturnValue(createQuery(null));

    await expect(service.getPost(POST_ID, OTHER_USER_ID)).rejects.toBeInstanceOf(NotFoundException);
    expect(model.findOne).toHaveBeenCalledWith({
      _id: POST_ID,
      $or: [{ privacy: { $ne: "private" } }, { privacy: "private", creator: OTHER_USER_ID }],
    });
  });

  it("returns the private post when fetching as its creator", async () => {
    const { model, service } = createService();
    const post = { _id: POST_ID, privacy: "private", creator: CREATOR_ID };
    model.findOne.mockReturnValue(createQuery(post));

    await expect(service.getPost(POST_ID, CREATOR_ID)).resolves.toEqual(post);
  });

  it("rejects mutations on private posts from non-creators", async () => {
    const { model, service } = createService();
    model.findOne.mockReturnValue(createQuery(null));

    await expect(service.likePost(POST_ID, OTHER_USER_ID)).rejects.toBeInstanceOf(
      BadRequestException
    );
    await expect(service.savePost(POST_ID, OTHER_USER_ID)).rejects.toBeInstanceOf(
      BadRequestException
    );
    await expect(
      service.addComment(POST_ID, { value: { comment: "hi" } } as any, OTHER_USER_ID)
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(model.findOne).toHaveBeenCalledTimes(3);
    expect(model.findOne).toHaveBeenNthCalledWith(1, {
      _id: POST_ID,
      $or: [{ privacy: { $ne: "private" } }, { privacy: "private", creator: OTHER_USER_ID }],
    });
  });
});

import mongoose from "mongoose";
import { validate as isUuid } from "uuid";
import ApiError from "../../utils/api-error.js";
import {
  ProjectMember,
  PROJECT_ROLES,
} from "../../models/projectMember.models.js";
import { Activity } from "../../models/activityLog.models.js";
import { Task } from "../../models/task.models.js";
import { Comment } from "../../models/comment.models.js";

export const addCmtToTask = async (taskId, userId, content) => {
  if (!isUuid(taskId)) {
    throw new ApiError(400, "INVALID_TASK_ID", "task id is not valid");
  }

  const task = await Task.findOne({ taskId });

  if (!task) {
    throw new ApiError(404, "TASK_NOT_FOUND", "task not found");
  }

  const membership = await ProjectMember.findOne({
    projectId: task.projectId,
    userId,
  });

  if (!membership) {
    throw new ApiError(
      404,
      "TASK_NOT_FOUND",
      "task not found or user is not the member of the project",
    );
  }

  if (!PROJECT_ROLES.includes(membership.role)) {
    throw new ApiError(403, "FORBIDDEN", "you do not have access to this task");
  }

  const session = await mongoose.startSession();

  try {
    let comment;
    await session.withTransaction(async () => {
      [comment] = await Comment.create(
        [
          {
            taskId,
            authorId: userId,
            content,
          },
        ],
        { session },
      );

      await Activity.create(
        [
          {
            projectId: task.projectId,
            actorId: userId,
            action: "COMMENT_ADDED",
            entityId: comment.commentId,
            entityType: "COMMENT",
            metadata: { taskId },
          },
        ],
        { session },
      );
    });

    return comment;
  } finally {
    await session.endSession();
  }
};

export const listComments = async (taskId, userId, query = {}) => {
  if (!isUuid(taskId)) {
    throw new ApiError(400, "INVALID_TASK_ID", "task id is not valid");
  }

  const task = await Task.findOne({ taskId });

  if (!task) {
    throw new ApiError(404, "TASK_NOT_FOUND", "task not found");
  }

  const membership = await ProjectMember.findOne({
    projectId: task.projectId,
    userId,
  });

  if (!membership) {
    throw new ApiError(
      404,
      "TASK_NOT_FOUND",
      "task not found or user is not the member of the project",
    );
  }

  if (!PROJECT_ROLES.includes(membership.role)) {
    throw new ApiError(403, "FORBIDDEN", "you do not have access to this task");
  }

  const { page: rawPage, limit: rawLimit } = query;

  const page = Math.max(Number(rawPage) || 1, 1);
  const limit = Math.min(Math.max(Number(rawLimit) || 10, 1), 100);
  const skipValue = (page - 1) * limit;

  const [comments, total] = await Promise.all([
    Comment.find({ taskId })
      .sort({ createdAt: -1 })
      .skip(skipValue)
      .limit(limit)
      .lean(),
    Comment.countDocuments({ taskId }),
  ]);

  return {
    comments,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

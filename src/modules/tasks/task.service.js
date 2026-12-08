import mongoose from "mongoose";
import { validate as isUuid } from "uuid";
import ApiError from "../../utils/api-error.js";
import {
  ProjectMember,
  PROJECT_ROLES,
} from "../../models/projectMember.models.js";
import { Activity } from "../../models/activityLog.models.js";
import { Task, TASK_STATUS, TASK_PRIORITY } from "../../models/task.models.js";
import { Comment } from "../../models/comment.models.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const MEMBER_ALLOWED_FIELDS = ["status", "description"];

export const createTask = async (
  actorId,
  projectId,
  { title, description, assigneeId, priority, dueAt },
) => {
  const actorMember = await ProjectMember.exists({
    projectId,
    userId: actorId,
  });
  if (!actorMember) {
    throw new ApiError(404, "PROJECT_NOT_FOUND", "project not found");
  }

  if (assigneeId) {
    const assigneeMember = await ProjectMember.exists({
      projectId,
      userId: assigneeId,
    });
    if (!assigneeMember) {
      throw new ApiError(
        400,
        "ASSIGNEE_NOT_IN_PROJECT",
        "Assignee must be a member of this project",
      );
    }
  }

  const session = await mongoose.startSession();

  try {
    let createdTask;
    await session.withTransaction(async () => {
      [createdTask] = await Task.create(
        [
          {
            projectId,
            title,
            description,
            priority,
            assigneeId: assigneeId || null,
            dueAt: dueAt ? new Date(dueAt) : null,
            createdById: actorId,
          },
        ],
        { session },
      );

      await Activity.create(
        [
          {
            projectId,
            actorId,
            action: assigneeId ? "TASK_CREATED_AND_ASSIGNED" : "TASK_CREATED",
            entityId: createdTask._id,
            entityType: "TASK",
            metadata: { title, assigneeId: assigneeId || null },
          },
        ],
        { session },
      );
    });
    return createdTask;
  } finally {
    await session.endSession();
  }
};

export const listTasks = async (projectId, userId, query = {}) => {
  const membership = await ProjectMember.findOne({ projectId, userId });

  if (!membership) {
    throw new ApiError(404, "PROJECT_NOT_FOUND", "project not found");
  }

  const {
    page: rawPage,
    limit: rawLimit,
    status,
    priority,
    assignee,
    dueBefore,
    dueAfter,
    search,
  } = query;

  const page = Math.max(Number(rawPage) || 1, 1);
  const limit = Math.min(Math.max(Number(rawLimit) || 10, 1), 100);
  const skipValue = (page - 1) * limit;

  const filter = { projectId };

  if (status) {
    if (!TASK_STATUS.includes(status)) {
      throw new ApiError(400, "INVALID_STATUS", "Invalid status");
    }
    filter.status = status;
  }

  if (priority) {
    if (!TASK_PRIORITY.includes(priority)) {
      throw new ApiError(400, "INVALID_PRIORITY", "Invalid priority");
    }
    filter.priority = priority;
  }

  if (assignee) {
    if (!isUuid(assignee)) {
      throw new ApiError(400, "INVALID_ASSIGNEE", "Invalid assignee id");
    }
    filter.assigneeId = assignee;
  }

  if (dueBefore || dueAfter) {
    filter.dueAt = {};
    if (dueAfter) {
      const d = new Date(dueAfter);
      if (isNaN(d)) throw new ApiError(400, "INVALID_DATE", "Invalid dueAfter");
      filter.dueAt.$gte = d;
    }
    if (dueBefore) {
      const d = new Date(dueBefore);
      if (isNaN(d))
        throw new ApiError(400, "INVALID_DATE", "Invalid dueBefore");
      filter.dueAt.$lte = d;
    }
  }

  if (search) {
    filter.title = { $regex: escapeRegex(search), $options: "i" };
  }

  const ALLOWED_ROLES = ["OWNER", "MANAGER", "MEMBER"];

  if (!ALLOWED_ROLES.includes(membership.role)) {
    throw new ApiError(403, "FORBIDDEN", "Invalid role");
  }

  const canViewAll = ["OWNER", "MANAGER"].includes(membership.role);
  if (!canViewAll) {
    filter.assigneeId = userId;
  }

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .sort({ createdAt: -1 })
      .skip(skipValue)
      .limit(limit)
      .lean(),
    Task.countDocuments(filter),
  ]);

  return {
    tasks,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getTask = async (taskId, userId) => {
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

  if (!membership || !PROJECT_ROLES.includes(membership.role)) {
    throw new ApiError(404, "FORBIDDEN", "you do not have access to this task");
  }

  return task;
};

export const updateTask = async (taskId, userId, body) => {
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

  if (membership.role === "MEMBER") {
    if (task.assigneeId !== userId) {
      throw new ApiError(
        403,
        "FORBIDDEN",
        "you can only update tasks assigned to you",
      );
    }

    const illegal = Object.keys(body).filter(
      (k) => !MEMBER_ALLOWED_FIELDS.includes(k),
    );
    if (illegal.length) {
      throw new ApiError(
        403,
        "FORBIDDEN",
        `members cannot update: ${illegal.join(", ")}`,
      );
    }
  }

  if (body.assigneeId) {
    const assigneeMembership = await ProjectMember.findOne({
      projectId: task.projectId,
      userId: body.assigneeId,
    });

    if (!assigneeMembership) {
      throw new ApiError(
        400,
        "ASSIGNEE_NOT_IN_PROJECT",
        "assignee must be a member of this project",
      );
    }
  }

  const updates = {};

  for (const key of [
    "title",
    "description",
    "status",
    "priority",
    "assigneeId",
    "dueAt",
  ]) {
    if (body[key] !== undefined) {
      updates[key] = body[key];
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, "NO_VALID_FIELDS", "no valid fields to update");
  }

  const session = await mongoose.startSession();
  try {
    let updatedTask;
    await session.withTransaction(async () => {
      const filter = { taskId };

      // member ke liye: update tabhi ho jab abhi bhi uska task ho
      if (membership.role === "MEMBER") {
        filter.assigneeId = userId;
      }

      updatedTask = await Task.findOneAndUpdate(
        filter,
        { $set: updates },
        { new: true, runValidators: true, session },
      );

      if (!updatedTask) {
        throw new ApiError(
          409,
          "TASK_CHANGED",
          "task was modified, deleted, or no longer assigned to you",
        );
      }

      await Activity.create(
        [
          {
            projectId: task.projectId,
            actorId: userId,
            action: "TASK_UPDATED",
            entityType: "TASK",
            entityId: taskId,
            metadata: { changedFields: Object.keys(updates) },
          },
        ],
        { session },
      );
    });

    return updatedTask;
  } finally {
    await session.endSession();
  }
};

export const deleteTask = async (taskId, userId) => {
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

  if (!["OWNER", "MANAGER"].includes(membership.role)) {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "only owner or manager can delete tasks",
    );
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const deletedTask = await Task.findOneAndDelete({ taskId }, { session });

      if (!deletedTask) {
        throw new ApiError(
          404,
          "TASK_NOT_FOUND",
          "task not found or already deleted",
        );
      }

      await Comment.deleteMany({ taskId }, { session });

      await Activity.create(
        [
          {
            projectId: task.projectId,
            actorId: userId,
            action: "TASK_DELETED",
            entityType: "TASK",
            entityId: taskId,
            metadata: { title: task.title },
          },
        ],
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
};

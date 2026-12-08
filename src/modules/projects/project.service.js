import mongoose from "mongoose";
import ApiError from "../../utils/api-error.js";
import { Project } from "../../models/project.models.js";
import { ProjectMember } from "../../models/projectMember.models.js";
import { Activity } from "../../models/activityLog.models.js";

export const createProject = async (
  userId,
  { projectName, projectDescription },
) => {
  if (!userId) {
    throw new ApiError(401, "UNAUTHENTICATED", "User not found");
  }

  const session = await mongoose.startSession();

  try {
    let createdProject;
    await session.withTransaction(async () => {
      [createdProject] = await Project.create(
        [
          {
            projectName,
            projectDescription,
            ownerId: userId,
          },
        ],
        { session },
      );

      await ProjectMember.create(
        [
          {
            projectId: createdProject.projectId,
            userId,
            role: "OWNER",
          },
        ],
        { session },
      );
    });

    return createdProject;
  } finally {
    await session.endSession();
  }
};

export const projectList = async (userId, { page, limit } = {}) => {
  if (!userId) {
    throw new ApiError(401, "UNAUTHENTICATED_USER", "User not authenticated");
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const skipValue = (safePage - 1) * safeLimit;

  const membership = await ProjectMember.find({ userId })
    .select("projectId role -_id")
    .lean();

  const projectIds = membership.map((m) => m.projectId);
  const roleByProject = new Map(membership.map((m) => [m.projectId, m.role]));

  const filter = { projectId: { $in: projectIds } };

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .select("projectId projectName projectDescription ownerId createdAt -_id")
      .sort({ createdAt: -1 })
      .skip(skipValue)
      .limit(safeLimit)
      .lean(),
    Project.countDocuments(filter),
  ]);

  const data = projects.map((p) => ({
    ...p,
    myRole: roleByProject.get(p.projectId),
  }));

  return {
    data,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

export const getProjectById = async (userId, projectId) => {
  if (!userId) {
    throw new ApiError(401, "UNAUTHENTICATED_USER", "user not authenticated");
  }
  const membership = await ProjectMember.findOne({ userId, projectId })
    .select("role -_id")
    .lean();

  if (!membership) {
    throw new ApiError(404, "PROJECT_NOT_FOUND", "Project not found");
  }

  const project = await Project.findOne({ projectId })
    .select("projectId projectName projectDescription ownerId createdAt -_id")
    .lean();

  if (!project) {
    throw new ApiError(404, "PROJECT_NOT_FOUND", "Project not found");
  }

  return { ...project, myRole: membership.role };
};

export const updateProjectById = async (projectId, userId, input) => {
  const membership = await ProjectMember.findOne({ projectId, userId });

  if (!membership) {
    throw new ApiError(404, "PROJECT_NOT_FOUND", "project not found");
  }

  if (membership.role === "MEMBER") {
    throw new ApiError(
      403,
      "NOT_ALLOWED_TO_UPDATE_THE_PROJECT",
      "member not allowed to update the project",
    );
  }

  const session = await mongoose.startSession();

  try {
    let project;
    await session.withTransaction(async () => {
      project = await Project.findOneAndUpdate(
        { projectId },
        { $set: input },
        { new: true, runValidators: true, session },
      );

      if (!project)
        throw new ApiError(404, "PROJECT_NOT_FOUND", "project not found");

      await Activity.create(
        [
          {
            projectId,
            actorId: userId,
            action: "PROJECT_UPDATED",
            entityType: "PROJECT",
            entityId: projectId,
            metadata: { changedFields: Object.keys(input) },
          },
        ],
        { session },
      );
    });

    return project;
  } finally {
    await session.endSession();
  }
};

export const deleteProjectById = async (projectId, userId) => {
  const membership = await ProjectMember.findOne({ projectId, userId });

  if (!membership) {
    throw new ApiError(404, "PROJECT_NOT_FOUND", "project not found");
  }

  if (membership.role !== "OWNER") {
    throw new ApiError(
      403,
      "NOT_ALLOWED_TO_DELETE_THE_PROJECT",
      "member & manager are not allowed to delete the project",
    );
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      await ProjectMember.deleteMany({ projectId }, { session });
      await Activity.deleteMany({ projectId }, { session });

      const result = await Project.deleteOne({ projectId }, { session });

      if (result.deletedCount === 0) {
        throw new ApiError(404, "PROJECT_NOT_FOUND", "project not found");
      }
    });
  } finally {
    await session.endSession();
  }
};

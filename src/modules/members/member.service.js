import mongoose from "mongoose";
import ApiError from "../../utils/api-error.js";
import { ProjectMember } from "../../models/projectMember.models.js";
import { Activity } from "../../models/activityLog.models.js";
import { User } from "../../models/user.models.js";
import { Task } from "../../models/task.models.js";

export const addMemberstoProject = async (actorId, addUserEmail, projectId) => {
  if (!actorId || !projectId) {
    throw new ApiError(
      400,
      "INVALID_REQUEST",
      "actorId and projectId are required",
    );
  }

  if (typeof addUserEmail !== "string" || !addUserEmail.trim()) {
    throw new ApiError(400, "INVALID_EMAIL", "Valid email is required");
  }

  const actor = await ProjectMember.findOne({ projectId, userId: actorId });
  if (!actor) {
    throw new ApiError(404, "PROJECT_NOT_FOUND", "project not found");
  }

  if (!["OWNER", "MANAGER"].includes(actor.role)) {
    throw new ApiError(
      403,
      "NOT_ALLOWED_TO_ADD_MEMBER",
      "Only project owners and managers can add members",
    );
  }

  const normalizedEmail = addUserEmail.trim().toLowerCase();

  const findUserToAdd = await User.findOne({
    userEmail: normalizedEmail,
  });

  if (!findUserToAdd) {
    throw new ApiError(404, "NOT_FOUND", "User to be add not found");
  }

  if (findUserToAdd.uuId === actorId) {
    throw new ApiError(400, "SELF_ADD_NOT_ALLOWED", "You cannot add yourself");
  }

  const session = await mongoose.startSession();

  try {
    let memberAdded;
    await session.withTransaction(async () => {
      [memberAdded] = await ProjectMember.create(
        [{ projectId, userId: findUserToAdd.uuId, role: "MEMBER" }],
        { session },
      );

      await Activity.create(
        [
          {
            projectId,
            actorId,
            action: "MEMBER_ADDED",
            entityId: findUserToAdd.uuId,
            entityType: "MEMBER",
            metadata: { email: normalizedEmail, role: "MEMBER" },
          },
        ],
        { session },
      );
    });
    return {
      projectId,
      userId: findUserToAdd.uuId,
      name: findUserToAdd.userName,
      email: normalizedEmail,
      role: memberAdded.role,
      joinedAt: memberAdded.joinedAt,
    };
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, "ALREADY_MEMBER", "user is already a member");
    }
    throw err;
  } finally {
    await session.endSession();
  }
};

// callerId = req.user.id
export const listProjMembers = async (projectId, callerId, query = {}) => {
  const membership = await ProjectMember.findOne({
    projectId,
    userId: callerId,
  });

  if (!membership) {
    throw new ApiError(404, "PROJECT_NOT_FOUND", "project not found");
  }

  let { page, limit } = query;

  limit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  page = Math.max(Number(page) || 1, 1);
  const skipValue = (page - 1) * limit;

  const membersList = await ProjectMember.find({ projectId })
    .select("userId role joinedAt -_id")
    .lean()
    .skip(skipValue)
    .limit(limit)
    .sort({ joinedAt: 1, _id: 1 });

  const Ids = membersList.map((m) => m.userId);

  const users = await User.find({ uuId: { $in: Ids } })
    .select("uuId userName userEmail")
    .lean();

  const userMap = new Map(users.map((u) => [u.uuId, u]));

  const members = membersList.map((m) => {
    const u = userMap.get(m.userId);
    return {
      userId: m.userId,
      name: u?.userName,
      email: u?.userEmail,
      role: m.role,
      joinedAt: m.joinedAt,
    };
  });

  const total = await ProjectMember.countDocuments({ projectId });

  return { total, members };
};

export const updateMemberRole = async (
  projectId,
  targetUserId,
  actorId,
  newRole,
) => {
  const actor = await ProjectMember.findOne({ projectId, userId: actorId });
  if (!actor) {
    throw new ApiError(404, "PROJECT_NOT_FOUND", "project not found");
  }

  if (actor.role !== "OWNER" && actor.role !== "MANAGER") {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "only owner & manager can change roles",
    );
  }

  const targetMembership = await ProjectMember.findOne({
    projectId,
    userId: targetUserId,
  });

  if (!targetMembership) {
    throw new ApiError(404, "MEMBER_NOT_FOUND", "member not found");
  }

  if (newRole === "OWNER") {
    throw new ApiError(
      403,
      "CANNOT_ASSIGN_OWNER",
      "owner role cannot be assigned",
    );
  }

  if (targetMembership.role === "OWNER") {
    throw new ApiError(
      403,
      "CANNOT_CHANGE_OWNER_ROLE",
      "owner role cannot be changed",
    );
  }

  if (actor.role === "MANAGER" && targetMembership.role === "MANAGER") {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "only owner can change a manager's role",
    );
  }

  if (targetMembership.role === newRole) {
    return targetMembership;
  }

  const session = await mongoose.startSession();
  try {
    let updatedMember;
    await session.withTransaction(async () => {
      updatedMember = await ProjectMember.findOneAndUpdate(
        { projectId, userId: targetUserId },
        { $set: { role: newRole } },
        { new: true, runValidators: true, session },
      );

      if (!updatedMember) {
        throw new ApiError(404, "MEMBER_NOT_FOUND", "member not found");
      }
      await Activity.create(
        [
          {
            projectId,
            actorId,
            action: "MEMBER_ROLE_CHANGED",
            entityType: "MEMBER",
            entityId: targetUserId,
            metadata: { from: targetMembership.role, to: newRole },
          },
        ],
        { session },
      );
    });

    return updatedMember;
  } finally {
    await session.endSession();
  }
};

export const removeMember = async (projectId, targetUserId, actorId) => {
  const actor = await ProjectMember.findOne({ projectId, userId: actorId });
  if (!actor) {
    throw new ApiError(404, "PROJECT_NOT_FOUND", "project not found");
  }

  if (actor.role !== "OWNER" && actor.role !== "MANAGER") {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "only owner & manager can remove members",
    );
  }

  const targetMembership = await ProjectMember.findOne({
    projectId,
    userId: targetUserId,
  });

  if (!targetMembership) {
    throw new ApiError(404, "MEMBER_NOT_FOUND", "member not found");
  }

  if (actor.role === "MANAGER" && targetMembership.role === "MANAGER") {
    throw new ApiError(403, "FORBIDDEN", "only owner can remove a manager");
  }

  if (targetMembership.role === "OWNER") {
    throw new ApiError(403, "CANNOT_REMOVE_OWNER", "owner cannot be removed");
  }

  const session = await mongoose.startSession();
  try {
    let deletedMember;
    await session.withTransaction(async () => {
      deletedMember = await ProjectMember.findOneAndDelete(
        { projectId, userId: targetUserId },
        { session },
      );

      if (!deletedMember) {
        throw new ApiError(404, "MEMBER_NOT_FOUND", "member not found");
      }

      await Task.updateMany(
        { projectId, assigneeId: targetUserId },
        { $set: { assigneeId: null } },
        { session },
      );

      await Activity.create(
        [
          {
            projectId,
            actorId,
            action: "MEMBER_DELETED",
            entityType: "MEMBER",
            entityId: targetUserId,
            metadata: { role: targetMembership.role },
          },
        ],
        { session },
      );
    });

    return deletedMember;
  } finally {
    await session.endSession();
  }
};

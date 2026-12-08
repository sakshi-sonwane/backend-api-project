import { validate as isUuid } from "uuid";
import ApiError from "../../utils/api-error.js";
import { ProjectMember } from "../../models/projectMember.models.js";
import { Activity } from "../../models/activityLog.models.js";

export const listActivity = async (projectId, userId, query = {}) => {
  if (!isUuid(projectId)) {
    throw new ApiError(400, "INVALID_PROJECT_ID", "project id is not valid");
  }

  const membership = await ProjectMember.findOne({
    projectId,
    userId,
  }).lean();

  if (!membership) {
    throw new ApiError(
      404,
      "PROJECT_NOT_FOUND",
      "project not found or user is not the member of the project",
    );
  }

  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
  const skipValue = (page - 1) * limit;

  const [activity, total] = await Promise.all([
    Activity.find({ projectId })
      .sort({ createdAt: -1 })
      .skip(skipValue)
      .limit(limit)
      .lean(),
    Activity.countDocuments({ projectId }),
  ]);

  return {
    activity,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

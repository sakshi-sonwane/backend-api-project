import ApiError from "../../utils/api-error.js";
import { refreshSession } from "../../models/refreshSession.models.js";

export const sessionsList = async (userId) => {
  if (!userId) {
    throw new ApiError(400, "INVALID_USER", "new user or user logged out");
  }

  const sessions = await refreshSession
    .find({
      userId,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    })
    .select("refId createdAt expiresAt -_id");

  return sessions;
};

export const revokeSession = async (userId, sessionId) => {
  if (!userId || !sessionId) {
    throw new ApiError(400, "INVALID_REQUEST", "userId and sessionId required");
  }

  const session = await refreshSession.findOneAndUpdate(
    { refId: sessionId, userId, revokedAt: null },
    { revokedAt: new Date() },
    { new: true },
  );

  if (!session) {
    throw new ApiError(404, "SESSION_NOT_FOUND", "Session not found");
  }
};

import argon2 from "argon2";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import ApiError from "../../utils/api-error.js";
import { refreshSession } from "../../models/refreshSession.models.js";
import { User } from "../../models/user.models.js";

export const registerUser = async ({ name, email, password }) => {
  const userPwd = await argon2.hash(password);

  try {
    const user = await User.create({
      userName: name,
      userEmail: email,
      password: userPwd,
    });

    return {
      id: user.uuId,
      name: user.userName,
      email: user.userEmail,
      createdAt: user.createdAt,
    };
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, "DUPLICATE_KEY", "email already registered");
    }
    throw error;
  }
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ userEmail: email }).select("+password");

  if (!user) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const validPwd = await argon2.verify(user.password, password);

  if (!validPwd) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const accessToken = jwt.sign(
    {
      sub: user.uuId,
    },
    process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: process.env.ACCESS_TOKEN_TTL || "15m",
    },
  );

  const refreshToken = await createRefreshToken(user.uuId);

  return {
    accessToken,
    user: { id: user.uuId, name: user.userName, email: user.userEmail },
    refreshToken,
  };
};

//token hash bnaya
const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

const REFRESH_DAYS = Number(process.env.REFRESH_TOKEN_TTL_DAYS) || 30;

//ref token fun bnaya
const createRefreshToken = async (userId) => {
  const randomToken = crypto.randomBytes(48).toString("hex");

  const hash = hashToken(randomToken);

  await refreshSession.create({
    userId,
    tokenHash: hash,
    expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
  });

  return randomToken;
};

//yha plainToken ka mtlb refresh Token hi rhega
export const logoutUser = async (plainToken) => {
  //req.body se token chiye
  if (!plainToken) {
    throw new ApiError(400, "TOKEN_REQUIRED", "Refresh token required");
  }

  const hashedToken = hashToken(plainToken);

  const session = await refreshSession.findOneAndUpdate(
    { tokenHash: hashedToken, revokedAt: null },
    { revokedAt: new Date() },
  );

  if (!session) {
    throw new ApiError(
      401,
      "UNAUTHORIZED_TOKEN",
      "token may be expired or changed",
    );
  }
};

export const refreshAccessToken = async (plainToken) => {
  if (!plainToken) {
    throw new ApiError(400, "TOKEN_REQUIRED", "Refresh token required");
  }

  const hashedToken = hashToken(plainToken);

  const session = await refreshSession.findOneAndUpdate(
    { tokenHash: hashedToken, revokedAt: null, expiresAt: { $gt: new Date() } },
    { revokedAt: new Date() },
    { new: true },
  );

  if (!session) {
    throw new ApiError(401, "UNAUTHORIZED_TOKEN", "Invalid refresh token");
  }

  const newRefreshToken = await createRefreshToken(session.userId);
  const newAccessToken = jwt.sign(
    {
      sub: session.userId,
    },
    process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: process.env.ACCESS_TOKEN_TTL || "15m",
    },
  );

  return { refreshToken: newRefreshToken, accessToken: newAccessToken };
};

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

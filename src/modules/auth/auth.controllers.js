import {
  revokeSession,
  loginUser,
  logoutUser,
  refreshAccessToken,
  registerUser,
  sessionsList,
} from "../../modules/auth/auth.service.js";

export const register = async (req, res, next) => {
  try {
    const user = await registerUser(req.body);
    res.status(201).json({
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const result = await loginUser(req.body);
    res.status(200).json({
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const currentUser = async (req, res, next) => {
  try {
    res.status(200).json({ data: req.user });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    // refreshToken mtlb plainToken
    await logoutUser(req.body.refreshToken);
    res.status(200).json({ message: "logged out" });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const tokens = await refreshAccessToken(req.body.refreshToken);
    res.status(200).json(tokens);
  } catch (error) {
    next(error);
  }
};

export const sessions = async (req, res, next) => {
  try {
    const sessList = await sessionsList(req.user.id);
    res.status(200).json({ data: sessList });
  } catch (error) {
    next(error);
  }
};

export const deleteSession = async (req, res, next) => {
  try {
    await revokeSession(req.user.id, req.params.id);
    res.status(200).json({ message: "session revoked successfully" });
  } catch (error) {
    next(error);
  }
};

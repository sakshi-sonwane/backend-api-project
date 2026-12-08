import { sessionsList, revokeSession } from "./user.service.js";
export const currentUser = async (req, res, next) => {
  try {
    res.status(200).json({ data: req.user });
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

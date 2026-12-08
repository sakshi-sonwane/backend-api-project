import { listActivity } from "../modules/activity/activity.service.js";

export const controllerListActivity = async (req, res, next) => {
  try {
    const result = await listActivity(
      req.params.projectId,
      req.user.id,
      req.query,
    );
    res.status(200).json({
      data: result.activity,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

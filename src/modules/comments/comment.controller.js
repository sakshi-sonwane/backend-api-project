import {
  addCmtToTask,
  listComments,
} from "../modules/comment/comment.service.js";

export const controllerAddComment = async (req, res, next) => {
  try {
    const comment = await addCmtToTask(
      req.params.taskId,
      req.user.id,
      req.body.content,
    );
    res.status(201).json({
      data: {
        commentId: comment.commentId,
        taskId: comment.taskId,
        authorId: comment.authorId,
        content: comment.content,
        createdAt: comment.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const controllerListComments = async (req, res, next) => {
  try {
    const listCmts = await listComments(
      req.params.taskId,
      req.user.id,
      req.query,
    );
    res.status(200).json({
      success: true,
      data: listCmts.comments,
      pagination: listCmts.pagination,
    });
  } catch (error) {
    next(error);
  }
};

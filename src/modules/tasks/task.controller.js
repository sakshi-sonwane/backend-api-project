import {
  createTask,
  listTasks,
  getTask,
  updateTask,
  deleteTask,
} from "./task.service.js";

export const createTaskController = async (req, res, next) => {
  try {
    const task = await createTask(req.user.id, req.params.projectId, req.body);
    res.status(201).json({
      data: {
        id: task.taskId,
        projectId: task.projectId,
        title: task.title,
        description: task.description,
        assigneeId: task.assigneeId,
        priority: task.priority,
        dueAt: task.dueAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const controllerListTask = async (req, res, next) => {
  try {
    const list = await listTasks(req.params.projectId, req.user.id, req.query);
    res.status(200).json({
      success: true,
      data: list.tasks,
      pagination: list.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const controllerGetTask = async (req, res, next) => {
  try {
    const task = await getTask(req.params.taskId, req.user.id);
    res.status(200).json({
      data: {
        taskId: task.taskId,
        projectId: task.projectId,
        title: task.title,
        description: task.description,
        status: task.status,
        priority: task.priority,
        createdById: task.createdById,
        assigneeId: task.assigneeId,
        dueAt: task.dueAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const controllerUpdateTask = async (req, res, next) => {
  try {
    const task = await updateTask(req.params.taskId, req.user.id, req.body);
    res.status(200).json({
      data: {
        taskId: task.taskId,
        projectId: task.projectId,
        title: task.title,
        description: task.description,
        status: task.status,
        priority: task.priority,
        createdById: task.createdById,
        assigneeId: task.assigneeId,
        dueAt: task.dueAt,
        updatedAt: task.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const controllerDeleteTask = async (req, res, next) => {
  try {
    await deleteTask(req.params.taskId, req.user.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

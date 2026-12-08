import {
  createProject,
  projectList,
  getProjectById,
  updateProjectById,
  deleteProjectById,
} from "./project.service.js";

export const createProjectController = async (req, res, next) => {
  try {
    const project = await createProject(req.user.id, req.body);
    res.status(201).json({
      data: {
        id: project.projectId,
        projectName: project.projectName,
        projectDescription: project.projectDescription,
        ownerId: project.ownerId,
        createdAt: project.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const controllerProjectList = async (req, res, next) => {
  try {
    const projList = await projectList(req.user.id, req.validatedQuery);
    res.status(200).json({
      data: projList.data.map((p) => ({
        id: p.projectId,
        name: p.projectName,
        description: p.projectDescription,
        ownerId: p.ownerId,
        myRole: p.myRole,
        createdAt: p.createdAt,
      })),
      pagination: projList.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const findProjectById = async (req, res, next) => {
  try {
    const p = await getProjectById(req.user.id, req.params.projectId);
    res.status(200).json({
      data: {
        id: p.projectId,
        name: p.projectName,
        description: p.projectDescription,
        ownerId: p.ownerId,
        myRole: p.myRole,
        createdAt: p.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateProjById = async (req, res, next) => {
  try {
    const project = await updateProjectById(
      req.params.projectId,
      req.user.id,
      req.body,
    );
    res.status(200).json({
      data: {
        id: project.projectId,
        name: project.projectName,
        description: project.projectDescription,
        ownerId: project.ownerId,
        updatedAt: project.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteprojById = async (req, res, next) => {
  try {
    await deleteProjectById(req.params.projectId, req.user.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

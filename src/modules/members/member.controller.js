import {
  addMemberstoProject,
  listProjMembers,
  updateMemberRole,
  removeMember,
} from "../modules/member/member.service.js";

export const addMember = async (req, res, next) => {
  try {
    const { email } = req.body;
    const member = await addMemberstoProject(
      req.user.id,
      email,
      req.params.projectId,
    );

    res.status(201).json({
      success: true,
      message: "Member added successfully",
      data: member,
    });
  } catch (error) {
    next(error);
  }
};

export const contollerListProjectMembers = async (req, res, next) => {
  try {
    const { total, members } = await listProjMembers(
      req.params.projectId,
      req.user.id,
      req.validatedQuery,
    );

    res.status(200).json({
      data: members,
      meta: {
        page: req.validatedQuery.page,
        limit: req.validatedQuery.limit,
        total,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateMemberRoleController = async (req, res, next) => {
  try {
    const member = await updateMemberRole(
      req.params.projectId,
      req.params.userId,
      req.user.id,
      req.body.newRole,
    );

    res.status(200).json({
      data: {
        userId: member.userId,
        role: member.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const removeMemberController = async (req, res, next) => {
  try {
    await removeMember(req.params.projectId, req.params.userId, req.user.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

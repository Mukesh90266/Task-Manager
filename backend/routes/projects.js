const express = require('express');
const router = express.Router();
const { body, param, validationResult } = require('express-validator');
const Project = require('../models/Project');
const Task = require('../models/Task');
const auth = require('../middleware/auth');
const { isAdmin } = require('../middleware/role');

// GET /api/projects
router.get('/', auth, async (req, res, next) => {
  try {
    let query = {};

    if (req.user.role !== 'admin') {
      query = {
        $or: [{ owner: req.user._id }, { members: req.user._id }],
      };
    }

    const projects = await Project.find(query)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar')
      .sort({ createdAt: -1 });

    // Add task count
    const projectsWithCount = await Promise.all(
      projects.map(async (project) => {
        const taskCount = await Task.countDocuments({ project: project._id });
        return { ...project.toObject(), taskCount };
      })
    );

    res.json(projectsWithCount);
  } catch (error) {
    next(error);
  }
});

// POST /api/projects (admin only)
router.post(
  '/',
  auth,
  isAdmin,
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Project name is required')
      .isLength({ max: 100 })
      .withMessage('Project name cannot exceed 100 characters'),
    body('deadline')
      .optional()
      .isISO8601()
      .withMessage('Deadline must be a valid date')
      .custom((value) => {
        if (value && new Date(value) <= new Date()) {
          throw new Error('Deadline must be a future date');
        }
        return true;
      }),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
      }

      const { name, description, members, deadline } = req.body;

      // Build members array ensuring owner is included
      let memberIds = members ? [...members] : [];
      const ownerIdStr = req.user._id.toString();
      if (!memberIds.map(String).includes(ownerIdStr)) {
        memberIds.unshift(req.user._id);
      }

      const project = await Project.create({
        name,
        description: description || '',
        owner: req.user._id,
        members: memberIds,
        deadline: deadline || null,
      });

      const populated = await Project.findById(project._id)
        .populate('owner', 'name email avatar')
        .populate('members', 'name email avatar');

      res.status(201).json(populated);
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/projects/:id
router.get('/:id', auth, async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    // Access check for non-admins
    if (req.user.role !== 'admin') {
      const isMember = project.members.some((m) => m._id.toString() === req.user._id.toString());
      const isOwner = project.owner._id.toString() === req.user._id.toString();
      if (!isMember && !isOwner) {
        return res.status(403).json({ message: 'Access denied.' });
      }
    }

    const tasks = await Task.find({ project: project._id })
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .sort({ createdAt: -1 });

    res.json({ ...project.toObject(), tasks });
  } catch (error) {
    next(error);
  }
});

// PUT /api/projects/:id
router.put('/:id', auth, async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const isOwner = project.owner.toString() === req.user._id.toString();
    const isAdminUser = req.user.role === 'admin';

    if (!isOwner && !isAdminUser) {
      return res.status(403).json({ message: 'Access denied. Admin or project owner only.' });
    }

    const { name, description, status, deadline, members } = req.body;

    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ message: 'Project name cannot be empty.' });
      project.name = name.trim();
    }
    if (description !== undefined) project.description = description;
    if (status !== undefined) {
      if (!['active', 'completed', 'archived'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status value.' });
      }
      project.status = status;
    }
    if (deadline !== undefined) {
      if (deadline && new Date(deadline) <= new Date()) {
        return res.status(400).json({ message: 'Deadline must be a future date.' });
      }
      project.deadline = deadline || null;
    }
    if (members !== undefined) {
      let memberIds = [...members];
      const ownerIdStr = project.owner.toString();
      if (!memberIds.map(String).includes(ownerIdStr)) {
        memberIds.unshift(project.owner);
      }
      project.members = memberIds;
    }

    await project.save();

    const updated = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/projects/:id (admin only)
router.delete('/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    await Task.deleteMany({ project: project._id });
    await project.deleteOne();

    res.json({ message: 'Project and all its tasks deleted successfully.' });
  } catch (error) {
    next(error);
  }
});

// POST /api/projects/:id/members (admin only)
router.post('/:id/members', auth, isAdmin, async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ message: 'userId is required.' });
    }

    if (project.members.map(String).includes(userId)) {
      return res.status(400).json({ message: 'User is already a member of this project.' });
    }

    project.members.push(userId);
    await project.save();

    const updated = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/projects/:id/members/:userId (admin only)
router.delete('/:id/members/:userId', auth, isAdmin, async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const { userId } = req.params;

    if (project.owner.toString() === userId) {
      return res.status(400).json({ message: 'Cannot remove the project owner from members.' });
    }

    project.members = project.members.filter((m) => m.toString() !== userId);
    await project.save();

    const updated = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

module.exports = router;

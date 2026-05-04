const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const Project = require('../models/Project');
const auth = require('../middleware/auth');

// Helper: check if user has access to a project
const userHasProjectAccess = async (userId, projectId, role) => {
  if (role === 'admin') return true;
  const project = await Project.findById(projectId);
  if (!project) return false;
  return (
    project.owner.toString() === userId.toString() ||
    project.members.map(String).includes(userId.toString())
  );
};

// GET /api/tasks/overdue  (must be before /:id route)
router.get('/overdue', auth, async (req, res, next) => {
  try {
    const now = new Date();
    let query = { dueDate: { $lt: now }, status: { $ne: 'done' } };

    if (req.user.role !== 'admin') {
      const userProjects = await Project.find({
        $or: [{ owner: req.user._id }, { members: req.user._id }],
      }).select('_id');
      const projectIds = userProjects.map((p) => p._id);
      query.project = { $in: projectIds };
    }

    const tasks = await Task.find(query)
      .populate('project', 'name')
      .populate('assignedTo', 'name email avatar')
      .sort({ dueDate: 1 });

    res.json(tasks);
  } catch (error) {
    next(error);
  }
});

// GET /api/tasks
router.get('/', auth, async (req, res, next) => {
  try {
    const { project, assignedTo, status, priority } = req.query;
    let query = {};

    if (req.user.role !== 'admin') {
      const userProjects = await Project.find({
        $or: [{ owner: req.user._id }, { members: req.user._id }],
      }).select('_id');
      const projectIds = userProjects.map((p) => p._id);
      query.project = { $in: projectIds };
    }

    if (project) query.project = project;
    if (assignedTo) query.assignedTo = assignedTo;
    if (status) query.status = status;
    if (priority) query.priority = priority;

    const tasks = await Task.find(query)
      .populate('project', 'name')
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    next(error);
  }
});

// POST /api/tasks
router.post(
  '/',
  auth,
  [
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Task title is required')
      .isLength({ max: 200 })
      .withMessage('Task title cannot exceed 200 characters'),
    body('project').notEmpty().withMessage('Project is required'),
    body('dueDate')
      .optional({ nullable: true })
      .custom((value) => {
        if (value && new Date(value) <= new Date()) {
          throw new Error('Due date must be a future date');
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

      const { title, description, project, assignedTo, priority, dueDate } = req.body;

      // Check user is member of the project
      const hasAccess = await userHasProjectAccess(req.user._id, project, req.user.role);
      if (!hasAccess) {
        return res.status(403).json({ message: 'You are not a member of this project.' });
      }

      const task = await Task.create({
        title,
        description: description || '',
        project,
        assignedTo: assignedTo || null,
        createdBy: req.user._id,
        priority: priority || 'medium',
        dueDate: dueDate || null,
      });

      const populated = await Task.findById(task._id)
        .populate('project', 'name')
        .populate('assignedTo', 'name email avatar')
        .populate('createdBy', 'name email avatar');

      res.status(201).json(populated);
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/tasks/:id
router.get('/:id', auth, async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('project', 'name')
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    const hasAccess = await userHasProjectAccess(req.user._id, task.project._id, req.user.role);
    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    res.json(task);
  } catch (error) {
    next(error);
  }
});

// PUT /api/tasks/:id
router.put('/:id', auth, async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    const hasAccess = await userHasProjectAccess(req.user._id, task.project, req.user.role);
    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const isAdminUser = req.user.role === 'admin';
    const isAssignee =
      task.assignedTo && task.assignedTo.toString() === req.user._id.toString();
    const isCreator = task.createdBy.toString() === req.user._id.toString();

    if (!isAdminUser && !isAssignee && !isCreator) {
      return res.status(403).json({ message: 'Access denied. You cannot edit this task.' });
    }

    if (isAdminUser || isCreator) {
      // Admin / creator can update any field
      const { title, description, assignedTo, status, priority, dueDate } = req.body;
      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (assignedTo !== undefined) task.assignedTo = assignedTo || null;
      if (status !== undefined) task.status = status;
      if (priority !== undefined) task.priority = priority;
      if (dueDate !== undefined) task.dueDate = dueDate || null;
    } else if (isAssignee) {
      // Assigned member can only update status
      if (req.body.status !== undefined) {
        task.status = req.body.status;
      } else {
        return res.status(403).json({ message: 'As an assignee you can only update the status.' });
      }
    }

    await task.save();

    const updated = await Task.findById(task._id)
      .populate('project', 'name')
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    const isAdminUser = req.user.role === 'admin';
    const isCreator = task.createdBy.toString() === req.user._id.toString();

    if (!isAdminUser && !isCreator) {
      return res.status(403).json({ message: 'Access denied. Admin or task creator only.' });
    }

    await task.deleteOne();
    res.json({ message: 'Task deleted successfully.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

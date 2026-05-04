const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const Project = require('../models/Project');
const auth = require('../middleware/auth');

// GET /api/dashboard/stats
router.get('/stats', auth, async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const userId = req.user._id;

    let projectQuery = {};
    let taskQuery = {};

    if (!isAdmin) {
      const userProjects = await Project.find({
        $or: [{ owner: userId }, { members: userId }],
      }).select('_id');
      const projectIds = userProjects.map((p) => p._id);
      projectQuery = { _id: { $in: projectIds } };
      taskQuery = { project: { $in: projectIds } };
    }

    const now = new Date();

    const [
      totalProjects,
      totalTasks,
      todoCount,
      inProgressCount,
      doneCount,
      overdueCount,
      myTasksCount,
      recentTasks,
      recentProjects,
    ] = await Promise.all([
      Project.countDocuments(projectQuery),
      Task.countDocuments(taskQuery),
      Task.countDocuments({ ...taskQuery, status: 'todo' }),
      Task.countDocuments({ ...taskQuery, status: 'in-progress' }),
      Task.countDocuments({ ...taskQuery, status: 'done' }),
      Task.countDocuments({
        ...taskQuery,
        dueDate: { $lt: now },
        status: { $ne: 'done' },
      }),
      isAdmin
        ? Task.countDocuments({ assignedTo: userId })
        : Task.countDocuments({ ...taskQuery, assignedTo: userId }),
      Task.find(taskQuery)
        .populate('project', 'name')
        .populate('assignedTo', 'name avatar')
        .sort({ createdAt: -1 })
        .limit(5),
      Project.find(projectQuery)
        .populate('owner', 'name email')
        .sort({ createdAt: -1 })
        .limit(3),
    ]);

    res.json({
      totalProjects,
      totalTasks,
      tasksByStatus: {
        todo: todoCount,
        'in-progress': inProgressCount,
        done: doneCount,
      },
      overdueTasks: overdueCount,
      myTasks: myTasksCount,
      recentTasks,
      recentProjects,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

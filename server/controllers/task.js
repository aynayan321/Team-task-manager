const Task = require('../models/Task');
const Project = require('../models/Project');

// @desc    Create task
// @route   POST /api/tasks
// @access  Private/Admin
exports.createTask = async (req, res) => {
  try {
    const { title, description, dueDate, project, assignee } = req.body;

    // Check if project exists
    const projectExists = await Project.findById(project);
    if (!projectExists) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    const task = await Task.create({
      title,
      description,
      dueDate,
      project,
      assignee,
      creator: req.user.id
    });

    res.status(201).json({
      success: true,
      task
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Get tasks
// @route   GET /api/tasks
// @access  Private
exports.getTasks = async (req, res) => {
  try {
    let query;

    // Filter by project if provided
    const filter = {};
    if (req.query.project) {
      filter.project = req.query.project;
    }

    // Filter by status if provided
    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.user.role === 'Admin') {
      query = Task.find(filter)
        .populate('project', 'name')
        .populate('assignee', 'name email');
    } else {
      // Member sees assigned tasks
      filter.assignee = req.user.id;
      query = Task.find(filter)
        .populate('project', 'name')
        .populate('assignee', 'name email');
    }

    const tasks = await query.sort({ dueDate: 1 });

    res.status(200).json({
      success: true,
      tasks
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Update task status or details
// @route   PUT /api/tasks/:id
// @access  Private
exports.updateTask = async (req, res) => {
  try {
    let task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Access control
    if (req.user.role !== 'Admin') {
      // Member can ONLY update status
      if (task.assignee.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this task'
        });
      }

      // If member, only allow updating status
      if (req.body.status) {
        task.status = req.body.status;
        await task.save();
      } else {
        return res.status(400).json({
          success: false,
          message: 'Members can only update task status'
        });
      }
    } else {
      // Admin can update anything
      task = await Task.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
      });
    }

    // Fetch full task to return
    const updatedTask = await Task.findById(req.params.id)
      .populate('project', 'name')
      .populate('assignee', 'name email');

    res.status(200).json({
      success: true,
      task: updatedTask
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private/Admin
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    if (req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete tasks'
      });
    }

    await Task.deleteOne({ _id: req.params.id });

    res.status(200).json({
      success: true,
      message: 'Task removed'
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};
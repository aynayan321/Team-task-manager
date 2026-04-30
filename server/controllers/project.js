const Project = require('../models/Project');

// @desc    Create project
// @route   POST /api/projects
// @access  Private/Admin
exports.createProject = async (req, res) => {
  try {
    const { name, description, members } = req.body;

    const project = await Project.create({
      name,
      description,
      creator: req.user.id,
      members: members || []
    });

    res.status(201).json({
      success: true,
      project
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Get all projects
// @route   GET /api/projects
// @access  Private
exports.getProjects = async (req, res) => {
  try {
    let query;

    // Admin sees all projects, Member sees only assigned projects
    if (req.user.role === 'Admin') {
      query = Project.find().populate('members', 'name email');
    } else {
      query = Project.find({
        $or: [{ creator: req.user.id }, { members: req.user.id }]
      }).populate('members', 'name email');
    }

    const projects = await query.sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      projects
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Update project (e.g. edit members)
// @route   PUT /api/projects/:id
// @access  Private/Admin
exports.updateProject = async (req, res) => {
  try {
    let project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check if user is creator or Admin
    if (req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update project'
      });
    }

    project = await Project.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('members', 'name email');

    res.status(200).json({
      success: true,
      project
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Private/Admin
exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    if (req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete project'
      });
    }

    await Project.deleteOne({ _id: req.params.id });

    res.status(200).json({
      success: true,
      message: 'Project removed'
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};
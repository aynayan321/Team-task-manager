import React, { useState, useEffect } from 'react';
import { getProjects, createProject, updateProject, getUsers, Project, User } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Briefcase, Plus, Users, X, AlertCircle, Loader2 } from 'lucide-react';

const Projects: React.FC = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Project Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  // Edit Project Modal State
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [projData, usersData] = await Promise.all([
        getProjects(),
        user?.role === 'Admin' ? getUsers() : Promise.resolve([])
      ]);
      setProjects(projData);
      setUsers(usersData);
    } catch (err) {
      console.error('Failed to load projects data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const toggleMemberSelection = (userId: string) => {
    if (selectedMembers.includes(userId)) {
      setSelectedMembers(selectedMembers.filter(id => id !== userId));
    } else {
      setSelectedMembers([...selectedMembers, userId]);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      setError('Project name and description are required.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      await createProject(name, description, selectedMembers);
      setName('');
      setDescription('');
      setSelectedMembers([]);
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to create project');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClick = (project: Project) => {
    setEditingProject(project);
    setName(project.name);
    setDescription(project.description);
    setSelectedMembers(project.members.map(m => m.id || m._id));
    setIsModalOpen(true);
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;

    try {
      setIsSubmitting(true);
      setError('');
      await updateProject(editingProject.id, name, description, selectedMembers);
      setName('');
      setDescription('');
      setSelectedMembers([]);
      setEditingProject(null);
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to update project');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openNewModal = () => {
    setEditingProject(null);
    setName('');
    setDescription('');
    setSelectedMembers([]);
    setIsModalOpen(true);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-4rem)]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Projects</h1>
          <p className="text-slate-500 mt-1">Manage team scopes, participants, and goals.</p>
        </div>

        {user?.role === 'Admin' && (
          <button
            onClick={openNewModal}
            className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="h-5 w-5" />
            <span>New Project</span>
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl shadow-sm border border-slate-100">
          <Briefcase className="h-16 w-16 mx-auto text-slate-300 stroke-1 mb-4" />
          <h3 className="text-lg font-bold text-slate-700">No projects yet</h3>
          <p className="text-slate-400 mt-1 max-w-sm mx-auto">
            {user?.role === 'Admin'
              ? 'Get started by clicking the "New Project" button above.'
              : 'You are not assigned to any projects yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map(project => (
            <div key={project.id} className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <h3 className="text-lg font-bold text-slate-900 truncate pr-4">{project.name}</h3>
                  {user?.role === 'Admin' && (
                    <button
                      onClick={() => handleEditClick(project)}
                      className="text-2xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                  )}
                </div>
                <p className="text-sm text-slate-500 mt-2 line-clamp-3">{project.description}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100">
                <div className="flex items-center space-x-2 text-slate-600 mb-3">
                  <Users className="h-4 w-4 text-slate-400" />
                  <span className="text-xs font-semibold">Team Members ({(project.members || []).length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(project.members || []).length === 0 ? (
                    <span className="text-2xs text-slate-400 italic">No members assigned</span>
                  ) : (
                    project.members.map((member: any) => (
                      <span
                        key={member.id || member._id}
                        className="text-2xs bg-slate-50 text-slate-600 font-medium px-2 py-1 rounded border border-slate-200"
                        title={member.email}
                      >
                        {member.name}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Project Modal (Create/Edit) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 mx-4 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-6 w-6" />
            </button>

            <h2 className="text-xl font-bold text-slate-900 mb-6">
              {editingProject ? 'Edit Project' : 'Create New Project'}
            </h2>

            {error && (
              <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-200 mb-4 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={editingProject ? handleUpdateSubmit : handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Project Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="e.g. Sales Dashboard"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  className="block w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="Summarize the project objectives..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Assign Team Members</label>
                <div className="border border-slate-200 rounded-lg p-3 max-h-48 overflow-y-auto space-y-1 bg-slate-50">
                  {users.length === 0 ? (
                    <span className="text-xs text-slate-500">No other team members found.</span>
                  ) : (
                    users.map(u => (
                      <label
                        key={u.id}
                        className="flex items-center space-x-2 py-1.5 px-2 hover:bg-indigo-50 rounded cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedMembers.includes(u.id)}
                          onChange={() => toggleMemberSelection(u.id)}
                          className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 rounded"
                        />
                        <div className="text-sm">
                          <div className="font-medium text-slate-800">{u.name}</div>
                          <div className="text-2xs text-slate-500">{u.email}</div>
                        </div>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer flex items-center"
                >
                  {isSubmitting && <Loader2 className="animate-spin h-4 w-4 mr-2" />}
                  {editingProject ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;
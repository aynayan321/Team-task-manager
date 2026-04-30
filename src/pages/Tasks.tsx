import React, { useState, useEffect } from 'react';
import { getTasks, getProjects, createTask, updateTask, deleteTask, getUsers, Task, Project, User } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ListTodo, Plus, Calendar, User as UserIcon, Clock, Trash2, X, AlertCircle, Loader2 } from 'lucide-react';

const Tasks: React.FC = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [projectFilter, setProjectFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedAssignee, setSelectedAssignee] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tasksData, projectsData, usersData] = await Promise.all([
        getTasks(projectFilter || undefined, statusFilter || undefined),
        getProjects(),
        user?.role === 'Admin' ? getUsers() : Promise.resolve([])
      ]);
      setTasks(tasksData);
      setProjects(projectsData);
      setUsers(usersData);
    } catch (err) {
      console.error('Failed to load tasks', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [projectFilter, statusFilter, user]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !dueDate || !selectedProject || !selectedAssignee) {
      setError('All fields are required.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      await createTask(title, description, dueDate, selectedProject, selectedAssignee);
      setTitle('');
      setDescription('');
      setDueDate('');
      setSelectedProject('');
      setSelectedAssignee('');
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to create task');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: 'Pending' | 'In Progress' | 'Completed') => {
    try {
      await updateTask(taskId, { status: newStatus });
      // Update local state
      setTasks(tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
    } catch (err) {
      console.error('Failed to update task status', err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await deleteTask(taskId);
      setTasks(tasks.filter(t => t.id !== taskId));
    } catch (err) {
      console.error('Failed to delete task', err);
    }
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
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Tasks</h1>
          <p className="text-slate-500 mt-1">Track schedules, assign work, and check completion.</p>
        </div>

        {user?.role === 'Admin' && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg shadow-sm transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus className="h-5 w-5" />
            <span>New Task</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 mb-8 flex flex-col sm:flex-row gap-4 items-center">
        <div className="w-full sm:w-auto flex-1">
          <label className="block text-2xs font-semibold text-slate-500 uppercase mb-1">Filter by Project</label>
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="block w-full sm:w-64 px-3 py-2 border border-slate-200 bg-white rounded-lg text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">All Projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div className="w-full sm:w-auto">
          <label className="block text-2xs font-semibold text-slate-500 uppercase mb-1">Filter by Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="block w-full sm:w-48 px-3 py-2 border border-slate-200 bg-white rounded-lg text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Tasks Table/Grid */}
      {tasks.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl shadow-sm border border-slate-100">
          <ListTodo className="h-16 w-16 mx-auto text-slate-300 stroke-1 mb-4" />
          <h3 className="text-lg font-bold text-slate-700">No tasks found</h3>
          <p className="text-slate-400 mt-1">Refine your filters or create a new task.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tasks.map(task => {
            const isOverdue = task.status !== 'Completed' && new Date(task.dueDate) < new Date(new Date().setHours(0,0,0,0));
            return (
              <div
                key={task.id}
                className={`bg-white rounded-xl shadow-sm border p-6 flex flex-col justify-between transition-all ${
                  task.status === 'Completed'
                    ? 'border-emerald-100 bg-emerald-50/5'
                    : isOverdue
                    ? 'border-red-200 bg-red-50/5'
                    : 'border-slate-100'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start">
                    <span className={`text-2xs px-2.5 py-1 rounded-full font-bold border ${
                      task.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : task.status === 'In Progress'
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>
                      {task.status}
                    </span>

                    {user?.role === 'Admin' && (
                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        className="text-slate-400 hover:text-red-500 p-1 rounded-md transition-colors cursor-pointer"
                        title="Delete Task"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mt-3">{task.title}</h3>
                  <p className="text-sm text-slate-500 mt-1 line-clamp-2">{task.description}</p>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center text-xs text-slate-600 gap-2">
                      <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                      <span className="font-medium">Project:</span>
                      <span className="text-slate-800 font-semibold truncate">{task.project?.name || 'Unassigned'}</span>
                    </div>

                    <div className="flex items-center text-xs text-slate-600 gap-2">
                      <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                      <span className="font-medium">Due Date:</span>
                      <span className={`font-semibold ${isOverdue ? 'text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-200' : 'text-slate-800'}`}>
                        {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-center text-xs text-slate-600 gap-2">
                      <UserIcon className="h-4 w-4 text-slate-400 shrink-0" />
                      <span className="font-medium">Assignee:</span>
                      <span className="text-slate-800 font-semibold">{task.assignee?.name || 'Unassigned'}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <div className="flex flex-col gap-2">
                    <label className="text-2xs font-bold uppercase text-slate-400">Update Status</label>
                    <div className="grid grid-cols-3 gap-1">
                      {(['Pending', 'In Progress', 'Completed'] as const).map(s => (
                        <button
                          key={s}
                          onClick={() => handleStatusChange(task.id, s)}
                          className={`text-2xs py-1.5 rounded font-semibold cursor-pointer transition-colors border ${
                            task.status === s
                              ? s === 'Completed'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : s === 'In Progress'
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-700 text-white border-slate-700'
                              : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task Modal (Create) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 mx-4 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-6 w-6" />
            </button>

            <h2 className="text-xl font-bold text-slate-900 mb-6">Assign New Task</h2>

            {error && (
              <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-200 mb-4 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="e.g. Design Landing Page"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="block w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="What needs to be done?"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Project</label>
                  <select
                    required
                    value={selectedProject}
                    onChange={(e) => setSelectedProject(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-300 bg-white rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  >
                    <option value="">Select Project</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Assign To</label>
                <select
                  required
                  value={selectedAssignee}
                  onChange={(e) => setSelectedAssignee(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-300 bg-white rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  <option value="">Select Member</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                  ))}
                </select>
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
                  Assign Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;
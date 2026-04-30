import React, { useState, useEffect } from 'react';
import { getTasks, getProjects, Task, Project } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CheckSquare, Clock, AlertTriangle, ListTodo, Briefcase, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tasksData, projectsData] = await Promise.all([
        getTasks(),
        getProjects()
      ]);
      setTasks(tasksData);
      setProjects(projectsData);
    } catch (err) {
      console.error('Failed to fetch dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'Completed').length;
  const inProgressTasks = tasks.filter(t => t.status === 'In Progress').length;
  const pendingTasks = tasks.filter(t => t.status === 'Pending').length;

  const overdueTasks = tasks.filter(t => {
    if (t.status === 'Completed') return false;
    const due = new Date(t.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return due < today;
  }).length;

  const filteredTasks = statusFilter === 'all'
    ? tasks
    : tasks.filter(t => t.status === statusFilter);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-4rem)]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900">Welcome back, {user?.name}</h1>
        <p className="text-slate-500 mt-1">Here's a snapshot of your team's current status.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-10">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
            <ListTodo className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{totalTasks}</div>
            <div className="text-xs font-medium text-slate-500 uppercase">Total Tasks</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <CheckSquare className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{completedTasks}</div>
            <div className="text-xs font-medium text-slate-500 uppercase">Completed</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{pendingTasks + inProgressTasks}</div>
            <div className="text-xs font-medium text-slate-500 uppercase">In Progress / Pending</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="p-3 bg-red-50 text-red-600 rounded-lg">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{overdueTasks}</div>
            <div className="text-xs font-medium text-slate-500 uppercase">Overdue Tasks</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Tasks */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 mb-4 gap-3">
            <h2 className="text-lg font-bold text-slate-900">Your Tasks</h2>
            <div className="flex space-x-2">
              {(['all', 'Pending', 'In Progress', 'Completed'] as const).map(status => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1 text-xs font-medium rounded-full cursor-pointer transition-colors ${
                    statusFilter === status
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {status === 'all' ? 'All' : status}
                </button>
              ))}
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <ListTodo className="h-12 w-12 mx-auto mb-3 stroke-1" />
              <p className="text-sm">No tasks match your criteria.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredTasks.slice(0, 5).map(task => {
                const isOverdue = task.status !== 'Completed' && new Date(task.dueDate) < new Date(new Date().setHours(0,0,0,0));
                return (
                  <div key={task.id} className="py-4 flex items-center justify-between">
                    <div className="min-w-0 pr-4">
                      <h4 className="text-sm font-semibold text-slate-900 truncate">{task.title}</h4>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{task.project?.name}</p>
                      <div className="flex items-center space-x-2 mt-2">
                        <span className={`text-2xs px-2 py-0.5 rounded-full font-semibold border ${
                          task.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : task.status === 'In Progress'
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {task.status}
                        </span>
                        <span className={`text-2xs font-medium flex items-center ${isOverdue ? 'text-red-500' : 'text-slate-400'}`}>
                          Due: {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <Link
                      to="/tasks"
                      className="p-1 hover:bg-slate-50 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}

          {filteredTasks.length > 5 && (
            <div className="mt-4 pt-4 border-t border-slate-100 text-center">
              <Link to="/tasks" className="text-sm font-semibold text-indigo-600 hover:text-indigo-500">
                View All {filteredTasks.length} Tasks
              </Link>
            </div>
          )}
        </div>

        {/* Projects Summary */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <div className="pb-4 border-b border-slate-100 mb-4 flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-900">Projects</h2>
            {user?.role === 'Admin' && (
              <Link to="/projects" className="text-xs font-semibold text-indigo-600 hover:text-indigo-500">
                + New
              </Link>
            )}
          </div>

          {projects.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Briefcase className="h-12 w-12 mx-auto mb-3 stroke-1" />
              <p className="text-sm">No projects found.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {projects.slice(0, 4).map(project => (
                <Link
                  key={project.id}
                  to="/projects"
                  className="block p-4 rounded-lg border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/20 transition-all"
                >
                  <div className="text-sm font-bold text-slate-800">{project.name}</div>
                  <div className="text-xs text-slate-500 truncate mt-1">{project.description}</div>
                  <div className="flex items-center justify-between mt-3">
                    <span className="text-2xs text-indigo-600 font-medium">
                      {(project.members || []).length} Team Members
                    </span>
                  </div>
                </Link>
              ))}
              {projects.length > 4 && (
                <div className="text-center pt-2">
                  <Link to="/projects" className="text-sm font-semibold text-indigo-600 hover:text-indigo-500">
                    View all {projects.length} Projects
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
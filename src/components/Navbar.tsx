import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CheckSquare, LayoutDashboard, Briefcase, Users, LogOut } from 'lucide-react';

const Navbar: React.FC = () => {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  const isActive = (path: string) => {
    return location.pathname === path ? 'bg-indigo-700 text-white' : 'text-indigo-100 hover:bg-indigo-600 hover:text-white';
  };

  return (
    <nav className="bg-indigo-600 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link to="/dashboard" className="flex items-center space-x-2 font-bold text-xl tracking-wider">
              <CheckSquare className="h-6 w-6" />
              <span>TeamTask</span>
            </Link>
            <div className="hidden md:block ml-10">
              <div className="flex items-baseline space-x-4">
                <Link
                  to="/dashboard"
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/dashboard')}`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Dashboard</span>
                </Link>
                <Link
                  to="/projects"
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/projects')}`}
                >
                  <Briefcase className="h-4 w-4" />
                  <span>Projects</span>
                </Link>
                <Link
                  to="/tasks"
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/tasks')}`}
                >
                  <Users className="h-4 w-4" />
                  <span>Tasks</span>
                </Link>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-medium">{user.name}</div>
              <div className="text-xs text-indigo-200 capitalize font-semibold">{user.role}</div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-1 bg-indigo-700 hover:bg-indigo-800 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer shadow-sm"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>
      {/* Mobile Nav */}
      <div className="md:hidden border-t border-indigo-500 flex justify-around py-2">
        <Link to="/dashboard" className={`p-2 rounded-md flex flex-col items-center text-xs ${isActive('/dashboard')}`}>
          <LayoutDashboard className="h-5 w-5" />
          <span>Dash</span>
        </Link>
        <Link to="/projects" className={`p-2 rounded-md flex flex-col items-center text-xs ${isActive('/projects')}`}>
          <Briefcase className="h-5 w-5" />
          <span>Projects</span>
        </Link>
        <Link to="/tasks" className={`p-2 rounded-md flex flex-col items-center text-xs ${isActive('/tasks')}`}>
          <Users className="h-5 w-5" />
          <span>Tasks</span>
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;
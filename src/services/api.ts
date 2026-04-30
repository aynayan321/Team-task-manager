import axios from 'axios';

// Types
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Member';
}

export interface Project {
  id: string;
  _id?: string;
  name: string;
  description: string;
  creator: string;
  members: any[];
  createdAt: string;
}

export interface Task {
  id: string;
  _id?: string;
  title: string;
  description: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  dueDate: string;
  project: any;
  assignee: any;
  creator: string;
  createdAt: string;
}

const API_URL = ((import.meta as any).env?.VITE_API_URL) || '';

// Axios Instance
const api = axios.create({
  baseURL: API_URL || '/api',
});

// Set token
export const setAuthToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    localStorage.setItem('ttm_token', token);
  } else {
    delete api.defaults.headers.common['Authorization'];
    localStorage.removeItem('ttm_token');
  }
};

// --- MOCK DATABASE (LocalStorage) ---
const getMockData = () => {
  const users = JSON.parse(localStorage.getItem('ttm_users') || '[]');
  const projects = JSON.parse(localStorage.getItem('ttm_projects') || '[]');
  const tasks = JSON.parse(localStorage.getItem('ttm_tasks') || '[]');
  return { users, projects, tasks };
};

const saveMockData = (data: { users?: any[]; projects?: any[]; tasks?: any[] }) => {
  if (data.users) localStorage.setItem('ttm_users', JSON.stringify(data.users));
  if (data.projects) localStorage.setItem('ttm_projects', JSON.stringify(data.projects));
  if (data.tasks) localStorage.setItem('ttm_tasks', JSON.stringify(data.tasks));
};

// Initialize Mock Data with some defaults if empty
const initMockData = () => {
  const { users, projects } = getMockData();
  if (users.length === 0) {
    const defaultUsers = [
      { id: 'u1', name: 'Admin User', email: 'admin@test.com', password: 'password', role: 'Admin' },
      { id: 'u2', name: 'John Member', email: 'john@test.com', password: 'password', role: 'Member' },
      { id: 'u3', name: 'Jane Member', email: 'jane@test.com', password: 'password', role: 'Member' }
    ];
    saveMockData({ users: defaultUsers });
  }
  if (projects.length === 0) {
    const defaultProjects = [
      { id: 'p1', name: 'Corporate Website Redesign', description: 'Redesigning the public facing company website.', creator: 'u1', members: ['u1', 'u2', 'u3'], createdAt: new Date().toISOString() }
    ];
    saveMockData({ projects: defaultProjects });
  }
};
initMockData();

const useMock = !API_URL;

// --- AUTH API ---
export const login = async (email: string, password: string): Promise<{ token: string; user: User }> => {
  if (useMock) {
    const { users } = getMockData();
    const user = users.find((u: any) => u.email === email && u.password === password);
    if (!user) throw new Error('Invalid email or password');
    const token = `mock-jwt-token-for-${user.id}`;
    setAuthToken(token);
    localStorage.setItem('ttm_current_user', JSON.stringify(user));
    return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role as 'Admin' | 'Member' } };
  } else {
    const res = await api.post('/auth/login', { email, password });
    setAuthToken(res.data.token);
    return res.data;
  }
};

export const register = async (name: string, email: string, password: string, role: string): Promise<{ token: string; user: User }> => {
  if (useMock) {
    const { users } = getMockData();
    if (users.find((u: any) => u.email === email)) throw new Error('User already exists');
    const newUser = { id: `u_${Date.now()}`, name, email, password, role };
    users.push(newUser);
    saveMockData({ users });
    const token = `mock-jwt-token-for-${newUser.id}`;
    setAuthToken(token);
    localStorage.setItem('ttm_current_user', JSON.stringify(newUser));
    return { token, user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role as 'Admin' | 'Member' } };
  } else {
    const res = await api.post('/auth/register', { name, email, password, role });
    setAuthToken(res.data.token);
    return res.data;
  }
};

export const getMe = async (): Promise<{ user: User }> => {
  if (useMock) {
    const userJson = localStorage.getItem('ttm_current_user');
    if (!userJson) throw new Error('Not authenticated');
    return { user: JSON.parse(userJson) };
  } else {
    const res = await api.get('/auth/me');
    return res.data;
  }
};

export const getUsers = async (): Promise<User[]> => {
  if (useMock) {
    const { users } = getMockData();
    return users.map((u: any) => ({ id: u.id, name: u.name, email: u.email, role: u.role as 'Admin' | 'Member' }));
  } else {
    const res = await api.get('/auth/users');
    return res.data.users.map((u: any) => ({ id: u._id || u.id, name: u.name, email: u.email, role: u.role }));
  }
};

// --- PROJECT API ---
export const getProjects = async (): Promise<Project[]> => {
  if (useMock) {
    const { projects, users } = getMockData();
    const currentUserJson = localStorage.getItem('ttm_current_user');
    if (!currentUserJson) throw new Error('Not authenticated');
    const currentUser = JSON.parse(currentUserJson);

    let userProjects = projects;
    if (currentUser.role !== 'Admin') {
      userProjects = projects.filter((p: any) => p.creator === currentUser.id || p.members.includes(currentUser.id));
    }

    return userProjects.map((p: any) => ({
      ...p,
      members: (p.members || []).map((mid: string) => users.find((u: any) => u.id === mid)).filter(Boolean)
    }));
  } else {
    const res = await api.get('/projects');
    return res.data.projects.map((p: any) => ({
      ...p,
      id: p._id || p.id
    }));
  }
};

export const createProject = async (name: string, description: string, members: string[]): Promise<Project> => {
  if (useMock) {
    const { projects } = getMockData();
    const currentUserJson = localStorage.getItem('ttm_current_user');
    if (!currentUserJson) throw new Error('Not authenticated');
    const currentUser = JSON.parse(currentUserJson);

    const newProject = {
      id: `p_${Date.now()}`,
      name,
      description,
      creator: currentUser.id,
      members: members || [],
      createdAt: new Date().toISOString()
    };

    projects.push(newProject);
    saveMockData({ projects });
    return newProject;
  } else {
    const res = await api.post('/projects', { name, description, members });
    return { ...res.data.project, id: res.data.project._id || res.data.project.id };
  }
};

export const updateProject = async (id: string, name: string, description: string, members: string[]): Promise<Project> => {
  if (useMock) {
    const { projects } = getMockData();
    const index = projects.findIndex((p: any) => p.id === id);
    if (index === -1) throw new Error('Project not found');

    projects[index] = {
      ...projects[index],
      name,
      description,
      members
    };

    saveMockData({ projects });
    return projects[index];
  } else {
    const res = await api.put(`/projects/${id}`, { name, description, members });
    return { ...res.data.project, id: res.data.project._id || res.data.project.id };
  }
};

// --- TASK API ---
export const getTasks = async (projectId?: string, status?: string): Promise<Task[]> => {
  if (useMock) {
    const { tasks, projects, users } = getMockData();
    const currentUserJson = localStorage.getItem('ttm_current_user');
    if (!currentUserJson) throw new Error('Not authenticated');
    const currentUser = JSON.parse(currentUserJson);

    let filteredTasks = tasks;
    if (currentUser.role !== 'Admin') {
      filteredTasks = tasks.filter((t: any) => t.assignee === currentUser.id);
    }

    if (projectId) {
      filteredTasks = filteredTasks.filter((t: any) => t.project === projectId);
    }

    if (status) {
      filteredTasks = filteredTasks.filter((t: any) => t.status === status);
    }

    return filteredTasks.map((t: any) => ({
      ...t,
      project: projects.find((p: any) => p.id === t.project) || { id: t.project, name: 'Unknown Project' },
      assignee: users.find((u: any) => u.id === t.assignee) || { id: t.assignee, name: 'Unassigned' }
    }));
  } else {
    const params: any = {};
    if (projectId) params.project = projectId;
    if (status) params.status = status;
    const res = await api.get('/tasks', { params });
    return res.data.tasks.map((t: any) => ({
      ...t,
      id: t._id || t.id
    }));
  }
};

export const createTask = async (title: string, description: string, dueDate: string, project: string, assignee: string): Promise<Task> => {
  if (useMock) {
    const { tasks } = getMockData();
    const currentUserJson = localStorage.getItem('ttm_current_user');
    if (!currentUserJson) throw new Error('Not authenticated');
    const currentUser = JSON.parse(currentUserJson);

    const newTask = {
      id: `t_${Date.now()}`,
      title,
      description,
      dueDate,
      project,
      assignee,
      status: 'Pending' as const,
      creator: currentUser.id,
      createdAt: new Date().toISOString()
    };

    tasks.push(newTask);
    saveMockData({ tasks });
    return newTask;
  } else {
    const res = await api.post('/tasks', { title, description, dueDate, project, assignee });
    return { ...res.data.task, id: res.data.task._id || res.data.task.id };
  }
};

export const updateTask = async (id: string, updateData: Partial<Task>): Promise<Task> => {
  if (useMock) {
    const { tasks, projects, users } = getMockData();
    const index = tasks.findIndex((t: any) => t.id === id);
    if (index === -1) throw new Error('Task not found');

    tasks[index] = {
      ...tasks[index],
      ...updateData
    };

    saveMockData({ tasks });

    const t = tasks[index];
    return {
      ...t,
      project: projects.find((p: any) => p.id === t.project) || { id: t.project, name: 'Unknown Project' },
      assignee: users.find((u: any) => u.id === t.assignee) || { id: t.assignee, name: 'Unassigned' }
    };
  } else {
    const res = await api.put(`/tasks/${id}`, updateData);
    return { ...res.data.task, id: res.data.task._id || res.data.task.id };
  }
};

export const deleteTask = async (id: string): Promise<void> => {
  if (useMock) {
    const { tasks } = getMockData();
    const filteredTasks = tasks.filter((t: any) => t.id !== id);
    saveMockData({ tasks: filteredTasks });
  } else {
    await api.delete(`/tasks/${id}`);
  }
};
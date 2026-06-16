import { User, Activity, ActivityState } from '../types';

// Client session storage helper
export function getSavedSession(): User | null {
  try {
    const data = localStorage.getItem('gestion_session');
    return data ? JSON.parse(data) : null;
  } catch (_) {
    return null;
  }
}

export function saveSession(user: User): void {
  localStorage.setItem('gestion_session', JSON.stringify(user));
}

export function clearSession(): void {
  localStorage.removeItem('gestion_session');
}

// Request helper to append headers and base URL
async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const session = getSavedSession();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  } as Record<string, string>;

  if (session) {
    headers['x-user-id'] = session.id;
    headers['x-user-role'] = session.rol;
  }

  const res = await fetch(endpoint, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Error de servidor (${res.status})`);
  }

  return res.json();
}

export const api = {
  // Auth
  async login(usuario: string, contrasena: string): Promise<User> {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ usuario, contrasena }),
    });
    if (data.user) {
      saveSession(data.user);
    }
    return data.user;
  },

  async register(payload: {
    nombreCompleto: string;
    correo: string;
    usuario: string;
    contrasena: string;
    rol: string;
  }): Promise<User> {
    const data = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.user) {
      saveSession(data.user);
    }
    return data.user;
  },

  // Users
  async getUsers(): Promise<User[]> {
    const data = await apiFetch('/api/users');
    return data.users;
  },

  async createUser(payload: Omit<User, 'id'>): Promise<User> {
    const data = await apiFetch('/api/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.user;
  },

  async updateUser(id: string, payload: Partial<Omit<User, 'id'>>): Promise<User> {
    const data = await apiFetch(`/api/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return data.user;
  },

  async deleteUser(id: string): Promise<void> {
    await apiFetch(`/api/users/${id}`, {
      method: 'DELETE',
    });
  },

  // Activities
  async getActivities(): Promise<Activity[]> {
    const data = await apiFetch('/api/activities');
    return data.activities;
  },

  async createActivity(payload: {
    titulo: string;
    descripcion: string;
    asignadoA?: string;
    estado?: ActivityState;
  }): Promise<Activity> {
    const data = await apiFetch('/api/activities', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.activity;
  },

  async assignActivity(id: string, asignadoA: string): Promise<Activity> {
    const data = await apiFetch(`/api/activities/${id}/assign`, {
      method: 'PUT',
      body: JSON.stringify({ asignadoA }),
    });
    return data.activity;
  },

  // General Update & Comment addition
  async updateActivity(
    id: string,
    payload: {
      descripcion?: string;
      estado?: ActivityState;
      asignadoA?: string;
      comentario?: string;
    }
  ): Promise<Activity> {
    const data = await apiFetch(`/api/activities/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return data.activity;
  },

  // Post individual comment directly
  async addComment(activityId: string, texto: string): Promise<Activity> {
    const data = await apiFetch(`/api/activities/${activityId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ texto }),
    });
    return data.activity;
  },
};

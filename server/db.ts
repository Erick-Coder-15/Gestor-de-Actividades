import fs from 'fs';
import path from 'path';
import { User, Activity, UserRole } from '../src/types';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'database.json');

interface DatabaseSchema {
  users: User[];
  activities: Activity[];
}

function ensureDbExists() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  if (!fs.existsSync(DB_FILE)) {
    const defaultAdmin: User = {
      id: 'admin-id',
      nombreCompleto: 'Administrador Principal',
      correo: 'admin@gestion.com',
      usuario: 'admin',
      contrasena: 'admin', // Simple default plain text password for this application
      rol: 'Administrador'
    };

    const initialSchema: DatabaseSchema = {
      users: [defaultAdmin],
      activities: []
    };

    fs.writeFileSync(DB_FILE, JSON.stringify(initialSchema, null, 2), 'utf-8');
  }
}

export function readDb(): DatabaseSchema {
  ensureDbExists();
  try {
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading database file, resetting...', error);
    const defaultSchema: DatabaseSchema = {
      users: [
        {
          id: 'admin-id',
          nombreCompleto: 'Administrador Principal',
          correo: 'admin@gestion.com',
          usuario: 'admin',
          contrasena: 'admin',
          rol: 'Administrador'
        }
      ],
      activities: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultSchema, null, 2), 'utf-8');
    return defaultSchema;
  }
}

export function writeDb(data: DatabaseSchema): void {
  ensureDbExists();
  const tempFile = `${DB_FILE}.tmp`;
  try {
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempFile, DB_FILE);
  } catch (error) {
    console.error('Error writing to database file:', error);
    if (fs.existsSync(tempFile)) {
      try { fs.unlinkSync(tempFile); } catch (_) {}
    }
    throw error;
  }
}

// User helper methods
export function getUsers(): User[] {
  return readDb().users;
}

export function getUserById(id: string): User | undefined {
  return getUsers().find(u => u.id === id);
}

export function getUserByUsername(username: string): User | undefined {
  return getUsers().find(u => u.usuario.toLowerCase() === username.toLowerCase());
}

export function addUser(user: User): void {
  const db = readDb();
  if (db.users.some(u => u.usuario.toLowerCase() === user.usuario.toLowerCase())) {
    throw new Error('El nombre de usuario ya existe.');
  }
  db.users.push(user);
  writeDb(db);
}

export function updateUser(id: string, updatedFields: Partial<Omit<User, 'id'>>): User {
  const db = readDb();
  const idx = db.users.findIndex(u => u.id === id);
  if (idx === -1) {
    throw new Error('Usuario no encontrado.');
  }

  // Check username uniqueness if altered
  if (updatedFields.usuario) {
    const existing = db.users.find(u => u.id !== id && u.usuario.toLowerCase() === updatedFields.usuario!.toLowerCase());
    if (existing) {
      throw new Error('El nombre de usuario ya está en uso.');
    }
  }

  db.users[idx] = { ...db.users[idx], ...updatedFields };
  writeDb(db);
  return db.users[idx];
}

export function deleteUser(id: string): void {
  const db = readDb();
  db.users = db.users.filter(u => u.id !== id);
  // Also clean up activities or assign them to empty?
  // Let's set activities assigned to deleted users as empty string or "no-asignado-id"
  db.activities = db.activities.map(act => {
    if (act.asignadoA === id) {
      return { ...act, asignadoA: '' };
    }
    return act;
  });
  writeDb(db);
}

// Activity helper methods
export function getActivities(): Activity[] {
  return readDb().activities;
}

export function getActivityById(id: string): Activity | undefined {
  return getActivities().find(a => a.id === id);
}

export function addActivity(activity: Activity): void {
  const db = readDb();
  db.activities.push(activity);
  writeDb(db);
}

export function updateActivity(id: string, updatedFields: Partial<Omit<Activity, 'id' | 'fechaCreacion'>>): Activity {
  const db = readDb();
  const idx = db.activities.findIndex(a => a.id === id);
  if (idx === -1) {
    throw new Error('Actividad no encontrada.');
  }
  db.activities[idx] = { ...db.activities[idx], ...updatedFields };
  writeDb(db);
  return db.activities[idx];
}

export function deleteActivity(id: string): void {
  const db = readDb();
  db.activities = db.activities.filter(a => a.id !== id);
  writeDb(db);
}

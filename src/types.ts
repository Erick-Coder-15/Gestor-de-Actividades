export type UserRole = 'Administrador' | 'Operador';

export interface User {
  id: string;
  nombreCompleto: string;
  correo: string;
  usuario: string; // utilized for login, must be unique
  contrasena: string;
  rol: UserRole;
}

export type ActivityState = 'En curso' | 'Finalizada' | 'En espera';

export interface Comment {
  id: string;
  autorId: string;
  autorNombre: string;
  texto: string;
  fecha: string;
}

export interface Activity {
  id: string;
  titulo: string;
  descripcion: string;
  asignadoA: string; // ID of the User
  fechaCreacion: string; // ISO date string, immutable
  estado: ActivityState; // defaults to 'En curso'
  comentarios: Comment[];
}

export interface SessionData {
  user: Omit<User, 'contrasena'> | null;
}

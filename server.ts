import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  getUsers,
  getUserById,
  getUserByUsername,
  addUser,
  updateUser,
  deleteUser,
  getActivities,
  getActivityById,
  addActivity,
  updateActivity,
  deleteActivity
} from './server/db';
import { User, Activity, Comment, ActivityState, UserRole } from './src/types';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON request body parser
  app.use(express.json());

  // Simple logger middleware
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  // API ROUTES

  // login
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { usuario, contrasena } = req.body;
    if (!usuario || !contrasena) {
      return res.status(400).json({ error: 'Usuario y contraseña son requeridos.' });
    }

    const user = getUserByUsername(usuario);
    if (!user || user.contrasena !== contrasena) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
    }

    const { contrasena: _, ...safeUser } = user;
    return res.json({ success: true, user: safeUser });
  });

  // register (creación de usuario en inicio / login)
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { nombreCompleto, correo, usuario, contrasena, rol } = req.body;
    if (!nombreCompleto || !correo || !usuario || !contrasena || !rol) {
      return res.status(400).json({ error: 'Todos los campos son requeridos.' });
    }

    try {
      const existing = getUserByUsername(usuario);
      if (existing) {
        return res.status(400).json({ error: 'El nombre de usuario ya existe.' });
      }

      const newUser: User = {
        id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        nombreCompleto,
        correo,
        usuario,
        contrasena,
        rol: rol as UserRole
      };

      addUser(newUser);
      const { contrasena: _, ...safeUser } = newUser;
      return res.json({ success: true, user: safeUser });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Error al registrar usuario.' });
    }
  });

  // Users management
  app.get('/api/users', (req: Request, res: Response) => {
    const users = getUsers().map(({ contrasena, ...u }) => u);
    return res.json({ success: true, users });
  });

  // Create User (Admin only)
  app.post('/api/users', (req: Request, res: Response) => {
    const adminRole = req.headers['x-user-role'];
    if (adminRole !== 'Administrador') {
      return res.status(403).json({ error: 'Acceso denegado. Se requiere rol de Administrador.' });
    }

    const { nombreCompleto, correo, usuario, contrasena, rol } = req.body;
    if (!nombreCompleto || !correo || !usuario || !contrasena || !rol) {
      return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
    }

    try {
      const existing = getUserByUsername(usuario);
      if (existing) {
        return res.status(400).json({ error: 'El nombre de usuario ya existe.' });
      }

      const id = `user-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const newUser: User = { id, nombreCompleto, correo, usuario, contrasena, rol };
      addUser(newUser);

      const { contrasena: _, ...safeUser } = newUser;
      return res.status(201).json({ success: true, user: safeUser });
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  });

  // Edit User (Admin only)
  app.put('/api/users/:id', (req: Request, res: Response) => {
    const adminRole = req.headers['x-user-role'];
    if (adminRole !== 'Administrador') {
      return res.status(403).json({ error: 'Acceso denegado. Se requiere rol de Administrador.' });
    }

    const { id } = req.params;
    const { nombreCompleto, correo, usuario, contrasena, rol } = req.body;

    try {
      const existing = getUserById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Usuario no encontrado.' });
      }

      const updatedFields: Partial<Omit<User, 'id'>> = {};
      if (nombreCompleto) updatedFields.nombreCompleto = nombreCompleto;
      if (correo) updatedFields.correo = correo;
      if (usuario) updatedFields.usuario = usuario;
      if (contrasena) updatedFields.contrasena = contrasena;
      if (rol) updatedFields.rol = rol;

      const updated = updateUser(id, updatedFields);
      const { contrasena: _, ...safeUser } = updated;
      return res.json({ success: true, user: safeUser });
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  });

  // Delete User (Admin only)
  app.delete('/api/users/:id', (req: Request, res: Response) => {
    const adminRole = req.headers['x-user-role'];
    const currentUserId = req.headers['x-user-id'];
    
    if (adminRole !== 'Administrador') {
      return res.status(403).json({ error: 'Acceso denegado. Se requiere rol de Administrador.' });
    }

    const { id } = req.params;
    if (id === 'admin-id' || id === currentUserId) {
      return res.status(400).json({ error: 'No es posible eliminarse a sí mismo o al administrador principal del sistema.' });
    }

    try {
      const existing = getUserById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Usuario no encontrado.' });
      }

      deleteUser(id);
      return res.json({ success: true, message: 'Usuario eliminado correctamente.' });
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  });


  // Activities management
  app.get('/api/activities', (req: Request, res: Response) => {
    const activities = getActivities();
    return res.json({ success: true, activities });
  });

  // Create Activity (Admin only)
  app.post('/api/activities', (req: Request, res: Response) => {
    const adminRole = req.headers['x-user-role'];
    if (adminRole !== 'Administrador') {
      return res.status(403).json({ error: 'Acceso denegado. Se requiere rol de Administrador para crear actividades.' });
    }

    const { titulo, descripcion, asignadoA, estado } = req.body;
    if (!titulo || !descripcion) {
      return res.status(400).json({ error: 'Título y descripción son requeridos.' });
    }

    try {
      // Validate assigned user if present
      if (asignadoA) {
        const u = getUserById(asignadoA);
        if (!u) {
          return res.status(400).json({ error: 'El usuario asignado no existe.' });
        }
      }

      const newActivity: Activity = {
        id: `activity-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        titulo,
        descripcion,
        asignadoA: asignadoA || '',
        fechaCreacion: new Date().toISOString(),
        estado: (estado as ActivityState) || 'En curso',
        comentarios: []
      };

      addActivity(newActivity);
      return res.status(201).json({ success: true, activity: newActivity });
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  });

  // Assign/Reassign activity (Separate menu for "Asignación de actividades")
  // Allows updating strictly the responsibe "asignadoA"
  app.put('/api/activities/:id/assign', (req: Request, res: Response) => {
    const adminRole = req.headers['x-user-role'];
    if (adminRole !== 'Administrador') {
      return res.status(403).json({ error: 'Acceso denegado. Se requiere rol de Administrador.' });
    }

    const { id } = req.params;
    const { asignadoA } = req.body;

    try {
      const activity = getActivityById(id);
      if (!activity) {
        return res.status(404).json({ error: 'Actividad no encontrada.' });
      }

      if (asignadoA) {
        const u = getUserById(asignadoA);
        if (!u) {
          return res.status(400).json({ error: 'El usuario asignado no existe.' });
        }
      }

      const updated = updateActivity(id, { asignadoA: asignadoA || '' });
      return res.json({ success: true, activity: updated });
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  });

  // Update Activity (General page) with role permissions
  // - Admin: can update anything (descripcion, estado, asignadoA) + add comments
  // - Operator:
  //    - Can add comments.
  //    - Can change "estado" ONLY if assigned to them.
  //    - Cannot modify description or asignadoA.
  app.put('/api/activities/:id', (req: Request, res: Response) => {
    const userId = req.headers['x-user-id'] as string;
    const userRole = req.headers['x-user-role'] as UserRole;

    if (!userId || !userRole) {
      return res.status(401).json({ error: 'Sesión inválida.' });
    }

    const { id } = req.params;
    const { descripcion, estado, asignadoA, comentario } = req.body;

    try {
      const activity = getActivityById(id);
      if (!activity) {
        return res.status(404).json({ error: 'Actividad no encontrada.' });
      }

      const changes: Partial<Omit<Activity, 'id' | 'fechaCreacion'>> = {};

      if (userRole === 'Administrador') {
        // Admins can do anything
        if (descripcion !== undefined) changes.descripcion = descripcion;
        if (estado !== undefined) changes.estado = estado;
        if (asignadoA !== undefined) {
          if (asignadoA) {
            const u = getUserById(asignadoA);
            if (!u) return res.status(400).json({ error: 'El usuario asignado no existe.' });
          }
          changes.asignadoA = asignadoA;
        }
      } else {
        // Operator logic
        // Check if modifying restricted fields
        if (descripcion !== undefined && descripcion !== activity.descripcion) {
          return res.status(403).json({ error: 'Permiso denegado. Solo administradores pueden cambiar la descripción.' });
        }
        if (asignadoA !== undefined && asignadoA !== activity.asignadoA) {
          return res.status(403).json({ error: 'Permiso denegado. Solo administradores pueden reasignar las actividades.' });
        }

        if (estado !== undefined && estado !== activity.estado) {
          // Is this activity assigned to them?
          if (activity.asignadoA !== userId) {
            return res.status(403).json({ error: 'Permiso denegado. Solo puedes de cambiar el estado de tus actividades asignadas.' });
          }
          changes.estado = estado;
        }
      }

      // Add a comment if provided
      if (comentario && comentario.trim() !== '') {
        const user = getUserById(userId);
        const authorName = user ? user.nombreCompleto : 'Usuario Desconocido';
        const newComment: Comment = {
          id: `comment-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          autorId: userId,
          autorNombre: authorName,
          texto: comentario.trim(),
          fecha: new Date().toISOString()
        };
        changes.comentarios = [...activity.comentarios, newComment];
      }

      const updated = updateActivity(id, changes);
      return res.json({ success: true, activity: updated });
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  });

  // Post dynamic comments directly to activity (accessible to all operators/admins)
  app.post('/api/activities/:id/comments', (req: Request, res: Response) => {
    const userId = req.headers['x-user-id'] as string;
    const { texto } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Usuario no autenticado.' });
    }
    if (!texto || texto.trim() === '') {
      return res.status(400).json({ error: 'Comentario vacío.' });
    }

    try {
      const activity = getActivityById(req.params.id);
      if (!activity) {
        return res.status(404).json({ error: 'Actividad no encontrada.' });
      }

      const user = getUserById(userId);
      const authorName = user ? user.nombreCompleto : 'Usuario Desconocido';

      const newComment: Comment = {
        id: `comment-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        autorId: userId,
        autorNombre: authorName,
        texto: texto.trim(),
        fecha: new Date().toISOString()
      };

      const updated = updateActivity(req.params.id, {
        comentarios: [...activity.comentarios, newComment]
      });

      return res.json({ success: true, activity: updated });
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  });

  // Service download or remote configuration setup files helper
  app.get('/api/installer/readme', (req: Request, res: Response) => {
    const readmeContent = `================================================================================
GUÍA DE INSTALACIÓN REMOTA - SISTEMA DE GESTIÓN DE ACTIVIDADES COLECTIVAS
================================================================================

Este documento contiene todo lo necesario para instalar el sistema en un
servidor externo (vPS, hosting Node.js, AWS, DigitalOcean Cloud, Heroku, etc.).

REQUISITOS DEL SISTEMA:
- Node.js (v18.0.0 o posterior recomendado)
- NPM (gestor de paquetes que viene con Node.js)

ESTRUCTURA DE ARCHIVOS DE LA APLICACIÓN:
La aplicación corre como una aplicación Full-Stack en Node.js configurada con
Express y Vite React. Toda la base de datos se almacena en el servidor local (Base de Datos
file-based JSON robusta en "data/database.json"). Esto asegura que no necesitas
instalar ningún motor DBMS externo como Postgres o MySQL, haciendo que la instalación
sea extremadamente rápida e inmune a fallos de conexión a bases de datos.

INSTRUCCIONES DE INSTALACIÓN:

1. Desempaquetar los archivos:
   Sube y descomprime el archivo ZIP de la aplicación en la carpeta destino de tu servidor.

2. Instalar dependencias:
   Abre una terminal en la carpeta principal del proyecto y ejecuta:
   $ npm install

3. Compilar la aplicación para producción:
   Este comando compila el frontend (Vite) y empaqueta el servidor Express en "dist/server.cjs":
   $ npm run build

4. Iniciar el servidor:
   Ejecuta el servidor en producción:
   $ npm start

   Por defecto, el servicio se monta en el puerto 3000 (bindea a la ip 0.0.0.0).

ORGANIZAR CON PM2 (Altamente Recomendado):
Para mantener la aplicación levantada de forma continua en segundo plano y reiniciar en caso de fallos:
1. Instalar PM2 globalmente:
   $ npm install -y pm2 -g
2. Arrancar la aplicación con producción:
   $ pm2 start dist/server.cjs --name "gestion-actividades"
3. Guardar estado del proceso para reboot de servidor:
   $ pm2 save
   $ pm2 startup

CONFIGURACIÓN DE PUERTOS Y NGINX REVERSE PROXY:
Si deseas acceder a través de un puerto de dominio público clásico (80 o 443 con HTTPS), configura un reverse proxy en Nginx:

server {
    listen 80;
    server_name tusupuestodominio.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
================================================================================
`;
    res.setHeader('Content-disposition', 'attachment; filename=INSTRUCCIONES_INSTALACION.txt');
    res.setHeader('Content-type', 'text/plain; charset=utf-8');
    return res.send(readmeContent);
  });


  // INTEGRATION WITH VITE / PRODUCCIÓN STATIC SERVING

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express custom server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});

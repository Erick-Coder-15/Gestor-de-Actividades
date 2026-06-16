import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Trash2, Edit2, ShieldAlert, CheckCircle2, X } from 'lucide-react';
import { api } from '../utils/api';
import { User, UserRole } from '../types';

interface UserManagementProps {
  currentUser: User;
  onUsersChanged: () => void;
  usersList: User[];
}

export default function UserManagement({
  currentUser,
  onUsersChanged,
  usersList
}: UserManagementProps) {
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [correo, setCorreo] = useState('');
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [rol, setRol] = useState<UserRole>('Operador');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isAdmin = currentUser.rol === 'Administrador';

  const resetForm = () => {
    setNombreCompleto('');
    setCorreo('');
    setUsuario('');
    setContrasena('');
    setRol('Operador');
    setEditingId(null);
    setErrorMsg('');
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      setErrorMsg('No tiene permisos para administrar usuarios.');
      return;
    }

    if (!nombreCompleto.trim() || !correo.trim() || !usuario.trim() || !contrasena.trim()) {
      setErrorMsg('Todos los campos son obligatorios.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (editingId) {
        // Edit User
        await api.updateUser(editingId, {
          nombreCompleto: nombreCompleto.trim(),
          correo: correo.trim(),
          usuario: usuario.trim(),
          contrasena: contrasena.trim(),
          rol
        });
        setSuccessMsg('¡Usuario modificado con éxito!');
      } else {
        // Create User
        await api.createUser({
          nombreCompleto: nombreCompleto.trim(),
          correo: correo.trim(),
          usuario: usuario.trim(),
          contrasena: contrasena.trim(),
          rol
        });
        setSuccessMsg('¡Usuario registrado con éxito en la plataforma!');
      }

      resetForm();
      onUsersChanged();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al procesar el usuario.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditSelect = (user: User) => {
    if (!isAdmin) return;
    setEditingId(user.id);
    setNombreCompleto(user.nombreCompleto);
    setCorreo(user.correo);
    setUsuario(user.usuario);
    setContrasena(user.contrasena || 'admin'); // Fallback password for view
    setRol(user.rol);
    setSuccessMsg('');
    setErrorMsg('');
  };

  const handleDelete = async (id: string) => {
    if (!isAdmin) return;
    if (id === currentUser.id) {
      setErrorMsg('No puedes eliminar tu propio usuario en sesión activa.');
      return;
    }
    if (id === 'admin-id') {
      setErrorMsg('El administrador de contingencia principal no puede ser eliminado.');
      return;
    }

    if (!window.confirm('¿Está completamente seguro de que desea eliminar permanentemente a este usuario?')) {
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await api.deleteUser(id);
      setSuccessMsg('Usuario retirado del sistema correctamente.');
      if (editingId === id) resetForm();
      onUsersChanged();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al eliminar usuario.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      
      {/* User Directory list (Left Cards Panel) */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 font-sans">Control de Personal</h3>
              <p className="text-xs text-slate-500">Usuarios inscritos en la corporación</p>
            </div>
          </div>
          <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-bold">
            Total: {usersList.length}
          </span>
        </div>

        {errorMsg && !editingId && (
          <div className="bg-red-50 text-red-600 border border-red-100 p-3 rounded-xl text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {successMsg && !editingId && (
          <div className="bg-emerald-50 text-emerald-600 border border-emerald-100 p-3 rounded-xl text-xs font-medium flex items-center gap-1.5 animate-pulse">
            <CheckCircle2 className="h-4 w-4" /> {successMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-1">
          {usersList.map((user) => {
            const hasSystemLocks = user.id === 'admin-id' || user.id === currentUser.id;

            return (
              <div
                key={user.id}
                className="bg-white border border-slate-200 p-4 rounded-xl flex flex-col justify-between hover:border-slate-350 transition-all hover:shadow-xs text-left"
              >
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className={`px-2 py-0.5 rounded text-[8.5px] font-bold uppercase tracking-wider ${
                      user.rol === 'Administrador' ? 'bg-slate-900 text-slate-100' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {user.rol}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">@{user.usuario}</span>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 leading-tight">
                    {user.nombreCompleto}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-[200px] truncate">{user.correo}</p>
                </div>

                {isAdmin && (
                  <div className="flex gap-2.5 mt-4 pt-3 border-t border-slate-100 justify-end">
                    <button
                      onClick={() => handleEditSelect(user)}
                      className="p-1 px-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 border border-slate-200 cursor-pointer"
                    >
                      <Edit2 className="h-3 w-3" /> Editar
                    </button>
                    <button
                      onClick={() => handleDelete(user.id)}
                      disabled={hasSystemLocks}
                      className={`p-1 px-2.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 border cursor-pointer ${
                        hasSystemLocks
                          ? 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed'
                          : 'bg-red-50 hover:bg-red-100 text-red-600 border-red-200'
                      }`}
                      title={hasSystemLocks ? "No se puede eliminar la cuenta actual" : "Eliminar"}
                    >
                      <Trash2 className="h-3 w-3" /> Eliminar
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Editor/Creation Form Column (Right Panel) */}
      <div className="lg:col-span-5">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <UserPlus className="h-4 w-4 text-blue-500" />
              {editingId ? 'Modificar Registro' : 'Inscribir Nuevo Usuario'}
            </h4>
            {editingId && (
              <button
                onClick={resetForm}
                className="text-slate-400 hover:text-slate-650 p-1 bg-slate-100 hover:bg-slate-200 rounded-full transition-all cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {!isAdmin ? (
            <div className="bg-amber-50 rounded-xl p-4 text-xs text-amber-800 leading-relaxed text-left">
              <div className="font-bold mb-1 flex items-center gap-1 text-amber-900">
                <ShieldAlert className="h-4 w-4 shrink-0" /> Restricción de Edición:
              </div>
              Usted posee una cuenta con perfil <strong>Operador</strong>. Únicamente los usuarios administradores pueden dar de alta cuentas, cambiar correos, contraseñas, o rescindir accesos.
            </div>
          ) : (
            <form onSubmit={handleCreateOrUpdate} className="space-y-4 text-left">
              {editingId && (
                <div className="bg-blue-50 text-blue-800 p-2.5 rounded-xl text-xs font-semibold">
                  Modificando la cuenta de: <span className="underline">@{usuario}</span>
                </div>
              )}

              {errorMsg && editingId && (
                <div className="bg-red-50 text-red-600 border border-red-100 p-3 rounded-xl text-xs font-semibold">
                  {errorMsg}
                </div>
              )}

              {successMsg && editingId && (
                <div className="bg-emerald-50 text-emerald-600 border border-emerald-100 p-3 rounded-xl text-xs font-medium">
                  {successMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: David Antonio Suárez"
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  required
                  placeholder="ej: david@sgt-colectivo.com"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Usuario (Login)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="davids"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Contraseña
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contraseña"
                    value={contrasena}
                    onChange={(e) => setContrasena(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                  Rol del Usuario
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRol('Operador')}
                    className={`py-2 px-3 text-xs font-bold border rounded-xl transition-all cursor-pointer ${
                      rol === 'Operador'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600 bg-white hover:bg-slate-50'
                    }`}
                  >
                    Operador
                  </button>
                  <button
                    type="button"
                    disabled={editingId === 'admin-id'}
                    onClick={() => setRol('Administrador')}
                    className={`py-2 px-3 text-xs font-bold border rounded-xl transition-all cursor-pointer ${
                      rol === 'Administrador'
                        ? 'border-slate-900 bg-slate-50 text-slate-900'
                        : 'border-slate-200 text-slate-600 bg-white hover:bg-slate-50'
                    } disabled:bg-slate-100 disabled:text-slate-350 disabled:cursor-not-allowed`}
                    title={editingId === 'admin-id' ? "El rol de este súper admin no se puede mitigar." : ""}
                  >
                    Administrador
                  </button>
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full text-center py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-all cursor-pointer"
                >
                  {loading
                    ? 'Procesando...'
                    : editingId
                    ? 'Guardar Modificaciones'
                    : 'Guardar Nuevo Usuario'}
                </button>
              </div>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="w-full text-center py-2 px-4 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
                >
                  Cancelar Edición Activa
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

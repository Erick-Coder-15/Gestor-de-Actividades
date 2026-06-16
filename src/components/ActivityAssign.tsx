import React, { useState } from 'react';
import { UserCheck, ShieldAlert, CheckCircle2, ArrowRight } from 'lucide-react';
import { api } from '../utils/api';
import { User, Activity } from '../types';

interface ActivityAssignProps {
  currentUser: User;
  onActivityAssigned: () => void;
  activitiesList: Activity[];
  usersList: User[];
}

export default function ActivityAssign({
  currentUser,
  onActivityAssigned,
  activitiesList,
  usersList
}: ActivityAssignProps) {
  const [selectedActivityId, setSelectedActivityId] = useState('');
  const [newAsignadoA, setNewAsignadoA] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const selectedActivity = activitiesList.find((a) => a.id === selectedActivityId);

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivityId) {
      setErrorMsg('Debe seleccionar una actividad primero.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await api.assignActivity(selectedActivityId, newAsignadoA);
      setSuccessMsg('¡Asignación actualizada correctamente!');
      onActivityAssigned();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al reasignar la actividad.');
    } finally {
      setLoading(false);
    }
  };

  if (currentUser.rol !== 'Administrador') {
    return (
      <div className="bg-red-50 text-red-700 border border-red-100 p-6 rounded-2xl max-w-2xl mx-auto flex flex-col items-center text-center">
        <ShieldAlert className="h-12 w-12 text-red-500 mb-4 animate-bounce" />
        <h3 className="text-lg font-bold">Acceso Restringido</h3>
        <p className="text-sm mt-1 max-w-md">
          Solamente los usuarios con el rol de <strong>Administrador</strong> tienen autorización para reasignar actividades.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-6">
        <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
          <UserCheck className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900">Asignación de Actividades</h3>
          <p className="text-xs text-slate-500">Cambie el operador responsable asignado a cualquier tarea</p>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 text-red-600 border border-red-100 p-4 rounded-xl text-sm mb-5 font-medium">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 text-emerald-600 border border-emerald-100 p-4 rounded-xl text-sm mb-5 font-medium flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 animate-pulse" />
          {successMsg}
        </div>
      )}

      <form onSubmit={handleAssignSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Seleccione la Actividad
          </label>
          <select
            value={selectedActivityId}
            onChange={(e) => {
              setSelectedActivityId(e.target.value);
              const act = activitiesList.find((a) => a.id === e.target.value);
              setNewAsignadoA(act ? act.asignadoA : '');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className="block w-full px-3 py-2.5 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
          >
            <option value="">-- Seleccionar una actividad --</option>
            {activitiesList.map((act) => (
              <option key={act.id} value={act.id}>
                [{act.estado}] {act.titulo}
              </option>
            ))}
          </select>
        </div>

        {selectedActivity && (
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-2">
            <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Detalles de la Tarea Actual</h4>
            <div className="text-sm font-semibold text-slate-950">{selectedActivity.titulo}</div>
            <p className="text-xs text-slate-600 leading-relaxed">{selectedActivity.descripcion}</p>
            <div className="flex items-center gap-4 text-xs pt-2 text-slate-500 border-t border-slate-200 mt-2">
              <div>
                <strong>Estado:</strong>{' '}
                <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                  selectedActivity.estado === 'En curso' ? 'bg-blue-100 text-blue-700' :
                  selectedActivity.estado === 'En espera' ? 'bg-amber-100 text-amber-700' :
                  'bg-emerald-100 text-emerald-700'
                }`}>
                  {selectedActivity.estado}
                </span>
              </div>
              <div>
                <strong>Responsable Actual:</strong>{' '}
                <span className="font-semibold text-slate-700">
                  {usersList.find((u) => u.id === selectedActivity.asignadoA)?.nombreCompleto || 'Sin asignar'}
                </span>
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Asignar Nuevo Responsable (Único Campo Editable)
          </label>
          <div className="relative">
            <select
              value={newAsignadoA}
              onChange={(e) => setNewAsignadoA(e.target.value)}
              className="block w-full pl-3 pr-10 py-2.5 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 appearance-none"
            >
              <option value="">-- Sin Asignado -- (Quitar asignación actual)</option>
              {usersList.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.nombreCompleto} ({user.rol})
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
              <UserCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Tal como lo exigen las instrucciones, en esta sección solo se puede reescribir quién responde por esta tarea.
          </p>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={loading || !selectedActivityId}
            className="flex items-center gap-2 py-2.5 px-6 rounded-xl shadow-sm text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-all cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Asignando...' : 'Guardar Nuevo Responsable'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { PlusCircle, Info, Calendar, ArrowRight, UserCheck, Play } from 'lucide-react';
import { api } from '../utils/api';
import { User, Activity, ActivityState } from '../types';

interface ActivityCreateProps {
  currentUser: User;
  onActivityCreated: () => void;
  usersList: User[];
}

export default function ActivityCreate({ currentUser, onActivityCreated, usersList }: ActivityCreateProps) {
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [asignadoA, setAsignadoA] = useState('');
  const [estado, setEstado] = useState<ActivityState>('En curso');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || !descripcion.trim()) {
      setErrorMsg('El título y la descripción son campos requeridos.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await api.createActivity({
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        asignadoA: asignadoA || undefined,
        estado: estado
      });

      setSuccessMsg('¡Actividad creada correctamente con estado por defecto!');
      setTitulo('');
      setDescripcion('');
      setAsignadoA('');
      setEstado('En curso');
      onActivityCreated();
    } catch (err: any) {
      setErrorMsg(err.message || 'Ocurrió un error al crear la actividad.');
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-6">
        <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
          <PlusCircle className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900">Crear Nueva Actividad</h3>
          <p className="text-xs text-slate-500">Registre una nueva tarea en el sistema</p>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 text-red-600 border border-red-100 p-4 rounded-xl text-sm mb-5 font-medium">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 text-emerald-600 border border-emerald-100 p-4 rounded-xl text-sm mb-5 font-medium flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-ping"></span>
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Título de la Actividad *
          </label>
          <input
            type="text"
            required
            placeholder="Ej: Migración de Servidor DNS / Backup de Producción"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            className="block w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Descripción Detallada *
          </label>
          <textarea
            required
            rows={4}
            placeholder="Escriba los pormenores y requerimientos técnicos específicos del trabajo..."
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            className="block w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Asignar a un Responsable
            </label>
            <div className="relative">
              <select
                value={asignadoA}
                onChange={(e) => setAsignadoA(e.target.value)}
                className="block w-full pl-3 pr-10 py-2.5 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 appearance-none"
              >
                <option value="">-- Dejar sin asignar temporalmente --</option>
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
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Fecha de Creación
            </label>
            <div className="relative">
              <input
                type="text"
                disabled
                value={new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl text-slate-400 text-sm bg-slate-100 cursor-not-allowed"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Calendar className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-1 text-[11px] text-slate-400 italic">La fecha y hora de creación se graban de manera inmutable.</p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Estado Inicial (Por defecto "En curso")
          </label>
          <div className="grid grid-cols-3 gap-3">
            {(['En curso', 'En espera', 'Finalizada'] as ActivityState[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setEstado(st)}
                className={`py-2.5 px-3 text-xs font-semibold border rounded-xl transition-all cursor-pointer ${
                  estado === st
                    ? st === 'En curso'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : st === 'En espera'
                      ? 'border-amber-500 bg-amber-50 text-amber-700'
                      : 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 text-slate-600 bg-white hover:bg-slate-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 py-2.5 px-6 rounded-xl shadow-sm text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-all cursor-pointer disabled:bg-blue-300"
          >
            {loading ? 'Procesando...' : 'Crear Actividad'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

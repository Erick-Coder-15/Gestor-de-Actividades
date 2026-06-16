import React, { useState, useEffect } from 'react';
import { RefreshCw, MessageSquare, Lock, Unlock, AlertTriangle, Send } from 'lucide-react';
import { api } from '../utils/api';
import { User, Activity, ActivityState } from '../types';

interface ActivityUpdateProps {
  currentUser: User;
  onActivityUpdated: () => void;
  activitiesList: Activity[];
  usersList: User[];
  preSelectedActivityId?: string; // Optional if navigated from home listing
}

export default function ActivityUpdate({
  currentUser,
  onActivityUpdated,
  activitiesList,
  usersList,
  preSelectedActivityId = ''
}: ActivityUpdateProps) {
  const [selectedActivityId, setSelectedActivityId] = useState(preSelectedActivityId);
  const [descripcion, setDescripcion] = useState('');
  const [estado, setEstado] = useState<ActivityState>('En curso');
  const [asignadoA, setAsignadoA] = useState('');
  const [comentario, setComentario] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const selectedActivity = activitiesList.find((a) => a.id === selectedActivityId);
  const isAdmin = currentUser.rol === 'Administrador';
  
  // Can current user change this specific task's status?
  // Operator can only change State of tasks assigned to themselves.
  const canChangeStatus = isAdmin || (selectedActivity && selectedActivity.asignadoA === currentUser.id);

  // Sync state with selected activity
  useEffect(() => {
    if (selectedActivity) {
      setDescripcion(selectedActivity.descripcion);
      setEstado(selectedActivity.estado);
      setAsignadoA(selectedActivity.asignadoA || '');
      setComentario('');
      setErrorMsg('');
      setSuccessMsg('');
    } else {
      setDescripcion('');
      setEstado('En curso');
      setAsignadoA('');
      setComentario('');
    }
  }, [selectedActivityId, activitiesList]);

  // Handle preselection shift
  useEffect(() => {
    if (preSelectedActivityId) {
      setSelectedActivityId(preSelectedActivityId);
    }
  }, [preSelectedActivityId]);

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivityId) {
      setErrorMsg('Por favor seleccione una actividad para proceder.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      // Build update payload based on authorization
      const payload: {
        descripcion?: string;
        estado?: ActivityState;
        asignadoA?: string;
        comentario?: string;
      } = {};

      if (comentario.trim() !== '') {
        payload.comentario = comentario.trim();
      }

      if (isAdmin) {
        payload.descripcion = descripcion;
        payload.estado = estado;
        payload.asignadoA = asignadoA;
      } else {
        // Operator can change state only is assigned to them
        if (canChangeStatus) {
          payload.estado = estado;
        }
      }

      await api.updateActivity(selectedActivityId, payload);
      setSuccessMsg('¡Actividad y comentarios actualizados con éxito!');
      setComentario('');
      onActivityUpdated();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al actualizar la actividad.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
            <RefreshCw className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Actualización de Actividades</h3>
            <p className="text-xs text-slate-500">Actualice descripciones, estados y agregue comentarios colaborativos</p>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
          isAdmin ? 'bg-slate-900 text-slate-100' : 'bg-blue-100 text-blue-800'
        }`}>
          Rol: {currentUser.rol}
        </span>
      </div>

      {errorMsg && (
        <div className="bg-red-50 text-red-600 border border-red-100 p-4 rounded-xl text-sm mb-5 font-medium">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 text-emerald-600 border border-emerald-100 p-4 rounded-xl text-sm mb-5 font-medium flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
          {successMsg}
        </div>
      )}

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Seleccione la Actividad a Actualizar o Comentar
          </label>
          <select
            value={selectedActivityId}
            onChange={(e) => setSelectedActivityId(e.target.value)}
            className="block w-full px-3 py-2.5 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
          >
            <option value="">-- Seleccionar una actividad --</option>
            {activitiesList.map((act) => {
              const userAssigned = usersList.find(u => u.id === act.asignadoA);
              const suffix = userAssigned ? `(Asignada a: ${userAssigned.nombreCompleto})` : '(Sin asignar)';
              return (
                <option key={act.id} value={act.id}>
                  [{act.estado}] {act.titulo} {suffix}
                </option>
              );
            })}
          </select>
        </div>

        {selectedActivityId && !selectedActivity ? (
          <p className="text-center text-slate-500 text-sm py-4">Cargando...</p>
        ) : selectedActivity ? (
          <form onSubmit={handleUpdateSubmit} className="space-y-5">
            
            {/* Status alerts based on ownership */}
            {!isAdmin && (
              <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-4.5 text-xs text-blue-800 leading-relaxed">
                <div className="font-bold flex items-center gap-1.5 mb-1 text-blue-900">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-blue-600" />
                  Reglas de Perfil de Operador:
                </div>
                Usted puede agregar comentarios en cualquier momento. Sin embargo, los campos <strong className="text-blue-900">Descripción</strong> y <strong className="text-blue-900">Responsable</strong> están bloqueados. Solo puede cambiar el <strong className="text-blue-900">Estado</strong> si la actividad está asignada a usted.
                <div className="mt-2 text-[11px] font-semibold">
                  {selectedActivity.asignadoA === currentUser.id ? (
                    <span className="text-emerald-700">✓ Esta actividad le pertenece. Puede cambiar el Estado.</span>
                  ) : (
                    <span className="text-red-700">✗ Esta actividad está asignada a alguien más. El Estado está bloqueado.</span>
                  )}
                </div>
              </div>
            )}

            {/* Title Readonly Information card */}
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Tema Inicial</span>
              <h4 className="text-base font-bold text-slate-900 mt-1">{selectedActivity.titulo}</h4>
              <p className="text-xs text-slate-400 mt-1">Registrado el {new Date(selectedActivity.fechaCreacion).toLocaleDateString()}</p>
            </div>

            {/* Description - Admin editable / Operator locked */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                  Descripción de la Actividad
                  {!isAdmin && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                </label>
                {isAdmin ? (
                  <span className="text-[10px] text-green-700 bg-green-50 font-bold uppercase px-2 py-0.5 rounded flex items-center gap-1">
                    <Unlock className="h-3 w-3" /> Editable por Admin
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400 bg-slate-100 font-bold uppercase px-2 py-0.5 rounded">Solo Lectura</span>
                )}
              </div>
              <textarea
                disabled={!isAdmin}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                className={`block w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  isAdmin ? 'bg-slate-50 border-slate-200 text-slate-900' : 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                }`}
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Assignee - Admin editable / Operator locked */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                    Responsable Asignado
                    {!isAdmin && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                  </label>
                </div>
                <select
                  disabled={!isAdmin}
                  value={asignadoA}
                  onChange={(e) => setAsignadoA(e.target.value)}
                  className={`block w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    isAdmin ? 'bg-slate-50 border-slate-200 text-slate-900' : 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <option value="">-- Sin Asignar --</option>
                  {usersList.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.nombreCompleto} ({u.rol})
                    </option>
                  ))}
                </select>
              </div>

              {/* Estado - Checked permissions */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                    Estado de Actividad
                    {!canChangeStatus && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                  </label>
                  {canChangeStatus ? (
                    <span className="text-[9px] text-green-700 font-bold bg-green-50 px-1.5 py-0.5 rounded">Permitido</span>
                  ) : (
                    <span className="text-[9px] text-red-700 font-bold bg-red-50 px-1.5 py-0.5 rounded">Bloqueado</span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['En curso', 'En espera', 'Finalizada'] as ActivityState[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={!canChangeStatus}
                      onClick={() => setEstado(st)}
                      className={`py-2 px-1 rounded-xl text-[11px] font-bold border transition-all ${
                        !canChangeStatus
                          ? 'border-slate-100 bg-slate-100 text-slate-400 cursor-not-allowed'
                          : estado === st
                          ? st === 'En curso'
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : st === 'En espera'
                            ? 'border-amber-500 bg-amber-50 text-amber-700'
                            : 'border-emerald-500 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Comment adding field */}
            <div className="border-t border-slate-100 pt-5">
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Redactar un Comentario / Progreso
              </label>
              <div className="relative rounded-md shadow-sm">
                <textarea
                  rows={2}
                  value={comentario}
                  onChange={(e) => setComentario(e.target.value)}
                  placeholder="Detalle el avance o agregue notas técnicas aquí..."
                  className="block w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-400 italic">Un usuario operador puede documentar el progreso por comentarios, ayudando a la transparencia.</p>
            </div>

            {/* Interactive Comment feed inside the edit screen for better UX */}
            {selectedActivity.comentarios && selectedActivity.comentarios.length > 0 && (
              <div className="mt-4 space-y-2.5">
                <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Historial del Feed de Comentarios recibidos:</h5>
                <div className="max-h-40 overflow-y-auto space-y-2 pr-1 border border-slate-100 p-3 rounded-xl bg-slate-50/50">
                  {selectedActivity.comentarios.map((cm) => (
                    <div key={cm.id} className="bg-white border border-slate-100 p-2.5 rounded-lg text-xs shadow-sm">
                      <div className="flex justify-between items-center text-slate-600 mb-1 font-semibold">
                        <span className="text-blue-700">{cm.autorNombre}</span>
                        <span className="text-[10px] text-slate-400">{new Date(cm.fecha).toLocaleString()}</span>
                      </div>
                      <p className="text-slate-800 whitespace-pre-wrap">{cm.texto}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 py-2.5 px-6 rounded-xl shadow-sm text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-all cursor-pointer disabled:bg-blue-300"
              >
                {loading ? 'Enviando...' : 'Aplicar Cambios'}
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        ) : (
          <div className="text-center text-slate-400 text-sm py-12 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50">
            Escoja una de las actividades del menú desplegable de arriba para empezar a configurar.
          </div>
        )}
      </div>
    </div>
  );
}

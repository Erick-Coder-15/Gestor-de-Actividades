import React, { useState, useEffect } from 'react';
import {
  ListChecks,
  PlusCircle,
  UserCheck,
  RefreshCw,
  History,
  Users,
  LogOut,
  ChevronRight,
  Sparkles,
  Calendar,
  MessageSquare,
  ArrowDownToLine,
  Database,
  HelpCircle,
  Clock,
  ShieldCheck,
  Briefcase
} from 'lucide-react';
import { api, getSavedSession, clearSession } from './utils/api';
import { User, Activity, ActivityState } from './types';
import Login from './components/Login';
import ActivityCreate from './components/ActivityCreate';
import ActivityAssign from './components/ActivityAssign';
import ActivityUpdate from './components/ActivityUpdate';
import ActivityHistory from './components/ActivityHistory';
import UserManagement from './components/UserManagement';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'inicio' | 'crear' | 'asignar' | 'actualizar' | 'historial' | 'usuarios'>('inicio');
  
  // Data lists
  const [activities, setActivities] = useState<Activity[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Preselected activity (passed when clicking "En curso" card on Home view to edit it or view)
  const [preSelectedActId, setPreSelectedActId] = useState<string>('');

  // Selected card details on Home (Actividades En Curso)
  const [homeSelectedActivityId, setHomeSelectedActivityId] = useState<string | null>(null);

  // New Comment state on Home Quick inspection card
  const [homeQuickCommentText, setHomeQuickCommentText] = useState('');
  const [quickCommentLoading, setQuickCommentLoading] = useState(false);

  // Load saved session on load
  useEffect(() => {
    const savedUser = getSavedSession();
    if (savedUser) {
      setCurrentUser(savedUser);
    }
  }, []);

  // Fetch lists when user is logged in
  const fetchData = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const [acts, usrs] = await Promise.all([
        api.getActivities(),
        api.getUsers()
      ]);
      setActivities(acts);
      setUsers(usrs);
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setErrorMsg('No se pudo conectar con el servidor central para obtener registros.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchData();
    }
  }, [currentUser]);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setActiveTab('inicio');
  };

  const handleLogout = () => {
    clearSession();
    setCurrentUser(null);
    setActivities([]);
    setUsers([]);
    setActiveTab('inicio');
  };

  const handleQuickCommentSubmit = async (e: React.FormEvent, actId: string) => {
    e.preventDefault();
    if (!homeQuickCommentText.trim()) return;

    setQuickCommentLoading(true);
    try {
      const updatedAct = await api.addComment(actId, homeQuickCommentText.trim());
      setHomeQuickCommentText('');
      // update state list instantly
      setActivities((prev) => prev.map(a => a.id === actId ? updatedAct : a));
    } catch (err: any) {
      alert(err.message || 'Error al agregar comentario.');
    } finally {
      setQuickCommentLoading(false);
    }
  };

  // Stats Counters
  const enCursoCount = activities.filter((a) => a.estado === 'En curso').length;
  const enEsperaCount = activities.filter((a) => a.estado === 'En espera').length;
  const finalizadasCount = activities.filter((a) => a.estado === 'Finalizada').length;

  // Activities filtered to show on "En Curso" (Center main page)
  const enCursoActivities = activities.filter((a) => a.estado === 'En curso');

  const homeSelectedActivity = activities.find(a => a.id === homeSelectedActivityId);

  // Initials generator
  const getInitials = (name: string) => {
    if (!name) return 'US';
    return name
      .split(' ')
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div id="sgt-viewport" className="flex flex-col min-h-screen bg-slate-50 font-sans overflow-x-hidden text-slate-900 selection:bg-blue-100 selection:text-blue-900">
      
      {/* Header Navigation Bar */}
      <header className="h-16 bg-slate-900 flex items-center justify-between px-6 shadow-md shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-extrabold shadow-sm">
            S
          </div>
          <div>
            <h1 className="text-white font-bold text-base tracking-tight sm:block hidden">
              SGT | Sistema de Gestión Colectiva
            </h1>
            <h1 className="text-white font-bold text-sm tracking-tight sm:hidden block">
              SGT Colectivo
            </h1>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end leading-none">
            <span className="text-white text-xs font-semibold">{currentUser.nombreCompleto}</span>
            <span className="text-blue-400 text-[10px] uppercase font-bold tracking-widest mt-0.5">
              {currentUser.rol}
            </span>
          </div>
          <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-white text-xs font-bold font-mono">
            {getInitials(currentUser.nombreCompleto)}
          </div>
        </div>
      </header>

      {/* Main container with sidebar and content */}
      <div className="flex flex-1 flex-col md:flex-row relative">
        
        {/* Sidebar Navigation */}
        <aside id="sgt-sidebar" className="w-full md:w-64 bg-white border-r border-slate-200 flex flex-col shrink-0">
          <div className="p-4 flex-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 px-3">
              Actividades
            </div>
            
            <nav className="space-y-1">
              <button
                onClick={() => { setActiveTab('inicio'); setHomeSelectedActivityId(null); }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                  activeTab === 'inicio'
                    ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <ListChecks className="w-4 h-4" />
                  Página principal ("En curso")
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setActiveTab('crear')}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                  activeTab === 'crear'
                    ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <PlusCircle className="w-4 h-4" />
                  Creación de actividades
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setActiveTab('asignar')}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                  activeTab === 'asignar'
                    ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <UserCheck className="w-4 h-4" />
                  Asignación de actividades
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => { setActiveTab('actualizar'); setPreSelectedActId(''); }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                  activeTab === 'actualizar'
                    ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <RefreshCw className="w-4 h-4" />
                  Actualización de actividades
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setActiveTab('historial')}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                  activeTab === 'historial'
                    ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <History className="w-4 h-4" />
                  Historial de actividades
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </nav>

            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-7 mb-3 px-3">
              Administración
            </div>
            
            <nav className="space-y-1">
              <button
                onClick={() => setActiveTab('usuarios')}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                  activeTab === 'usuarios'
                    ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Users className="w-4 h-4" />
                  Usuarios ({currentUser.rol === 'Administrador' ? 'Mantenimiento' : 'Ver equipo'})
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </nav>
          </div>

          <div className="p-4 border-t border-slate-100 mt-auto bg-slate-50">
            <div className="text-xs text-slate-400 font-semibold mb-2 block px-2">Autenticado como @{currentUser.usuario}</div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer border border-red-100"
            >
              <LogOut className="w-3.5 h-3.5" />
              Cerrar sesión
            </button>
          </div>
        </aside>

        {/* Content Container Area */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full transition-all">
          
          {errorMsg && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-2xl mb-6 text-sm font-semibold flex items-center justify-between">
              <span>{errorMsg}</span>
              <button
                onClick={fetchData}
                className="bg-white border border-amber-300 px-3 py-1 text-xs rounded-lg hover:bg-slate-50 transition-all font-bold text-amber-900 cursor-pointer"
              >
                Reintentar Conexión
              </button>
            </div>
          )}

          {/* DYNAMIC RENDERING OF PAGES */}

          {/* PAGE 1: PAGINA PRINCIPAL / HOME - ACTIVITY LIST "EN CURSO" */}
          {activeTab === 'inicio' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">Actividades en Curso</h2>
                  <p className="text-slate-500 text-xs mt-1">Haga clic en una actividad para desplegar la bitácora de actualización y comentarios.</p>
                </div>
                
                {/* Stats widget matching design style */}
                <div className="flex gap-2">
                  <span className="bg-blue-105 text-blue-700 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide">
                    {enCursoCount} En Curso
                  </span>
                  <span className="bg-amber-105 text-amber-700 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide">
                    {enEsperaCount} En Espera
                  </span>
                  <span className="bg-slate-105 text-slate-600 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide">
                    {finalizadasCount} Finalizadas
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Left Side: En curso Grid list */}
                <div className="lg:col-span-7 space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Lista de Actividades "En curso"</h3>
                  
                  {loading && activities.length === 0 ? (
                    <div className="text-center py-16 text-slate-400 text-sm">Cargando registros...</div>
                  ) : enCursoActivities.length === 0 ? (
                    <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center text-slate-550">
                      <Sparkles className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
                      <h4 className="font-bold text-sm text-slate-850">¡Libre de tareas pendientes!</h4>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                        No hay ninguna actividad en estado <strong className="text-blue-600 uppercase">En curso</strong> actualmente. Use el menú lateral para registrar más.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {enCursoActivities.map((act) => {
                        const assignedUser = users.find(u => u.id === act.asignadoA);
                        const isSelected = act.id === homeSelectedActivityId;

                        return (
                          <div
                            key={act.id}
                            onClick={() => setHomeSelectedActivityId(act.id)}
                            className={`bg-white rounded-2xl p-5 border-2 transition-all cursor-pointer flex flex-col justify-between text-left h-48 hover:shadow-md ${
                              isSelected
                                ? 'border-blue-500 shadow-sm'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div>
                              <div className="flex justify-between items-start mb-2">
                                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-extrabold uppercase rounded">
                                  EN CURSO
                                </span>
                                <span className="text-[9px] text-slate-450 font-mono">
                                  ID: {act.id.substring(9, 14)}
                                </span>
                              </div>
                              <h3 className="text-sm font-bold text-slate-900 line-clamp-1 mb-1">{act.titulo}</h3>
                              <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{act.descripcion}</p>
                            </div>
                            
                            <div className="mt-4 border-t border-slate-100 pt-3 flex items-center justify-between text-[11px] text-slate-400">
                              <div className="flex items-center gap-1.5 truncate max-w-[150px]">
                                <div className="w-5 h-5 rounded-full bg-blue-605 text-white flex items-center justify-center font-bold text-[9px]">
                                  {assignedUser ? getInitials(assignedUser.nombreCompleto) : '?'}
                                </div>
                                <span className="font-semibold text-slate-700 truncate">
                                  {assignedUser ? assignedUser.nombreCompleto : 'Sin asignar'}
                                </span>
                              </div>
                              <span className="italic font-normal">
                                {new Date(act.fechaCreacion).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Remote installation helper (Guía de instalación requesitado) */}
                  <div className="bg-slate-900 text-white rounded-2xl p-6 text-left shadow-sm space-y-4 pt-5 mt-6">
                    <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                      <Database className="h-5 w-5 text-blue-400 animate-pulse" />
                      <div>
                        <h4 className="text-sm font-bold">Paquete de Instalación Remota</h4>
                        <p className="text-[11px] text-slate-400 uppercase tracking-widest">Listo para despliegue productivo</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Este software está empaquetado para instalarse de manera remota en un servidor VPS u hosting Node.js. 
                      Integra una base de datos local JSON transaccional para evitar la latencia y la caída de servidores tradicionales de bases de datos externas.
                    </p>
                    <div className="bg-slate-800 p-3 rounded-xl space-y-1.5 text-xs text-slate-200">
                      <div>📁 <strong>Estructura compilada:</strong> express webserver + React front-end (dist/)</div>
                      <div>⚡ <strong>Puerto bindeado de producción:</strong> 3000</div>
                    </div>
                    <div className="pt-2">
                      <a
                        href="/api/installer/readme"
                        download="INSTRUCCIONES_INSTALACION.txt"
                        className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition-colors cursor-pointer"
                      >
                        <ArrowDownToLine className="h-4 w-4" />
                        Descargar Manual e Instalador (.txt)
                      </a>
                    </div>
                  </div>
                </div>

                {/* Right Side: Home Selected activity details view */}
                <div className="lg:col-span-5 space-y-4">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest text-left">Detalles de Actividad Seleccionada</h3>
                  
                  {homeSelectedActivity ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 text-left">
                      <div className="flex justify-between items-start border-b border-slate-100 pb-3">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Información</span>
                          <span className="text-[9px] text-slate-400 font-mono">ID: {homeSelectedActivity.id}</span>
                        </div>
                        <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 rounded-full font-bold text-[10px] uppercase">
                          {homeSelectedActivity.estado}
                        </span>
                      </div>

                      <div>
                        <h4 className="text-base font-bold text-slate-900 leading-tight">{homeSelectedActivity.titulo}</h4>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1">
                          <Calendar className="h-3 w-3" />
                          <span>Registrada el {new Date(homeSelectedActivity.fechaCreacion).toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Descripción</span>
                        <p className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs text-slate-700 leading-relaxed font-normal whitespace-pre-line">
                          {homeSelectedActivity.descripcion}
                        </p>
                      </div>

                      {/* Assigned to card strip */}
                      <div className="p-3 bg-slate-50/50 border border-slate-100 rounded-xl flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-800 font-bold text-[10px] flex items-center justify-center">
                            {getInitials(users.find(u => u.id === homeSelectedActivity.asignadoA)?.nombreCompleto || 'S A')}
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-400 uppercase font-semibold leading-none">Asignado a</div>
                            <div className="text-xs font-bold text-slate-800 mt-0.5">
                              {users.find(u => u.id === homeSelectedActivity.asignadoA)?.nombreCompleto || 'Sin asignar'}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-semibold italic">
                          {users.find(u => u.id === homeSelectedActivity.asignadoA)?.rol || 'N/A'}
                        </span>
                      </div>

                      {/* Quick comments display */}
                      <div className="space-y-2 border-t border-slate-100 pt-4">
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Bitácora de comentarios ({homeSelectedActivity.comentarios?.length || 0})</span>
                        
                        {homeSelectedActivity.comentarios && homeSelectedActivity.comentarios.length > 0 ? (
                          <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                            {homeSelectedActivity.comentarios.map((com) => (
                              <div key={com.id} className="bg-slate-50/50 border border-slate-100 p-2.5 rounded-xl text-xs">
                                <div className="flex justify-between items-center text-[10px] text-slate-400 mb-0.5">
                                  <strong className="text-blue-700 font-semibold">{com.autorNombre}</strong>
                                  <span>{new Date(com.fecha).toLocaleDateString()}</span>
                                </div>
                                <p className="text-slate-700 font-normal">{com.texto}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic text-center py-2 bg-slate-50 border border-dashed rounded-xl">Sin comentarios aún.</p>
                        )}
                      </div>

                      {/* Quick comments form */}
                      <form onSubmit={(e) => handleQuickCommentSubmit(e, homeSelectedActivity.id)} className="space-y-2 pt-2 border-t border-slate-100">
                        <textarea
                          placeholder="Añada un comentario o avance rápido..."
                          value={homeQuickCommentText}
                          onChange={(e) => setHomeQuickCommentText(e.target.value)}
                          required
                          rows={2}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
                        />
                        <div className="flex justify-between items-center">
                          <button
                            type="button"
                            onClick={() => {
                              setPreSelectedActId(homeSelectedActivity.id);
                              setActiveTab('actualizar');
                            }}
                            className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                          >
                            Actualizar Estado / Avanzado
                          </button>
                          <button
                            type="submit"
                            disabled={quickCommentLoading || !homeQuickCommentText.trim()}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] px-3 py-1.5 rounded-lg shadow-sm transition-colors cursor-pointer disabled:bg-blue-300"
                          >
                            {quickCommentLoading ? 'Guardando...' : 'Comentar'}
                          </button>
                        </div>
                      </form>
                    </div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-200 border-dashed rounded-2xl p-10 text-center text-slate-400">
                      <HelpCircle className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                      <h4 className="text-xs font-bold text-slate-700">Ninguna Tarea Detallada</h4>
                      <p className="text-[11px] text-slate-400 mt-1 max-w-[200px] mx-auto leading-normal">
                        Seleccione algún elemento de la cuadrícula "En curso" para examinar el debate de progreso.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PAGE 2: CREACIÓN DE ACTIVIDADES */}
          {activeTab === 'crear' && (
            <ActivityCreate
              currentUser={currentUser}
              onActivityCreated={fetchData}
              usersList={users}
            />
          )}

          {/* PAGE 3: ASIGNACIÓN DE ACTIVIDADES */}
          {activeTab === 'asignar' && (
            <ActivityAssign
              currentUser={currentUser}
              onActivityAssigned={fetchData}
              activitiesList={activities}
              usersList={users}
            />
          )}

          {/* PAGE 4: ACTUALIZACIÓN DE ACTIVIDADES */}
          {activeTab === 'actualizar' && (
            <ActivityUpdate
              currentUser={currentUser}
              onActivityUpdated={fetchData}
              activitiesList={activities}
              usersList={users}
              preSelectedActivityId={preSelectedActId}
            />
          )}

          {/* PAGE 5: HISTORIAL */}
          {activeTab === 'historial' && (
            <ActivityHistory
              activitiesList={activities}
              usersList={users}
              onSelectActivityToEdit={(id) => {
                setPreSelectedActId(id);
                setActiveTab('actualizar');
              }}
            />
          )}

          {/* PAGE 6: USUARIOS */}
          {activeTab === 'usuarios' && (
            <UserManagement
              currentUser={currentUser}
              onUsersChanged={fetchData}
              usersList={users}
            />
          )}
        </main>
      </div>

      {/* App Footer / Deployment Status matching Design style */}
      <footer className="h-10 bg-slate-205 border-t border-slate-200 flex items-center px-6 justify-between shrink-0 bg-white">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-[10px] text-slate-600 font-bold uppercase tracking-wider">
              Servidor Externo: Conectado
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-semibold uppercase">
            DB: Base de Datos Local Integrada v2.0
          </span>
        </div>
        <div className="text-[10px] text-slate-500 font-semibold font-mono hidden sm:block">
          SGT Colectivo v1.0.4 - Licencia Corporativa AI Studio
        </div>
      </footer>
    </div>
  );
}

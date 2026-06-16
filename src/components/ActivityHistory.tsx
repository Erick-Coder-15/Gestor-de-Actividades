import React, { useState } from 'react';
import { History, Search, Calendar, User, MessageSquare, CheckCircle, Clock, AlertCircle, X, SlidersHorizontal, FileSpreadsheet, FileDown } from 'lucide-react';
import { Activity, User as UserType } from '../types';

interface ActivityHistoryProps {
  activitiesList: Activity[];
  usersList: UserType[];
  onSelectActivityToEdit?: (id: string) => void; // allow quick linking to editing tab
}

export default function ActivityHistory({
  activitiesList,
  usersList,
  onSelectActivityToEdit
}: ActivityHistoryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('todos');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);

  // Advanced filters logic
  const filteredActivities = activitiesList.filter((act) => {
    const matchesSearch =
      act.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      act.descripcion.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'todos' || act.estado === statusFilter;
    
    const matchesAssignee = assigneeFilter === 'todos' || act.asignadoA === assigneeFilter;
    
    let matchesDate = true;
    if (startDate) {
      const actDate = new Date(act.fechaCreacion);
      const start = new Date(startDate + 'T00:00:00');
      if (actDate < start) {
        matchesDate = false;
      }
    }
    if (endDate) {
      const actDate = new Date(act.fechaCreacion);
      const end = new Date(endDate + 'T23:59:59');
      if (actDate > end) {
        matchesDate = false;
      }
    }
    
    return matchesSearch && matchesStatus && matchesAssignee && matchesDate;
  });

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('todos');
    setAssigneeFilter('todos');
    setStartDate('');
    setEndDate('');
  };

  const hasActiveFilters = searchTerm !== '' || statusFilter !== 'todos' || assigneeFilter !== 'todos' || startDate !== '' || endDate !== '';

  const exportCSV = () => {
    if (filteredActivities.length === 0) return;
    
    // Headers
    const headers = ['ID', 'Titulo', 'Estado', 'Responsable', 'Fecha de Creacion', 'Descripcion', 'Numero de Comentarios'];
    
    const rows = filteredActivities.map(act => {
      const assignee = usersList.find(u => u.id === act.asignadoA);
      const assigneeName = assignee ? assignee.nombreCompleto : 'Sin Asignar';
      const commentsCount = act.comentarios ? act.comentarios.length : 0;
      const formattedDate = new Date(act.fechaCreacion).toLocaleString('es-ES');
      
      // Clean string for CSV safety
      const cleanTitle = (act.titulo || '').replace(/"/g, '""');
      const cleanDesc = (act.descripcion || '').replace(/"/g, '""').replace(/\r?\n|\r/g, ' ');
      
      return [
        `"${act.id}"`,
        `"${cleanTitle}"`,
        `"${act.estado}"`,
        `"${assigneeName}"`,
        `"${formattedDate}"`,
        `"${cleanDesc}"`,
        `"${commentsCount}"`
      ];
    });
    
    // Excel-friendly UTF-8 BOM prefix
    const csvContent = "\uFEFF" + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `SGT_Reporte_Actividades_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportHTMLReport = () => {
    if (filteredActivities.length === 0) return;
    
    const currentDateStr = new Date().toLocaleString('es-ES', {
      dateStyle: 'full',
      timeStyle: 'medium'
    });
    
    const totalActs = filteredActivities.length;
    const enCurso = filteredActivities.filter(a => a.estado === 'En curso').length;
    const enEspera = filteredActivities.filter(a => a.estado === 'En espera').length;
    const finalizadas = filteredActivities.filter(a => a.estado === 'Finalizada').length;
    
    const tableRows = filteredActivities.map((act, index) => {
      const assignee = usersList.find(u => u.id === act.asignadoA);
      const assigneeName = assignee ? assignee.nombreCompleto : 'Sin asignar';
      const dateStr = new Date(act.fechaCreacion).toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      
      let badgeClass = '';
      if (act.estado === 'En curso') {
        badgeClass = 'background-color: #eff6ff; color: #1d4ed8;';
      } else if (act.estado === 'En espera') {
        badgeClass = 'background-color: #fef3c7; color: #d97706;';
      } else {
        badgeClass = 'background-color: #f1f5f9; color: #475569;';
      }
      
      const cleanTitle = (act.titulo || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const cleanDesc = (act.descripcion || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      
      return `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 12px; font-size: 11px; color: #64748b; font-family: monospace;">#${index + 1}</td>
          <td style="padding: 12px; font-size: 11px; font-family: monospace; color: #020617;">${act.id.substring(0, 8)}...</td>
          <td style="padding: 12px; font-size: 12px; font-weight: bold; color: #0f172a;">${cleanTitle}</td>
          <td style="padding: 12px; font-size: 11px; color: #334155; line-height: 1.4; max-width: 300px; white-space: pre-wrap;">${cleanDesc}</td>
          <td style="padding: 12px; font-size: 11px; text-align: center;">
            <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; text-transform: uppercase; ${badgeClass}">
              ${act.estado}
            </span>
          </td>
          <td style="padding: 12px; font-size: 12px; color: #0f172a; font-weight: 550;">${assigneeName}</td>
          <td style="padding: 12px; font-size: 11px; color: #475569; text-align: right;">${dateStr}</td>
        </tr>
      `;
    }).join('');
    
    const htmlContent = `
  <!DOCTYPE html>
  <html lang="es">
  <head>
    <meta charset="UTF-8">
    <title>SGT - Reporte de Actividades</title>
    <style>
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        color: #0f172a;
        background-color: #ffffff;
        margin: 0;
        padding: 40px;
      }
      .header-container {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        border-bottom: 2px solid #2563eb;
        padding-bottom: 20px;
        margin-bottom: 30px;
      }
      .logo-section h1 {
        margin: 0;
        font-size: 24px;
        font-weight: 800;
        letter-spacing: -0.025em;
        color: #1e293b;
      }
      .logo-section p {
        margin: 4px 0 0 0;
        font-size: 12px;
        color: #64748b;
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      .meta-section {
        text-align: right;
        font-size: 11px;
        color: #64748b;
        line-height: 1.5;
      }
      .summary-cards {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 15px;
        margin-bottom: 30px;
      }
      .card {
        background-color: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 15px;
        text-align: left;
      }
      .card.accent {
        border-left: 4px solid #2563eb;
      }
      .card-label {
        font-size: 10px;
        text-transform: uppercase;
        font-weight: 700;
        color: #64748b;
        margin-bottom: 4px;
      }
      .card-value {
        font-size: 20px;
        font-weight: 800;
        color: #0f172a;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 30px;
      }
      th {
        background-color: #f1f5f9;
        color: #475569;
        font-size: 11px;
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        padding: 12px;
        text-align: left;
        border-bottom: 2px solid #cbd5e1;
      }
      .footer {
        border-top: 1px solid #e2e8f0;
        padding-top: 20px;
        margin-top: 50px;
        text-align: center;
        font-size: 11px;
        color: #94a3b8;
      }
      @media print {
        body {
          padding: 20px;
        }
        .no-print {
          display: none !important;
        }
        th {
          background-color: #f1f5f9 !important;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
      }
      .btn-print {
        display: inline-block;
        background-color: #2563eb;
        color: white;
        padding: 8px 16px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: bold;
        text-decoration: none;
        cursor: pointer;
        border: none;
        margin-bottom: 20px;
      }
      .btn-print:hover {
        background-color: #1d4ed8;
      }
    </style>
  </head>
  <body onload="window.print()">
    <div class="no-print" style="text-align: right;">
      <button class="btn-print" onclick="window.print()">Imprimir Reporte (Guardar PDF)</button>
    </div>
    
    <div class="header-container">
      <div class="logo-section">
        <h1>SGT | Sistema de Gestión Colectiva</h1>
        <p>Reporte Oficial de Actividades y Tareas</p>
      </div>
      <div class="meta-section">
        <div><strong>Fecha de Generación:</strong> ${currentDateStr}</div>
        <div><strong>Filtro de Estado:</strong> ${statusFilter === 'todos' ? 'Todos los Estados' : statusFilter}</div>
        <div><strong>Licencia Corporativa:</strong> AI Studio Active</div>
      </div>
    </div>

    <div class="summary-cards">
      <div class="card accent">
        <div class="card-label">Total Filtrado</div>
        <div class="card-value">${totalActs}</div>
      </div>
      <div class="card" style="border-left: 4px solid #3b82f6;">
        <div class="card-label">En Curso</div>
        <div class="card-value">${enCurso}</div>
      </div>
      <div class="card" style="border-left: 4px solid #f59e0b;">
        <div class="card-label">En Espera</div>
        <div class="card-value">${enEspera}</div>
      </div>
      <div class="card" style="border-left: 4px solid #64748b;">
        <div class="card-label">Finalizadas</div>
        <div class="card-value">${finalizadas}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width: 4%;">#</th>
          <th style="width: 10%;">ID Interno</th>
          <th style="width: 24%;">Título del Registro</th>
          <th style="width: 38%;">Descripción / Bitácora</th>
          <th style="text-align: center; width: 10%;">Estado</th>
          <th style="width: 14%;">Responsable</th>
          <th style="text-align: right; width: 10%;">Creación</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>

    <div class="footer">
      SGT Colectivo - Documento Confidencial de Uso Interno Corporativo
    </div>
  </body>
  </html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `SGT_Reporte_Imprimible_${new Date().toISOString().slice(0, 10)}.html`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const selectedActivity = activitiesList.find((a) => a.id === selectedActivityId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      
      {/* Task List (Left Columns) */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Historial de Todas las Actividades</h3>
              <p className="text-xs text-slate-500">Listado íntegro con búsqueda y filtros específicos</p>
            </div>
          </div>
          <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full shrink-0">
            Encontrados: {filteredActivities.length} de {activitiesList.length}
          </span>
        </div>

        {/* Filter Controls Box */}
        <div className="bg-slate-50/70 border border-slate-200 p-4 rounded-2xl space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-blue-500" />
              Búsqueda y Filtros de Precisión
            </span>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-xs text-red-600 hover:text-red-700 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
              >
                <X className="h-3 w-3" /> Limpiar filtros
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Search Input bar */}
            <div className="relative md:col-span-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                Buscar por texto
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Escriba título, contenido de la descripción, etc..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-slate-950 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                />
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Search className="h-3.5 w-3.5" />
                </div>
              </div>
            </div>

            {/* Status Dropdown */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                Filtrar por estado
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="block w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-950 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
              >
                <option value="todos">Todos los estados</option>
                <option value="En curso">En curso</option>
                <option value="En espera">En espera</option>
                <option value="Finalizada">Finalizada</option>
              </select>
            </div>

            {/* Assignee / Responsable Dropdown */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                Responsable asignado
              </label>
              <select
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="block w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-950 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
              >
                <option value="todos">Todos los responsables</option>
                {usersList.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.nombreCompleto} (@{user.usuario})
                  </option>
                ))}
              </select>
            </div>

            {/* Date range inputs */}
            <div className="grid grid-cols-2 gap-2 md:col-span-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Desde la fecha
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="block w-full px-3 py-1.5 border border-slate-200 rounded-xl text-slate-950 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Hasta la fecha
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="block w-full px-3 py-1.5 border border-slate-200 rounded-xl text-slate-950 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Export buttons block */}
            <div className="border-t border-slate-200 pt-3.5 md:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-100/60 -mx-4 -mb-4 p-4 rounded-b-2xl">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Exportar ({filteredActivities.length}) registros filtrados:
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={exportCSV}
                  disabled={filteredActivities.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-755 hover:bg-slate-50 hover:text-slate-950 transition-all shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                  Descargar CSV (Excel)
                </button>
                <button
                  type="button"
                  onClick={exportHTMLReport}
                  disabled={filteredActivities.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition-all shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Reporte de Impresión (PDF)
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Activities list list */}
        <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
          {filteredActivities.length === 0 ? (
            <div className="text-center py-16 text-slate-400 text-xs border border-dashed rounded-xl bg-slate-50">
              <AlertCircle className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <span>No se encontraron actividades registradas con los criterios de búsqueda actuales.</span>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="block mt-2 mx-auto text-xs text-blue-600 hover:underline font-bold"
                >
                  Restablecer todos los filtros
                </button>
              )}
            </div>
          ) : (
            filteredActivities.map((act) => {
              const assignedUser = usersList.find((u) => u.id === act.asignadoA);
              const isSelected = act.id === selectedActivityId;

              return (
                <div
                  key={act.id}
                  onClick={() => setSelectedActivityId(act.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer text-left ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50/40 shadow-sm ring-1 ring-blue-500'
                      : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-1.5">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                      act.estado === 'En curso' ? 'bg-blue-100 text-blue-700' :
                      act.estado === 'En espera' ? 'bg-amber-100 text-amber-700' :
                      'bg-emerald-100 text-emerald-700'
                    }`}>
                      {act.estado}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(act.fechaCreacion).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                  </div>

                  <h4 className="text-sm font-semibold text-slate-900 line-clamp-1">
                    {act.titulo}
                  </h4>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                    {act.descripcion}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 mt-3 pt-2.5 border-t border-slate-100">
                    <span className="font-semibold text-slate-600 truncate max-w-[150px]">
                      👤 {assignedUser ? assignedUser.nombreCompleto : 'Sin asignar'}
                    </span>
                    <span className="font-semibold text-blue-600 shrink-0">
                      💬 {act.comentarios ? act.comentarios.length : 0} comentarios
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Details Box (Right Columns) */}
      <div className="lg:col-span-5 space-y-4">
        {selectedActivity ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4 text-left">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Inspección de Registro</span>
                <span className="text-[10px] text-slate-400 font-mono">ID: {selectedActivity.id}</span>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                selectedActivity.estado === 'En curso' ? 'bg-blue-100 text-blue-700' :
                selectedActivity.estado === 'En espera' ? 'bg-amber-100 text-amber-700' :
                'bg-emerald-100 text-emerald-700'
              }`}>
                {selectedActivity.estado}
              </span>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-950">{selectedActivity.titulo}</h3>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                <Calendar className="h-3 w-3" /> Registrada el {new Date(selectedActivity.fechaCreacion).toLocaleString()}
              </p>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Descripción de Tarea</span>
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs text-slate-700 leading-relaxed font-normal whitespace-pre-wrap">
                {selectedActivity.descripcion}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs p-3 bg-slate-50/50 border border-slate-100 rounded-xl">
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Responsable</span>
                <span className="font-bold text-slate-800">
                  {usersList.find((u) => u.id === selectedActivity.asignadoA)?.nombreCompleto || 'Sin asignación activa'}
                </span>
                <span className="text-[10px] text-slate-400 block">
                  {usersList.find((u) => u.id === selectedActivity.asignadoA)?.correo || ''}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Rol Autorizado</span>
                <span className="font-semibold text-slate-600 block">
                  {usersList.find((u) => u.id === selectedActivity.asignadoA)?.rol || 'N/A'}
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Historial de Comentarios</span>
                <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-bold">
                  {selectedActivity.comentarios?.length || 0}
                </span>
              </div>

              {selectedActivity.comentarios && selectedActivity.comentarios.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {selectedActivity.comentarios.map((c) => (
                    <div key={c.id} className="bg-slate-50/50 border border-slate-100 p-2.5 rounded-xl text-xs space-y-1">
                      <div className="flex justify-between items-center font-bold text-slate-700">
                        <span className="text-blue-800 font-semibold">{c.autorNombre}</span>
                        <span className="text-[10px] text-slate-400 italic font-mono font-normal">{new Date(c.fecha).toLocaleDateString()}</span>
                      </div>
                      <p className="text-slate-600 font-normal leading-relaxed">{c.texto}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic py-2 border border-dashed border-slate-100 rounded-xl text-center bg-slate-50/30">
                  No se han agregado comentarios en esta actividad todavía.
                </p>
              )}
            </div>

            {onSelectActivityToEdit && (
              <div className="pt-2 border-t border-slate-100">
                <button
                  onClick={() => onSelectActivityToEdit(selectedActivity.id)}
                  className="w-full text-center py-2 px-4 rounded-xl text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                >
                  Actualizar o Agregar Comentario a esta Actividad
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 border-dashed rounded-2xl p-8 text-center text-slate-405">
            <AlertCircle className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <h4 className="text-sm font-bold text-slate-700">Ninguna Actividad Seleccionada</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-[240px] mx-auto leading-normal">
              Haga clic sobre cualquiera de las actividades registradas a la izquierda para inspeccionar toda su bitácora.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

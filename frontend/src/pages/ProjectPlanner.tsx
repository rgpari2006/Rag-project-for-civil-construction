import React, { useState, useEffect } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  Building,
  MapPin,
  Download,
  Trash2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { fetchProjects, createProject, updateTask, deleteProject } from '../services/api';
import type { Project, ProjectTask } from '../types';

export const ProjectPlanner: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectLocation, setProjectLocation] = useState('Chennai, Tamil Nadu');
  const [buildingType, setBuildingType] = useState('Residential G+1');

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const res = await fetchProjects();
      setProjects(res || []);
      if (res && res.length > 0 && !selectedProject) {
        setSelectedProject(res[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const p = await createProject({
        name: projectName,
        location: projectLocation,
        building_type: buildingType,
        use_default_stages: true,
      });
      setShowNewModal(false);
      setProjectName('');
      setProjects((prev) => [p, ...prev]);
      setSelectedProject(p);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleToggleTaskStatus = async (task: ProjectTask) => {
    const nextStatus = task.status === 'completed' ? 'pending' : task.status === 'pending' ? 'in_progress' : 'completed';
    const nextProgress = nextStatus === 'completed' ? 100 : nextStatus === 'in_progress' ? 50 : 0;
    try {
      await updateTask(task.id, { status: nextStatus, progress: nextProgress });
      if (selectedProject) {
        setSelectedProject({
          ...selectedProject,
          tasks: selectedProject.tasks.map((t) =>
            t.id === task.id ? { ...t, status: nextStatus, progress: nextProgress } : t
          ),
        });
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await deleteProject(id);
      const remaining = projects.filter((p) => p.id !== id);
      setProjects(remaining);
      setSelectedProject(remaining[0] || null);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleExportProject = () => {
    if (!selectedProject) return;
    const blob = new Blob([JSON.stringify(selectedProject, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedProject.name.replace(/\s+/g, '_')}_schedule.json`;
    a.click();
  };

  // Build Gantt chart data using stacked invisible offset bar + duration bar
  const ganttData = React.useMemo(() => {
    if (!selectedProject?.tasks) return [];
    let runningDay = 0;
    return selectedProject.tasks.map((t, i) => {
      const duration = t.duration_days || 14;
      const startDay = runningDay;
      runningDay += Math.round(duration * 0.75); // slight overlap between consecutive site stages
      return {
        stage: `S${i + 1}`,
        fullName: t.name,
        offset: startDay,
        duration,
        status: t.status,
      };
    });
  }, [selectedProject]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-orange-600" />
            <span>Construction Project Planner & Milestone Gantt</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Illustrative 12-stage Tamil Nadu construction template (non-mandatory, editable & exportable).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedProject && (
            <button
              onClick={handleExportProject}
              className="px-3 py-2 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
          )}
          <button
            onClick={() => setShowNewModal(true)}
            className="px-3.5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Create New Project
          </button>
        </div>
      </div>

      {projects.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {projects.map((p) => (
            <div key={p.id} className="flex items-center">
              <button
                onClick={() => setSelectedProject(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition flex items-center gap-2 ${
                  selectedProject?.id === p.id
                    ? 'bg-slate-900 text-white dark:bg-slate-700'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span>{p.name}</span>
                <Trash2
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteProject(p.id);
                  }}
                  className="w-3 h-3 text-slate-400 hover:text-rose-400"
                />
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedProject ? (
        <div className="space-y-6">
          {/* Gantt Chart */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3">
              Stage Timeline (Gantt Chart — Days)
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ganttData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <XAxis type="number" tick={{ fontSize: 11 }} label={{ value: 'Cumulative Days', position: 'insideBottom', offset: -2, fontSize: 11 }} />
                  <YAxis type="category" dataKey="stage" tick={{ fontSize: 11 }} width={35} />
                  <Tooltip
                    formatter={(val: any, name: any, props: any) =>
                      name === 'duration' ? [`${val} days (${props.payload.fullName})`, 'Duration'] : [null, null]
                    }
                  />
                  <Bar dataKey="offset" stackId="a" fill="transparent" />
                  <Bar dataKey="duration" stackId="a" radius={[4, 4, 4, 4]}>
                    {ganttData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          entry.status === 'completed'
                            ? '#16a34a'
                            : entry.status === 'in_progress'
                            ? '#f97316'
                            : '#64748b'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
              <div>
                <span className="text-[10px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider">
                  Active Project
                </span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {selectedProject.name}
                </h2>
              </div>

              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <span>{selectedProject.location || 'Tamil Nadu'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4 text-slate-400" />
                  <span>{selectedProject.building_type || 'Residential'}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-700">
                {(() => {
                  const total = selectedProject.tasks?.length || 0;
                  const completed = selectedProject.tasks?.filter((t) => t.status === 'completed').length || 0;
                  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
                  return (
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span>Overall Milestone Progress</span>
                        <span className="text-orange-600 font-bold">{pct}%</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-orange-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        {completed} of {total} stages completed
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm lg:col-span-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4 flex items-center justify-between">
                <span>12 Illustrative Construction Stages (Non-Mandatory Template)</span>
                <span className="text-[11px] text-slate-400 font-normal">Click status to update</span>
              </h2>

              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {selectedProject.tasks?.map((task, idx) => (
                  <div
                    key={task.id}
                    className="p-3 rounded-lg border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold flex items-center justify-center shrink-0 text-[11px]">
                        {idx + 1}
                      </span>
                      <div className="truncate">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {task.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Est. Duration: {task.duration_days || 14} days {task.milestone ? '• Milestone' : ''}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleTaskStatus(task)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 transition flex items-center gap-1 ${
                        task.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : task.status === 'in_progress'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {task.status === 'completed' && <CheckCircle2 className="w-3 h-3" />}
                      {task.status === 'in_progress' && <Clock className="w-3 h-3 animate-spin" />}
                      <span className="capitalize">{task.status.replace('_', ' ')}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-12 text-center shadow-sm">
          <Calendar className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-800 dark:text-slate-200">
            No Construction Projects Yet
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto mb-4">
            Create a project to load the 12 illustrative construction stages as an editable template and visualize the Gantt schedule.
          </p>
          <button
            onClick={() => setShowNewModal(true)}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-semibold transition"
          >
            Create New Project
          </button>
        </div>
      )}

      {showNewModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 max-w-md w-full shadow-xl">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              New Construction Project
            </h2>
            <form onSubmit={handleCreateProject} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Adyar Residential Villa"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Site Location (Tamil Nadu)
                </label>
                <input
                  type="text"
                  value={projectLocation}
                  onChange={(e) => setProjectLocation(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Building Type
                </label>
                <input
                  type="text"
                  value={buildingType}
                  onChange={(e) => setBuildingType(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div className="p-2.5 bg-orange-50 dark:bg-orange-950/40 rounded-lg text-orange-800 dark:text-orange-300 text-[11px]">
                Loads the 12 illustrative stages as a non-mandatory editable template.
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg font-semibold"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

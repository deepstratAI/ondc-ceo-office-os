import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bot,
  Crown,
  GitBranch,
  ListChecks,
} from 'lucide-react';
import { loadTasks, nextTaskId, resetSeedTasks, saveTasks } from '../../utils/storage';
import OverviewTab from './OverviewTab';
import MasterTrackerTab from './MasterTrackerTab';
import CeoQueueTab from './CeoQueueTab';
import DependencyRadarTab from './DependencyRadarTab';
import AgentsStudioTab from './AgentsStudioTab';
import TaskDrawer from './TaskDrawer';

export default function TrackerApp({ health, navigate }) {
  const [tasks, setTasks] = useState(() => loadTasks());
  const [tab, setTab] = useState('overview');
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [toast, setToast] = useState('');
  const [filters, setFilters] = useState({
    bucket: 'All',
    vertical: 'All',
    status: 'All',
    source: 'All',
    search: '',
  });

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const todayStr = () => new Date().toISOString().slice(0, 10);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;
  const ceoPendingCount = tasks.filter(
    (t) => t.bucket === 'CEO' && !['Completed', 'Deprioritised', 'Obsolete'].includes(t.status)
  ).length;

  const handleUpdateTask = (taskId, patch, logNote, actor = "MD & CEO's Office") => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const entry = logNote ? [{ date: todayStr(), actor, note: logNote }] : [];
        return {
          ...t,
          ...patch,
          lastUpdated: todayStr(),
          auditLog: [...(t.auditLog || []), ...entry],
        };
      })
    );
    showToast(`Updated ${taskId}`);
  };

  const handleQuickStatusChange = (taskId, newStatus) => {
    const existing = tasks.find((t) => t.id === taskId);
    if (!existing || existing.status === newStatus) return;
    handleUpdateTask(
      taskId,
      { status: newStatus },
      `Status changed: ${existing.status} to ${newStatus}`
    );
  };

  const handleAddTask = (draft) => {
    const id = nextTaskId(tasks, draft.vertical, draft.bucket);
    const created = {
      id,
      ...draft,
      lastUpdated: todayStr(),
      dependencies: [],
      auditLog: [{ date: todayStr(), actor: "MD & CEO's Office", note: `Created from ${draft.source}.` }],
    };
    setTasks((prev) => [created, ...prev]);
    showToast(`Added ${id}`);
  };

  const handleCeoDecision = (taskId, action) => {
    const today = todayStr();
    if (action === 'approve') {
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id === taskId) {
            return {
              ...t,
              status: 'Completed',
              unblockAsk: '',
              lastUpdated: today,
              auditLog: [
                ...(t.auditLog || []),
                { date: today, actor: 'Vibhor Jain (MD & CEO)', note: 'Approved in CEO Queue. Dependent tasks notified.' },
              ],
            };
          }
          if ((t.dependencies || []).includes(taskId) && ['Blocked', 'At Risk'].includes(t.status)) {
            return {
              ...t,
              status: 'Active',
              lastUpdated: today,
              auditLog: [
                ...(t.auditLog || []),
                { date: today, actor: 'Tracker Workflow', note: `Upstream CEO approval (${taskId}) completed. Moved to Active.` },
              ],
            };
          }
          return t;
        })
      );
      showToast(`Approved ${taskId} and unblocked dependent tasks`);
    } else if (action === 'delegate') {
      handleUpdateTask(
        taskId,
        { bucket: 'MD & CEO Office', status: 'Active', owner: "Program Manager (MD & CEO's Office)" },
        "Delegated by MD & CEO to MD & CEO's Office.",
        'Vibhor Jain (MD & CEO)'
      );
    } else if (action === 'defer') {
      const target = tasks.find((t) => t.id === taskId);
      const nextDate = new Date(target?.dueDate || Date.now());
      nextDate.setDate(nextDate.getDate() + 7);
      const iso = nextDate.toISOString().slice(0, 10);
      handleUpdateTask(
        taskId,
        { dueDate: iso },
        `Deferred by 7 days to ${iso}.`,
        'Vibhor Jain (MD & CEO)'
      );
    }
  };

  const handleCommitIntake = ({ newTasks, taskUpdates }) => {
    const today = todayStr();
    setTasks((prev) => {
      const updated = prev.map((t) => {
        const match = taskUpdates.find((u) => u.taskId === t.id);
        if (!match) return t;
        return {
          ...t,
          status: match.proposedStatus || t.status,
          dueDate: match.proposedDueDate || t.dueDate,
          lastUpdated: today,
          auditLog: [
            ...(t.auditLog || []),
            {
              date: today,
              actor: 'Meeting Notes Intake (Approved)',
              note: `${match.changeType}: ${match.rationale}`,
            },
          ],
        };
      });

      const additions = [];
      for (const nt of newTasks) {
        const id = nextTaskId([...updated, ...additions], nt.vertical || 'Retail', nt.bucket || 'Initiative Teams');
        additions.push({
          id,
          title: nt.title,
          vertical: nt.vertical || 'Retail',
          initiative: nt.initiative || `${nt.vertical || 'Retail'} Stream`,
          bucket: nt.bucket || 'Initiative Teams',
          ceoActionType: nt.bucket === 'CEO' ? nt.ceoActionType || 'Approval' : null,
          owner: nt.owner || 'Unassigned',
          priority: nt.priority || 'P1',
          status: nt.status || (nt.bucket === 'CEO' ? 'Waiting on CEO' : 'Active'),
          source: nt.source || 'Internal Review',
          dueDate: nt.dueDate || today,
          lastUpdated: today,
          dependencies: [],
          unblockAsk: nt.unblockAsk || '',
          notes: nt.notes || '',
          auditLog: [
            {
              date: today,
              actor: 'Meeting Notes Intake (Approved)',
              note: `Extracted from ${nt.source || 'notes'} and approved by Office.`,
            },
          ],
        });
      }
      return [...additions, ...updated];
    });
    showToast(`Saved ${newTasks.length} new task(s) and ${taskUpdates.length} update(s)`);
  };

  const handleApplyReplyUpdate = (res) => {
    handleUpdateTask(
      res.taskId,
      {
        status: res.proposedStatus,
        bucket: res.proposedBucket,
        dueDate: res.proposedDueDate,
        unblockAsk: res.unblockAsk || '',
        ...(res.proposedBucket === 'CEO' ? { ceoActionType: 'Approval' } : {}),
      },
      res.auditEntry || res.summaryNote,
      'Follow-Up Assistant'
    );
  };

  const handleResetDemo = () => {
    setTasks(resetSeedTasks());
    setSelectedTaskId(null);
    showToast('Reset to ONDC FY26-27 sample data');
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'master', label: `Master Tracker (${tasks.length})`, icon: ListChecks },
    { id: 'ceo', label: 'CEO Queue', icon: Crown, badge: ceoPendingCount },
    { id: 'radar', label: 'Dependencies', icon: GitBranch },
    { id: 'agents', label: 'AI Assistants (4)', icon: Bot, accent: true },
  ];

  return (
    <div className="space-y-5">
      {/* Clean Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Program Tracker
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            FY 2026-27 initiatives across Retail, Logistics, Transit &amp; Tourism, Financial Services, and Tech
          </p>
        </div>
        {toast && (
          <div className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-sm">
            {toast}
          </div>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                active
                  ? 'bg-[#0F2942] text-white shadow-xs'
                  : t.accent
                    ? 'bg-sky-50 text-sky-900 border border-sky-200 hover:bg-sky-100'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
              {typeof t.badge === 'number' && t.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    active ? 'bg-amber-400 text-slate-950' : 'bg-amber-500 text-white'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <OverviewTab
          tasks={tasks}
          onJumpBucket={(bucket) => {
            if (bucket === 'CEO') {
              setTab('ceo');
            } else {
              setFilters({ bucket, vertical: 'All', status: 'All', source: 'All', search: '' });
              setTab('master');
            }
          }}
          onJumpVertical={(vertical) => {
            setFilters({ bucket: 'All', vertical, status: 'All', source: 'All', search: '' });
            setTab('master');
          }}
          onSelectTask={(t) => setSelectedTaskId(t.id)}
        />
      )}

      {tab === 'master' && (
        <MasterTrackerTab
          tasks={tasks}
          filters={filters}
          setFilters={setFilters}
          onSelectTask={(t) => setSelectedTaskId(t.id)}
          onQuickStatusChange={handleQuickStatusChange}
          onAddTask={handleAddTask}
          onResetDemo={handleResetDemo}
        />
      )}

      {tab === 'ceo' && (
        <CeoQueueTab
          tasks={tasks}
          onCeoDecision={handleCeoDecision}
          onSelectTask={(t) => setSelectedTaskId(t.id)}
        />
      )}

      {tab === 'radar' && (
        <DependencyRadarTab
          tasks={tasks}
          onSelectTask={(t) => setSelectedTaskId(t.id)}
        />
      )}

      {tab === 'agents' && (
        <AgentsStudioTab
          tasks={tasks}
          health={health}
          onSelectTask={(t) => setSelectedTaskId(t.id)}
          onCommitIntake={handleCommitIntake}
          onApplyReplyUpdate={handleApplyReplyUpdate}
        />
      )}

      <TaskDrawer
        task={selectedTask}
        allTasks={tasks}
        onClose={() => setSelectedTaskId(null)}
        onUpdateTask={handleUpdateTask}
        onNavigateStakeholders={() => navigate('stakeholders')}
      />
    </div>
  );
}

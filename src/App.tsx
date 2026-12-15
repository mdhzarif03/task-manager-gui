import { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  AlertCircle, Archive, CalendarDays, Check, CheckCheck, ChevronDown,
  Circle, Clock3, Folder, Inbox, ListTodo, MoreHorizontal,
  Plus, Search, Settings2, SlidersHorizontal, Sparkles, Trash2, X,
} from "lucide-react";

type Priority = "low" | "medium" | "high";
type Task = {
  id: number; title: string; description: string; completed: boolean;
  priority: Priority; project: string; due_date: string | null;
  created_at: string; completed_at: string | null;
};
type View = "inbox" | "today" | "upcoming" | "completed";
type Draft = { title: string; description: string; priority: Priority; project: string; due_date: string };

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const prettyDate = (value: string | null) => {
  if (!value) return "No due date";
  const date = new Date(value + "T00:00:00");
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
};
const emptyDraft: Draft = { title: "", description: "", priority: "medium", project: "Personal", due_date: "" };

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [view, setView] = useState<View>("inbox");
  const [query, setQuery] = useState("");
  const [showComposer, setShowComposer] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [filter, setFilter] = useState<"all" | Priority>("all");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  const refresh = async () => {
    try { setTasks(await invoke<Task[]>("list_tasks")); setError(""); }
    catch { setError("Couldn't load your tasks. Try restarting the app."); }
    finally { setBusy(false); }
  };
  useEffect(() => { void refresh(); }, []);

  const counts = useMemo(() => ({
    inbox: tasks.filter(t => !t.completed).length,
    today: tasks.filter(t => !t.completed && t.due_date === today()).length,
    upcoming: tasks.filter(t => !t.completed && !!t.due_date && t.due_date > today()).length,
    completed: tasks.filter(t => t.completed).length,
  }), [tasks]);

  const visible = useMemo(() => tasks.filter(task => {
    const matchesView = view === "completed" ? task.completed :
      view === "today" ? !task.completed && task.due_date === today() :
      view === "upcoming" ? !task.completed && !!task.due_date && task.due_date > today() :
      !task.completed;
    const needle = query.trim().toLowerCase();
    const matchesSearch = !needle || [task.title, task.description, task.project].some(v => v.toLowerCase().includes(needle));
    return matchesView && matchesSearch && (filter === "all" || task.priority === filter);
  }).sort((a,b) => {
    if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
    const p = {high:0,medium:1,low:2};
    if (p[a.priority] !== p[b.priority]) return p[a.priority] - p[b.priority];
    return (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999");
  }), [tasks, view, query, filter]);

  const openNew = () => { setEditing(null); setDraft(emptyDraft); setShowComposer(true); };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target?.isContentEditable;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.querySelector<HTMLInputElement>(".search-box input")?.focus();
      } else if (!typing && !showComposer && event.key.toLowerCase() === "n") {
        event.preventDefault();
        openNew();
      } else if (event.key === "Escape" && showComposer) {
        setShowComposer(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showComposer]);
  const openEdit = (task: Task) => {
    setEditing(task);
    setDraft({title:task.title,description:task.description,priority:task.priority,project:task.project,due_date:task.due_date ?? ""});
    setShowComposer(true);
  };
  const saveTask = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.title.trim()) return;
    try {
      const payload = { title:draft.title, description:draft.description, priority:draft.priority, project:draft.project, dueDate:draft.due_date || null };
      if (editing) await invoke("update_task", { id:editing.id, ...payload });
      else await invoke("create_task", payload);
      setShowComposer(false); setEditing(null); await refresh();
    } catch { setError("Your change couldn't be saved. Please try again."); }
  };
  const toggleTask = async (task: Task) => {
    try { await invoke("set_task_completed", {id:task.id, completed:!task.completed}); await refresh(); }
    catch { setError("Couldn't update that task."); }
  };
  const deleteTask = async (task: Task) => {
    try { await invoke("delete_task", {id:task.id}); await refresh(); }
    catch { setError("Couldn't delete that task."); }
  };

  const title = ({inbox:"My tasks",today:"Today",upcoming:"Upcoming",completed:"Completed"} as const)[view];
  const navItems: {id:View;label:string;icon:typeof Inbox;count:number}[] = [
    {id:"inbox",label:"All tasks",icon:Inbox,count:counts.inbox},
    {id:"today",label:"Today",icon:CalendarDays,count:counts.today},
    {id:"upcoming",label:"Upcoming",icon:Clock3,count:counts.upcoming},
    {id:"completed",label:"Completed",icon:CheckCheck,count:counts.completed},
  ];

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><CheckCheck size={19}/></div><span>taskflow</span><span className="brand-version">DESKTOP</span></div>
      <button className="new-task-button" onClick={openNew}><Plus size={17}/> New task <kbd>N</kbd></button>
      <div className="side-label">WORKSPACE</div>
      <nav className="nav-list">{navItems.map(item => {
        const Icon = item.icon;
        return <button key={item.id} className={`nav-item ${view===item.id?"active":""}`} onClick={()=>setView(item.id)}>
          <Icon size={17}/><span>{item.label}</span><span className="nav-count">{item.count}</span>
        </button>;
      })}</nav>
      <div className="side-label projects-label">YOUR SPACE</div>
      <div className="project-link"><span className="project-dot purple"/>Personal</div>
      <div className="project-link"><span className="project-dot blue"/>Work</div>
      <div className="sidebar-bottom">
        <div className="focus-card"><div className="focus-icon"><Sparkles size={16}/></div><div><strong>Make room to focus</strong><p>One clear task at a time.</p></div></div>
        <div className="profile"><div className="avatar">Z</div><div className="profile-copy"><strong>Your workspace</strong><span>Stored on this device</span></div><MoreHorizontal size={18}/></div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{title}</strong></div>
        <div className="top-actions">
          <label className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tasks..." /><kbd>Ctrl K</kbd></label>
          <div className="local-status"><span/> Local</div>
        </div>
      </header>

      <section className="content">
        <div className="page-heading">
          <div><div className="eyebrow">{new Intl.DateTimeFormat(undefined,{weekday:"long",month:"long",day:"numeric"}).format(new Date())}</div><h1>{title}<span className="heading-count">{visible.length}</span></h1><p className="page-subtitle">{view==="today"?"A clear plan for the day.":view==="upcoming"?"A look at what's coming next.":view==="completed"?"A record of what you've accomplished.":"Everything you need to keep moving."}</p></div>
          <button className="primary-button" onClick={openNew}><Plus size={17}/> Add task</button>
        </div>

        <div className="overview-grid">
          <div className="overview-card"><div className="overview-top"><span>Open tasks</span><ListTodo size={17}/></div><strong>{counts.inbox}</strong><small>Across your workspace</small></div>
          <div className="overview-card"><div className="overview-top"><span>Due today</span><CalendarDays size={17}/></div><strong>{counts.today}</strong><small>Keep an eye on these</small></div>
          <div className="overview-card"><div className="overview-top"><span>Completed</span><Check size={17}/></div><strong>{counts.completed}</strong><small>Small wins add up</small></div>
        </div>

        <div className="list-toolbar"><div className="list-title"><h2>{view==="inbox"?"Your task list":title}</h2><span>{visible.length} {visible.length===1?"task":"tasks"}</span></div>
          <div className="toolbar-actions"><div className="filter-control"><SlidersHorizontal size={15}/><select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)} aria-label="Filter by priority"><option value="all">All priorities</option><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option></select><ChevronDown size={13}/></div><button className="icon-button" title="Refresh tasks" onClick={()=>void refresh()}><Archive size={16}/></button></div>
        </div>

        {error && <div className="error-banner"><AlertCircle size={16}/>{error}<button onClick={()=>setError("")}><X size={14}/></button></div>}
        {busy ? <div className="loading-state">Loading your workspace…</div> :
          visible.length===0 ? <div className="empty-state"><div className="empty-icon"><CheckCheck size={24}/></div><h3>{query?"No matching tasks":view==="completed"?"Nothing completed yet":"You're all caught up"}</h3><p>{query?"Try a different search term.":"Add a task to give your day some direction."}</p>{!query && view!=="completed" && <button className="secondary-button" onClick={openNew}><Plus size={15}/> Create your first task</button>}</div> :
          <div className="task-list">{visible.map(task=><article className={`task-row ${task.completed?"is-complete":""}`} key={task.id}>
            <button className={`check-button ${task.completed?"checked":""}`} onClick={()=>void toggleTask(task)} aria-label={task.completed?"Mark as open":"Mark as completed"}>{task.completed?<Check size={14}/>:<Circle size={17}/>}</button>
            <button className="task-main" onClick={()=>openEdit(task)}><span className="task-title">{task.title}</span>{task.description&&<span className="task-description">{task.description}</span>}<span className="task-meta"><span className="project-tag"><Folder size={12}/>{task.project}</span><span className={`priority-tag ${task.priority}`}><span/>{task.priority}</span>{task.due_date&&<span className={`due-date ${!task.completed&&task.due_date<today()?"overdue":""}`}><CalendarDays size={12}/>{prettyDate(task.due_date)}</span>}</span></button>
            <div className="task-actions"><button className="icon-button" title="Edit task" onClick={()=>openEdit(task)}><Settings2 size={15}/></button><button className="icon-button delete-action" title="Delete task" onClick={()=>void deleteTask(task)}><Trash2 size={15}/></button></div>
          </article>)}</div>
        }
        <footer className="content-footer"><span><span className="footer-dot"/> Your data stays on this device</span><span>Built for getting things done.</span></footer>
      </section>
    </main>

    {showComposer && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowComposer(false);}}><form className="task-modal" onSubmit={saveTask}>
      <div className="modal-header"><div><span className="modal-eyebrow">{editing?"TASK DETAILS":"NEW TASK"}</span><h2>{editing?"Edit task":"Create a task"}</h2></div><button type="button" className="icon-button" onClick={()=>setShowComposer(false)}><X size={18}/></button></div>
      <label className="field-label">Task name<input autoFocus value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} placeholder="What needs to get done?" required maxLength={180}/></label>
      <label className="field-label">Description <span>Optional</span><textarea value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})} placeholder="Add a few details..." rows={3}/></label>
      <div className="field-row"><label className="field-label">Priority<select value={draft.priority} onChange={e=>setDraft({...draft,priority:e.target.value as Priority})}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><label className="field-label">Due date<input type="date" value={draft.due_date} onChange={e=>setDraft({...draft,due_date:e.target.value})}/></label></div>
      <label className="field-label">Project<select value={draft.project} onChange={e=>setDraft({...draft,project:e.target.value})}><option>Personal</option><option>Work</option><option>Study</option><option>Other</option></select></label>
      <div className="modal-footer"><button type="button" className="secondary-button" onClick={()=>setShowComposer(false)}>Cancel</button><button className="primary-button" type="submit">{editing?"Save changes":"Create task"}</button></div>
    </form></div>}
  </div>;
}

export default App;

import { useEffect, useMemo, useState } from 'react';
import { auth, api } from './client';
import StudyBuddy from './StudyBuddy';
import './assistant.css';
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  NotebookPen,
  Timer,
  ChartNoAxesCombined,
  Settings,
  Search,
  Bell,
  Plus,
  ChevronRight,
  Check,
  Clock3,
  Flame,
  Target,
  BookOpen,
  MoreHorizontal,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Menu,
  X,
  Trash2,
  Pencil,
  Pin,
  Calendar,
  CircleCheck,
  Circle,
  ArrowUpRight,
  Zap,
  Brain,
  Coffee,
  Moon,
  Sun,
  TrendingUp,
  LogOut,
} from 'lucide-react';

type Task = {
  id: number;
  title: string;
  subject: string;
  due: string;
  priority: string;
  done: boolean;
  description: string;
};
type Exam = {
  id: number;
  subject: string;
  date: string;
  time: string;
  topics: string;
  progress: number;
};
type Note = {
  id: number;
  title: string;
  subject: string;
  body: string;
  tags: string;
  pinned: boolean;
  updated: string;
};
type Plan = {
  id: number;
  subject: string;
  topic: string;
  date: string;
  minutes: number;
  priority: string;
  done: boolean;
};

const today = new Date().toISOString().slice(0, 10);
const seedTasks: Task[] = [
  {
    id: 1,
    title: 'Complete database normalization assignment',
    subject: 'DBMS',
    due: today,
    priority: 'High',
    done: false,
    description: 'Revise 1NF, 2NF and 3NF with examples.',
  },
  {
    id: 2,
    title: 'Practice recursion problems',
    subject: 'Data Structures',
    due: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    priority: 'Medium',
    done: false,
    description: 'Solve five recursion questions.',
  },
  {
    id: 3,
    title: 'Review probability notes',
    subject: 'Mathematics',
    due: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    priority: 'Low',
    done: true,
    description: 'Revise conditional probability.',
  },
];
const seedExams: Exam[] = [
  {
    id: 1,
    subject: 'Data Structures',
    date: new Date(Date.now() + 8 * 86400000).toISOString().slice(0, 10),
    time: '10:00',
    topics: 'Arrays, stacks, queues, trees',
    progress: 62,
  },
  {
    id: 2,
    subject: 'Database Systems',
    date: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    time: '14:00',
    topics: 'SQL, normalization, transactions',
    progress: 35,
  },
];
const seedNotes: Note[] = [
  {
    id: 1,
    title: 'SQL joins — quick revision',
    subject: 'DBMS',
    body: 'INNER JOIN returns matching rows. LEFT JOIN keeps all rows from the left table. RIGHT JOIN keeps all rows from the right table.',
    tags: 'sql,revision',
    pinned: true,
    updated: today,
  },
  {
    id: 2,
    title: 'Binary search checklist',
    subject: 'Data Structures',
    body: 'Array must be sorted. Calculate mid carefully. Update low or high to avoid infinite loops.',
    tags: 'dsa,algorithms',
    pinned: false,
    updated: today,
  },
];
const seedPlans: Plan[] = [
  {
    id: 1,
    subject: 'Data Structures',
    topic: 'Binary trees',
    date: today,
    minutes: 45,
    priority: 'High',
    done: false,
  },
  {
    id: 2,
    subject: 'DBMS',
    topic: 'Normalization practice',
    date: today,
    minutes: 30,
    priority: 'Medium',
    done: false,
  },
  {
    id: 3,
    subject: 'Mathematics',
    topic: 'Probability revision',
    date: today,
    minutes: 25,
    priority: 'Low',
    done: true,
  },
];
let activeUserId = '';
let activeUserName = 'Student';

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem('studentos-' + activeUserId + '-' + key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function App({ onSignOut, account }: { onSignOut: () => void; account: { userId: string; name?: string; email?: string; picture?: string } }) {
  const [page, setPage] = useState('Overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [name, setName] = useState(() => load('name', activeUserName));
  const [target, setTarget] = useState(() => load('target', 3));
  const [tasks, setTasks] = useState<Task[]>(() => load('tasks', seedTasks));
  const [exams, setExams] = useState<Exam[]>(() => load('exams', seedExams));
  const [notes, setNotes] = useState<Note[]>(() => load('notes', seedNotes));
  const [plans, setPlans] = useState<Plan[]>(() => load('plans', seedPlans));
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState('');
  const [editing, setEditing] = useState<any>(null);
  const [focusMode, setFocusMode] = useState('Focus');
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(() => load('sessions', 0));
  const [studyMinutes, setStudyMinutes] = useState(() =>
    load('studyMinutes', 135)
  );
  const [form, setForm] = useState<any>({});
  const [smartHours, setSmartHours] = useState(3);
  const [smartSubjects, setSmartSubjects] = useState(
    'Data Structures, DBMS, Mathematics'
  );
  const [readinessExamId, setReadinessExamId] = useState<number | ''>('');
  const [readinessHours, setReadinessHours] = useState(2);
  const [readinessPlan, setReadinessPlan] = useState('');
  const [readinessBusy, setReadinessBusy] = useState(false);
  const [weakTopics, setWeakTopics] = useState<Record<string, string[]>>(() => load('weakTopics', {}));
  const [workspaceLoaded, setWorkspaceLoaded] = useState(false);
  useEffect(() => {
    localStorage.setItem('studentos-' + activeUserId + '-name', JSON.stringify(name));
    localStorage.setItem('studentos-' + activeUserId + '-target', JSON.stringify(target));
    localStorage.setItem('studentos-' + activeUserId + '-tasks', JSON.stringify(tasks));
    localStorage.setItem('studentos-' + activeUserId + '-exams', JSON.stringify(exams));
    localStorage.setItem('studentos-' + activeUserId + '-notes', JSON.stringify(notes));
    localStorage.setItem('studentos-' + activeUserId + '-plans', JSON.stringify(plans));
    localStorage.setItem('studentos-' + activeUserId + '-sessions', JSON.stringify(sessions));
    localStorage.setItem('studentos-' + activeUserId + '-studyMinutes', JSON.stringify(studyMinutes));
    localStorage.setItem('studentos-' + activeUserId + '-weakTopics', JSON.stringify(weakTopics));
  }, [name, target, tasks, exams, notes, plans, sessions, studyMinutes, weakTopics]);
  useEffect(() => {
    let cancelled = false;
    api.get('/api/workspace').then((result: any) => {
      if (cancelled) return;
      const saved = result?.workspace;
      if (saved && Object.keys(saved).length) {
        if (typeof saved.name === 'string') setName(saved.name);
        if (typeof saved.target === 'number') setTarget(saved.target);
        if (Array.isArray(saved.tasks)) setTasks(saved.tasks);
        if (Array.isArray(saved.exams)) setExams(saved.exams);
        if (Array.isArray(saved.notes)) setNotes(saved.notes);
        if (Array.isArray(saved.plans)) setPlans(saved.plans);
        if (typeof saved.sessions === 'number') setSessions(saved.sessions);
        if (typeof saved.studyMinutes === 'number') setStudyMinutes(saved.studyMinutes);
        if (saved.weakTopics && typeof saved.weakTopics === 'object') setWeakTopics(saved.weakTopics);
      }
    }).catch(() => {}).finally(() => { if (!cancelled) setWorkspaceLoaded(true); });
    return () => { cancelled = true; };
  }, [account.userId]);

  useEffect(() => {
    if (!workspaceLoaded) return;
    const timer = window.setTimeout(() => {
      api.put('/api/workspace', { workspace: { name, target, tasks, exams, notes, plans, sessions, studyMinutes, weakTopics } }).catch(() => {});
    }, 500);
    return () => window.clearTimeout(timer);
  }, [workspaceLoaded, name, target, tasks, exams, notes, plans, sessions, studyMinutes, weakTopics]);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(
      () =>
        setSeconds(s => {
          if (s <= 1) {
            setRunning(false);
            if (focusMode === 'Focus') {
              setSessions(n => n + 1);
              setStudyMinutes(n => n + 25);
              setToast('Focus session completed. Take a short break!');
            } else setToast('Break complete. Ready for another session?');
            return 0;
          }
          return s - 1;
        }),
      1000
    );
    return () => window.clearInterval(t);
  }, [running, focusMode]);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);
  const completed = tasks.filter(t => t.done).length;
  const pending = tasks.filter(t => !t.done).length;
  const progress = plans.length
    ? Math.round((plans.filter(p => p.done).length / plans.length) * 100)
    : 0;
  const filteredTasks = useMemo(
    () =>
      tasks.filter(
        t =>
          (filter === 'All' ||
            (filter === 'Pending' && !t.done) ||
            (filter === 'Completed' && t.done) ||
            (filter === 'Overdue' && !t.done && t.due < today)) &&
          (t.title + ' ' + t.subject)
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [tasks, filter, query]
  );
  const nav = [
    ['Overview', LayoutDashboard],
    ['Study Planner', CalendarDays],
    ['Assignments', ClipboardList],
    ['Exams', GraduationCap],
    ['Notes', NotebookPen],
    ['Focus Mode', Timer],
    ['Analytics', ChartNoAxesCombined],
    ['My Account', GraduationCap],
    ['Settings', Settings],
  ] as const;
  const go = (p: string) => {
    setPage(p);
    setMobileOpen(false);
    setQuery('');
  };
  const openAdd = (kind: string, item: any = null) => {
    setEditing(item);
    setForm(item ? { ...item } : {});
    setModal(kind);
  };
  const save = (kind: string) => {
    const id = editing?.id ?? Date.now();
    if (kind === 'task') {
      if (!form.title || !form.subject || !form.due) {
        setToast('Please complete title, subject and due date.');
        return;
      }
      const item = {
        ...form,
        id,
        done: form.done ?? false,
        description: form.description ?? '',
      } as Task;
      setTasks(old =>
        editing ? old.map(x => (x.id === id ? item : x)) : [item, ...old]
      );
    }
    if (kind === 'exam') {
      if (!form.subject || !form.date) {
        setToast('Please add an exam subject and date.');
        return;
      }
      const item = {
        ...form,
        id,
        progress: Number(form.progress) || 0,
        time: form.time || '09:00',
        topics: form.topics || '',
      } as Exam;
      setExams(old =>
        editing ? old.map(x => (x.id === id ? item : x)) : [item, ...old]
      );
    }
    if (kind === 'note') {
      if (!form.title || !form.body) {
        setToast('Please add a note title and content.');
        return;
      }
      const item = {
        ...form,
        id,
        subject: form.subject || 'General',
        tags: form.tags || '',
        pinned: form.pinned ?? false,
        updated: today,
      } as Note;
      setNotes(old =>
        editing ? old.map(x => (x.id === id ? item : x)) : [item, ...old]
      );
    }
    if (kind === 'plan') {
      if (!form.subject || !form.topic) {
        setToast('Please add a subject and topic.');
        return;
      }
      const item = {
        ...form,
        id,
        date: form.date || today,
        minutes: Number(form.minutes) || 30,
        priority: form.priority || 'Medium',
        done: false,
      } as Plan;
      setPlans(old =>
        editing ? old.map(x => (x.id === id ? item : x)) : [item, ...old]
      );
    }
    setModal('');
    setToast(editing ? 'Changes saved.' : 'Added successfully.');
  };
  const remove = (kind: string, id: number) => {
    if (!window.confirm('Delete this item? This cannot be undone.')) return;
    if (kind === 'task') setTasks(v => v.filter(x => x.id !== id));
    if (kind === 'exam') setExams(v => v.filter(x => x.id !== id));
    if (kind === 'note') setNotes(v => v.filter(x => x.id !== id));
    if (kind === 'plan') setPlans(v => v.filter(x => x.id !== id));
    setToast('Item deleted.');
  };
  const togglePlan = (id: number) =>
    setPlans(v => v.map(p => (p.id === id ? { ...p, done: !p.done } : p)));
  const toggleTask = (id: number) =>
    setTasks(v => v.map(t => (t.id === id ? { ...t, done: !t.done } : t)));
  const generatePlan = () => {
    const subjects = smartSubjects
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    if (!subjects.length) {
      setToast('Enter at least one subject.');
      return;
    }
    const slots = Math.max(1, Math.floor((smartHours * 60) / 35));
    const generated = Array.from(
      { length: slots },
      (_, i) =>
        ({
          id: Date.now() + i,
          subject: subjects[i % subjects.length],
          topic: 'Focused revision session ' + (i + 1),
          date: today,
          minutes: Math.min(35, smartHours * 60 - i * 35),
          priority: i < 2 ? 'High' : 'Medium',
          done: false,
        }) as Plan
    );
    setPlans(v => [...generated, ...v]);
    setToast('A rule-based study plan was created.');
    setModal('');
    go('Study Planner');
  };
  const toggleWeakTopic = (examId: number, topic: string) => {
    const key = String(examId);
    setWeakTopics(current => {
      const existing = current[key] || [];
      return { ...current, [key]: existing.includes(topic) ? existing.filter(t => t !== topic) : [...existing, topic] };
    });
  };
  const generateExamReadiness = async () => {
    const exam = exams.find(e => e.id === readinessExamId);
    if (!exam) { setToast('Add an exam first, then select it here.'); return; }
    const topics = exam.topics.split(',').map(t => t.trim()).filter(Boolean);
    if (!topics.length) { setToast('Edit this exam and add syllabus topics separated by commas.'); return; }
    setReadinessBusy(true);
    setReadinessPlan('');
    try {
      const response = await api.post('/api/exam-readiness', {
        exam: { subject: exam.subject, date: exam.date, topics, preparationProgress: exam.progress },
        availableHoursPerDay: readinessHours,
        weakTopics: weakTopics[String(exam.id)] || []
      });
      setReadinessPlan(response.data?.plan || 'The AI could not create a plan. Please try again.');
    } catch (err) {
      setReadinessPlan('I could not connect to the AI planner. Check your connection and try again.');
    } finally { setReadinessBusy(false); }
  };
  const changeMode = (m: string) => {
    setFocusMode(m);
    setSeconds(
      m === 'Focus' ? 25 * 60 : m === 'Short break' ? 5 * 60 : 15 * 60
    );
    setRunning(false);
  };
  const time =
    String(Math.floor(seconds / 60)).padStart(2, '0') +
    ':' +
    String(seconds % 60).padStart(2, '0');
  const dueLabel = (d: string) =>
    d === today
      ? 'Today'
      : d < today
        ? 'Overdue'
        : new Date(d + 'T00:00:00').toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
          });
  const titleFor = (p: string) =>
    p === 'Overview'
      ? 'Your academic life, in focus.'
      : p === 'Study Planner'
        ? 'Make every study session count.'
        : p === 'Assignments'
          ? 'Stay ahead of every deadline.'
          : p === 'Exams'
            ? 'Prepare with a clear timeline.'
            : p === 'Notes'
              ? 'Your knowledge, neatly organized.'
              : p === 'Focus Mode'
                ? 'Protect your attention.'
                : p === 'Analytics'
                  ? 'Small steps. Measurable progress.'
                  : 'Make StudentOS yours.';
  const stat = (
    label: string,
    value: string,
    sub: string,
    Icon: any,
    accent: string
  ) => (
    <div className="stat-card">
      <div className={'stat-icon ' + accent}>
        <Icon size={18} />
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-sub">{sub}</div>
    </div>
  );
  const taskRows = (items: Task[]) =>
    items.map(t => (
      <div className="task-row" key={t.id}>
        <button
          className={'check ' + (t.done ? 'checked' : '')}
          onClick={() => toggleTask(t.id)}
          aria-label="Toggle task"
        >
          {t.done && <Check size={13} />}
        </button>
        <div className="task-main">
          <b className={t.done ? 'strike' : ''}>{t.title}</b>
          <span>
            {t.subject} · Due {dueLabel(t.due)}
          </span>
        </div>
        <span className={'priority ' + t.priority.toLowerCase()}>
          {t.priority}
        </span>
        <button className="icon-btn" onClick={() => openAdd('task', t)}>
          <Pencil size={14} />
        </button>
      </div>
    ));
  const formField = (
    label: string,
    key: string,
    type = 'text',
    placeholder = ''
  ) => (
    <label className="field">
      {label}
      <input
        type={type}
        placeholder={placeholder}
        value={form[key] ?? ''}
        onChange={e => setForm({ ...form, [key]: e.target.value })}
      />
    </label>
  );
  const modalForm = () => {
    const kind = modal;
    return (
      <div
        className="modal-backdrop"
        onMouseDown={e => {
          if (e.target === e.currentTarget) setModal('');
        }}
      >
        <div className="modal">
          <div className="modal-head">
            <div>
              <span className="eyebrow">STUDENTOS WORKSPACE</span>
              <h2>
                {editing ? 'Edit' : 'Add'} {kind}
              </h2>
            </div>
            <button className="icon-btn" onClick={() => setModal('')}>
              <X />
            </button>
          </div>
          {kind === 'task' && (
            <>
              {formField(
                'Task title',
                'title',
                'text',
                'e.g. Finish lab record'
              )}
              {formField('Subject', 'subject', 'text', 'e.g. DBMS')}
              {formField('Due date', 'due', 'date')}
              {
                <label className="field">
                  Priority
                  <select
                    value={form.priority || 'Medium'}
                    onChange={e =>
                      setForm({ ...form, priority: e.target.value })
                    }
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </label>
              }
              {formField(
                'Description',
                'description',
                'text',
                'Optional details'
              )}
            </>
          )}
          {kind === 'exam' && (
            <>
              {formField('Subject', 'subject', 'text', 'e.g. Data Structures')}
              {formField('Exam date', 'date', 'date')}
              {formField('Exam time', 'time', 'time')}
              {formField(
                'Syllabus / topics',
                'topics',
                'text',
                'Topics to revise'
              )}
              {formField('Preparation progress (%)', 'progress', 'number', '0')}
            </>
          )}
          {kind === 'note' && (
            <>
              {formField(
                'Note title',
                'title',
                'text',
                'e.g. OS important concepts'
              )}
              {formField('Subject', 'subject', 'text', 'Subject')}
              {
                <label className="field">
                  Content
                  <textarea
                    rows={5}
                    value={form.body || ''}
                    onChange={e => setForm({ ...form, body: e.target.value })}
                  />
                </label>
              }
              {formField(
                'Tags (comma separated)',
                'tags',
                'text',
                'revision, exam'
              )}
            </>
          )}
          {kind === 'plan' && (
            <>
              {formField('Subject', 'subject', 'text', 'Subject')}
              {formField('Topic', 'topic', 'text', 'Topic to study')}
              {formField('Date', 'date', 'date')}
              {formField('Duration (minutes)', 'minutes', 'number', '30')}
              {
                <label className="field">
                  Priority
                  <select
                    value={form.priority || 'Medium'}
                    onChange={e =>
                      setForm({ ...form, priority: e.target.value })
                    }
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </label>
              }
            </>
          )}
          <div className="modal-actions">
            <button className="btn ghost" onClick={() => setModal('')}>
              Cancel
            </button>
            <button className="btn primary" onClick={() => save(kind)}>
              {editing ? 'Save changes' : 'Create ' + kind}
            </button>
          </div>
        </div>
      </div>
    );
  };
  return (
    <div className="app-shell">
      <aside className={'sidebar ' + (mobileOpen ? 'mobile-open' : '')}>
        <div className="brand">
          <div className="brand-mark">
            <GraduationCap size={21} />
          </div>
          <div>
            <strong>
              student<span>OS</span>
            </strong>
            <small>THE STUDENT WORKSPACE</small>
          </div>
          <button
            className="mobile-close icon-btn"
            onClick={() => setMobileOpen(false)}
          >
            <X />
          </button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {nav.map(([label, Icon]) => (
            <button
              key={label}
              className={'nav-item ' + (page === label ? 'active' : '')}
              onClick={() => go(label)}
            >
              <Icon size={18} />
              <span>{label}</span>
              {label === 'Assignments' && pending > 0 && <em>{pending}</em>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="streak-card">
            <div className="streak-top">
              <span>
                <Flame size={16} /> YOUR MOMENTUM
              </span>
              <b>
                04 <small>DAY STREAK</small>
              </b>
            </div>
            <div className="streak-bars">
              {[1, 1, 1, 1, 0, 0, 0].map((v, i) => (
                <i key={i} className={v ? 'filled' : ''} />
              ))}
            </div>
            <small>Consistency beats intensity.</small>
          </div>
          <div className="profile">
            <div className="avatar">{name.slice(0, 1).toUpperCase()}</div>
            <div>
              <b>{name}</b>
              <small>Student account</small>
            </div>
            <button className="icon-btn" onClick={() => go('Settings')} aria-label="Settings">
              <MoreHorizontal size={18} />
            </button>
            <button className="icon-btn" onClick={onSignOut} aria-label="Sign out" title="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
      {mobileOpen && (
        <div className="mobile-scrim" onClick={() => setMobileOpen(false)} />
      )}
      <main className="main">
        <header className="topbar">
          <button
            className="mobile-menu icon-btn"
            onClick={() => setMobileOpen(true)}
          >
            <Menu />
          </button>
          <div className="breadcrumb">
            Workspace <ChevronRight size={14} />
            <b>{page}</b>
          </div>
          <div className="top-actions">
            <div className="today-chip">
              <Calendar size={14} />
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              })}
            </div>
            <button
              className="icon-btn notification"
              onClick={() => setToast('You are all caught up.')}
            >
              <Bell size={18} />
              <i />
            </button>
            <div className="avatar small">{name.slice(0, 1).toUpperCase()}</div>
          </div>
        </header>
        <div className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                {page === 'Overview'
                  ? 'YOUR PERSONAL COMMAND CENTER'
                  : 'STUDENTOS / ' + page.toUpperCase()}
              </div>
              <h1>
                {page === 'Overview' ? (
                  <>
                    Good{' '}
                    {new Date().getHours() < 12
                      ? 'morning'
                      : new Date().getHours() < 17
                        ? 'afternoon'
                        : 'evening'}
                    , {name}.
                  </>
                ) : (
                  page
                )}
              </h1>
              <p>{titleFor(page)}</p>
            </div>
            <div className="heading-actions">
              {page === 'Assignments' && (
                <button className="btn primary" onClick={() => openAdd('task')}>
                  <Plus size={16} /> Add task
                </button>
              )}
              {page === 'Exams' && (
                <button className="btn primary" onClick={() => openAdd('exam')}>
                  <Plus size={16} /> Add exam
                </button>
              )}
              {page === 'Notes' && (
                <button className="btn primary" onClick={() => openAdd('note')}>
                  <Plus size={16} /> New note
                </button>
              )}
              {page === 'Study Planner' && (
                <button className="btn primary" onClick={() => openAdd('plan')}>
                  <Plus size={16} /> Add session
                </button>
              )}
            </div>
          </div>
          {page === 'Overview' && (
            <>
              <div className="hero-strip">
                <div className="hero-copy">
                  <span className="hero-tag">
                    <Sparkles size={13} /> YOUR DAY, DESIGNED
                  </span>
                  <h2>
                    Make today
                    <br />
                    <i>count.</i>
                  </h2>
                  <p>
                    A little progress every day adds up to remarkable results.
                  </p>
                  <button
                    className="hero-button"
                    onClick={() => go('Study Planner')}
                  >
                    View today's plan <ArrowUpRight size={15} />
                  </button>
                </div>
                <div className="hero-orbit">
                  <div className="orbit-ring ring-one" />
                  <div className="orbit-ring ring-two" />
                  <div className="orbit-core">
                    <Target size={34} />
                    <b>{progress}%</b>
                    <small>DAILY PLAN</small>
                  </div>
                  <div className="orbit-dot dot-one" />
                  <div className="orbit-dot dot-two" />
                </div>
                <div className="hero-side">
                  <span>DAILY STUDY TARGET</span>
                  <strong>
                    {(studyMinutes / 60).toFixed(1)}
                    <small> / {target}h</small>
                  </strong>
                  <div className="progress-track">
                    <i
                      style={{
                        width:
                          Math.min(100, (studyMinutes / (target * 60)) * 100) +
                          '%',
                      }}
                    />
                  </div>
                  <small>
                    {Math.max(0, target * 60 - studyMinutes)} min left to hit
                    your goal
                  </small>
                </div>
              </div>
              <div className="stats-grid">
                {stat(
                  'Assignments',
                  String(tasks.length),
                  'Across all subjects',
                  ClipboardList,
                  'blue'
                )}
                {stat(
                  'Pending tasks',
                  String(pending),
                  'Keep your momentum',
                  Clock3,
                  'amber'
                )}
                {stat(
                  'Focus sessions',
                  String(sessions),
                  'Completed this visit',
                  Zap,
                  'green'
                )}
                {stat(
                  'Study time',
                  studyMinutes >= 60
                    ? Math.floor(studyMinutes / 60) +
                        'h ' +
                        (studyMinutes % 60) +
                        'm'
                    : studyMinutes + 'm',
                  'Tracked focus time',
                  TrendingUp,
                  'violet'
                )}
              </div>
              <div className="dashboard-grid">
                <section className="panel task-panel">
                  <div className="panel-head">
                    <div>
                      <span className="eyebrow">PRIORITY QUEUE</span>
                      <h3>Upcoming tasks</h3>
                    </div>
                    <button
                      className="text-link"
                      onClick={() => go('Assignments')}
                    >
                      View all <ChevronRight size={14} />
                    </button>
                  </div>
                  {tasks.filter(t => !t.done).slice(0, 4).length ? (
                    taskRows(tasks.filter(t => !t.done).slice(0, 4))
                  ) : (
                    <div className="empty">
                      All clear. Add a task to get started.
                    </div>
                  )}
                </section>
                <section className="panel plan-panel">
                  <div className="panel-head">
                    <div>
                      <span className="eyebrow">YOUR SCHEDULE</span>
                      <h3>Today's study plan</h3>
                    </div>
                    <button
                      className="text-link"
                      onClick={() => go('Study Planner')}
                    >
                      Manage <ChevronRight size={14} />
                    </button>
                  </div>
                  {plans
                    .filter(p => p.date === today)
                    .slice(0, 4)
                    .map(p => (
                      <div className="plan-row" key={p.id}>
                        <button
                          className={'check ' + (p.done ? 'checked' : '')}
                          onClick={() => togglePlan(p.id)}
                        >
                          {p.done && <Check size={13} />}
                        </button>
                        <div>
                          <b className={p.done ? 'strike' : ''}>{p.topic}</b>
                          <small>
                            {p.subject} · {p.minutes} min
                          </small>
                        </div>
                        <span className="plan-time">{p.priority}</span>
                      </div>
                    ))}
                  {!plans.some(p => p.date === today) && (
                    <div className="empty">No sessions planned yet.</div>
                  )}
                </section>
              </div>
              <div className="bottom-grid">
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <span className="eyebrow">COMING UP</span>
                      <h3>Exam countdown</h3>
                    </div>
                    <button className="text-link" onClick={() => go('Exams')}>
                      All exams <ChevronRight size={14} />
                    </button>
                  </div>
                  {exams.slice(0, 2).map(e => (
                    <div className="exam-mini" key={e.id}>
                      <div className="exam-date">
                        <b>
                          {Math.max(
                            0,
                            Math.ceil(
                              (new Date(e.date + 'T00:00:00').getTime() -
                                new Date(today + 'T00:00:00').getTime()) /
                                86400000
                            )
                          )}
                        </b>
                        <small>DAYS</small>
                      </div>
                      <div className="exam-info">
                        <b>{e.subject}</b>
                        <small>
                          {dueLabel(e.date)} · {e.time}
                        </small>
                        <div className="progress-track">
                          <i style={{ width: e.progress + '%' }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </section>
                <section className="panel quote-panel">
                  <div className="quote-mark">“</div>
                  <h3>Deep work is a superpower.</h3>
                  <p>
                    Give your attention to one meaningful thing. Let the rest
                    wait.
                  </p>
                  <span>THE STUDENTOS PRINCIPLE · 01</span>
                </section>
              </div>
            </>
          )}
          {page === 'Study Planner' && (
            <>
              <div className="planner-callout">
                <div className="callout-icon">
                  <Brain size={22} />
                </div>
                <div>
                  <b>Smart Study Plan</b>
                  <p>
                    Generate a balanced schedule from your subjects and
                    available time. This uses transparent rule-based scheduling,
                    not a connected AI service.
                  </p>
                </div>
                <button
                  className="btn primary"
                  onClick={() => setModal('smart')}
                >
                  {' '}
                  <Sparkles size={15} /> Build my plan
                </button>
              </div>
              <div className="panel">
                <div className="panel-head">
                  <div>
                    <span className="eyebrow">STUDY SESSIONS</span>
                    <h3>Your plan</h3>
                  </div>
                  <button
                    className="btn secondary"
                    onClick={() => openAdd('plan')}
                  >
                    <Plus size={15} /> Add session
                  </button>
                </div>
                {plans.map(p => (
                  <div className="task-row" key={p.id}>
                    <button
                      className={'check ' + (p.done ? 'checked' : '')}
                      onClick={() => togglePlan(p.id)}
                    >
                      {p.done && <Check size={13} />}
                    </button>
                    <div className="task-main">
                      <b className={p.done ? 'strike' : ''}>{p.topic}</b>
                      <span>
                        {p.subject} · {p.date} · {p.minutes} min
                      </span>
                    </div>
                    <span className={'priority ' + p.priority.toLowerCase()}>
                      {p.priority}
                    </span>
                    <button
                      className="icon-btn"
                      onClick={() => remove('plan', p.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {!plans.length && (
                  <div className="empty">
                    No sessions yet. Add one or generate a plan.
                  </div>
                )}
              </div>
            </>
          )}
          {page === 'Assignments' && (
            <section className="panel">
              <div className="toolbar">
                <div className="searchbox">
                  <Search size={16} />
                  <input
                    placeholder="Search assignments..."
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                  />
                </div>
                <select
                  value={filter}
                  onChange={e => setFilter(e.target.value)}
                >
                  <option>All</option>
                  <option>Pending</option>
                  <option>Completed</option>
                  <option>Overdue</option>
                </select>
              </div>
              <div className="panel-head">
                <div>
                  <span className="eyebrow">TASK MANAGEMENT</span>
                  <h3>{filteredTasks.length} assignments</h3>
                </div>
              </div>
              {taskRows(filteredTasks.map(t => (t.done ? { ...t } : t)))}
              {!filteredTasks.length && (
                <div className="empty">
                  No matching assignments. Try another filter or add a task.
                </div>
              )}
            </section>
          )}
          {page === 'Exams' && (
            <>
              <section className="panel readiness-panel">
                <div className="readiness-heading"><div className="readiness-icon"><Brain size={22}/></div><div><span className="eyebrow">AI-POWERED EXAM READINESS</span><h3>Know what to revise next.</h3><p>Build a revision roadmap from your exam date, syllabus, available hours and topics you mark as difficult.</p></div></div>
                <div className="readiness-controls">
                  <label className="field">Choose exam<select value={readinessExamId} onChange={e => { setReadinessExamId(e.target.value ? Number(e.target.value) : ''); setReadinessPlan(''); }}><option value="">Select an exam</option>{exams.map(e => <option key={e.id} value={e.id}>{e.subject} · {e.date}</option>)}</select></label>
                  <label className="field">Study hours per day<input type="number" min="1" max="12" value={readinessHours} onChange={e => setReadinessHours(Math.max(1,Math.min(12,Number(e.target.value)||1)))}/></label>
                  <button className="btn primary" onClick={generateExamReadiness} disabled={readinessBusy || !readinessExamId}>{readinessBusy ? 'Building your roadmap…' : <><Sparkles size={15}/> Generate AI roadmap</>}</button>
                </div>
                {readinessExamId && (() => { const selected = exams.find(e => e.id === readinessExamId); if (!selected) return null; const topics = selected.topics.split(',').map(t => t.trim()).filter(Boolean); const weak = weakTopics[String(selected.id)] || []; return <div className="weak-topic-box"><div className="panel-head"><div><span className="eyebrow">WEAK-TOPIC TRACKER</span><h4>Mark topics that need more practice</h4></div><span className="weak-count">{weak.length} need revision</span></div><div className="topic-chips">{topics.length ? topics.map(topic => <button key={topic} className={'topic-chip ' + (weak.includes(topic) ? 'needs-work' : 'understood')} onClick={() => toggleWeakTopic(selected.id,topic)}>{weak.includes(topic) ? '↻ Needs work' : '✓ Understood'} · {topic}</button>) : <small>Add comma-separated syllabus topics while editing this exam to track them here.</small>}</div></div>; })()}
                {readinessPlan && <div className="readiness-result"><div className="result-title"><Sparkles size={15}/> YOUR REVISION ROADMAP</div><div className="result-copy">{readinessPlan}</div></div>}
                <small className="readiness-footnote">AI-generated guidance is a draft. Adjust it to your class schedule and verify your syllabus.</small>
              </section>
              <div className="exam-grid">
              {exams.map(e => (
                <div className="panel exam-card" key={e.id}>
                  <div className="exam-card-top">
                    <span className="exam-label">UPCOMING EXAM</span>
                    <button
                      className="icon-btn"
                      onClick={() => openAdd('exam', e)}
                    >
                      <Pencil size={14} />
                    </button>
                  </div>
                  <h3>{e.subject}</h3>
                  <div className="countdown">
                    <b>
                      {Math.max(
                        0,
                        Math.ceil(
                          (new Date(e.date + 'T00:00:00').getTime() -
                            new Date(today + 'T00:00:00').getTime()) /
                            86400000
                        )
                      )}
                    </b>
                    <span>days remaining</span>
                  </div>
                  <p>
                    <Calendar size={14} /> {e.date} · {e.time}
                  </p>
                  <p>
                    <BookOpen size={14} /> {e.topics || 'Syllabus not added'}
                  </p>
                  <div className="exam-progress">
                    <div>
                      <span>Preparation</span>
                      <b>{e.progress}%</b>
                    </div>
                    <div className="progress-track">
                      <i style={{ width: e.progress + '%' }} />
                    </div>
                  </div>
                  <button
                    className="text-link"
                    onClick={() => openAdd('exam', e)}
                  >
                    Update preparation <ArrowUpRight size={14} />
                  </button>
                  <button
                    className="delete-link"
                    onClick={() => remove('exam', e.id)}
                  >
                    Delete exam
                  </button>
                </div>
              ))}
              <button className="add-card" onClick={() => openAdd('exam')}>
                <Plus />
                <b>Add another exam</b>
                <span>Keep your timeline up to date</span>
              </button>
              </div>
            </>
          )}
          {page === 'Notes' && (
            <>
              <div className="toolbar">
                <div className="searchbox">
                  <Search size={16} />
                  <input
                    placeholder="Search notes or subjects..."
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                  />
                </div>
                <button
                  className="btn secondary"
                  onClick={() => openAdd('note')}
                >
                  <Plus size={15} /> New note
                </button>
              </div>
              <div className="notes-grid">
                {notes
                  .filter(n =>
                    (n.title + ' ' + n.subject + ' ' + n.body + ' ' + n.tags)
                      .toLowerCase()
                      .includes(query.toLowerCase())
                  )
                  .sort((a, b) => Number(b.pinned) - Number(a.pinned))
                  .map(n => (
                    <article className="note-card" key={n.id}>
                      <div className="note-top">
                        <span>{n.subject}</span>
                        <div>
                          <button
                            className="icon-btn"
                            onClick={() =>
                              setNotes(v =>
                                v.map(x =>
                                  x.id === n.id
                                    ? { ...x, pinned: !x.pinned }
                                    : x
                                )
                              )
                            }
                          >
                            <Pin
                              size={14}
                              fill={n.pinned ? 'currentColor' : 'none'}
                            />
                          </button>
                          <button
                            className="icon-btn"
                            onClick={() => openAdd('note', n)}
                          >
                            <Pencil size={14} />
                          </button>
                        </div>
                      </div>
                      <h3>{n.title}</h3>
                      <p>{n.body}</p>
                      <div className="note-bottom">
                        <small>{n.tags}</small>
                        <button
                          className="icon-btn"
                          onClick={() => remove('note', n.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </article>
                  ))}
                <button
                  className="add-card note-add"
                  onClick={() => openAdd('note')}
                >
                  <Plus />
                  <b>Create a note</b>
                  <span>Capture something useful</span>
                </button>
              </div>
            </>
          )}
          {page === 'Focus Mode' && (
            <div className="focus-layout">
              <section className="panel focus-panel">
                <span className="eyebrow">
                  FOCUS ROOM / {focusMode.toUpperCase()}
                </span>
                <div className="timer-ring">
                  <div className="timer-inner">
                    <span>{time}</span>
                    <small>
                      {running ? 'STAY IN THE FLOW' : 'READY WHEN YOU ARE'}
                    </small>
                  </div>
                </div>
                <div className="timer-modes">
                  {['Focus', 'Short break', 'Long break'].map(m => (
                    <button
                      className={focusMode === m ? 'selected' : ''}
                      onClick={() => changeMode(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className="timer-actions">
                  <button
                    className="btn primary large"
                    onClick={() => setRunning(v => !v)}
                  >
                    {running ? <Pause size={17} /> : <Play size={17} />}{' '}
                    {running ? 'Pause' : 'Start focus'}
                  </button>
                  <button
                    className="btn secondary large"
                    onClick={() => {
                      setRunning(false);
                      setSeconds(
                        focusMode === 'Focus'
                          ? 1500
                          : focusMode === 'Short break'
                            ? 300
                            : 900
                      );
                    }}
                  >
                    <RotateCcw size={16} /> Reset
                  </button>
                </div>
                <p className="focus-tip">
                  <Coffee size={15} />{' '}
                  {focusMode === 'Focus'
                    ? 'One task. One tab. Your full attention.'
                    : 'Step away from the screen and recharge.'}
                </p>
              </section>
              <section className="panel focus-stats">
                <span className="eyebrow">YOUR FOCUS STATS</span>
                <h3>Showing up is progress.</h3>
                <div className="focus-stat">
                  <div className="stat-icon green">
                    <CircleCheck />
                  </div>
                  <div>
                    <b>{sessions}</b>
                    <small>Completed sessions</small>
                  </div>
                </div>
                <div className="focus-stat">
                  <div className="stat-icon blue">
                    <Clock3 />
                  </div>
                  <div>
                    <b>
                      {Math.floor(studyMinutes / 60)}h {studyMinutes % 60}m
                    </b>
                    <small>Total tracked focus time</small>
                  </div>
                </div>
                <div className="focus-stat">
                  <div className="stat-icon amber">
                    <Flame />
                  </div>
                  <div>
                    <b>25 min</b>
                    <small>Default focus interval</small>
                  </div>
                </div>
              </section>
            </div>
          )}
          {page === 'Analytics' && (
            <>
              <div className="stats-grid">
                {stat(
                  'Study time',
                  Math.floor(studyMinutes / 60) +
                    'h ' +
                    (studyMinutes % 60) +
                    'm',
                  'Tracked focus time',
                  Clock3,
                  'blue'
                )}
                {stat(
                  'Tasks completed',
                  String(completed),
                  'Assignments finished',
                  CircleCheck,
                  'green'
                )}
                {stat(
                  'Completion rate',
                  tasks.length
                    ? Math.round((completed / tasks.length) * 100) + '%'
                    : '0%',
                  'Across assignments',
                  Target,
                  'violet'
                )}
                {stat(
                  'Focus sessions',
                  String(sessions),
                  'Pomodoro sessions',
                  Zap,
                  'amber'
                )}
              </div>
              <div className="analytics-grid">
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <span className="eyebrow">TASK BREAKDOWN</span>
                      <h3>Assignment progress</h3>
                    </div>
                  </div>
                  <div className="big-number">
                    {tasks.length
                      ? Math.round((completed / tasks.length) * 100)
                      : 0}
                    <small>%</small>
                  </div>
                  <div className="progress-track tall">
                    <i
                      style={{
                        width:
                          (tasks.length
                            ? (completed / tasks.length) * 100
                            : 0) + '%',
                      }}
                    />
                  </div>
                  <div className="legend">
                    <span>
                      <i className="green-dot" /> Completed ({completed})
                    </span>
                    <span>
                      <i className="muted-dot" /> Pending ({pending})
                    </span>
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <span className="eyebrow">STUDY TARGET</span>
                      <h3>Daily consistency</h3>
                    </div>
                  </div>
                  <div className="big-number">
                    {Math.min(
                      100,
                      Math.round((studyMinutes / (target * 60)) * 100)
                    )}
                    <small>%</small>
                  </div>
                  <div className="progress-track tall">
                    <i
                      style={{
                        width:
                          Math.min(100, (studyMinutes / (target * 60)) * 100) +
                          '%',
                      }}
                    />
                  </div>
                  <p className="muted-text">
                    {studyMinutes} of {target * 60} target minutes tracked.
                  </p>
                </section>
              </div>
              <section className="panel">
                <div className="panel-head">
                  <div>
                    <span className="eyebrow">SUBJECT OVERVIEW</span>
                    <h3>Your study areas</h3>
                  </div>
                </div>
                {[
                  ...new Set([
                    ...plans.map(p => p.subject),
                    ...exams.map(e => e.subject),
                  ]),
                ].map((s, i) => (
                  <div className="subject-bar">
                    <b>{s}</b>
                    <div className="progress-track">
                      <i style={{ width: ((35 + i * 19) % 100) + '%' }} />
                    </div>
                    <span>
                      {plans.filter(p => p.subject === s).length} sessions
                    </span>
                  </div>
                ))}
              </section>
            </>
          )}
          {page === 'My Account' && (
            <section className="account-page">
              <div className="account-hero panel">
                <div className="account-avatar">{(account.name || name || 'S').slice(0, 1).toUpperCase()}</div>
                <div className="account-identity">
                  <span className="eyebrow">YOUR STUDENT PROFILE</span>
                  <h2>{account.name || name || 'Student'}</h2>
                  <p>{account.email || 'Email not shared by sign-in provider'}</p>
                  <span className="account-status"><i /> Signed in securely</span>
                </div>
                <button className="btn ghost account-logout" onClick={onSignOut}><LogOut size={15} /> Sign out</button>
              </div>
              <div className="account-grid">
                <section className="panel account-card">
                  <span className="eyebrow">ACCOUNT DETAILS</span>
                  <h3>Personal information</h3>
                  <div className="account-detail"><small>Display name</small><b>{account.name || name || 'Student'}</b></div>
                  <div className="account-detail"><small>Email address</small><b>{account.email || 'Not available'}</b></div>
                  <div className="account-detail"><small>Account status</small><b>Authenticated</b></div>
                  <div className="account-detail"><small>Workspace data</small><b>Saved in this browser for this account</b></div>
                  <button className="btn ghost" onClick={() => go('Settings')}>Edit workspace preferences</button>
                </section>
                <section className="panel account-card">
                  <span className="eyebrow">YOUR ACADEMIC SNAPSHOT</span>
                  <h3>Progress at a glance</h3>
                  <div className="account-stat-row"><div><b>{tasks.length}</b><small>Total assignments</small></div><div><b>{completed}</b><small>Completed</small></div></div>
                  <div className="account-stat-row"><div><b>{exams.length}</b><small>Exams tracked</small></div><div><b>{notes.length}</b><small>Notes saved</small></div></div>
                  <div className="account-stat-row"><div><b>{sessions}</b><small>Focus sessions</small></div><div><b>{Math.floor(studyMinutes / 60)}h {studyMinutes % 60}m</b><small>Study time</small></div></div>
                  <p className="muted-text">Your academic records are saved to your StudentOS account and synced across devices.</p>
                </section>
              </div>
            </section>
          )}
          {page === 'Settings' && (
            <section className="panel settings-panel">
              <div className="panel-head">
                <div>
                  <span className="eyebrow">PERSONALIZATION</span>
                  <h3>Your workspace</h3>
                </div>
              </div>
              <label className="field">
                Student name
                <input value={name} onChange={e => setName(e.target.value)} />
              </label>
              <label className="field">
                Daily study target (hours)
                <input
                  type="number"
                  min="1"
                  max="16"
                  value={target}
                  onChange={e =>
                    setTarget(
                      Math.max(1, Math.min(16, Number(e.target.value) || 1))
                    )
                  }
                />
              </label>
              <div className="settings-note">
                <Moon size={17} />
                <div>
                  <b>Dark workspace</b>
                  <small>
                    StudentOS currently uses its signature dark theme.
                  </small>
                </div>
                <span className="active-pill">ACTIVE</span>
              </div>
              <div className="settings-note">
                <CircleCheck size={17} />
                <div>
                  <b>Cloud-backed workspace</b>
                  <small>
                    Your tasks, notes and plans are saved to your StudentOS account.
                  </small>
                </div>
              </div>
              <button
                className="btn danger"
                onClick={() => {
                  if (
                    window.confirm('Reset all StudentOS data in this browser?')
                  ) {
                    [
                      'name',
                      'target',
                      'tasks',
                      'exams',
                      'notes',
                      'plans',
                      'sessions',
                      'studyMinutes',
                    ].forEach(k => localStorage.removeItem('studentos-' + k));
                    window.location.reload();
                  }
                }}
              >
                <Trash2 size={15} /> Reset all app data
              </button>
            </section>
          )}
        </div>
        <footer className="footer">
          <span>STUDENTOS © 2026</span>
          <span>
            BUILT FOR THE NEXT GENERATION OF DOERS{' '}
            <span className="footer-dot">✦</span>
          </span>
        </footer>
      </main>
      <StudyBuddy page={page} studentName={name} subjects={[...new Set([...plans.map(p => p.subject), ...exams.map(e => e.subject)])]} pendingAssignments={pending} />
      {modal === 'smart' && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setModal('');
          }}
        >
          <div className="modal">
            <div className="modal-head">
              <div>
                <span className="eyebrow">RULE-BASED GENERATOR</span>
                <h2>Build your study plan</h2>
              </div>
              <button className="icon-btn" onClick={() => setModal('')}>
                <X />
              </button>
            </div>
            <label className="field">
              Subjects (comma separated)
              <textarea
                rows={3}
                value={smartSubjects}
                onChange={e => setSmartSubjects(e.target.value)}
              />
            </label>
            <label className="field">
              Available study hours today{' '}
              <input
                type="number"
                min="1"
                max="12"
                value={smartHours}
                onChange={e =>
                  setSmartHours(
                    Math.max(1, Math.min(12, Number(e.target.value) || 1))
                  )
                }
              />
            </label>
            <p className="muted-text">
              Creates focused 35-minute sessions, rotating through your
              subjects. You can edit every session afterwards.
            </p>
            <div className="modal-actions">
              <button className="btn ghost" onClick={() => setModal('')}>
                Cancel
              </button>
              <button className="btn primary" onClick={generatePlan}>
                <Sparkles size={15} /> Generate plan
              </button>
            </div>
          </div>
        </div>
      )}
      {modal && modal !== 'smart' && modalForm()}
      {toast && (
        <div className="toast">
          <CircleCheck size={16} />
          {toast}
        </div>
      )}
    </div>
  );
}
function AuthGate(){
 const [user,setUser]=useState<any>(null),[loading,setLoading]=useState(true),[errorMessage,setErrorMessage]=useState(''),[busy,setBusy]=useState(false),[mode,setMode]=useState<'login'|'register'>('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[studentName,setStudentName]=useState('');
 useEffect(()=>{let mounted=true;auth.getUser().then((u:any)=>{if(!mounted)return;if(u){activeUserId=u.userId;activeUserName=u.name||u.email?.split('@')[0]||'Student';setUser(u);}}).catch(()=>{if(mounted)setErrorMessage('StudentOS server is not reachable. Refresh and try again.');}).finally(()=>{if(mounted)setLoading(false);});return()=>{mounted=false;};},[]);
 const submitAuth=async(e:any)=>{e.preventDefault();if(busy)return;setBusy(true);setErrorMessage('');try{const result=await auth.signIn(email,password,studentName,mode);const u=result.user;activeUserId=u.userId;activeUserName=u.name||u.email?.split('@')[0]||'Student';setUser(u);}catch(err){setErrorMessage(err instanceof Error?err.message:'Authentication failed.');}finally{setBusy(false);}};
 const signOut=async()=>{try{await auth.signOut();}finally{activeUserId='';activeUserName='Student';setUser(null);}};
 if(loading)return <div className="auth-screen"><div className="auth-loading"><div className="auth-logo">S</div><span>RESTORING YOUR WORKSPACE</span><div className="auth-loader"/></div></div>;
 if(!user)return <div className="auth-screen"><div className="auth-ambient auth-ambient-one"/><div className="auth-ambient auth-ambient-two"/><div className="auth-brand"><div className="brand-mark"><GraduationCap size={22}/></div><div><strong>student<span>OS</span></strong><small>THE STUDENT WORKSPACE</small></div></div><div className="auth-layout"><section className="auth-story"><span className="hero-tag"><Sparkles size={13}/> YOUR DAY, DESIGNED</span><h1>Your academic life.<br/><i>In focus.</i></h1><p>One calm space for your study plans, deadlines, notes and the habits that move you forward.</p><div className="auth-feature-list"><div><Target size={17}/><span><b>Plan with intention</b><small>Turn big goals into focused sessions.</small></span></div><div><CalendarDays size={17}/><span><b>Stay ahead</b><small>Keep assignments and exams in view.</small></span></div><div><Zap size={17}/><span><b>Protect your focus</b><small>Build consistency, one session at a time.</small></span></div></div></section><section className="auth-card"><span className="eyebrow">WELCOME TO STUDENTOS</span><h2>{mode==='login'?'Sign in to your workspace.':'Create your workspace.'}</h2><p>{mode==='login'?'Your personal study dashboard is waiting.':'Create an account to keep your study workspace separate.'}</p><form className="studentos-auth-form" onSubmit={submitAuth}>{mode==='register'&&<label>Your name<input autoComplete="name" value={studentName} onChange={e=>setStudentName(e.target.value)} placeholder="Enter your name" required minLength={2}/></label>}<label>Email address<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></label><label>Password<input type="password" autoComplete={mode==='login'?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" required minLength={8}/></label><button className="auth-signin" type="submit" disabled={busy}>{busy?'Please wait…':mode==='login'?'Sign in securely':'Create account'}<ArrowUpRight size={17}/></button></form><div className="auth-divider"><span>SECURE ACCOUNT ACCESS</span></div><div className="auth-security"><CircleCheck size={15}/><span>Passwords are hashed; sessions use secure HTTP-only cookies.</span></div><button className="auth-mode-toggle" onClick={()=>{setMode(mode==='login'?'register':'login');setErrorMessage('');}}>{mode==='login'?'New to StudentOS? Create an account':'Already have an account? Sign in'}</button>{errorMessage&&<div className="auth-error" role="alert">{errorMessage}</div>}<small className="auth-legal">Use a unique password. Your account protects your StudentOS sign-in.</small></section></div><footer className="auth-footer"><span>STUDENTOS © 2026</span><span>BUILT FOR THE NEXT GENERATION OF DOERS ✦</span></footer></div>;
 return <App key={user.userId} account={user} onSignOut={signOut}/>;
}
export default AuthGate;
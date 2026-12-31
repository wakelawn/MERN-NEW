import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Check, Plus, Pencil, Trash2, Search, X, ListChecks, CalendarDays } from 'lucide-react'
import '@fontsource-variable/dm-sans'
import { request } from './api'
import './style.css'

function Editor({ task, busy, save, close }) {
  return <form onSubmit={event => {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    save(task.id ? '/' + task.id : '', task.id ? 'PATCH' : 'POST', fields)
  }}>
    <label>Task title<input autoFocus required pattern=".*\S.*" name="title" maxLength={120}
      defaultValue={task.title} placeholder="What needs doing?" /></label>
    <label>Notes (optional)<textarea name="description" maxLength={1000}
      defaultValue={task.description} rows={3} /></label>
    <div className="actions">
      <button type="button" disabled={busy} onClick={close}>Cancel</button>
      <button className="primary" disabled={busy}>{busy ? 'Saving…' : task.id ? 'Save changes' : 'Add task'}</button>
    </div>
  </form>
}

function App() {
  const [tasks, setTasks] = useState([])
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, refresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams({ q: query.trim() })
    if (filter !== 'All') params.set('completed', filter === 'Done')
    setLoading(true)
    setError('')
    const timer = setTimeout(async () => {
      try {
        const result = await request('?' + params, 'GET', undefined, controller.signal)
        if (!controller.signal.aborted) setTasks(result)
      } catch {
        if (!controller.signal.aborted) {
          setTasks([])
          setError('Could not load tasks. Check your connection and retry.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, query ? 220 : 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [query, filter, revision])

  async function save(path, method, data) {
    setBusy(true)
    setError('')
    try {
      await request(path, method, data)
      if (method === 'POST') {
        setQuery('')
        setFilter('All')
      }
      setEditing(null)
      refresh(n => n + 1)
    } catch (err) {
      setError(err instanceof TypeError ? 'Connection lost. Check your list before retrying.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  return <main>
    <header><strong><ListChecks /> Daylist</strong>
      <time><CalendarDays size={17}/>{new Date().toLocaleDateString('en-US', { weekday:'short', month:'long', day:'numeric' })}</time>
    </header>
    <section>
      <div className="heading"><h1>My tasks</h1>
        <button className="primary" disabled={busy || loading || !!editing} onClick={() => setEditing({})}><Plus/>New task</button>
      </div>
      {import.meta.env.VITE_DEMO && <p>Temporary demo · Tasks reset when the server restarts.</p>}
      {editing && <Editor task={editing} busy={busy} save={save} close={() => setEditing(null)}/>}
      {error && <div role="alert">{error} <button onClick={() => refresh(n => n + 1)}>Reload</button></div>}
      <div className="toolbar">
        <nav>{['All','Open','Done'].map(label => <button key={label} aria-pressed={filter === label}
          onClick={() => setFilter(label)}>{label}</button>)}</nav>
        <div className="search"><Search size={18}/><input aria-label="Search tasks" maxLength={120} placeholder="Search tasks" value={query} onChange={e => setQuery(e.target.value)}/>
          {query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={16}/></button>}
        </div>
      </div>
      {loading ? <p role="status">Loading tasks…</p> : tasks.length ? <ul>
        {tasks.map(task => <li key={task.id} className={task.completed ? 'done' : ''}>
          <button className="check" role="checkbox" aria-checked={task.completed} aria-label={task.title}
            disabled={busy || !!editing} onClick={() => save('/'+task.id,'PATCH',{completed:!task.completed})}>
            {task.completed && <Check size={16}/>}</button>
          <div><b>{task.title}</b>{task.description && <p>{task.description}</p>}</div>
          <button aria-label="Edit task" disabled={busy || !!editing} onClick={() => {setEditing(task); window.scrollTo(0,0)}}><Pencil size={18}/></button>
          <button aria-label="Delete task" disabled={busy || !!editing} onClick={() => {
            if (confirm('Delete “' + task.title + '”?')) save('/'+task.id,'DELETE')
          }}><Trash2 size={18}/></button>
        </li>)}
      </ul> : !error && <div className="empty">
        <ListChecks size={48}/><h2>{query ? 'No matching tasks' : filter === 'All' ? 'Your list is empty' : 'No '+filter.toLowerCase()+' tasks'}</h2>
        <p>{query ? 'Try a different title or note.' : filter === 'All' ? 'Choose New task to add your first one.' : 'Select All to see the full list.'}</p>
      </div>}
    </section>
  </main>
}

createRoot(document.getElementById('root')).render(<App/>)

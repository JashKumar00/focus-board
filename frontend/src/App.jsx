import { useEffect, useRef, useState } from 'react'
import { listTasks, createTask, updateTask, deleteTask } from './api.js'

function TaskDialog({ mode, task, busy, error, close, save }) {
  const dialog = useRef(null)
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const deleting = mode === 'Delete'

  useEffect(() => {
    dialog.current.showModal()
    dialog.current.querySelector(deleting ? 'button' : 'input').focus()
  }, [deleting])

  function submit(event) {
    event.preventDefault()
    if (!deleting && !title.trim()) {
      const input = event.currentTarget.elements.title
      input.setCustomValidity('Enter a title with at least one non-space character.')
      input.reportValidity()
      return
    }
    save({ title: title.trim(), description })
  }

  return <dialog ref={dialog} aria-labelledby="dialog-title"
    onCancel={event => { event.preventDefault(); if (!busy) close() }}>
    <form onSubmit={submit}>
      <h2 id="dialog-title">{mode} task{deleting && '?'}</h2>
      {deleting ? <p>“{task.title}” will be permanently deleted.</p> : <>
        <label>Title
          <input name="title" required maxLength={200} value={title} disabled={busy}
            onChange={e => { e.target.setCustomValidity(''); setTitle(e.target.value) }} />
        </label>
        <label>Description <small>(optional)</small>
          <textarea rows={5} maxLength={5000} value={description} disabled={busy}
            onChange={e => setDescription(e.target.value)} />
        </label>
      </>}
      {error && <p role="alert">{error}</p>}
      <footer>
        <button type="button" disabled={busy} onClick={close}>Cancel</button>
        <button className={deleting ? 'danger' : 'primary'} disabled={busy}>
          {busy ? 'Working…' : deleting ? 'Delete task' : 'Save task'}
        </button>
      </footer>
    </form>
  </dialog>
}

export default function App() {
  const [tasks, setTasks] = useState([])
  const [filter, setFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [modal, setModal] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const heading = useRef(null)
  const opener = useRef(null)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setTasks(await listTasks())
      setLoaded(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  function open(event, mode, task) {
    opener.current = event.currentTarget
    setError('')
    setNotice('')
    setModal({ mode, task })
  }

  function restoreFocus(target) {
    requestAnimationFrame(() => (target?.isConnected ? target : heading.current)?.focus())
  }

  function close() {
    setModal(null)
    setError('')
    restoreFocus(opener.current)
  }

  async function mutate(action, target) {
    if (busy) return
    setBusy(true)
    setNotice('')
    setError('')
    try {
      setNotice(await action())
      if (modal) close()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      if (target) restoreFocus(target)
    }
  }

  function replace(updated) {
    setTasks(items => items.map(item => item._id === updated._id ? updated : item))
  }

  function save(data) {
    const { mode, task } = modal
    mutate(async () => {
      if (mode === 'Delete') {
        await deleteTask(task._id)
        setTasks(items => items.filter(item => item._id !== task._id))
        return 'Task deleted.'
      }
      if (mode === 'Edit') {
        replace(await updateTask(task._id, data))
        return 'Task updated.'
      }
      const created = await createTask(data)
      setTasks(items => [created, ...items])
      if (filter === 'Completed') setFilter('All')
      return 'Task added.'
    })
  }

  const done = tasks.filter(task => task.completed).length
  const counts = { All: tasks.length, Active: tasks.length - done, Completed: done }
  const visible = tasks.filter(task => filter === 'All' || task.completed === (filter === 'Completed'))

  return <main>
    <header>
      <div className="brand"><span aria-hidden="true">✓</span> Focus Board</div>
      <button className="primary" disabled={!loaded || busy} onClick={e => open(e, 'New')}>
        <span aria-hidden="true">＋</span> New task
      </button>
    </header>
    <section aria-labelledby="board">
      <h1 id="board" ref={heading} tabIndex={-1}>My tasks</h1>
      {loaded && <>
        <div className="progress">{done} of {tasks.length} completed
          <progress aria-label="Tasks completed" value={done} max={tasks.length || 1} />
        </div>
        <div className="filters" role="group" aria-label="Filter tasks">
          {Object.entries(counts).map(([name, count]) =>
            <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
              {name} <span>{count}</span>
            </button>)}
        </div>
      </>}
      <div role="status">{loading ? 'Loading tasks…' : notice}</div>
      {!modal && error && <p role="alert">{error}
        {!loaded && <button onClick={load}>Retry</button>}
      </p>}
      {loaded && !visible.length && <div className="empty">
        <h2>{!tasks.length ? 'Your board is clear' : filter === 'Active' ?
          'All caught up' : 'No completed tasks yet'}</h2>
        <p>{!tasks.length ? 'Choose New task to get started.' : 'Choose All to see every task.'}</p>
      </div>}
      <ul>
        {visible.map(task => <li key={task._id}>
          <input type="checkbox" checked={task.completed} disabled={busy}
            aria-label={(task.completed ? 'Reopen ' : 'Complete ') + task.title}
            onChange={e => mutate(async () => {
              replace(await updateTask(task._id, { completed: !task.completed }))
              return task.completed ? 'Task reopened.' : 'Task completed.'
            }, e.currentTarget)} />
          <div className="copy">
            <h2>{task.title}</h2>
            {task.description && <p>{task.description}</p>}
          </div>
          <div className="actions">
            {['Edit', 'Delete'].map(mode => <button key={mode} disabled={busy}
              aria-label={mode + ' ' + task.title} onClick={e => open(e, mode, task)}>{mode}</button>)}
          </div>
        </li>)}
      </ul>
    </section>
    {modal && <TaskDialog {...modal} busy={busy} error={error} close={close} save={save} />}
  </main>
}

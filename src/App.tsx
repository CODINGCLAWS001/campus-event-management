import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import './App.css'

type Category = 'Academic' | 'Technology' | 'Community' | 'Culture' | 'Sports'
type EventStatus = 'published' | 'draft'
type View = 'overview' | 'events' | 'attendees'
type EventFilter = 'all' | 'upcoming' | 'past' | 'drafts'

interface Registration {
  id: string
  name: string
  email: string
  checkedInAt?: string
}

interface CampusEvent {
  id: string
  title: string
  category: Category
  date: string
  time: string
  location: string
  capacity: number
  description: string
  status: EventStatus
  registrations: Registration[]
  accent: string
}

interface EventDraft {
  title: string
  category: Category
  date: string
  time: string
  location: string
  capacity: number
  description: string
  status: EventStatus
}

type IconName = 'grid' | 'calendar' | 'users' | 'search' | 'plus' | 'bell' | 'pin' | 'clock' | 'arrow' | 'edit' | 'trash' | 'close' | 'check' | 'download' | 'spark' | 'ticket'

const STORAGE_KEY = 'campus-event-manager.events.v1'
const CATEGORIES: Category[] = ['Academic', 'Technology', 'Community', 'Culture', 'Sports']
const ACCENTS = ['#8468F5', '#1F9D8B', '#EF8E55', '#4A83DE', '#D45B90']

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const }
  switch (name) {
    case 'grid': return <svg {...common}><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>
    case 'calendar': return <svg {...common}><rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01"/></svg>
    case 'users': return <svg {...common}><path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="7.5" r="3.5"/><path d="M17 11a3.5 3.5 0 0 0 0-7M21 20v-1.5a4 4 0 0 0-3-3.87"/></svg>
    case 'search': return <svg {...common}><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>
    case 'plus': return <svg {...common}><path d="M12 5v14M5 12h14"/></svg>
    case 'bell': return <svg {...common}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>
    case 'pin': return <svg {...common}><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>
    case 'clock': return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>
    case 'arrow': return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6"/></svg>
    case 'edit': return <svg {...common}><path d="M12 20h9"/><path d="m16.5 3.5 4 4L8 20l-5 1 1-5Z"/></svg>
    case 'trash': return <svg {...common}><path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 14h11l1-14M9 7V4h6v3"/></svg>
    case 'close': return <svg {...common}><path d="m6 6 12 12M18 6 6 18"/></svg>
    case 'check': return <svg {...common}><path d="m5 12 4 4L19 6"/></svg>
    case 'download': return <svg {...common}><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg>
    case 'spark': return <svg {...common}><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></svg>
    case 'ticket': return <svg {...common}><path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V6Z"/><path d="M12 7v2m0 3v2m0 3v1"/></svg>
  }
}

function dateAfter(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

function sampleRegistrations(count: number): Registration[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `sample-${index + 1}`,
    name: `Sample Student ${String(index + 1).padStart(2, '0')}`,
    email: `student${String(index + 1).padStart(2, '0')}@example.edu`,
    ...(index < Math.floor(count / 3) ? { checkedInAt: new Date().toISOString() } : {}),
  }))
}

function demoEvents(): CampusEvent[] {
  return [
    { id: 'demo-design', title: 'Designing for everyone', category: 'Technology', date: dateAfter(3), time: '10:30', location: 'Innovation Hub · Room 204', capacity: 80, description: 'A hands-on session on accessible product design, with practical audits and small group exercises.', status: 'published', registrations: sampleRegistrations(24), accent: ACCENTS[0] },
    { id: 'demo-research', title: 'Student research showcase', category: 'Academic', date: dateAfter(6), time: '13:00', location: 'Main Library · Atrium', capacity: 120, description: 'A welcoming afternoon for students to present ongoing research and meet collaborators across departments.', status: 'published', registrations: sampleRegistrations(43), accent: ACCENTS[1] },
    { id: 'demo-community', title: 'Clubs and communities fair', category: 'Community', date: dateAfter(9), time: '11:00', location: 'Central Quad', capacity: 200, description: 'Meet campus clubs, find a volunteer group, and learn how to start a new community.', status: 'published', registrations: sampleRegistrations(76), accent: ACCENTS[2] },
    { id: 'demo-open-mic', title: 'Open mic evening', category: 'Culture', date: dateAfter(14), time: '18:30', location: 'Arts Building · Studio A', capacity: 70, description: 'An informal evening for music, poetry, comedy, and creative work from across campus.', status: 'draft', registrations: sampleRegistrations(8), accent: ACCENTS[3] },
  ]
}

function loadEvents(): CampusEvent[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as CampusEvent[]
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // Fall back to the clearly marked sample events when browser storage is unavailable.
  }
  return demoEvents()
}

function formatDate(date: string, options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }) {
  const parsed = new Date(`${date}T12:00:00`)
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString(undefined, options)
}

function formatTime(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time
  const date = new Date()
  date.setHours(hours, minutes, 0, 0)
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

function isPast(event: CampusEvent) {
  return new Date(`${event.date}T23:59:59`).getTime() < Date.now()
}

function csvCell(value: string) {
  const formulaSafe = /^[=+\-@]/.test(value.trimStart()) ? `'${value}` : value
  return `"${formulaSafe.replaceAll('"', '""')}"`
}

function App() {
  const [events, setEvents] = useState<CampusEvent[]>(loadEvents)
  const [view, setView] = useState<View>('overview')
  const [filter, setFilter] = useState<EventFilter>('all')
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [activeEventId, setActiveEventId] = useState<string | null>(null)
  const [registrationName, setRegistrationName] = useState('')
  const [registrationEmail, setRegistrationEmail] = useState('')
  const [registrationError, setRegistrationError] = useState('')
  const [draft, setDraft] = useState<EventDraft>(() => emptyDraft())
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events))
    } catch {
      // The app remains usable in memory when browser storage is disabled.
    }
  }, [events])

  useEffect(() => {
    function handleSearchShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setView('events')
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleSearchShortcut)
    return () => window.removeEventListener('keydown', handleSearchShortcut)
  }, [])

  const sortedEvents = useMemo(() => [...events].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)), [events])
  const activeEvent = events.find((event) => event.id === activeEventId) ?? null
  const canRegister = activeEvent ? activeEvent.status === 'published' && !isPast(activeEvent) && activeEvent.registrations.length < activeEvent.capacity : false
  const upcomingEvents = sortedEvents.filter((event) => event.status === 'published' && !isPast(event))
  const totalRegistrations = events.reduce((sum, event) => sum + event.registrations.length, 0)
  const totalCheckIns = events.reduce((sum, event) => sum + event.registrations.filter((registration) => registration.checkedInAt).length, 0)
  const totalSeats = upcomingEvents.reduce((sum, event) => sum + Math.max(0, event.capacity - event.registrations.length), 0)

  const filteredEvents = sortedEvents.filter((event) => {
    const text = `${event.title} ${event.category} ${event.location}`.toLowerCase()
    if (query.trim() && !text.includes(query.trim().toLowerCase())) return false
    if (filter === 'upcoming') return event.status === 'published' && !isPast(event)
    if (filter === 'past') return isPast(event)
    if (filter === 'drafts') return event.status === 'draft'
    return true
  })

  function openCreateEvent() {
    setEditingId(null)
    setDraft(emptyDraft())
    setFormOpen(true)
  }

  function openEditEvent(event: CampusEvent) {
    setEditingId(event.id)
    setDraft({ title: event.title, category: event.category, date: event.date, time: event.time, location: event.location, capacity: event.capacity, description: event.description, status: event.status })
    setFormOpen(true)
  }

  function saveEvent(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (!draft.title.trim() || !draft.location.trim()) return
    if (editingId) {
      setEvents((current) => current.map((event) => event.id === editingId ? { ...event, ...draft, title: draft.title.trim(), location: draft.location.trim() } : event))
    } else {
      setEvents((current) => [...current, { ...draft, id: crypto.randomUUID(), title: draft.title.trim(), location: draft.location.trim(), registrations: [], accent: ACCENTS[current.length % ACCENTS.length] }])
    }
    setFormOpen(false)
  }

  function deleteEvent(event: CampusEvent) {
    if (!window.confirm(`Delete “${event.title}” and its local registrations?`)) return
    setEvents((current) => current.filter((item) => item.id !== event.id))
    if (activeEventId === event.id) setActiveEventId(null)
  }

  function openManage(event: CampusEvent) {
    setActiveEventId(event.id)
    setRegistrationName('')
    setRegistrationEmail('')
    setRegistrationError('')
  }

  function addRegistration(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (!activeEvent || !registrationName.trim() || !registrationEmail.trim()) return
    if (!canRegister) {
      setRegistrationError(activeEvent.registrations.length >= activeEvent.capacity ? 'This event is at capacity.' : 'Registration is closed for this event.')
      return
    }
    if (activeEvent.registrations.some((registration) => registration.email.toLowerCase() === registrationEmail.trim().toLowerCase())) {
      setRegistrationError('That email is already registered for this event.')
      return
    }
    setEvents((current) => current.map((event) => event.id === activeEvent.id ? {
      ...event,
      registrations: [...event.registrations, { id: crypto.randomUUID(), name: registrationName.trim(), email: registrationEmail.trim() }],
    } : event))
    setRegistrationName('')
    setRegistrationEmail('')
    setRegistrationError('')
  }

  function toggleCheckIn(eventId: string, registrationId: string) {
    setEvents((current) => current.map((event) => event.id === eventId ? {
      ...event,
      registrations: event.registrations.map((registration) => registration.id === registrationId
        ? { ...registration, checkedInAt: registration.checkedInAt ? undefined : new Date().toISOString() }
        : registration),
    } : event))
  }

  function exportRoster(event: CampusEvent) {
    const rows = [['Name', 'Email', 'Checked in'], ...event.registrations.map((registration) => [registration.name, registration.email, registration.checkedInAt ? 'Yes' : 'No'])]
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
    const file = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(file)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-attendees.csv`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const activeEventTitle = activeEvent?.title ?? ''

  return (
    <div className="app-shell" id="overview">
      <aside className="sidebar">
        <a className="brand" href="#overview" onClick={() => setView('overview')}>
          <span className="brand-mark"><Icon name="calendar" size={21} /></span>
          <span><strong>Campus</strong><small>EVENT MANAGER</small></span>
        </a>
        <div className="workspace-chip"><span className="workspace-avatar">C</span><span><b>Campus workspace</b><small>Organizer view</small></span><span className="workspace-chevron">⌄</span></div>
        <p className="sidebar-label">WORKSPACE</p>
        <nav className="side-nav" aria-label="Main navigation">
          <button className={view === 'overview' ? 'nav-item active' : 'nav-item'} onClick={() => setView('overview')}><Icon name="grid" />Overview</button>
          <button className={view === 'events' ? 'nav-item active' : 'nav-item'} onClick={() => { setView('events'); setFilter('all') }}><Icon name="calendar" />Events<span className="nav-count">{upcomingEvents.length}</span></button>
          <button className={view === 'attendees' ? 'nav-item active' : 'nav-item'} onClick={() => setView('attendees')}><Icon name="users" />Attendees</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><span className="help-icon"><Icon name="spark" /></span><b>Make events happen</b><p>Bring your campus community together, one gathering at a time.</p><button onClick={openCreateEvent}>Plan an event <Icon name="arrow" size={15} /></button></div>
          <div className="profile-row"><div className="profile-avatar">CO</div><span><b>Campus organizer</b><small>Local workspace</small></span><span className="profile-dots">···</span></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="crumbs"><span>Workspace</span><b>/</b><strong>{view === 'overview' ? 'Overview' : view === 'events' ? 'Events' : 'Attendees'}</strong></div>
          <div className="topbar-actions">
            <label className="search-box"><Icon name="search" size={17} /><input ref={searchRef} aria-label="Search events" value={query} onChange={(event) => { setQuery(event.target.value); if (event.target.value.trim()) setView('events') }} placeholder="Search events..." /><kbd>Ctrl K</kbd></label>
            <div className="top-avatar">CO</div>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div><div className="eyebrow"><span className="eyebrow-line" /> CAMPUS LIFE, ORGANIZED</div><h1>{view === 'overview' ? 'Events overview' : view === 'events' ? 'All events' : 'Attendees'}</h1><p>{view === 'overview' ? 'Plan, publish, and keep track of what’s happening on campus.' : view === 'events' ? 'Create events, manage details, and keep your calendar moving.' : 'Review registrations and check-in progress across your events.'}</p></div>
            {view !== 'attendees' && <button className="primary-button" onClick={openCreateEvent}><Icon name="plus" size={17} /> Create event</button>}
          </div>

          <div className="local-notice"><span className="notice-dot" />Demo workspace <span className="notice-separator">·</span> sample records and changes are saved only in this browser</div>

          {view === 'overview' && (
            <>
              <section className="stats-grid" aria-label="Event statistics">
                <StatCard title="Upcoming events" value={String(upcomingEvents.length).padStart(2, '0')} note="Published on your calendar" icon="calendar" tone="lavender" />
                <StatCard title="Registrations" value={totalRegistrations.toLocaleString()} note="Across all event records" icon="ticket" tone="peach" />
                <StatCard title="Checked in" value={totalCheckIns.toLocaleString()} note="Attendance recorded" icon="check" tone="mint" />
                <StatCard title="Seats available" value={totalSeats.toLocaleString()} note="For upcoming events" icon="users" tone="blue" />
              </section>

              <section className="feature-banner">
                <div className="banner-copy"><div className="banner-tag"><Icon name="spark" size={14} /> YOUR NEXT BIG MOMENT</div><h2>{upcomingEvents[0]?.title ?? 'Start with your next event'}</h2><p>{upcomingEvents[0] ? upcomingEvents[0].description : 'Create a gathering and invite your campus community to join in.'}</p><div className="banner-meta">{upcomingEvents[0] && <><span><Icon name="calendar" size={15} />{formatDate(upcomingEvents[0].date)}</span><span><Icon name="clock" size={15} />{formatTime(upcomingEvents[0].time)}</span><span><Icon name="pin" size={15} />{upcomingEvents[0].location}</span></>}</div><button className="banner-button" onClick={() => upcomingEvents[0] ? openManage(upcomingEvents[0]) : openCreateEvent()}>{upcomingEvents[0] ? 'Manage event' : 'Create your first event'}<Icon name="arrow" size={16} /></button></div>
                <div className="banner-art" aria-hidden="true"><div className="art-sun" /><div className="art-circle art-circle-one" /><div className="art-circle art-circle-two" /><div className="art-card"><div className="art-card-line" /><div className="art-card-line short" /><div className="art-card-dots"><i /><i /><i /></div></div><div className="art-calendar"><div className="art-calendar-top"><i /><i /></div><div className="art-calendar-grid">{Array.from({ length: 9 }, (_, index) => <i key={index} />)}</div></div><div className="art-sparkle">✳</div><div className="art-sparkle small">✦</div></div>
              </section>

              <div className="section-heading"><div><h2>Coming up</h2><p>Your next few campus moments</p></div><button className="text-button" onClick={() => setView('events')}>View all events <Icon name="arrow" size={15} /></button></div>
              <EventList events={upcomingEvents.slice(0, 3)} onManage={openManage} onEdit={openEditEvent} onDelete={deleteEvent} />
            </>
          )}

          {view === 'events' && (
            <>
              <div className="filter-bar"><div className="filter-tabs" role="tablist" aria-label="Filter events">{(['all', 'upcoming', 'past', 'drafts'] as EventFilter[]).map((item) => <button key={item} role="tab" aria-selected={filter === item} className={filter === item ? 'filter-tab selected' : 'filter-tab'} onClick={() => setFilter(item)}>{item[0].toUpperCase() + item.slice(1)}{item === 'all' && <span>{events.length}</span>}</button>)}</div><span className="sort-note">Sorted by date <span>↓</span></span></div>
              <EventList events={filteredEvents} onManage={openManage} onEdit={openEditEvent} onDelete={deleteEvent} emptyText={query ? 'No events match that search.' : 'Nothing here yet. Create an event to get started.'} />
            </>
          )}

          {view === 'attendees' && (
            <section className="attendee-panel"><div className="attendee-panel-heading"><div><h2>Registration overview</h2><p>Attendee information is stored locally in this demo.</p></div><span className="table-count">{totalRegistrations} registrations</span></div><div className="attendee-table-wrap"><table className="attendee-table"><thead><tr><th>ATTENDEE</th><th>EVENT</th><th>DATE</th><th>CHECK-IN</th><th /></tr></thead><tbody>{sortedEvents.flatMap((event) => event.registrations.map((registration) => <tr key={`${event.id}-${registration.id}`}><td><div className="attendee-cell"><span className="attendee-initial">{registration.name.slice(0, 1).toUpperCase()}</span><span><b>{registration.name}</b><small>{registration.email}</small></span></div></td><td>{event.title}</td><td>{formatDate(event.date, { month: 'short', day: 'numeric', year: 'numeric' })}</td><td><span className={registration.checkedInAt ? 'check-status done' : 'check-status'}><i />{registration.checkedInAt ? 'Checked in' : 'Not checked in'}</span></td><td><button className="row-action" onClick={() => openManage(event)}>Manage</button></td></tr>))}</tbody></table>{totalRegistrations === 0 && <EmptyState title="No registrations yet" detail="Open an event to add a registration." />}</div></section>
          )}

          <footer className="page-footer"><span>Campus Event Manager</span><span>Local-first demo · Built for campus communities</span></footer>
        </div>
      </main>

      {formOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}><section className="dialog event-dialog" role="dialog" aria-modal="true" aria-labelledby="event-dialog-title"><div className="dialog-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> EVENT DETAILS</div><h2 id="event-dialog-title">{editingId ? 'Edit event' : 'Create an event'}</h2><p>Add the essentials. You can update the event later.</p></div><button className="icon-button dialog-close" aria-label="Close dialog" onClick={() => setFormOpen(false)}><Icon name="close" /></button></div><form className="event-form" onSubmit={saveEvent}><label className="field full-field">Event title<input autoFocus required maxLength={90} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="e.g. Campus innovation night" /></label><div className="field-grid"><label className="field">Category<select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as Category })}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label><label className="field">Event status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as EventStatus })}><option value="published">Published</option><option value="draft">Draft</option></select></label><label className="field">Date<input required type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} /></label><label className="field">Start time<input required type="time" value={draft.time} onChange={(event) => setDraft({ ...draft, time: event.target.value })} /></label><label className="field full-field">Location<input required maxLength={100} value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} placeholder="Building, room, or online link" /></label><label className="field">Capacity<input required type="number" min={1} max={10000} value={draft.capacity} onChange={(event) => setDraft({ ...draft, capacity: Number(event.target.value) })} /></label><label className="field full-field">Description<textarea rows={3} maxLength={500} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="What should attendees know?" /></label></div><div className="dialog-actions"><button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className="primary-button">{editingId ? 'Save changes' : 'Create event'}</button></div></form></section></div>}

      {activeEvent && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveEventId(null) }}><section className="dialog manage-dialog" role="dialog" aria-modal="true" aria-labelledby="manage-dialog-title"><div className="manage-event-head"><div className="manage-event-icon" style={{ background: `${activeEvent.accent}18`, color: activeEvent.accent }}><Icon name="calendar" size={22} /></div><div className="manage-event-copy"><span className="category-label">{activeEvent.category}</span><h2 id="manage-dialog-title">{activeEventTitle}</h2><p><Icon name="calendar" size={14} /> {formatDate(activeEvent.date)} · {formatTime(activeEvent.time)} <span>·</span> <Icon name="pin" size={14} /> {activeEvent.location}</p></div><button className="icon-button dialog-close" aria-label="Close dialog" onClick={() => setActiveEventId(null)}><Icon name="close" /></button></div><div className="manage-stats"><div><span>Registered</span><b>{activeEvent.registrations.length}<small> / {activeEvent.capacity}</small></b></div><div><span>Checked in</span><b>{activeEvent.registrations.filter((registration) => registration.checkedInAt).length}</b></div><div><span>Seats left</span><b>{Math.max(0, activeEvent.capacity - activeEvent.registrations.length)}</b></div></div><form className="registration-form" onSubmit={addRegistration}><div><h3>Add a registration</h3><p>Name and email stay in this browser.</p></div><div className="registration-inputs"><input required aria-label="Attendee name" value={registrationName} onChange={(event) => setRegistrationName(event.target.value)} placeholder="Attendee name" /><input required type="email" aria-label="Attendee email" value={registrationEmail} onChange={(event) => setRegistrationEmail(event.target.value)} placeholder="Attendee email" /><button className="primary-button" type="submit" disabled={!canRegister}><Icon name="plus" size={16} /> Add</button></div>{registrationError && <small className="capacity-note" role="alert">{registrationError}</small>}{!canRegister && !registrationError && <small className="capacity-note">{activeEvent.status === 'draft' ? 'Publish this event to open registration.' : isPast(activeEvent) ? 'This event has ended.' : 'This event is at capacity.'}</small>}</form><div className="roster-heading"><div><h3>Attendee list</h3><p>{activeEvent.registrations.length} registered</p></div><button className="secondary-button export-button" onClick={() => exportRoster(activeEvent)}><Icon name="download" size={15} /> Export CSV</button></div><div className="roster-list">{activeEvent.registrations.length ? activeEvent.registrations.map((registration) => <div className="roster-row" key={registration.id}><div className="attendee-initial">{registration.name.slice(0, 1).toUpperCase()}</div><div className="roster-person"><b>{registration.name}</b><small>{registration.email}</small></div><button className={registration.checkedInAt ? 'check-in-button checked' : 'check-in-button'} onClick={() => toggleCheckIn(activeEvent.id, registration.id)}><Icon name={registration.checkedInAt ? 'check' : 'plus'} size={14} />{registration.checkedInAt ? 'Checked in' : 'Check in'}</button></div>) : <EmptyState title="No registrations yet" detail="Add the first attendee using the form above." />}</div><div className="dialog-footnote">This demo stores attendee details in browser storage only. Don’t use it for sensitive information.</div></section></div>}
    </div>
  )
}

function emptyDraft(): EventDraft {
  return { title: '', category: 'Community', date: dateAfter(7), time: '10:00', location: '', capacity: 100, description: '', status: 'published' }
}

function StatCard({ title, value, note, icon, tone }: { title: string; value: string; note: string; icon: IconName; tone: string }) {
  return <article className="stat-card"><div className="stat-top"><span>{title}</span><span className={`stat-icon ${tone}`}><Icon name={icon} size={17} /></span></div><strong>{value}</strong><small>{note}</small></article>
}

function EventList({ events, onManage, onEdit, onDelete, emptyText = 'No upcoming events yet. Create one to get started.' }: { events: CampusEvent[]; onManage: (event: CampusEvent) => void; onEdit: (event: CampusEvent) => void; onDelete: (event: CampusEvent) => void; emptyText?: string }) {
  if (!events.length) return <EmptyState title="No events found" detail={emptyText} />
  return <div className="event-list">{events.map((event) => {
    const registered = event.registrations.length
    const percent = event.capacity ? Math.min(100, Math.round(registered / event.capacity * 100)) : 0
    const past = isPast(event)
    return <article className="event-row" key={event.id}><div className="date-tile" style={{ '--event-accent': event.accent } as CSSProperties}><b>{formatDate(event.date, { month: 'short' }).toUpperCase()}</b><strong>{new Date(`${event.date}T12:00:00`).getDate()}</strong></div><div className="event-main"><div className="event-title-line"><h3>{event.title}</h3><span className={`status-pill ${past ? 'past' : event.status}`}>{past ? 'Past' : event.status}</span></div><div className="event-subtitle"><span>{event.category}</span><i /> <span><Icon name="clock" size={14} />{formatTime(event.time)}</span><i /> <span><Icon name="pin" size={14} />{event.location}</span></div><div className="capacity-line"><div className="capacity-track"><span style={{ width: `${percent}%`, backgroundColor: event.accent }} /></div><small>{registered} of {event.capacity} registered <b>·</b> {percent}% full</small></div></div><div className="event-actions"><button className="secondary-button manage-button" onClick={() => onManage(event)}>Manage</button><div className="action-menu"><button className="icon-button small-action" aria-label={`Edit ${event.title}`} onClick={() => onEdit(event)}><Icon name="edit" size={16} /></button><button className="icon-button small-action delete-action" aria-label={`Delete ${event.title}`} onClick={() => onDelete(event)}><Icon name="trash" size={16} /></button></div></div></article>
  })}</div>
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-state"><div className="empty-icon"><Icon name="calendar" size={22} /></div><h3>{title}</h3><p>{detail}</p></div>
}

export default App

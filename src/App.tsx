import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Icon } from './Icon'
import { loadEvents, resetEvents, saveEvents } from './storage'
import { EVENT_CATEGORIES, type Attendee, type CampusEvent, type EventDraft, type EventStatus, type Page } from './types'
import './App.css'

const navItems: { id: Page; label: string; icon: 'grid' | 'calendar' | 'users' | 'chart' }[] = [
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'events', label: 'Events', icon: 'calendar' },
  { id: 'attendees', label: 'Attendees', icon: 'users' },
  { id: 'analytics', label: 'Insights', icon: 'chart' },
]

const categoryClass: Record<string, string> = {
  Academic: 'violet',
  'Arts & Culture': 'coral',
  Career: 'blue',
  Community: 'green',
  Sports: 'amber',
}

function dateIn(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function formatDate(value: string, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }): string {
  if (!value) return 'Date to be announced'
  return new Intl.DateTimeFormat(undefined, options).format(new Date(`${value}T12:00:00`))
}

function formatTime(value: string): string {
  if (!value) return 'Time to be announced'
  const [hour, minute] = value.split(':').map(Number)
  const date = new Date()
  date.setHours(hour, minute, 0, 0)
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(date)
}

function eventHasPassed(event: CampusEvent): boolean {
  return new Date(`${event.date}T${event.time || '23:59'}`).getTime() < Date.now()
}

function id(): string {
  return globalThis.crypto?.randomUUID?.() ?? `event-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function csvCell(value: string): string {
  return `"${value.replaceAll('"', '""')}"`
}

function exportAttendees(event: CampusEvent): void {
  const rows = [['Name', 'Email', 'Registered', 'Checked in']]
  for (const attendee of event.registrations) {
    rows.push([
      attendee.name,
      attendee.email,
      formatDate(attendee.registeredAt.slice(0, 10), { year: 'numeric', month: 'short', day: 'numeric' }),
      attendee.checkedInAt ? 'Yes' : 'No',
    ])
  }
  const blob = new Blob([rows.map((row) => row.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-attendees.csv`
  link.click()
  URL.revokeObjectURL(url)
}

function initials(name: string): string {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}

function defaultDraft(): EventDraft {
  return {
    title: '',
    category: 'Community',
    date: dateIn(7),
    time: '17:00',
    location: '',
    description: '',
    capacity: 100,
    status: 'published',
  }
}

export default function App() {
  const [events, setEvents] = useState<CampusEvent[]>(loadEvents)
  const [page, setPage] = useState<Page>('overview')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'published' | 'draft' | 'past'>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<EventDraft>(defaultDraft)
  const [activeEventId, setActiveEventId] = useState<string | null>(null)
  const [attendeeName, setAttendeeName] = useState('')
  const [attendeeEmail, setAttendeeEmail] = useState('')
  const [attendeeError, setAttendeeError] = useState('')
  const [toast, setToast] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)

  useEffect(() => saveEvents(events), [events])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    function handleKeyboard(event: KeyboardEvent): void {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPage('events')
        searchInput.current?.focus()
      }
      if (event.key === 'Escape') {
        setFormOpen(false)
        setActiveEventId(null)
        setMobileNavOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyboard)
    return () => window.removeEventListener('keydown', handleKeyboard)
  }, [])

  const activeEvent = events.find((event) => event.id === activeEventId) ?? null
  const allAttendees = useMemo(() => events.flatMap((event) => event.registrations.map((attendee) => ({ attendee, event }))), [events])
  const totalRegistrations = allAttendees.length
  const checkedInCount = allAttendees.filter(({ attendee }) => attendee.checkedInAt).length
  const publishedEvents = events.filter((event) => event.status === 'published' && !eventHasPassed(event))
  const upcomingEvents = [...publishedEvents].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
  const nextEvent = upcomingEvents[0]
  const filledSeats = events.reduce((sum, event) => sum + event.registrations.length, 0)
  const totalCapacity = events.reduce((sum, event) => sum + event.capacity, 0)
  const occupancy = totalCapacity ? Math.round((filledSeats / totalCapacity) * 100) : 0

  const visibleEvents = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return [...events]
      .filter((event) => {
        const matchesQuery = !normalized || `${event.title} ${event.location} ${event.category}`.toLowerCase().includes(normalized)
        const matchesFilter = filter === 'all'
          || (filter === 'past' ? eventHasPassed(event) : event.status === filter)
        return matchesQuery && matchesFilter
      })
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
  }, [events, filter, query])

  function openCreate(): void {
    setEditingId(null)
    setDraft(defaultDraft())
    setFormOpen(true)
  }

  function openEdit(event: CampusEvent): void {
    setEditingId(event.id)
    setDraft({
      title: event.title,
      category: event.category,
      date: event.date,
      time: event.time,
      location: event.location,
      description: event.description,
      capacity: event.capacity,
      status: event.status,
    })
    setFormOpen(true)
  }

  function saveEvent(formEvent: FormEvent<HTMLFormElement>): void {
    formEvent.preventDefault()
    const cleanDraft = { ...draft, title: draft.title.trim(), location: draft.location.trim(), description: draft.description.trim() }
    if (!cleanDraft.title || !cleanDraft.location || cleanDraft.capacity < 1) return
    if (editingId) {
      setEvents((current) => current.map((event) => event.id === editingId ? { ...event, ...cleanDraft } : event))
      setToast('Your event has been updated.')
    } else {
      setEvents((current) => [{ ...cleanDraft, id: id(), registrations: [] }, ...current])
      setToast('Your new event is ready.')
    }
    setFormOpen(false)
  }

  function deleteEvent(event: CampusEvent): void {
    if (!window.confirm(`Delete “${event.title}” and its attendee list?`)) return
    setEvents((current) => current.filter((item) => item.id !== event.id))
    if (activeEventId === event.id) setActiveEventId(null)
    setToast('Event deleted.')
  }

  function addAttendee(formEvent: FormEvent<HTMLFormElement>): void {
    formEvent.preventDefault()
    if (!activeEvent) return
    if (activeEvent.status !== 'published' || eventHasPassed(activeEvent)) {
      setAttendeeError('Registration is closed for this event.')
      return
    }
    if (activeEvent.registrations.length >= activeEvent.capacity) {
      setAttendeeError('This event has reached its capacity.')
      return
    }
    const email = attendeeEmail.trim().toLowerCase()
    if (activeEvent.registrations.some((person) => person.email.toLowerCase() === email)) {
      setAttendeeError('That email is already registered for this event.')
      return
    }
    const attendee: Attendee = {
      id: id(),
      name: attendeeName.trim(),
      email,
      registeredAt: new Date().toISOString(),
    }
    setEvents((current) => current.map((event) => event.id === activeEvent.id
      ? { ...event, registrations: [...event.registrations, attendee] }
      : event))
    setAttendeeName('')
    setAttendeeEmail('')
    setAttendeeError('')
    setToast('Attendee added to the list.')
  }

  function toggleCheckIn(eventId: string, attendeeId: string): void {
    setEvents((current) => current.map((event) => event.id !== eventId ? event : {
      ...event,
      registrations: event.registrations.map((attendee) => attendee.id !== attendeeId
        ? attendee
        : { ...attendee, checkedInAt: attendee.checkedInAt ? undefined : new Date().toISOString() }),
    }))
  }

  function resetDemo(): void {
    if (!window.confirm('Replace your current events with the sample campus events?')) return
    setEvents(resetEvents())
    setToast('Sample events restored.')
  }

  function navigate(next: Page): void {
    setPage(next)
    setMobileNavOpen(false)
    setQuery('')
  }

  const pageTitle = navItems.find((item) => item.id === page)?.label ?? 'Overview'

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#overview" onClick={(event) => { event.preventDefault(); navigate('overview') }} aria-label="Campus home">
          <span className="brand-mark"><Icon name="sparkle" size={22} /></span>
          <span className="brand-word">campus<span>flow</span></span>
        </a>

        <div className="workspace-switcher">
          <span className="workspace-avatar">N</span>
          <span className="workspace-copy"><b>Northfield University</b><small>Student life office</small></span>
          <Icon name="down" size={15} />
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button key={item.id} type="button" className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => navigate(item.id)}>
              <Icon name={item.icon} size={18} /><span>{item.label}</span>
              {item.id === 'events' && <span className="nav-count">{publishedEvents.length}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-tip">
          <div className="tip-icon"><Icon name="spark" size={17} /></div>
          <b>Good things happen together.</b>
          <p>Make it easy for your campus to find its people.</p>
          <button type="button" onClick={openCreate}>Create an event <Icon name="arrow" size={14} /></button>
        </div>
        <div className="sidebar-profile">
          <div className="profile-avatar">JD</div>
          <span><b>Jordan Davis</b><small>Event coordinator</small></span>
          <button className="quiet-icon" type="button" aria-label="Profile options" onClick={() => setToast('Profile settings are not available in this demo.')}><Icon name="dots" size={19} /></button>
        </div>
      </aside>

      {mobileNavOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu icon-button" type="button" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Icon name="menu" /></button>
            <div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={14} /><b>{pageTitle}</b></div>
          </div>
          <div className="topbar-actions">
            <label className="global-search"><Icon name="search" size={16} /><input ref={searchInput} aria-label="Search events" placeholder="Search events..." value={query} onChange={(event) => { setQuery(event.target.value); if (event.target.value) setPage('events') }} /><kbd>⌘ K</kbd></label>
            <button className="icon-button notification-button" type="button" aria-label="Notifications" onClick={() => setToast('You’re all caught up.') }><Icon name="bell" size={18} /><i /></button>
            <button className="top-avatar" type="button" aria-label="Jordan Davis profile" onClick={() => setToast('Signed in as Jordan Davis (demo).')}>JD</button>
          </div>
        </header>

        <div className="page-wrap">
          {page === 'overview' && <OverviewPage
            upcomingEvents={upcomingEvents}
            nextEvent={nextEvent}
            totalRegistrations={totalRegistrations}
            checkedInCount={checkedInCount}
            occupancy={occupancy}
            onCreate={openCreate}
            onManage={(event) => { setActiveEventId(event.id); setAttendeeError('') }}
            onEdit={openEdit}
            onViewAll={() => navigate('events')}
          />}
          {page === 'events' && <EventsPage events={visibleEvents} query={query} filter={filter} onQuery={setQuery} onFilter={setFilter} onCreate={openCreate} onManage={(event) => { setActiveEventId(event.id); setAttendeeError('') }} onEdit={openEdit} onDelete={deleteEvent} />}
          {page === 'attendees' && <AttendeesPage events={events} attendees={allAttendees} onManage={(event) => { setActiveEventId(event.id); setAttendeeError('') }} onCheckIn={toggleCheckIn} onExport={exportAttendees} />}
          {page === 'analytics' && <AnalyticsPage events={events} totalRegistrations={totalRegistrations} checkedInCount={checkedInCount} occupancy={occupancy} />}
          <footer className="page-footer"><span>© {new Date().getFullYear()} Campus Flow</span><span>Made for the moments between classes <span className="footer-heart">♥</span></span></footer>
        </div>
      </main>

      {formOpen && <EventFormModal draft={draft} editing={Boolean(editingId)} onChange={setDraft} onClose={() => setFormOpen(false)} onSubmit={saveEvent} />}
      {activeEvent && <ManageEventModal event={activeEvent} attendeeName={attendeeName} attendeeEmail={attendeeEmail} error={attendeeError} onName={setAttendeeName} onEmail={setAttendeeEmail} onClose={() => setActiveEventId(null)} onAdd={addAttendee} onCheckIn={toggleCheckIn} onExport={exportAttendees} onEdit={() => openEdit(activeEvent)} />}
      {toast && <div className="toast" role="status"><span className="toast-check"><Icon name="check" size={15} /></span>{toast}</div>}
      <button className="reset-demo" type="button" onClick={resetDemo}>Reset sample data</button>
    </div>
  )
}

function OverviewPage({ upcomingEvents, nextEvent, totalRegistrations, checkedInCount, occupancy, onCreate, onManage, onEdit, onViewAll }: {
  upcomingEvents: CampusEvent[]
  nextEvent?: CampusEvent
  totalRegistrations: number
  checkedInCount: number
  occupancy: number
  onCreate: () => void
  onManage: (event: CampusEvent) => void
  onEdit: (event: CampusEvent) => void
  onViewAll: () => void
}) {
  const greeting = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())
  const recentEvents = upcomingEvents.slice(0, 4)
  const attendeeRate = totalRegistrations ? Math.round((checkedInCount / totalRegistrations) * 100) : 0

  return <>
    <div className="page-heading overview-heading">
      <div><div className="eyebrow">{greeting.toUpperCase()}</div><h1>Make room for <span>what’s next.</span></h1><p>Here’s what’s happening across your campus.</p></div>
      <button className="primary-button" type="button" onClick={onCreate}><Icon name="plus" size={17} /> Create event</button>
    </div>

    <section className="welcome-banner">
      <div className="welcome-copy"><div className="welcome-kicker"><span /> YOUR CAMPUS, IN GOOD COMPANY</div><h2>Every great campus story<br className="desktop-break" /> starts with an invite.</h2><p>Bring students together around the things they love.</p><button type="button" className="banner-button" onClick={onCreate}>Plan something good <Icon name="arrow" size={16} /></button></div>
      <div className="welcome-art" aria-hidden="true"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-sun" /><div className="art-card art-card-one"><span><Icon name="calendar" size={16} /></span><b>See you there!</b><small>Save your spot</small></div><div className="art-card art-card-two"><div className="mini-avatars"><span>AM</span><span>JK</span><span>+24</span></div><b>Good company</b><small>Find your people</small></div><div className="art-star star-one">✳</div><div className="art-star star-two">✦</div></div>
    </section>

    <section className="metric-grid" aria-label="Campus event metrics">
      <MetricCard label="Upcoming events" value={String(upcomingEvents.length).padStart(2, '0')} note="Published & ready" icon="calendar" tone="violet" />
      <MetricCard label="People coming" value={totalRegistrations.toLocaleString()} note="Across all events" icon="users" tone="coral" />
      <MetricCard label="Seat occupancy" value={`${occupancy}%`} note="Of total capacity" icon="chart" tone="green" />
      <MetricCard label="Check-in rate" value={`${attendeeRate}%`} note={`${checkedInCount} checked in so far`} icon="check" tone="blue" />
    </section>

    <section className="content-grid overview-content">
      <div className="panel upcoming-panel">
        <div className="section-heading"><div><div className="eyebrow">ON THE CALENDAR</div><h2>Coming up</h2></div><button type="button" className="text-link" onClick={onViewAll}>All events <Icon name="arrow" size={15} /></button></div>
        {recentEvents.length ? <div className="event-list">
          {recentEvents.map((event) => <EventRow key={event.id} event={event} onManage={onManage} onEdit={onEdit} compact />)}
        </div> : <EmptyState title="Your calendar is waiting" detail="Create your first event and give your campus something to look forward to." action="Create an event" onAction={onCreate} />}
      </div>

      <aside className="right-rail">
        <div className="next-event-card">
          <div className="card-heading"><span className="live-dot" /> NEXT UP <span className="card-heading-line" /></div>
          {nextEvent ? <>
            <div className="next-date">{formatDate(nextEvent.date, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
            <h3>{nextEvent.title}</h3>
            <div className="next-meta"><span><Icon name="clock" size={15} />{formatTime(nextEvent.time)}</span><span><Icon name="pin" size={15} />{nextEvent.location}</span></div>
            <div className="next-progress"><div><span>Going</span><b>{nextEvent.registrations.length} <small>/ {nextEvent.capacity}</small></b></div><div className="progress-track"><i style={{ width: `${Math.min(100, Math.round(nextEvent.registrations.length / nextEvent.capacity * 100))}%` }} /></div><button type="button" className="next-manage" onClick={() => onManage(nextEvent)}>See attendee list <Icon name="arrow" size={14} /></button></div>
          </> : <div className="next-empty"><div className="next-empty-mark"><Icon name="sparkle" size={22} /></div><h3>Nothing on the horizon yet</h3><p>Make the next thing happen.</p><button type="button" className="banner-button" onClick={onCreate}>Create an event <Icon name="arrow" size={15} /></button></div>}
          <div className="card-decoration" aria-hidden="true">✳</div>
        </div>
        <div className="quick-note"><div className="quick-note-icon"><Icon name="spark" size={18} /></div><div><b>A little momentum goes a long way.</b><p>Events with a clear description make it easier for people to say yes.</p></div></div>
      </aside>
    </section>
  </>
}

function MetricCard({ label, value, note, icon, tone }: { label: string; value: string; note: string; icon: 'calendar' | 'users' | 'chart' | 'check'; tone: string }) {
  return <article className="metric-card"><div className={`metric-icon ${tone}`}><Icon name={icon} size={18} /></div><div className="metric-label">{label}</div><div className="metric-value">{value}</div><div className="metric-note">{note}</div></article>
}

function EventsPage({ events, query, filter, onQuery, onFilter, onCreate, onManage, onEdit, onDelete }: {
  events: CampusEvent[]
  query: string
  filter: 'all' | 'published' | 'draft' | 'past'
  onQuery: (value: string) => void
  onFilter: (value: 'all' | 'published' | 'draft' | 'past') => void
  onCreate: () => void
  onManage: (event: CampusEvent) => void
  onEdit: (event: CampusEvent) => void
  onDelete: (event: CampusEvent) => void
}) {
  return <>
    <div className="page-heading"><div><div className="eyebrow">THE CAMPUS CALENDAR</div><h1>Events</h1><p>Plan, publish, and keep track of the moments that bring people together.</p></div><button className="primary-button" type="button" onClick={onCreate}><Icon name="plus" size={17} /> Create event</button></div>
    <section className="panel events-workspace">
      <div className="list-toolbar"><div className="filter-tabs" role="group" aria-label="Filter events">{(['all', 'published', 'draft', 'past'] as const).map((key) => <button key={key} type="button" className={filter === key ? 'selected' : ''} onClick={() => onFilter(key)}>{key === 'all' ? 'All events' : key[0].toUpperCase() + key.slice(1)}</button>)}</div><label className="inline-search"><Icon name="search" size={16} /><input placeholder="Find an event..." value={query} onChange={(event) => onQuery(event.target.value)} aria-label="Find an event" /></label></div>
      {events.length ? <div className="event-list full-event-list">{events.map((event) => <EventRow key={event.id} event={event} onManage={onManage} onEdit={onEdit} onDelete={onDelete} />)}</div> : <EmptyState title="No events found" detail={query ? 'Try a different search or filter.' : 'Create an event and bring your campus together.'} action={query ? undefined : 'Create an event'} onAction={onCreate} />}
      <div className="list-footer"><span>{events.length} {events.length === 1 ? 'event' : 'events'} shown</span><span>Event details save in this browser</span></div>
    </section>
  </>
}

function EventRow({ event, onManage, onEdit, onDelete, compact = false }: { event: CampusEvent; onManage: (event: CampusEvent) => void; onEdit: (event: CampusEvent) => void; onDelete?: (event: CampusEvent) => void; compact?: boolean }) {
  const category = categoryClass[event.category] ?? 'violet'
  const past = eventHasPassed(event)
  const percent = event.capacity ? Math.min(100, Math.round(event.registrations.length / event.capacity * 100)) : 0
  return <article className={`event-row ${compact ? 'event-row-compact' : ''}`}>
    <div className={`date-tile ${category}`}><b>{formatDate(event.date, { month: 'short' }).toUpperCase()}</b><strong>{new Date(`${event.date}T12:00:00`).getDate()}</strong></div>
    <div className="event-row-main"><div className="event-title-line"><h3>{event.title}</h3><span className={`status-pill ${past ? 'past' : event.status}`}>{past ? 'Past' : event.status}</span></div><div className="event-detail-line"><span className={`category-text ${category}`}>{event.category}</span><i /> <span><Icon name="clock" size={14} />{formatTime(event.time)}</span><i /> <span><Icon name="pin" size={14} />{event.location}</span></div><div className="event-capacity"><div className="capacity-track"><span className={category} style={{ width: `${percent}%` }} /></div><small>{event.registrations.length} of {event.capacity} registered</small></div></div>
    <div className="event-row-actions"><button className="secondary-button manage-button" type="button" onClick={() => onManage(event)}>Manage</button><button className="icon-button row-action" type="button" aria-label={`Edit ${event.title}`} onClick={() => onEdit(event)}><Icon name="edit" size={16} /></button>{onDelete && <button className="icon-button row-action delete-action" type="button" aria-label={`Delete ${event.title}`} onClick={() => onDelete(event)}><Icon name="trash" size={16} /></button>}</div>
  </article>
}

function AttendeesPage({ events, attendees, onManage, onCheckIn, onExport }: { events: CampusEvent[]; attendees: { attendee: Attendee; event: CampusEvent }[]; onManage: (event: CampusEvent) => void; onCheckIn: (eventId: string, attendeeId: string) => void; onExport: (event: CampusEvent) => void }) {
  const [search, setSearch] = useState('')
  const [selectedEvent, setSelectedEvent] = useState('all')
  const [checkedFilter, setCheckedFilter] = useState<'all' | 'checked' | 'waiting'>('all')
  const filtered = attendees.filter(({ attendee, event }) => {
    const text = `${attendee.name} ${attendee.email} ${event.title}`.toLowerCase()
    const matches = !search.trim() || text.includes(search.trim().toLowerCase())
    return matches && (selectedEvent === 'all' || event.id === selectedEvent)
      && (checkedFilter === 'all' || (checkedFilter === 'checked' ? Boolean(attendee.checkedInAt) : !attendee.checkedInAt))
  })
  const checkedCount = attendees.filter(({ attendee }) => attendee.checkedInAt).length
  return <>
    <div className="page-heading"><div><div className="eyebrow">YOUR PEOPLE</div><h1>Attendees</h1><p>See who’s coming and keep check-in moving on the day.</p></div><div className="heading-stat"><span className="heading-stat-icon"><Icon name="users" size={17} /></span><b>{attendees.length}</b><span>total registrations</span></div></div>
    <section className="attendee-stats"><div><span>Registered</span><b>{attendees.length}</b></div><div><span>Checked in</span><b>{checkedCount}</b></div><div><span>Waiting to arrive</span><b>{attendees.length - checkedCount}</b></div><div><span>Events with guests</span><b>{events.filter((event) => event.registrations.length > 0).length}</b></div></section>
    <section className="panel attendee-panel">
      <div className="list-toolbar attendee-toolbar"><div className="filter-tabs" role="group" aria-label="Filter attendees">{(['all', 'checked', 'waiting'] as const).map((key) => <button key={key} type="button" className={checkedFilter === key ? 'selected' : ''} onClick={() => setCheckedFilter(key)}>{key === 'all' ? 'Everyone' : key === 'checked' ? 'Checked in' : 'Not checked in'}</button>)}</div><div className="attendee-tools"><label className="select-wrap"><Icon name="filter" size={15} /><select aria-label="Filter by event" value={selectedEvent} onChange={(event) => setSelectedEvent(event.target.value)}><option value="all">Every event</option>{events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select><Icon name="down" size={14} /></label><label className="inline-search"><Icon name="search" size={16} /><input placeholder="Search people..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search attendees" /></label></div></div>
      <div className="table-scroll"><table className="attendee-table"><thead><tr><th>PERSON</th><th>EVENT</th><th>REGISTERED</th><th>CHECK-IN</th><th /></tr></thead><tbody>{filtered.map(({ attendee, event }) => <tr key={`${event.id}-${attendee.id}`}><td><div className="person-cell"><span className={`person-avatar ${categoryClass[event.category]}`}>{initials(attendee.name)}</span><span><b>{attendee.name}</b><small>{attendee.email}</small></span></div></td><td><button className="event-name-link" type="button" onClick={() => onManage(event)}>{event.title}</button></td><td>{formatDate(attendee.registeredAt.slice(0, 10), { month: 'short', day: 'numeric', year: 'numeric' })}</td><td><button type="button" className={`checkin-pill ${attendee.checkedInAt ? 'done' : ''}`} onClick={() => onCheckIn(event.id, attendee.id)}><span />{attendee.checkedInAt ? 'Checked in' : 'Mark arrived'}</button></td><td><button type="button" className="icon-button row-action" aria-label={`Export attendees for ${event.title}`} onClick={() => onExport(event)}><Icon name="download" size={15} /></button></td></tr>)}</tbody></table></div>
      {!filtered.length && <EmptyState title={attendees.length ? 'No matches found' : 'Your attendee list is empty'} detail={attendees.length ? 'Try another search or filter.' : 'When people register for your events, they’ll show up here.'} />}
      <div className="list-footer"><span>Showing {filtered.length} of {attendees.length} registrations</span><span>Check-in changes save automatically</span></div>
    </section>
  </>
}

function AnalyticsPage({ events, totalRegistrations, checkedInCount, occupancy }: { events: CampusEvent[]; totalRegistrations: number; checkedInCount: number; occupancy: number }) {
  const categoryRows = EVENT_CATEGORIES.map((category) => {
    const matching = events.filter((event) => event.category === category)
    return { category, count: matching.length, registrations: matching.reduce((sum, event) => sum + event.registrations.length, 0) }
  }).filter((row) => row.count)
  const maxRegistrations = Math.max(1, ...events.map((event) => event.registrations.length))
  const attendanceRate = totalRegistrations ? Math.round((checkedInCount / totalRegistrations) * 100) : 0
  return <>
    <div className="page-heading"><div><div className="eyebrow">THE BIG PICTURE</div><h1>Insights</h1><p>A simple read on what’s drawing people in.</p></div></div>
    <section className="analytics-kpis"><MetricCard label="Events created" value={String(events.length)} note="Including drafts" icon="calendar" tone="violet" /><MetricCard label="Registrations" value={String(totalRegistrations)} note="Across your events" icon="users" tone="coral" /><MetricCard label="Attendance rate" value={`${attendanceRate}%`} note={`${checkedInCount} check-ins recorded`} icon="check" tone="green" /><MetricCard label="Seat occupancy" value={`${occupancy}%`} note="Of total capacity" icon="chart" tone="blue" /></section>
    <section className="analytics-grid"><div className="panel chart-panel"><div className="section-heading"><div><div className="eyebrow">ATTENDEE INTEREST</div><h2>Registrations by event</h2></div><span className="chart-legend"><i /> Registrations</span></div>{events.length ? <div className="bar-chart">{[...events].sort((a, b) => b.registrations.length - a.registrations.length).slice(0, 7).map((event) => <div className="bar-row" key={event.id}><div className="bar-label" title={event.title}>{event.title}</div><div className="bar-track"><span className={categoryClass[event.category]} style={{ width: `${Math.max(4, event.registrations.length / maxRegistrations * 100)}%` }} /></div><b>{event.registrations.length}</b></div>)}</div> : <EmptyState title="Nothing to chart yet" detail="Create an event to start seeing interest." />}</div>
      <div className="panel category-panel"><div className="section-heading"><div><div className="eyebrow">WHAT BRINGS PEOPLE TOGETHER</div><h2>By category</h2></div></div>{categoryRows.length ? <div className="category-breakdown">{categoryRows.map((row) => <div className="category-breakdown-row" key={row.category}><span className={`category-dot ${categoryClass[row.category]}`} /><div><b>{row.category}</b><small>{row.count} {row.count === 1 ? 'event' : 'events'}</small></div><strong>{row.registrations}</strong><small>going</small></div>)}</div> : <EmptyState title="No categories yet" detail="Your event mix will appear here." />}</div></section>
    <div className="insight-note"><span><Icon name="spark" size={18} /></span><div><b>Small observation</b><p>{events.length ? `Your events are ${occupancy}% full on average. Keep sharing clear details and a personal invite so people know why they should come.` : 'Create your first event and start learning what your campus enjoys.'}</p></div></div>
  </>
}

function EventFormModal({ draft, editing, onChange, onClose, onSubmit }: { draft: EventDraft; editing: boolean; onChange: (draft: EventDraft) => void; onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="dialog event-dialog" role="dialog" aria-modal="true" aria-labelledby="event-dialog-title"><div className="dialog-heading"><div><div className="eyebrow">MAKE A PLAN</div><h2 id="event-dialog-title">{editing ? 'Edit your event' : 'Create an event'}</h2><p>Give people the details they need to show up.</p></div><button className="icon-button dialog-close" type="button" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button></div><form className="event-form" onSubmit={onSubmit}><label className="field full-field">Event name<input autoFocus required maxLength={90} value={draft.title} onChange={(event) => onChange({ ...draft, title: event.target.value })} placeholder="e.g. Ideas over coffee" /></label><div className="field-grid"><label className="field">Category<select value={draft.category} onChange={(event) => onChange({ ...draft, category: event.target.value as EventDraft['category'] })}>{EVENT_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label><label className="field">Visibility<select value={draft.status} onChange={(event) => onChange({ ...draft, status: event.target.value as EventStatus })}><option value="published">Published</option><option value="draft">Draft</option></select></label><label className="field">Date<input required min={dateIn(0)} type="date" value={draft.date} onChange={(event) => onChange({ ...draft, date: event.target.value })} /></label><label className="field">Start time<input required type="time" value={draft.time} onChange={(event) => onChange({ ...draft, time: event.target.value })} /></label><label className="field full-field">Where is it?<input required maxLength={100} value={draft.location} onChange={(event) => onChange({ ...draft, location: event.target.value })} placeholder="Building, room, or online" /></label><label className="field">Guest capacity<input required type="number" min={1} max={10000} value={draft.capacity} onChange={(event) => onChange({ ...draft, capacity: Number(event.target.value) })} /></label><label className="field full-field">A little more about it<textarea rows={4} maxLength={500} value={draft.description} onChange={(event) => onChange({ ...draft, description: event.target.value })} placeholder="What should people expect? What should they bring?" /><small>{draft.description.length}/500</small></label></div><div className="form-note"><Icon name="sparkle" size={16} /><span>Clear, welcoming details help more people feel invited.</span></div><div className="dialog-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button">{editing ? 'Save changes' : 'Create event'} <Icon name="arrow" size={15} /></button></div></form></section></div>
}

function ManageEventModal({ event, attendeeName, attendeeEmail, error, onName, onEmail, onClose, onAdd, onCheckIn, onExport, onEdit }: { event: CampusEvent; attendeeName: string; attendeeEmail: string; error: string; onName: (value: string) => void; onEmail: (value: string) => void; onClose: () => void; onAdd: (event: FormEvent<HTMLFormElement>) => void; onCheckIn: (eventId: string, attendeeId: string) => void; onExport: (event: CampusEvent) => void; onEdit: () => void }) {
  const registered = event.registrations.length
  const checked = event.registrations.filter((attendee) => attendee.checkedInAt).length
  const canRegister = event.status === 'published' && !eventHasPassed(event) && registered < event.capacity
  return <div className="modal-backdrop" onMouseDown={(mouseEvent) => { if (mouseEvent.target === mouseEvent.currentTarget) onClose() }}><section className="dialog manage-dialog" role="dialog" aria-modal="true" aria-labelledby="manage-dialog-title"><div className="manage-event-head"><div className={`manage-event-icon ${categoryClass[event.category]}`}><Icon name="calendar" size={21} /></div><div className="manage-event-copy"><span className={`category-text ${categoryClass[event.category]}`}>{event.category}</span><h2 id="manage-dialog-title">{event.title}</h2><p><Icon name="calendar" size={14} /> {formatDate(event.date, { weekday: 'short', month: 'short', day: 'numeric' })}<span>·</span><Icon name="clock" size={14} /> {formatTime(event.time)}<span>·</span><Icon name="pin" size={14} /> {event.location}</p></div><button className="icon-button dialog-close" type="button" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button></div><p className="manage-description">{event.description || 'No event description has been added yet.'}</p><div className="manage-stats"><div><span>Registered</span><b>{registered}<small> / {event.capacity}</small></b></div><div><span>Checked in</span><b>{checked}</b></div><div><span>Seats left</span><b>{Math.max(0, event.capacity - registered)}</b></div></div><form className="registration-form" onSubmit={onAdd}><div><h3>Add someone</h3><p>Registration details stay in this browser.</p></div><div className="registration-inputs"><input required aria-label="Attendee name" value={attendeeName} onChange={(inputEvent) => onName(inputEvent.target.value)} placeholder="Full name" /><input required type="email" aria-label="Attendee email" value={attendeeEmail} onChange={(inputEvent) => onEmail(inputEvent.target.value)} placeholder="Email address" /><button className="primary-button" type="submit" disabled={!canRegister}><Icon name="plus" size={16} /> Add</button></div>{error && <small className="form-error" role="alert">{error}</small>}{!canRegister && !error && <small className="form-error">{event.status === 'draft' ? 'Publish the event to open registration.' : eventHasPassed(event) ? 'This event has ended.' : 'This event is at capacity.'}</small>}</form><div className="roster-heading"><div><h3>Attendee list</h3><p>{registered} {registered === 1 ? 'person' : 'people'} registered</p></div><div className="roster-actions"><button className="secondary-button" type="button" onClick={onEdit}><Icon name="edit" size={14} /> Edit event</button><button className="secondary-button export-button" type="button" onClick={() => onExport(event)}><Icon name="download" size={14} /> CSV</button></div></div><div className="roster-list">{event.registrations.length ? event.registrations.map((attendee) => <div className="roster-row" key={attendee.id}><span className={`person-avatar ${categoryClass[event.category]}`}>{initials(attendee.name)}</span><span className="roster-person"><b>{attendee.name}</b><small>{attendee.email}</small></span><button type="button" className={`checkin-pill ${attendee.checkedInAt ? 'done' : ''}`} onClick={() => onCheckIn(event.id, attendee.id)}><span />{attendee.checkedInAt ? 'Checked in' : 'Check in'}</button></div>) : <EmptyState title="No one on the list yet" detail="Add the first attendee using the form above." />}</div><div className="modal-footnote"><Icon name="sparkle" size={14} /> This demo stores event and attendee details in your browser only.</div></section></div>
}

function EmptyState({ title, detail, action, onAction }: { title: string; detail: string; action?: string; onAction?: () => void }) {
  return <div className="empty-state"><span className="empty-mark"><Icon name="sparkle" size={21} /></span><h3>{title}</h3><p>{detail}</p>{action && onAction && <button type="button" className="text-link" onClick={onAction}>{action} <Icon name="arrow" size={15} /></button>}</div>
}

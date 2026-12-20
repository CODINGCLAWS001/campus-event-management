import type { Attendee, CampusEvent } from './types'

const STORAGE_KEY = 'campus-event-manager.events.v2'

function dateIn(daysFromToday: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysFromToday)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function sampleAttendees(names: string[], offset: number): Attendee[] {
  return names.map((name, index) => {
    const [first, ...rest] = name.toLowerCase().split(' ')
    return {
      id: `sample-${offset}-${index + 1}`,
      name,
      email: `${first}.${rest.join('.') || 'student'}@example.edu`,
      registeredAt: new Date(Date.now() - (index + 2) * 86_400_000).toISOString(),
      ...(index === 0 ? { checkedInAt: new Date().toISOString() } : {}),
    }
  })
}

export function createSampleEvents(): CampusEvent[] {
  return [
    {
      id: 'sample-design-showcase',
      title: 'The Future, Made Here',
      category: 'Arts & Culture',
      date: dateIn(2),
      time: '17:30',
      location: 'Design Hall · Gallery 2',
      description: 'An evening of student work, good conversations, and ideas worth sharing. Meet the makers behind this year’s graduating projects.',
      capacity: 120,
      status: 'published',
      registrations: sampleAttendees(['Amina Yusuf', 'Ethan Cole', 'Maya Okafor', 'Daniel Kim', 'Zara Bello'], 1),
    },
    {
      id: 'sample-founders-hour',
      title: 'Founders’ Hour: From Idea to First Customer',
      category: 'Career',
      date: dateIn(4),
      time: '16:00',
      location: 'Innovation Hub',
      description: 'A relaxed panel with three recent alumni building products from campus. Bring your questions and meet other curious founders.',
      capacity: 80,
      status: 'published',
      registrations: sampleAttendees(['Noah James', 'Ada Nwosu', 'Chloe Evans'], 2),
    },
    {
      id: 'sample-open-courtyard',
      title: 'Open Courtyard Sessions',
      category: 'Community',
      date: dateIn(6),
      time: '13:00',
      location: 'North Courtyard',
      description: 'Music, student-run pop-ups, and a little room to slow down between classes. Everyone is welcome.',
      capacity: 200,
      status: 'published',
      registrations: sampleAttendees(['Tomi Adeyemi', 'Olivia Grant', 'Leo Chen', 'Imani Reed'], 3),
    },
    {
      id: 'sample-research-night',
      title: 'Research After Hours',
      category: 'Academic',
      date: dateIn(9),
      time: '18:00',
      location: 'Main Library · Level 1',
      description: 'Short, friendly talks from student researchers across campus. Discover a topic you did not know you cared about.',
      capacity: 100,
      status: 'published',
      registrations: sampleAttendees(['Grace Mensah', 'Mateo Flores'], 4),
    },
    {
      id: 'sample-sunday-run',
      title: 'Sunday Run Club',
      category: 'Sports',
      date: dateIn(12),
      time: '08:00',
      location: 'Meet at the East Gate',
      description: 'An easy, all-levels loop around campus. Come for the movement, stay for the coffee stop afterwards.',
      capacity: 60,
      status: 'published',
      registrations: sampleAttendees(['Ben Carter', 'Sade Afolabi', 'Mina Park'], 5),
    },
  ]
}

export function loadEvents(): CampusEvent[] {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (!saved) return createSampleEvents()
    const parsed: unknown = JSON.parse(saved)
    if (!Array.isArray(parsed)) return createSampleEvents()
    return parsed as CampusEvent[]
  } catch {
    return createSampleEvents()
  }
}

export function saveEvents(events: CampusEvent[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(events))
  } catch {
    // The dashboard remains usable when browser storage is blocked or full.
  }
}

export function resetEvents(): CampusEvent[] {
  const samples = createSampleEvents()
  saveEvents(samples)
  return samples
}

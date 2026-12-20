export const EVENT_CATEGORIES = [
  'Academic',
  'Arts & Culture',
  'Career',
  'Community',
  'Sports',
] as const

export type EventCategory = (typeof EVENT_CATEGORIES)[number]
export type EventStatus = 'published' | 'draft'
export type Page = 'overview' | 'events' | 'attendees' | 'analytics'

export interface Attendee {
  id: string
  name: string
  email: string
  registeredAt: string
  checkedInAt?: string
}

export interface CampusEvent {
  id: string
  title: string
  category: EventCategory
  date: string
  time: string
  location: string
  description: string
  capacity: number
  status: EventStatus
  registrations: Attendee[]
}

export type EventDraft = Omit<CampusEvent, 'id' | 'registrations'>

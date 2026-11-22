import { createEmptyCard, fsrs, type Card } from 'ts-fsrs'

export type Rating = 1 | 2 | 3 | 4

type EventData =
  | { type: 'lesson-completed'; payload: { lessonId: string } }
  | { type: 'card-reviewed'; payload: { cardId: string; rating: Rating } }

export type Event = EventData & {
  id: string
  deviceId: string
  occurredAt: string
}

export interface ProgressOptions {
  now?: Date
  /** FSRS stability (days) from which a word counts as mastered and its reading aid hides. */
  masteryStabilityDays?: number
}

const databaseName = 'yaldalang-progress'
const scheduler = fsrs({ enable_fuzz: false })
export const defaultMasteryStabilityDays = 7

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function openDatabase(): Promise<IDBDatabase> {
  const request = indexedDB.open(databaseName, 1)
  request.onupgradeneeded = () => {
    request.result.createObjectStore('events', { keyPath: 'id' })
    request.result.createObjectStore('metadata')
  }
  return requestResult(request)
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error ?? new Error('Progress transaction aborted'))
  })
}

function compareEvents(first: Event, second: Event): number {
  return Date.parse(first.occurredAt) - Date.parse(second.occurredAt) ||
    first.id.localeCompare(second.id)
}

export async function loadEvents(): Promise<Event[]> {
  const database = await openDatabase()
  try {
    const store = database.transaction('events').objectStore('events')
    const events: Event[] = await requestResult(store.getAll())
    return events.sort(compareEvents)
  } finally {
    database.close()
  }
}

async function appendEvent(data: EventData): Promise<Event[]> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(['events', 'metadata'], 'readwrite')
    const completed = transactionComplete(transaction)
    const write = async () => {
      const metadata = transaction.objectStore('metadata')
      let deviceId: string | undefined = await requestResult(metadata.get('deviceId'))
      if (!deviceId) {
        deviceId = crypto.randomUUID()
        await requestResult(metadata.add(deviceId, 'deviceId'))
      }

      const events = transaction.objectStore('events')
      const event: Event = {
        ...data,
        id: crypto.randomUUID(),
        deviceId,
        occurredAt: new Date().toISOString(),
      }
      await requestResult(events.add(event))
      const history: Event[] = await requestResult(events.getAll())
      return history.sort(compareEvents)
    }
    const [history] = await Promise.all([write(), completed])
    return history
  } finally {
    database.close()
  }
}

export function completeLesson(lessonId: string): Promise<Event[]> {
  return appendEvent({ type: 'lesson-completed', payload: { lessonId } })
}

export function reviewCard(cardId: string, rating: Rating): Promise<Event[]> {
  return appendEvent({ type: 'card-reviewed', payload: { cardId, rating } })
}

function deriveStreak(activeDays: Set<string>, now: Date): number {
  const day = new Date(now)
  if (!activeDays.has(day.toDateString())) {
    day.setDate(day.getDate() - 1)
  }

  let streak = 0
  while (activeDays.has(day.toDateString())) {
    streak += 1
    day.setDate(day.getDate() - 1)
  }
  return streak
}

export interface CourseLesson {
  id: string
  /** Word ids that become flashcards once the lesson is completed. */
  cards: readonly string[]
}

export function deriveProgress(
  events: readonly Event[],
  lessons: readonly CourseLesson[],
  { now = new Date(), masteryStabilityDays = defaultMasteryStabilityDays }: ProgressOptions = {},
): { completed: string[]; due: string[]; mastered: string[]; streak: number } {
  const completedLessons = new Set<string>()
  const cards = new Map<string, Card>()
  const activeDays = new Set<string>()
  const courseWords = new Set(lessons.flatMap((lesson) => lesson.cards))

  for (const event of [...events].sort(compareEvents)) {
    const occurredAt = new Date(event.occurredAt)
    activeDays.add(occurredAt.toDateString())

    if (event.type === 'lesson-completed') {
      completedLessons.add(event.payload.lessonId)
      continue
    }

    const { cardId, rating } = event.payload
    if (courseWords.has(cardId)) {
      const card = cards.get(cardId) ?? createEmptyCard<Card>(occurredAt)
      cards.set(cardId, scheduler.next(card, occurredAt, rating).card)
    }
  }

  const completed = lessons.filter((lesson) => completedLessons.has(lesson.id)).map((lesson) => lesson.id)
  const due: string[] = []
  const mastered: string[] = []
  for (const lesson of lessons) {
    for (const wordId of lesson.cards) {
      const card = cards.get(wordId)
      if (completedLessons.has(lesson.id) && (!card || card.due <= now)) {
        due.push(wordId)
      }
      if (card && card.stability >= masteryStabilityDays) {
        mastered.push(wordId)
      }
    }
  }

  return { completed, due, mastered, streak: deriveStreak(activeDays, now) }
}

export * from './readingAid'

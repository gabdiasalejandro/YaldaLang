import { createEmptyCard, fsrs, type Card } from 'ts-fsrs'

export type Rating = 1 | 2 | 3 | 4

type EventData =
  | { type: 'lesson-completed'; payload: { lessonId: string; cards?: readonly string[] } }
  | { type: 'card-reviewed'; payload: { cardId: string; rating: Rating } }

export type Event = EventData & {
  id: string
  deviceId: string
  occurredAt: string
}

export interface ProgressOptions {
  now?: Date
  legacyCards?: ReadonlyMap<string, readonly string[]>
  deferredCards?: ReadonlyMap<string, readonly string[]>
  /** FSRS stability (days) at which a card earns all of its mastery points. */
  masteryStabilityDays?: number
}

const databaseName = 'yaldalang-progress'
const scheduler = fsrs({ enable_fuzz: false })
export const defaultMasteryStabilityDays = 7
/** Score (0-100) from which a word counts as mastered and its reading aid hides. */
export const masteryThreshold = 60
/** Points a card earns once its FSRS stability reaches `masteryStabilityDays`. */
const cardPoints = 60
/** Points earned from story appearances in completed sessions, reached at `storyExposures`. */
const storyPoints = 40
const storyExposures = 8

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

export function completeLesson(lessonId: string, cards?: readonly string[]): Promise<Event[]> {
  return appendEvent({
    type: 'lesson-completed',
    payload: cards === undefined ? { lessonId } : { lessonId, cards },
  })
}

export interface ReadingBookmark {
  step: number
  panel?: string
}

export async function loadBookmark(lessonId: string): Promise<ReadingBookmark | undefined> {
  const database = await openDatabase()
  try {
    const metadata = database.transaction('metadata').objectStore('metadata')
    return await requestResult(metadata.get(`reading:${lessonId}`))
  } finally {
    database.close()
  }
}

export async function saveBookmark(lessonId: string, bookmark: ReadingBookmark): Promise<void> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction('metadata', 'readwrite')
    const completed = transactionComplete(transaction)
    const write = transaction.objectStore('metadata').put(bookmark, `reading:${lessonId}`)
    await Promise.all([requestResult(write), completed])
  } finally {
    database.close()
  }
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
  /** Times each word id appears in the lesson's story; counted once the lesson is completed. */
  exposures?: Readonly<Record<string, number>>
}

export function deriveProgress(
  events: readonly Event[],
  lessons: readonly CourseLesson[],
  { now = new Date(), masteryStabilityDays = defaultMasteryStabilityDays, legacyCards, deferredCards }: ProgressOptions = {},
): {
  completed: string[]
  unlocked: string[]
  due: string[]
  /**
   * Every unlocked card for practice beyond the due ones: weakest first, and cards
   * reviewed today last so successive rounds rotate through the deck.
   */
  practice: string[]
  /** Mastery score (0-100) of each card word: recall strength plus story appearances. */
  mastery: Record<string, number>
  /** Card words whose score reached `masteryThreshold`. */
  mastered: string[]
  streak: number
} {
  const completedLessons = new Set<string>()
  const cards = new Map<string, Card>()
  const activeDays = new Set<string>()
  const currentCards = new Map(lessons.map(lesson => [lesson.id, lesson.cards]))
  const courseWords = new Set([...currentCards.values(), ...(legacyCards?.values() ?? [])].flat())
  const unlockedCards = new Set<string>()
  const lastReviewed = new Map<string, Date>()

  for (const event of [...events].sort(compareEvents)) {
    const occurredAt = new Date(event.occurredAt)
    activeDays.add(occurredAt.toDateString())

    if (event.type === 'lesson-completed') {
      const { lessonId, cards: snapshot } = event.payload
      completedLessons.add(lessonId)
      const earned = snapshot === undefined
        ? legacyCards?.get(lessonId) ?? currentCards.get(lessonId) ?? []
        : snapshot.length === 0 ? deferredCards?.get(lessonId) ?? snapshot : snapshot
      for (const id of earned) {
        if (courseWords.has(id)) unlockedCards.add(id)
      }
      continue
    }

    const { cardId, rating } = event.payload
    if (courseWords.has(cardId)) {
      const card = cards.get(cardId) ?? createEmptyCard<Card>(occurredAt)
      cards.set(cardId, scheduler.next(card, occurredAt, rating).card)
      lastReviewed.set(cardId, occurredAt)
    }
  }

  const completed = lessons.filter((lesson) => completedLessons.has(lesson.id)).map((lesson) => lesson.id)
  const unlocked = [...courseWords].filter(id => unlockedCards.has(id))
  const due = unlocked.filter(id => !cards.has(id) || cards.get(id)!.due <= now)
  const exposures = new Map<string, number>()
  for (const lesson of lessons) {
    if (!completedLessons.has(lesson.id)) continue
    for (const [id, count] of Object.entries(lesson.exposures ?? {})) {
      exposures.set(id, (exposures.get(id) ?? 0) + count)
    }
  }
  const mastery: Record<string, number> = {}
  for (const id of unlocked) {
    const stability = cards.get(id)?.stability ?? 0
    mastery[id] = Math.round(
      Math.min(stability / masteryStabilityDays, 1) * cardPoints +
      Math.min((exposures.get(id) ?? 0) / storyExposures, 1) * storyPoints)
  }
  const today = now.toDateString()
  const seenToday = (id: string) => lastReviewed.get(id)?.toDateString() === today
  const practice = [...unlocked].sort((first, second) =>
    Number(seenToday(first)) - Number(seenToday(second)) ||
    mastery[first]! - mastery[second]! ||
    (lastReviewed.get(first)?.getTime() ?? 0) - (lastReviewed.get(second)?.getTime() ?? 0))
  const mastered = unlocked.filter(id => mastery[id]! >= masteryThreshold)
  return { completed, unlocked, due, practice, mastery, mastered, streak: deriveStreak(activeDays, now) }
}

export * from './readingAid'

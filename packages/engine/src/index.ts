import { createEmptyCard, fsrs, type Card } from 'ts-fsrs'
import { isFormsCard } from './forms'
import { isGrammarCard } from './grammar'

export type Rating = 1 | 2 | 3 | 4

type EventData =
  | { type: 'lesson-completed'; payload: { lessonId: string; cards?: readonly string[] } }
  | { type: 'card-reviewed'; payload: { cardId: string; rating: Rating } }
  /** One answer of a chapter's closing evaluation (§5.4). */
  | { type: 'evaluation-answered'; payload: { chapterId: string; grammarIds: readonly string[]; correct: boolean } }
  /** Grammar card ids the diagnostic found known (§5.5). */
  | { type: 'diagnostic-completed'; payload: { language: string; knownGrammar: readonly string[] } }

export type Event = EventData & {
  id: string
  deviceId: string
  occurredAt: string
}

/**
 * Cards earned by archived content (docs/arquitectura-remake.md §5.3), keyed by lesson id.
 * The content build compiles it from `content/languages/ja/legacy/`.
 */
export interface LegacyInventory {
  /** The first pilot sessions (v1 `lessons/`), resolved before `chapters`. */
  pilotLessons: Readonly<Record<string, readonly string[]>>
  /** Archived chapters 1–18, in their old course order. */
  chapters: Readonly<Record<string, readonly string[]>>
  /** Cards of revised pilot sessions that were completed with an empty snapshot. */
  deferred: Readonly<Record<string, readonly string[]>>
  /** Story appearances of each card in an archived chapter session; they count towards mastery. */
  exposures?: Readonly<Record<string, Readonly<Record<string, number>>>>
}

export interface ProgressOptions {
  now?: Date
  legacy?: LegacyInventory
  /** Further card ids the deck accepts besides inventory and lesson cards (e.g. grammar cards). */
  knownCards?: Iterable<string>
  /** FSRS stability (days) at which a card earns all of its mastery points. */
  masteryStabilityDays?: number
}

/**
 * v1 events stored bare word ids, and v1 only taught Japanese. Reading (never rewriting) them
 * as `ja:w:<id>` keeps every stored review attached to its card (§5.2).
 */
const legacyCardNamespace = 'ja:w:'
export function normalizeCardId(id: string): string {
  return id.includes(':') ? id : legacyCardNamespace + id
}
const normalizeAll = (ids: readonly string[]) => ids.map(normalizeCardId)
const normalizeLists = (lists: Readonly<Record<string, readonly string[]>> = {}) =>
  new Map(Object.entries(lists).map(([lessonId, ids]) => [lessonId, normalizeAll(ids)]))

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

/** Records one answer of a chapter's closing evaluation; a wrong one reviews its grammar as Again. */
export function answerEvaluation(chapterId: string, grammarIds: readonly string[], correct: boolean): Promise<Event[]> {
  return appendEvent({ type: 'evaluation-answered', payload: { chapterId, grammarIds, correct } })
}

/** Records the diagnostic result; each known grammar card is earned and reviewed as Easy. */
export function completeDiagnostic(language: string, knownGrammar: readonly string[]): Promise<Event[]> {
  return appendEvent({ type: 'diagnostic-completed', payload: { language, knownGrammar } })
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
  /**
   * Forms card ids (`<lang>:f:<slug>`) the lesson introduces. Unlike `cards`, they are derived
   * from what the course declares today for every completed lesson, whatever snapshot its
   * `lesson-completed` event stored, so earlier completions earn them without new events.
   */
  forms?: readonly string[]
  /** Times each word id appears in the lesson's story; counted once the lesson is completed. */
  exposures?: Readonly<Record<string, number>>
}

export function deriveProgress(
  events: readonly Event[],
  lessons: readonly CourseLesson[],
  { now = new Date(), masteryStabilityDays = defaultMasteryStabilityDays, legacy, knownCards = [] }: ProgressOptions = {},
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
  /** FSRS state of every unlocked card that has been reviewed at least once. */
  cards: Record<string, Card>
  /** Unlocked grammar cards (`<lang>:g:<slug>`), in deck order; also listed in `unlocked`. */
  grammar: string[]
  /** Unlocked forms cards (`<lang>:f:<slug>`), in deck order; also listed in `unlocked`. */
  forms: string[]
  /** Grammar cards the diagnostic found known, in deck order. */
  knownGrammar: string[]
  /**
   * Grammar cards whose latest closing-evaluation answer was wrong, by chapter id: the chapter
   * recommends reviewing them. Nothing is ever locked.
   */
  evaluationMisses: Record<string, string[]>
  streak: number
} {
  const completedLessons = new Set<string>()
  const cards = new Map<string, Card>()
  const activeDays = new Set<string>()
  const currentCards = new Map(lessons.map(lesson => [lesson.id, normalizeAll(lesson.cards)]))
  const currentForms = new Map(lessons.map(lesson => [lesson.id, lesson.forms ?? []]))
  const pilotCards = normalizeLists(legacy?.pilotLessons)
  const chapterCards = normalizeLists(legacy?.chapters)
  const deferredCards = normalizeLists(legacy?.deferred)
  // Archived chapters come first, as the course did in v1, so the deck keeps its order.
  const knownIds = new Set([
    ...chapterCards.values(), ...pilotCards.values(), ...deferredCards.values(), ...currentCards.values(),
    ...currentForms.values(),
    normalizeAll([...knownCards]),
  ].flat())
  const unlockedCards = new Set<string>()
  const lastReviewed = new Map<string, Date>()
  const diagnosed = new Set<string>()
  const misses = new Map<string, Map<string, boolean>>()
  const review = (cardId: string, rating: Rating, at: Date) => {
    if (!knownIds.has(cardId)) return
    const card = cards.get(cardId) ?? createEmptyCard<Card>(at)
    cards.set(cardId, scheduler.next(card, at, rating).card)
    lastReviewed.set(cardId, at)
  }

  for (const event of [...events].sort(compareEvents)) {
    const occurredAt = new Date(event.occurredAt)
    activeDays.add(occurredAt.toDateString())

    if (event.type === 'lesson-completed') {
      const { lessonId, cards: snapshot } = event.payload
      completedLessons.add(lessonId)
      // Resolution order of §5.3: snapshot, deferred for an empty snapshot, then the inventory.
      const earned = snapshot === undefined
        ? pilotCards.get(lessonId) ?? chapterCards.get(lessonId) ?? currentCards.get(lessonId) ?? []
        : snapshot.length === 0 ? deferredCards.get(lessonId) ?? [] : normalizeAll(snapshot)
      for (const id of [...earned, ...currentForms.get(lessonId) ?? []]) {
        if (knownIds.has(id)) unlockedCards.add(id)
      }
      continue
    }

    if (event.type === 'evaluation-answered') {
      const { chapterId, grammarIds, correct } = event.payload
      const chapter = misses.get(chapterId) ?? new Map<string, boolean>()
      misses.set(chapterId, chapter)
      for (const id of grammarIds) {
        chapter.set(id, !correct)
        // §5.4 only makes failures count: a wrong answer is an Again review. A correct answer is
        // not a review, since closing questions are not scheduled and would inflate stability.
        if (!correct) review(id, 1, occurredAt)
      }
      continue
    }

    if (event.type === 'diagnostic-completed') {
      for (const id of event.payload.knownGrammar) {
        if (!knownIds.has(id)) continue
        diagnosed.add(id)
        unlockedCards.add(id)
        review(id, 4, occurredAt)
      }
      continue
    }

    review(normalizeCardId(event.payload.cardId), event.payload.rating, occurredAt)
  }

  const completed = lessons.filter((lesson) => completedLessons.has(lesson.id)).map((lesson) => lesson.id)
  const unlocked = [...knownIds].filter(id => unlockedCards.has(id))
  const due = unlocked.filter(id => !cards.has(id) || cards.get(id)!.due <= now)
  const exposures = new Map<string, number>()
  const appearances = [
    ...Object.entries(legacy?.exposures ?? {}),
    ...lessons.map(lesson => [lesson.id, lesson.exposures ?? {}] as const),
  ]
  for (const [lessonId, counts] of appearances) {
    if (!completedLessons.has(lessonId)) continue
    for (const [id, count] of Object.entries(counts)) {
      const cardId = normalizeCardId(id)
      exposures.set(cardId, (exposures.get(cardId) ?? 0) + count)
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
  const states: Record<string, Card> = {}
  for (const id of unlocked) {
    const card = cards.get(id)
    if (card) states[id] = card
  }
  const evaluationMisses: Record<string, string[]> = {}
  for (const [chapterId, points] of misses) {
    const missed = [...points].filter(([, wrong]) => wrong).map(([id]) => id)
    if (missed.length) evaluationMisses[chapterId] = missed
  }
  return {
    completed, unlocked, due, practice, mastery, mastered, cards: states,
    grammar: unlocked.filter(isGrammarCard),
    forms: unlocked.filter(isFormsCard),
    knownGrammar: unlocked.filter(id => diagnosed.has(id)),
    evaluationMisses,
    streak: deriveStreak(activeDays, now),
  }
}

export * from './readingAid'
export * from './grammar'
export * from './forms'

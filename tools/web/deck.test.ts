import { describe, expect, it } from 'vitest'
import { deckWordIds, modeSummaries, practiceRound, reviewQueue } from '../../apps/web/src/deck'
import { chaptersOf, studyContent } from '../../apps/web/src/course'

const word = (slug: string) => `ja:w:${slug}`
const grammar = (slug: string) => `ja:g:${slug}`
const forms = (slug: string) => `ja:f:${slug}`

describe('practice queues', () => {
  const due = [word('a'), forms('ta'), grammar('wa'), word('b')]
  const practice = [
    ...Array.from({ length: 12 }, (_, i) => word(`p${i}`)),
    forms('te'), grammar('ga'), forms('nai'),
  ]

  it('keeps the home "Mi mazo" queue mixed and unchanged for a deck that has forms', () => {
    // Previous behaviour: every due card, or the first round of practice when none is due.
    expect(reviewQueue(due, practice)).toEqual(due)
    expect(reviewQueue([], practice)).toEqual(practice.slice(0, practiceRound))
    expect(reviewQueue(due, practice, 'mixed')).toEqual(due)
  })

  it('reviews only the due cards of the chosen mode, in their order', () => {
    expect(reviewQueue(due, practice, 'forms')).toEqual([forms('ta')])
    expect(reviewQueue(due, practice, 'vocab')).toEqual([word('a'), word('b')])
    expect(reviewQueue(due, practice, 'grammar')).toEqual([grammar('wa')])
  })

  it('falls back to one practice round inside the mode when none of its cards is due', () => {
    const noForms = [word('a'), grammar('wa')]
    expect(reviewQueue(noForms, practice, 'forms')).toEqual([forms('te'), forms('nai')])
    expect(reviewQueue([], practice, 'vocab')).toEqual(practice.slice(0, practiceRound))
    expect(reviewQueue([], practice, 'vocab')).toHaveLength(10)
    expect(reviewQueue([], [], 'grammar')).toEqual([])
  })

  it('counts the cards and due reviews of every mode', () => {
    const deck = [...due, ...practice]
    expect(modeSummaries(deck, due)).toEqual({
      mixed: { cards: deck.length, due: 4 },
      forms: { cards: 3, due: 1 },
      vocab: { cards: 14, due: 2 },
      grammar: { cards: 2, due: 1 },
    })
    expect(modeSummaries([word('a')], []).forms).toEqual({ cards: 0, due: 0 })
  })

  it('lists only word cards as deck words, never forms or grammar', () => {
    expect(deckWordIds([word('a'), forms('ta'), grammar('wa'), 'nakama'])).toEqual([word('a'), 'nakama'])
  })
})

describe('forms in the study content', () => {
  it('passes each lesson\'s declared forms to the course and keeps them out of the card words', () => {
    const study = studyContent({ language: 'ja', story: 'tokyo' })
    for (const lesson of chaptersOf('tokyo', 'ja').flatMap(chapter => chapter.lessons)) {
      const course = study.course.find(entry => entry.id === lesson.id)!
      expect(course.forms).toEqual(lesson.prep.forms)
      expect(course.cards.some(id => id.includes(':f:'))).toBe(false)
    }
    expect([...study.forms.keys()]).toEqual(study.language.forms.map(rule => rule.id))
    expect([...study.cardWords].some(id => id.includes(':f:'))).toBe(false)
  })
})

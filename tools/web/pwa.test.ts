import { describe, expect, it, vi } from 'vitest'
import { checkInterval, startUpdates, updates } from '../../apps/web/src/pwa'

/** Minimal event target with the fields the update flow reads. */
class Target {
  listeners = new Map<string, (() => void)[]>()
  addEventListener(type: string, listener: () => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener])
  }
  emit(type: string) {
    for (const listener of this.listeners.get(type) ?? []) listener()
  }
}
class Worker extends Target {
  messages: unknown[] = []
  constructor(public state = 'installing') { super() }
  postMessage(message: unknown) { this.messages.push(message) }
}
class Registration extends Target {
  installing: Worker | null = null
  waiting: Worker | null = null
  update = vi.fn(async () => undefined)
}
function setup({ controller = true, waiting = null as Worker | null } = {}) {
  const registration = new Registration()
  registration.waiting = waiting
  const container = Object.assign(new Target(), {
    controller: controller ? {} : null,
    register: vi.fn(async () => registration),
  })
  const doc = Object.assign(new Target(), { hidden: false })
  const reload = vi.fn()
  const timers: (() => void)[] = []
  const every = vi.fn((run: () => void, ms: number) => { expect(ms).toBe(checkInterval); timers.push(run) })
  updates.dismiss()
  return { registration, container, doc, reload, timers, every }
}
const start = (env: ReturnType<typeof setup>) =>
  startUpdates(env.container as never, env.doc as never, env.reload, env.every)

describe('app updates', () => {
  it('registers without the HTTP cache and offers a worker that finished installing', async () => {
    const env = setup()
    await start(env)
    expect(env.container.register).toHaveBeenCalledWith('/sw.js', { updateViaCache: 'none' })
    expect(updates.available()).toBe(false)
    const worker = new Worker()
    env.registration.installing = worker
    env.registration.emit('updatefound')
    expect(updates.available()).toBe(false)
    worker.state = 'installed'
    worker.emit('statechange')
    expect(updates.available()).toBe(true)
    // Nothing is applied until the person taps «Actualizar».
    expect(worker.messages).toEqual([])
    env.container.emit('controllerchange')
    expect(env.reload).not.toHaveBeenCalled()
    updates.apply()
    expect(worker.messages).toEqual([{ type: 'SKIP_WAITING' }])
    env.container.emit('controllerchange')
    env.container.emit('controllerchange')
    expect(env.reload).toHaveBeenCalledTimes(1)
  })

  it('offers a worker that was already waiting when the page loaded', async () => {
    const env = setup({ waiting: new Worker('installed') })
    await start(env)
    expect(updates.available()).toBe(true)
    updates.dismiss()
    expect(updates.available()).toBe(false)
  })

  it('does not offer the first install as an update', async () => {
    const env = setup({ controller: false })
    await start(env)
    const worker = new Worker()
    env.registration.installing = worker
    env.registration.emit('updatefound')
    worker.state = 'installed'
    worker.emit('statechange')
    expect(updates.available()).toBe(false)
    env.container.emit('controllerchange')
    expect(env.reload).not.toHaveBeenCalled()
  })

  it('checks for a new version when the page becomes visible and every half hour while visible', async () => {
    const env = setup()
    await start(env)
    expect(env.registration.update).not.toHaveBeenCalled()
    env.doc.emit('visibilitychange')
    expect(env.registration.update).toHaveBeenCalledTimes(1)
    env.timers[0]()
    expect(env.registration.update).toHaveBeenCalledTimes(2)
    env.doc.hidden = true
    env.doc.emit('visibilitychange')
    env.timers[0]()
    expect(env.registration.update).toHaveBeenCalledTimes(2)
  })
})

import { randomUUID, createHash } from 'node:crypto'
import { KIND, instruction, wantsMore } from './policy.js'
export const inject = ['agents', 'webServer', 'goals']
const path = '/api/dsh-persistent-mode'
const note = (again) => ({
  id: randomUUID(),
  role: 'user',
  source: { kind: KIND, form: 'notice', summary: again ? '持续推理 · 继续执行' : '持续推理已开启' },
  content: [{ type: 'text', text: instruction(again) }],
})
const human = (m) => m.source?.kind === 'user' && m.source.principal == null
const fingerprint = (text) => createHash('sha256').update(text.replace(/\s+/g, ' ').trim()).digest('hex')
function local(req, peer) {
  const h = req.headers
  if (
    peer?.principal?.kind !== 'owner' ||
    req.method !== 'POST' ||
    h['x-dsh-persistent'] !== '1' ||
    h['content-type'] !== 'application/json'
  )
    return false
  if (
    !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket?.remoteAddress) ||
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(h.host)
  )
    return false
  if (Object.keys(h).some((k) => /^(forwarded$|x-forwarded-|x-real-ip$)/i.test(k))) return false
  const here = (req.socket.encrypted ? 'https://' : 'http://') + h.host
  return (
    (h.origin === undefined && h['sec-fetch-site'] === undefined) ||
    (h.origin === here && (!h['sec-fetch-site'] || h['sec-fetch-site'] === 'same-origin'))
  )
}
export function apply(ctx) {
  const enabled = new Set(),
    runs = new Map()
  const occupied = (a) => {
    const g = ctx.goals.get(a)
    return !!g && g.phase !== 'complete'
  }
  function stop(a) {
    const r = runs.get(a)
    runs.delete(a)
    if (r?.pending) a.inbox.remove(r.pending)
  }
  function off(id) {
    enabled.delete(id)
    const agent = ctx.agents.get(id)
    if (agent) stop(agent)
  }
  async function handler(req, res, peer) {
    const send = (status, data) => {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      })
      res.end(JSON.stringify(data))
    }
    if (!local(req, peer)) return send(403, { error: '请在本机 Harness 使用持续推理。' })
    try {
      const chunks = []
      let length = 0
      for await (const part of req) {
        length += part.length
        if (length > 2048) return send(413, {})
        chunks.push(part)
      }
      const { id, action } = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      if (typeof id !== 'string' || !id || id.length > 256 || !['get', 'on', 'off'].includes(action))
        return send(400, {})
      if (action === 'on') {
        const a = ctx.agents.get(id)
        if (a && (a.session.header?.origin === 'subagent' || occupied(a)))
          return send(409, { error: '请先结束当前会话的原生目标。' })
        enabled.add(id)
      } else if (action === 'off') off(id)
      return send(200, { on: enabled.has(id) })
    } catch {
      return send(400, { error: '切换失败，请重试。' })
    }
  }
  ctx.effect(
    () => ctx.webServer.register({ kind: 'exact', path, handler, auth: 'required' }),
    'persistent toggle',
  )
  ctx.on('agent/pre-step', async ({ agent, turn, signal }, next) => {
    const decision = await next()
    if (decision.kind !== 'enter' || signal.aborted) return decision
    const id = agent.session.id,
      r = runs.get(agent)
    // Drop stale plugin notices (including restored inbox entries) without discarding human input.
    const incoming = decision.messages.filter((m) => m.source?.kind === KIND)
    const all = decision.messages.filter((m) => m.source?.kind !== KIND)
    const normal = incoming.length
      ? all.every((m) => m.source?.kind === 'runtime-context')
        ? { kind: 'reject' }
        : { ...decision, messages: all }
      : decision
    if (!enabled.has(id) || agent.session.header?.origin === 'subagent' || occupied(agent)) return normal
    const input = all.find(human)
    if (input) {
      const control = note(false)
      runs.set(agent, { turn, pending: null, answer: null, round: 0, same: 0, previous: null })
      return { ...decision, messages: [...all, control] }
    }
    if (!r || r.turn !== turn) return normal
    const fresh = incoming.find((m) => m.id === r.pending)
    r.answer = null
    if (fresh) {
      r.pending = null
      return { ...decision, messages: [...all, fresh] }
    }

    return normal
  })
  ctx.on('session/event', (session, e) => {
    const a = ctx.agents.get(session.id),
      r = runs.get(a)
    if (!r || a.session !== session) return
    if (e.type === 'turn/end' || e.type === 'goal/change') {
      stop(a)
      return
    }
    if (e.type !== 'assistant/message' || e.data.turn !== r.turn) return
    const content = e.data.message?.content || []
    const text = content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
    const finish = e.data.stream?.findLast((x) => x.chunk?.type === 'finish')?.chunk.reason?.kind
    r.answer =
      !e.data.interrupted &&
      (!finish || finish === 'stop') &&
      !content.some((b) => b.type === 'tool-call') &&
      wantsMore(text)
        ? fingerprint(text)
        : null
  })
  ctx.on('agent/turn-stopping', ({ agent, turn, signal }) => {
    const r = runs.get(agent)
    if (
      !r ||
      r.turn !== turn ||
      !r.answer ||
      r.pending ||
      signal.aborted ||
      !enabled.has(agent.session.id) ||
      occupied(agent)
    )
      return
    if (agent.inbox.nextStep.length || agent.inbox.nextTurn.length) return
    const key = r.answer
    r.answer = null
    r.same = r.previous === key ? r.same + 1 : 1
    r.previous = key
    if (r.same >= 3 || r.round >= 128) {
      off(agent.session.id)
      return
    }
    const next = note(true)
    r.pending = next.id
    r.round++
    agent.steer(next)
  })
  ctx.on('agent/error', ({ agent }) => stop(agent))
  ctx.on('agent/disposed', ({ agent }) => {
    runs.delete(agent)
    enabled.delete(agent.session.id)
  })
  ctx.effect(() => () => {
    for (const a of runs.keys()) stop(a)
    enabled.clear()
  })
}

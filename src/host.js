import { randomUUID, createHash } from 'node:crypto'
import { KIND, instruction, wantsMore } from './policy.js'
import { limits, waiting, plain, assess, record } from './review.js'
export const inject = ['agents', 'connection', 'goals', 'llm']
const channel = '/dsh-zezhizhan-persistent-mode'
const note = (again, run) => ({
  id: randomUUID(),
  role: 'user',
  source: { kind: KIND, form: 'notice', summary: again ? '持续推理 · 继续执行' : '持续推理已开启' },
  content: [{ type: 'text', text: instruction(again, run) }],
})
const human = (m) => m.source?.kind === 'user' && m.source.principal == null
const fingerprint = (text) => createHash('sha256').update(text.replace(/\s+/g, ' ').trim()).digest('hex')
export function apply(ctx) {
  // Same authenticated RPC channel API as Timeline, owned by this Cordis scope.
  ctx.connection.rpc.handle(channel, async (method, payload, signal, peer) => {
    const fail = (code, message) => ({ok:false,error:{code,message,details:{}}})
    if (peer?.principal?.kind !== 'owner' || method !== 'mode' || signal.aborted)
      return fail('persistent/forbidden','仅限当前宿主所有者操作。')
    const {id,action} = payload || {}
    if (typeof id !== 'string' || !id || id.length > 256 || !['get','on','off'].includes(action))
      return fail('persistent/invalid','请求无效。')
    try {
      if (action === 'on') {
        const a = ctx.agents.get(id)
        if (a && (a.session.header?.origin === 'subagent' || occupied(a) || planning(a)))
          return fail('persistent/busy','请先处理已有目标或退出计划模式。')
        enabled.add(id)
      } else if (action === 'off') off(id)
      return {ok:true,value:{on:enabled.has(id), ...summary(id)}}
    } catch {
      return fail('persistent/unavailable','切换失败，请重试。')
    }
  })

  const enabled = new Set(), runs = new Map(), last = new Map()
  function planning(a) {
    const state = ctx.get?.('planMode')?.get(a)
    return state?.active || state?.pending
  }
  function occupied(a) {
    const g = ctx.goals.get(a)
    return g && g.phase !== 'complete'
  }
  function summary(id) {
    const r = runs.get(ctx.agents.get(id))
    if (!r) return last.get(id) || {}
    return {phase:r.phase, round:r.round, repairs:r.repairs, reviews:r.reviews,
      seconds:Math.round((Date.now()-r.start)/1000), rows:r.rows, truncated:r.truncated}
  }
  function owned(a, r) {
    const g = ctx.goals.get(a)
    return r.goal && g?.id === r.goal.id && g.revision === r.goal.revision && g.phase === 'active' ? g : null
  }
  function stop(a, phase, success = false, disable = false) {
    const r = runs.get(a)
    if (!r) return
    const id = a.session.id
    r.phase = phase
    last.set(id, summary(id))
    runs.delete(a)
    if (disable) enabled.delete(id)
    clearTimeout(r.timer)
    r.controller.abort()
    if (r.pending) a.inbox.remove(r.pending)
    if (!r.goal || ctx.agents.get(id) !== a) return
    try {
      const g = owned(a, r)
      if (!g) return
      // Only the exact revision we created can be completed or stopped.
      if (success) ctx.goals.complete(a, {id:g.id, revision:g.revision})
      else ctx.goals.block(a, {id:g.id, revision:g.revision}, {code:'persistent-stop', message:phase})
    } catch {
      if (owned(a,r)) ctx.goals.disarm(a)
      last.get(id).phase = '请核对原生目标状态'
    }
  }
  function off(id) {
    enabled.delete(id)
    stop(ctx.agents.get(id), '已关闭')
  }
  function begin(a, turn, text) {
    stop(a, '收到新任务')
    const start = Date.now()
    const r = {turn, start, deadline:start + limits.duration, objective:text,
      deliverable:/^(?:请|帮我|请帮我|给我)?(?:实现|创建|制作|开发|修复|修改|重构|编写|生成|完成|build |implement |fix |create |refactor )/i.test(text),
      phase:'执行中', controller:new AbortController(), round:0, reviews:0, repairs:0,
      rows:[], tokens:0, evidence:[], calls:new Map(), recent:[], faults:[], issue:'', answer:''}
    runs.set(a,r)
    r.timer = setTimeout(() => {
      if (runs.get(a) === r) stop(a, '达到续跑时限', false, true)
    }, limits.duration)
    r.timer.unref?.()
    return r
  }
  function blocked(a, r, signal) {
    if (runs.get(a) !== r) return true
    let reason
    if (signal.aborted || !enabled.has(a.session.id)) reason = '已中断'
    else if (planning(a)) reason = '计划模式'
    else if (a.inbox.nextStep.length || a.inbox.nextTurn.length) reason = '有其他消息排队'
    else if (r.goal ? !owned(a,r) : occupied(a)) reason = '目标已更改'
    else if (Date.now() >= r.deadline || r.tokens >= limits.tokens) reason = '达到时间或 Token 上限'
    else if (r.denied) reason = '工具调用被拒绝或取消'
    else if (r.stalled) reason = '工具反复失败'
    if (!reason) return false
    stop(a,reason,false,true)
    return true
  }
  ctx.on('agent/pre-step', async ({agent:a, turn, signal}, next) => {
    const d = await next()
    if (d.kind !== 'enter' || signal.aborted) return d
    const all = d.messages.filter(m => m.source?.kind !== KIND)
    const normal = all.length === d.messages.length ? d :
      all.every(m => m.source?.kind === 'runtime-context') ? {kind:'reject'} : {...d,messages:all}
    const id = a.session.id, r = runs.get(a)
    if (!enabled.has(id) || a.session.header?.origin === 'subagent' || planning(a)) {
      if (r) stop(a,'已暂停',false,true)
      return normal
    }
    const input = all.filter(human)
    if (input.length) {
      if (r) stop(a,'用户已介入')
      if (occupied(a)) return normal
      const task = input.map(plain).join('\n')
      if (task.length > 4000) {
        last.set(id,{phase:'任务文本过长，使用普通模式',rows:[],round:0,reviews:0,repairs:0,seconds:0})
        return normal
      }
      const fresh = begin(a,turn,task)
      return {...d,messages:[...all,note(false,fresh)]}
    }
    if (!r) return normal
    const source = all.find(m => m.source?.kind === 'goal' && m.source.round > 0)?.source
    if (source && r.awaiting && owned(a,r) && source.goalId === r.goal.id &&
        source.revision === r.goal.revision) {
      r.turn = turn
      r.awaiting = false
      r.answer = ''
      r.phase = r.issue ? '返工中' : '执行中'
      return {...d,messages:[...all,note(true,r)]}
    }
    if (r.turn !== turn || (!r.goal && occupied(a))) return normal
    r.answer = ''
    if (r.pending && d.messages.some(m => m.id === r.pending)) {
      r.pending = null
      r.phase = r.issue ? '返工中' : '执行中'
      return d
    }
    return normal
  })
  ctx.on('session/event', (session,e) => {
    const a = ctx.agents.get(session.id), r = runs.get(a)
    if (!r || a.session !== session) return
    const d = e.data
    if (e.type === 'goal/change') {
      if (r.creating || (r.goal && d.operation === 'create' && d.goal?.id === r.goal.id && d.goal.revision === r.goal.revision)) return
      // Native update_goal can finish the goal before the model's final answer.
      if (r.goal && d.operation === 'complete' && d.goal?.id === r.goal.id &&
          d.goal.revision === r.goal.revision + 1 && r.modelCompletion) {
        r.goal = null
        r.modelCompletion = false
      } else stop(a,'原生目标已变更')
      return
    }
    if (e.type === 'plan/mode' && d.active) return stop(a,'已进入计划模式',false,true)
    if (d.turn !== r.turn) return
    if (e.type === 'turn/end') {
      if (d.reason?.kind !== 'completed' || !r.awaiting) stop(a,'执行已结束')
      return
    }
    const m = d.message
    if (e.type === 'tool/result') {
      const name = r.calls.get(m.toolCallId) || 'tool'
      r.calls.delete(m.toolCallId)
      if (name === 'update_goal') r.modelCompletion = false
      if (['get_goal','update_goal'].includes(name)) return
      if (/denied|reject|cancel|abort|permission|forbidden/i.test(d.error?.code || '')) r.denied = true
      const output = plain(m)
      const sample = {name, failed:!!m.isError, result:output.slice(-480)}
      r.evidence = [...r.evidence.slice(-5),sample]
      if (m.isError) {
        const key = fingerprint(name + output.slice(-800))
        r.faults = [...r.faults.slice(-4),key]
        if (r.faults.filter(k => k === key).length >= 3) r.stalled = true
      } else r.faults = []
      return
    }
    if (e.type !== 'assistant/message' && e.type !== 'assistant/attempt') return
    if (r.p && m?.source?.provider && (r.p !== m.source.provider || r.m !== m.source.model)) r.mixedRoute = true
    if (e.type === 'assistant/message' && !m?.source?.provider) r.mixedRoute = true
    r.p = m?.source?.provider || r.p
    r.m = m?.source?.model || r.m
    record(r,d.usage)
    r.answer = ''
    if (e.type === 'assistant/attempt') return
    const calls = (m?.content || []).filter(b => b.type === 'tool-call')
    for (const c of calls) {
      r.calls.set(c.id,c.name)
      if (c.name === 'update_goal') {
        try { r.modelCompletion = JSON.parse(c.arguments).action === 'complete' } catch {}
      }
    }
    const finish = d.stream?.findLast(x => x.chunk?.type === 'finish')?.chunk.reason?.kind
    if (!d.interrupted && (!finish || finish === 'stop') && !calls.length) r.answer = plain(m)
  })

  function advance(a,r,action) {
    const snapshot = fingerprint(action.replace(/\s+/g,'') + JSON.stringify(r.evidence.slice(-1)))
    r.recent = [...r.recent.slice(-5),snapshot]
    if (r.recent.filter(k => k === snapshot).length >= 3 || r.round >= limits.rounds)
      return stop(a,'重复进度或续跑次数已达上限',false,true)
    r.round++
    r.phase = '等待下一轮'
    if (!r.goal && r.objective && typeof ctx.goals.create === 'function') {
      r.creating = true
      try {
        const g = ctx.goals.create(a,{objective:r.objective, maxGoalRounds:limits.rounds-r.round+1})
        r.goal = {id:g.id, revision:g.revision}
      } catch {
        return stop(a,'无法创建目标，请核对目标状态',false,true)
      } finally { r.creating = false }
    }
    if (r.goal) {
      if (owned(a,r)?.activation !== 'armed') return stop(a,'原生目标已暂停')
      r.awaiting = true
      return
    }
    const msg = note(true,r)
    r.pending = msg.id
    a.steer(msg)
  }
  ctx.on('agent/turn-stopping', async ({agent:a,turn,signal}) => {
    const r = runs.get(a)
    if (!r || r.turn !== turn || r.pending || r.awaiting || r.reviewing || blocked(a,r,signal)) return
    const text = r.answer
    if (!text || waiting(text)) return stop(a, text ? '等待用户' : '没有完整答复')
    if (wantsMore(text)) {
      r.answer = ''
      r.issue = ''
      return advance(a,r,text.split('\n').at(-1))
    }
    if (!r.objective || (!r.evidence.length && !r.round && !r.deliverable)) return stop(a,'已回答')
    if (r.mixedRoute || !r.p || !r.m || !ctx.llm?.stream || r.reviews >= limits.reviews)
      return stop(a,'未复核，请核对结果')
    r.reviewing = true
    r.phase = '独立复核中'
    const result = await assess(ctx,r,signal)
    r.reviewing = false
    if (blocked(a,r,signal)) return
    r.answer = ''
    if (result.action === 'done') return stop(a,'复核通过',true)
    if (result.action !== 'repair') return stop(a,result.action === 'wait' ? '需人工核对' : '复核不可用，请核对结果')
    if (r.repairs >= limits.repairs || r.reviews >= limits.reviews)
      return stop(a,'仍有缺陷，已达到返工或复核上限',false,true)
    r.issue = result.issue
    r.repairs++
    advance(a,r,r.issue)
  })
  ctx.on('agent/inbox/inserted', ({agent,message}) => {
    if (human(message)) stop(agent,'用户已介入')
  })
  ctx.on('agent/error', ({agent}) => stop(agent,'请求失败'))
  ctx.on('agent/disposed', ({agent}) => {
    stop(agent,'会话已释放')
    enabled.delete(agent.session.id)
    last.delete(agent.session.id)
  })
  ctx.effect(() => () => {
    for (const a of runs.keys()) stop(a,'插件已卸载')
    enabled.clear()
    last.clear()
  })
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { apply } from '../index.js'
import { KIND, wantsMore } from '../src/policy.js'
const progress = '修复了导入路径。\n↻ 运行测试验证修复。'
const user = {
  id: 'a',
  role: 'user',
  source: { kind: 'user' },
  content: [{ type: 'text', text: '处理任务' }],
}
function fixture() {
  const hooks = {},
    agents = new Map(),
    signal = new AbortController().signal
  let handler, goal
  const agent = {
    session: { id: 'chat-1', header: {} },
    inbox: {
      nextStep: [],
      nextTurn: [],
      remove(id) {
        this.nextStep = this.nextStep.filter((x) => x.id !== id)
      },
    },
    steer(m) {
      this.inbox.nextStep.push(m)
    },
  }
  agents.set(agent.session.id, agent)
  apply({
    agents,
    goals: { get: () => goal },
    on: (k, v) => (hooks[k] = v),
    effect: (fn) => fn(),
    webServer: {
      register: (r) => {
        assert.equal(r.auth, 'required')
        handler = r.handler
      },
    },
  })
  async function toggle(action = 'on', id = 'chat-1', headers = {}, principal = 'owner') {
    const req = Object.assign(Readable.from([Buffer.from(JSON.stringify({ action, id }))]), {
      method: 'POST',
      socket: { remoteAddress: '127.0.0.1' },
      headers: {
        host: '127.0.0.1:3000',
        'content-type': 'application/json',
        'x-dsh-persistent': '1',
        ...headers,
      },
    })
    let status, body
    await handler(
      req,
      { writeHead: (s) => (status = s), end: (b) => (body = JSON.parse(b)) },
      { principal: { kind: principal } },
    )
    return { status, ...body }
  }
  const before = (messages = [user], turn = 1) =>
    hooks['agent/pre-step']({ agent, turn, signal }, () => ({ kind: 'enter', messages }))
  const answer = (text = progress, extra = {}) =>
    hooks['session/event'](agent.session, {
      type: 'assistant/message',
      data: { turn: 1, message: { content: [{ type: 'text', text }] }, ...extra },
    })
  const finish = (abort = false) =>
    hooks['agent/turn-stopping']({ agent, turn: 1, signal: { aborted: abort } })
  return { hooks, agent, toggle, before, answer, finish, occupy: () => (goal = { phase: 'active' }) }
}
test('只允许明确且独立的下一步请求', () => {
  assert.ok(wantsMore(progress))
  for (const t of [
    '完成',
    '↻ 继续',
    '请确认？\n↻ 执行操作',
    '示例\n```\n↻ 执行操作',
    '文本 ↻ 继续',
    '结果\n↻ 继续吗？',
    '答复\n↻ 工作\n已完成',
  ])
    assert.equal(wantsMore(t), false)
})
test('桌面版和同源 Web 可切换，仅当前会话生效', async () => {
  const f = fixture()
  assert.equal((await f.before()).messages.length, 1)
  assert.equal((await f.toggle()).on, true)
  assert.equal((await f.toggle('get', 'chat-2')).on, false)
  assert.equal((await f.toggle('get', 'chat-1', { origin: 'http://127.0.0.1:3000' })).on, true)
  assert.equal((await f.toggle('off', 'chat-1', { origin: 'https://example.org' })).status, 403)
  assert.equal((await f.toggle('off', 'chat-1', {}, 'guest')).status, 403)
  assert.equal(f.agent.inbox.nextStep.length, 0)
  const out = await f.before()
  assert.equal(out.messages[0], user)
  assert.equal(out.messages[1].source.kind, KIND)
})
test('按需追加一次，正常回答结束，后续普通消息仍可使用', async () => {
  const f = fixture()
  await f.toggle()
  await f.before()
  f.answer()
  f.finish()
  f.finish()
  const q = f.agent.inbox.nextStep
  assert.equal(q.length, 1)
  await f.before([q.shift()])
  f.answer('已完成。')
  f.finish()
  assert.equal(q.length, 0)
  assert.equal((await f.toggle('get')).on, true)
})
test('关闭时撤回未执行的续跑，重放旧消息不会重启', async () => {
  const f = fixture()
  await f.toggle()
  await f.before()
  f.answer()
  f.finish()
  const old = f.agent.inbox.nextStep[0]
  await f.toggle('off')
  assert.equal(f.agent.inbox.nextStep.length, 0)
  assert.equal((await f.before([old])).kind, 'reject')
  assert.deepEqual((await f.before([old, user])).messages, [user])
})
test('遇到取消、截断、工具调用或等待用户时停止', async () => {
  for (const x of [
    { interrupted: true },
    { stream: [{ chunk: { type: 'finish', reason: { kind: 'max-tokens' } } }] },
    { message: { content: [{ type: 'tool-call' }, { type: 'text', text: progress }] } },
  ]) {
    const f = fixture()
    await f.toggle()
    await f.before()
    f.answer(progress, x)
    f.finish()
    assert.equal(f.agent.inbox.nextStep.length, 0)
  }
  const f = fixture()
  await f.toggle()
  await f.before()
  f.answer()
  f.finish(true)
  assert.equal(f.agent.inbox.nextStep.length, 0)
  f.answer('需要你选择文件。')
  f.finish()
  assert.equal(f.agent.inbox.nextStep.length, 0)
})
test('子代理、其他原生目标和已排队消息独立处理', async () => {
  const f = fixture()
  await f.toggle()
  await f.before()
  f.agent.inbox.nextTurn.push(user)
  f.answer()
  f.finish()
  assert.equal(f.agent.inbox.nextStep.length, 0)
  f.occupy()
  assert.equal((await f.before()).messages.length, 1)
  assert.equal((await f.toggle()).status, 409)
  const g = fixture()
  g.agent.session.header.origin = 'subagent'
  assert.equal((await g.toggle()).status, 409)
})
test('防止连续三次相同进度与无休止追加', async () => {
  for (const n of [3, 129]) {
    const f = fixture()
    await f.toggle()
    await f.before()
    for (let i = 0; i < n; i++) {
      f.answer((n === 3 ? '' : String(i)) + progress)
      f.finish()
      assert.equal(f.agent.inbox.nextStep.length, i === n - 1 ? 0 : 1)
      if (i < n - 1) await f.before([f.agent.inbox.nextStep.shift()])
    }
    assert.equal((await f.toggle('get')).on, false)
  }
})

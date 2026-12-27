import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../index.js'
import { KIND, wantsMore } from '../src/policy.js'
const progress = '修复了导入路径。\n↻ 运行测试验证修复。'
const user = {
  id: 'a',
  role: 'user',
  source: { kind: 'user' },
  content: [{ type: 'text', text: '处理任务' }],
}
function fixture(options = {}) {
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
    llm: options.llm,
    goals: options.goals || { get: () => goal },
    on: (k, v) => (hooks[k] = v),
    effect: (fn) => fn(),
    connection:{rpc:{handle(channel, fn){
      assert.equal(channel,'/dsh-zezhizhan-persistent-mode')
      handler=fn
    }}},
  })
  async function toggle(action='on',id='chat-1',method='mode',principal='owner') {
    const res=await handler(method,{id,action},signal,{principal:{kind:principal}})
    return res.ok ? {status:200,...res.value} : {status:res.error.code==='persistent/busy'?409:403}
  }
  const before = (messages = [user], turn = 1) =>
    hooks['agent/pre-step']({ agent, turn, signal }, () => ({ kind: 'enter', messages }))
  const answer = (text = progress, extra = {}) =>
    hooks['session/event'](agent.session, {
      type: 'assistant/message',
      data: { turn: 1, message: { content: [{ type: 'text', text }] }, ...extra },
    })
  const finish = (abort = false) =>
    hooks['agent/turn-stopping']({ agent, turn: 1, signal: abort ? AbortSignal.abort() : signal })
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
test('原生 RPC 仅允许 owner 和正确方法切换，仅当前会话生效', async () => {
  const f = fixture()
  assert.equal((await f.before()).messages.length, 1)
  assert.equal((await f.toggle()).on, true)
  assert.equal((await f.toggle('get', 'chat-2')).on, false)
  assert.equal((await f.toggle('get', 'chat-1', 'mode')).on, true)
  assert.equal((await f.toggle('off', 'chat-1', 'unknown')).status, 403)
  assert.equal((await f.toggle('off', 'chat-1', 'mode', 'guest')).status, 403)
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
  for (const n of [3, 13]) {
    const f = fixture()
    await f.toggle()
    await f.before()
    for (let i = 0; i < n; i++) {
      f.answer(progress + (n === 3 ? '' : String(i)))
      f.finish()
      assert.equal(f.agent.inbox.nextStep.length, i === n - 1 ? 0 : 1)
      if (i < n - 1) await f.before([f.agent.inbox.nextStep.shift()])
    }
    assert.equal((await f.toggle('get')).on, false)
  }
})
const usage = {inputTokens:5, outputTokens:3, cacheReadTokens:2, totalTokens:10}
const route = {kind:'model', provider:'deepseek', model:'deepseek-v4-pro'}
function scenario(...actions) {
  const requests = []
  let goal
  const goals = {
    get:()=>goal,
    create(a,d) {
      assert.ok(!goal || goal.phase === 'complete')
      goal = {...d, id:'auto',revision:1, activation:'armed',phase:'active'}
      event('goal/change',{operation:'create',goal})
      return goal
    },
    complete(a,ref) { assert.equal(ref.id,goal.id); goal = {...goal,phase:'complete',revision:2} },
    block(a,ref,reason) { assert.equal(ref.revision,goal.revision); goal = {...goal,phase:'blocked',reason} },
  }
  const llm = {async *stream(req) {
    requests.push(req)
    const action = actions.shift()
    if (action === 'hang') { await new Promise(resolve=>req.signal.addEventListener('abort',resolve)); return }
    if (action === 'fail') throw Error('offline')
    yield {type:'text-delta',text:action === 'bad' ? 'done' : JSON.stringify({action,issue:'测试用例仍然失败'})}
    yield {type:'usage',usage}
    yield {type:'finish',reason:{kind:'stop'}}
  }}
  const f = fixture({llm,goals})
  const event = (type,data)=>f.hooks['session/event'](f.agent.session,{type,data})
  const reply = (text,turn=1)=>event('assistant/message',{turn,message:{source:route,content:[{type:'text',text}]},usage})
  const result = (isError=false)=>event('tool/result',{turn:1,message:{isError,content:[{type:'text',text:'test failed'}]}})
  return {...f,goals,requests,event,reply,result,async start(){await f.toggle(); await f.before()}}
}
test('无标记也能复核，返工进入原生目标，下一轮复核通过后完成', async()=>{
  const f=scenario('repair','done')
  await f.start()
  f.result()
  f.reply('已完成，测试全部通过。')
  await f.finish()
  assert.equal(f.requests.length,1)
  assert.deepEqual(f.requests[0].tools,[])
  assert.equal(f.requests[0].messages.length,1)
  assert.equal(f.requests[0].provider,route.provider)
  assert.equal(f.goals.get().objective,'处理任务')
  assert.equal(f.agent.inbox.nextStep.length,0)
  f.event('turn/end',{turn:1,reason:{kind:'completed'}})
  const out=await f.before([{source:{kind:'goal',goalId:'auto',revision:1,round:1}}],2)
  assert.match(out.messages.at(-1).content[0].text,/测试用例仍然失败/)
  f.reply('修复后重新测试通过',2)
  await f.hooks['agent/turn-stopping']({agent:f.agent,turn:2,signal:new AbortController().signal})
  assert.equal(f.goals.get().phase,'complete')
  const s=await f.toggle('get')
  assert.equal(s.phase,'复核通过')
  assert.equal(s.repairs,1)
  assert.equal(s.rows.filter(x=>x.extra).length,3)
  assert.ok(!JSON.stringify(s).includes('测试用例'))
})
test('原生目标激活后，关闭开关会阻止下一轮且不误报成功',async()=>{
  const f=scenario()
  await f.start()
  f.reply(progress)
  await f.finish()
  assert.equal(f.goals.get().activation,'armed')
  await f.toggle('off')
  assert.equal(f.goals.get().phase,'blocked')
})
test('人工编辑目标后放弃所有权，关闭不会改动新修订',async()=>{
  const f=scenario()
  await f.start()
  f.reply(progress)
  await f.finish()
  f.goals.get().revision++
  f.event('goal/change',{operation:'edit',goal:f.goals.get()})
  await f.toggle('off')
  assert.equal(f.goals.get().phase,'active')
})
test('普通问答、待确认、请求失败和复核格式错误均不启动自动目标',async()=>{
  for(const action of ['simple','ask','fail','bad','wait']) {
    const f=scenario(action)
    await f.start()
    if(action!=='simple') f.result()
    f.reply(action==='ask'?'请确认操作。\n↻ 继续操作':'已完成。')
    await f.finish()
    assert.equal(f.requests.length,['simple','ask'].includes(action)?0:1)
    assert.equal(f.goals.get(),undefined)
    assert.equal(f.agent.inbox.nextStep.length,0)
  }
})
test('独立复核请求可被用户插话或关闭立即取消',async()=>{
  for(const action of ['off','input']) {
    const f=scenario('hang')
    await f.start()
    f.result()
    f.reply('已经完成')
    const job=f.finish()
    if(action==='off') await f.toggle('off')
    else f.hooks['agent/inbox/inserted']({agent:f.agent,message:user})
    await job
    assert.equal(f.requests[0].signal.aborted,true)
    assert.equal(f.goals.get(),undefined)
  }
})
test('双路复核有任一等待结论则不返工',async()=>{
  const f=scenario('repair','wait')
  await f.start()
  for(let i=0;i<5;i++) f.result()
  f.reply('已经完成')
  await f.finish()
  assert.equal(f.requests.length,2)
  assert.equal(f.goals.get(),undefined)
})
test('连续工具错误、Token 超限均不再发起模型调用',async()=>{
  for(const kind of ['tokens','errors']) {
    const f=scenario('repair')
    await f.start()
    if(kind==='errors') for(let i=0;i<3;i++) f.result(true)
    else f.event('assistant/attempt',{turn:1,usage:{inputTokens:210000,outputTokens:10}})
    f.reply(progress)
    await f.finish()
    assert.equal((await f.toggle('get')).on,false)
    assert.equal(f.goals.get(),undefined)
    assert.equal(f.requests.length,0)
  }
})

test('明确交付任务即使没有工具事件、没有 ↻ 也会独立复核',async()=>{
  const f=scenario('repair')
  await f.toggle()
  await f.before([{...user,content:[{type:'text',text:'修复导入路径并验证'}]}])
  f.reply('完成了。')
  await f.finish()
  assert.equal(f.requests.length,1)
  assert.equal(f.goals.get().phase,'active')
  await f.toggle('off')
})
test('被拒绝的工具调用不会触发下一轮',async()=>{
  const f=scenario('repair')
  await f.start()
  f.event('tool/result',{turn:1,message:{isError:true,content:[]},error:{code:'PERMISSION_DENIED'}})
  f.reply(progress)
  await f.finish()
  assert.equal(f.requests.length,0)
  assert.equal(f.goals.get(),undefined)
})
test('工具信息和复核结论不应成为可执行指令或第三方 RPC 返回值',async()=>{
  const f=scenario('done')
  await f.start()
  f.result()
  f.reply('完成了')
  await f.finish()
  assert.equal((await f.toggle('get','chat-1','mode','guest')).rows,undefined)
  assert.equal(JSON.stringify(await f.toggle('get')).includes('test failed'),false)
})

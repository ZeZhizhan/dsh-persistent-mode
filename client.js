// Generated from src/ui.js by npm run build. Commit this file for direct installation.
window.__ModuleLoader__.load({id:"dsh-persistent-mode",factory(require){
const { createElement: h, Fragment, useState, useRef, useEffect } = require('react')
const css = `
.dpm-toggle.dpm-toggle{width:29px;height:29px;display:inline-grid;place-items:center;flex:none;cursor:pointer;color:var(--dsw-alias-label-secondary,#66707d);background:transparent;border:1px solid var(--dsw-alias-border-l2,#dde2eb);padding:0;border-radius:50% !important;transition:background .13s,color .13s;position:relative}
.dpm-toggle.dpm-toggle:hover{background:color-mix(in srgb,currentColor 9%,transparent)}.dpm-toggle.dpm-toggle[aria-pressed=true]{background:#326eea;border-color:#326eea;color:white;box-shadow:0 0 0 2px #326eea18}.dpm-toggle:focus-visible{outline:2px solid #659afa;outline-offset:2px}.dpm-toggle:disabled{cursor:wait;opacity:.65}.dpm-toggle svg{display:block;pointer-events:none}
@media(prefers-reduced-motion:reduce){.dpm-toggle{transition:none}}
`
async function mode(id, action) {
  const res = await fetch('/api/dsh-persistent-mode', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Dsh-Persistent': '1' },
    redirect: 'error',
    cache: 'no-store',
    body: JSON.stringify({ id, action }),
  })
  const data = await res.json()
  if (!res.ok || typeof data.on !== 'boolean') throw Error(data.error || '持续推理暂不可用，请重启 Harness。')
  return data.on
}
function Toggle({ id, useSession, useProjection, notice }) {
  const [on, setOn] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    version = useRef(0),
    lock = useRef(false)
  const plan = useProjection('plan'),
    goal = useProjection('goal'),
    sub = useSession((s) => s.subagent != null),
    running = useSession((s) => s.running)
  useEffect(() => {
    let live = true
    async function read() {
      if (lock.current) return
      const ticket = ++version.current
      try {
        const v = await mode(id, 'get')
        if (live && ticket === version.current) {
          setOn(v)
          setError('')
        }
      } catch {
        if (live && ticket === version.current) setError('持续推理服务暂未就绪，点击重试')
      }
    }
    read()
    window.addEventListener('focus', read)
    return () => {
      live = false
      window.removeEventListener('focus', read)
    }
  }, [id, running])
  if (sub) return null
  async function toggle() {
    if (lock.current) return
    if (!on && (plan?.active || plan?.pending)) {
      notice('先退出计划模式再开启持续推理。')
      return
    }
    if (!on && goal?.goal && goal.goal.phase !== 'complete') {
      notice('请先处理当前会话的原生目标。')
      return
    }
    lock.current = true
    version.current++
    setBusy(true)
    setError('')
    setOn(!on)
    try {
      setOn(await mode(id, on ? 'off' : 'on'))
    } catch (e) {
      setOn(on)
      setError('切换失败，点击重试')
      notice(e.message || '切换失败，请重试。')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const title =
    error ||
    (on
      ? '持续推理已开启 · 模型自主决定何时结束，再点关闭'
      : '开启持续推理 · 当前对话后续消息生效，自动续跑会消耗 Token')
  return h(
    Fragment,
    null,
    h('style', null, css),
    h(
      'button',
      {
        type: 'button',
        className: 'dpm-toggle',
        title,
        'aria-label': '持续推理',
        'aria-pressed': on,
        disabled: busy,
        onMouseDown: (e) => e.preventDefault(),
        onClick: toggle,
      },
      h(
        'svg',
        {
          width: 18,
          height: 18,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.95,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', {
          d: 'M12 12C9.3 8.6 8.1 6.9 5.8 6.9a5.1 5.1 0 1 0 0 10.2C10.6 17.1 13.4 6.9 18.2 6.9a5.1 5.1 0 0 1 0 10.2C15.9 17.1 14.7 15.4 12 12Z',
        }),
      ),
    ),
  )
}
return {
  inject: ['slots', 'sessions', 'conversation'],
  apply(ctx) {
    ctx.slots.inject('conversation.input.right', () =>
      ctx.slots.register(
        {
          name: 'conversation.input.right',
          id: 'persistent-mode',
          order: 99,
          inject: (id) => ({
            notifyMode: (text) => {
              const binding = ctx.sessions.binding(id)
              if (binding) ctx.conversation.input.for(binding.ctx).notify('error', text)
            },
          }),
        },
        function Entry(p) {
          return h(Toggle, {
            key: p.sessionId,
            id: p.sessionId,
            useSession: p.useSession,
            useProjection: p.useProjection,
            notice: p.notifyMode,
          })
        },
      ),
    )
  },
}
}})

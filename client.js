// Generated from src/ui.js by npm run build. Commit this file for direct installation.
window.__ModuleLoader__.load({id:"dsh-zezhizhan-persistent-mode",factory(require){
// Price order: uncached input, output, cache read, cache write per million tokens.
const catalog = {}
const book = (key, label, currency = 'CNY') => (catalog[key] = { label, currency, models: {} })
const ds = book('deepseek', 'DeepSeek 官方 API'),
  ali = book('aliyun', '阿里云百炼 · 北京'),
  kimi = book('moonshot', 'Kimi 国内 API'),
  claude = book('anthropic', 'Anthropic', 'USD'),
  google = book('google', 'Google Gemini', 'USD'),
  oa = book('openai', 'OpenAI', 'USD')
function put(group, names, tiers, clock = 'flat') {
  for (const id of names.split(' '))
    group.models[id] = { tiers: typeof tiers[0] === 'number' ? [[Infinity, ...tiers]] : tiers, clock }
}
put(
  ds,
  'deepseek-flash deepseek-v4-flash deepseek-v4-flash-vision-exp deepseek-v4.1-flash-1214',
  [2, 8, 0.04, null],
  'ds',
)
put(ds, 'deepseek-v4-pro deepseek-v4-pro-0813', [9, 27, 0.3, null], 'ds')
put(ali, 'deepseek-v4.1-flash deepseek-v4.1-flash-1017 deepseek-v4.1-flash-1214', [2, 8, 0.04, null], 'ali')
put(ali, 'deepseek-v4-pro-0813', [9, 27, 0.9, null], 'ali')
put(ali, 'deepseek-v4-flash-0731', [3, 9, 0.3, null], 'ali')
put(ali, 'deepseek-v4-pro', [12, 24, null, null])
for (const [names, tiers] of [
  [
    'qwen3.7-plus qwen3.7-plus-2026-05-26',
    [
      [256, 2, 8],
      [1000, 6, 24],
    ],
  ],
  [
    'qwen3.6-plus qwen3.6-plus-2026-04-02',
    [
      [256, 2, 12],
      [1000, 8, 48],
    ],
  ],
  [
    'qwen3.5-plus qwen3.5-plus-2026-02-15 qwen3.5-plus-2026-04-20',
    [
      [128, 0.8, 4.8],
      [256, 2, 12],
      [1000, 4, 24],
    ],
  ],
  [
    'qwen3.7-flash qwen3.7-flash-2026-07-15',
    [
      [32, 0.2, 0.8],
      [256, 0.6, 2.4],
      [1000, 1.2, 4.8],
    ],
  ],
  [
    'qwen3.6-flash qwen3.6-flash-2026-04-16',
    [
      [256, 1.2, 7.2],
      [1000, 4.8, 28.8],
    ],
  ],
  [
    'qwen3.5-flash qwen3.5-flash-2026-02-23',
    [
      [128, 0.2, 2],
      [256, 0.8, 8],
      [1000, 1.2, 12],
    ],
  ],
  [
    'qwen-flash qwen-flash-2025-07-28',
    [
      [128, 0.15, 1.5],
      [256, 0.6, 6],
      [1000, 1.2, 12],
    ],
  ],
  [
    'qwen3-coder-flash qwen3-coder-flash-2025-07-28',
    [
      [32, 1, 4],
      [128, 1.5, 6],
      [256, 2.5, 10],
      [1000, 5, 25],
    ],
  ],
])
  put(
    ali,
    names,
    tiers.map(([k, i, o]) => [k * 1000, i, o, i * 0.2, i * 1.25]),
  )
put(ali, 'glm-5.4 glm-5.3 glm-5.2', [8, 28, null, null])
put(ali, 'glm-5.2-fast-preview', [16, 56, null, null])
put(ali, 'glm-5', [
  [32000, 4, 18, null, null],
  [198000, 6, 22, null, null],
])
put(ali, 'kimi-k3.1-pro', [13, 68, 1.3, null])
put(ali, 'kimi-k3.1-pro-prime', [26, 136, 1.3, null])
put(ali, 'kimi-k3', [20, 100, 2, null])
put(ali, 'kimi-k2.6 kimi-k2.7-code', [6.5, 27, 1.3, null])
put(ali, 'kimi-k2.5', [4, 21, 0.8, null])
put(ali, 'qwen4-max', [10, 30, null, null])
put(ali, 'qwen3.8-max qwen3.8-max-0902', [12, 36, null, null])
put(ali, 'qwen3.8-flash', [0.8, 2.7, null, null])
put(ali, 'qwen-max', [2.4, 9.6, null, null])
put(
  ali,
  'qwen-plus qwen-plus-2025-12-01',
  [
    [128000, 0.8, 2, 0.16, 1],
    [256000, 2.4, 20, 0.48, 3],
    [1000000, 4.8, 48, 0.96, 6],
  ],
  'qwen',
)
put(kimi, 'kimi-k3.1-pro', [13, 68, 1.3, 13])
put(kimi, 'kimi-k3.1-pro-highspeed', [26, 136, 1.3, 26])
put(kimi, 'kimi-k3', [20, 100, 2, 20])
put(claude, 'claude-sonnet-4-6 claude-sonnet-4-5 claude-sonnet-4-5-20250929', [3, 15, 0.3, 3.75])
put(claude, 'claude-sonnet-5', [2, 10, 0.2, 2.5])
put(claude, 'claude-haiku-4-5 claude-haiku-4-5-20251001', [1, 5, 0.1, 1.25])
put(claude, 'claude-opus-4-6 claude-opus-4-5', [5, 25, 0.5, 6.25])
put(google, 'gemini-2.5-flash-lite', [0.1, 0.4, 0.01, null])
put(google, 'gemini-3.1-flash-lite', [0.25, 1.5, 0.025, null])
put(oa, 'gpt-5.4', [[272000, 2.5, 15, 0.25, null]])
put(oa, 'gpt-5.2', [1.75, 14, 0.175, null])
put(oa, 'gpt-5.4-mini', [0.75, 4.5, 0.075, null])
put(oa, 'gpt-5.4-nano', [0.2, 1.25, 0.02, null])
const aliases = {
  deepseek: 'deepseek',
  'deepseek-api': 'deepseek',
  'deepseek-official': 'deepseek',
  'deepseek-api-key': 'deepseek',
  'deepseek-account': 'deepseek',
  aliyun: 'aliyun',
  alibaba: 'aliyun',
  'aliyun-bailian': 'aliyun',
  'alibaba-cn': 'aliyun',
  'alibaba-cloud': 'aliyun',
  dashscope: 'aliyun',
  'dashscope-cn': 'aliyun',
  bailian: 'aliyun',
  qwen: 'aliyun',
  阿里云: 'aliyun',
  阿里云百炼: 'aliyun',
  百炼: 'aliyun',
  anthropic: 'anthropic',
  claude: 'anthropic',
  google: 'google',
  gemini: 'google',
  openai: 'openai',
  moonshot: 'moonshot',
  kimi: 'moonshot',
  'moonshot-cn': 'moonshot',
}
const idOf = (r) => JSON.stringify([r.p, r.m])
function bookOf(p) {
  const k = String(p).trim().toLowerCase()
  return Object.hasOwn(aliases, k) ? aliases[k] : ''
}
const holidays = [
  [20260101,20260103], [20260215,20260223], [20260404,20260406], [20260501,20260505],
  [20260619,20260621], [20260925,20260927], [20261001,20261007],
]
const schedules = {
  ds: { days: 'weekdays', windows: [[540,720],[840,1080]] },
  ali: { days: 'daily', windows: [[480,1320]] },
}
const cnOffset = 8 * 3600000
function periodAt(schedule, at) {
  if (!schedule) return 'flat'
  const cn = new Date(at + cnOffset)
  if (schedule.days === 'weekdays') {
    const day = cn.getUTCDay()
    const date = cn.getUTCFullYear()*10000 + (cn.getUTCMonth()+1)*100 + cn.getUTCDate()
    if (day === 0 || day === 6 || holidays.some(([a,b]) => a <= date && date <= b)) return 'off'
  }
  const m = cn.getUTCHours()*60 + cn.getUTCMinutes()
  const high = schedule.windows.some(([a,b]) => a < b ? m >= a && m < b : m >= a || m < b)
  return high ? 'peak' : 'off'
}
function selectRates(at, label, currency, rates, schedule, offRates) {
  if (!schedule) return { rates, label, currency, period: 'flat' }
  if (!Number.isFinite(at) || !offRates) return null
  const period = periodAt(schedule,at)
  return { label: label+' · '+periodLabels[period], currency, period, schedule,
    peakRates: rates, offRates, rates: period === 'peak' ? rates : offRates }
}
function tariff(row, config = {}) {
  const override = config.prices?.[idOf(row)]
  if (override?.rates) {
    return selectRates(row.at, '自定义', override.currency, override.rates, override.schedule, override.offRates)
  }
  const key = override?.book || bookOf(row.p),
    group = catalog[key],
    id = (override?.model || row.m || '').trim().toLowerCase()
  if (!group?.models || !Object.hasOwn(group.models, id)) return null
  const entry = group.models[id],
    u = row.u || [0, 0, 0, 0, 0],
    count = u[0] + u[2] + u[3]
  const index = entry.tiers.findIndex((t) => count <= t[0])
  if (index < 0) return null
  const rates = entry.tiers[index].slice(1)
  let extra = entry.tiers.length > 1 ? ' · 第' + (index + 1) + '档' : ''
  if (entry.clock === 'qwen') {
    if (row.thinking || u[4] > 0) rates[1] = [8, 24, 64][index]
    extra += row.thinking || u[4] > 0 ? ' · 思考' : ' · 普通'
  }
  const schedule = schedules[entry.clock]
  return selectRates(row.at, group.label+extra, group.currency, rates, schedule,
    schedule && rates.map(n => n == null ? null : n/2))
}
// A rate has at most 6 decimal places. One accounting unit is 10^-12 CNY or USD.
function charge(row, settings) {
  const t = tariff(row, settings)
  if (!row.u) return { reason: '缺用量' }
  if (!t) return { reason: '待定价' }
  let value = 0n
  for (let i = 0; i < 4; i++) {
    if (!row.u[i]) continue
    if (t.rates[i] == null) return { reason: ['缺输入价', '缺输出价', '缺缓存读价', '缺缓存写价'][i] }
    value += BigInt(row.u[i]) * BigInt(Math.round(t.rates[i] * 1e6))
  }
  return { ...t, value }
}
function formatPrice(n, c, places = 6) {
  const sign = c === 'USD' ? '$' : '¥',
    unit = 10n ** BigInt(12 - places),
    v = (n + unit / 2n) / unit
  if (n > 0n && !v) return '<' + sign + '0.' + '0'.repeat(places - 1) + '1'
  const text = String(v).padStart(places + 1, '0')
  return sign + text.slice(0, -places) + '.' + text.slice(-places)
}
function totals(rows, settings) {
  const cash = {}, periods = {},
    u = [0, 0, 0, 0, 0]
  let unknown = 0,
    missing = 0
  for (const row of rows) {
    if (row.u) row.u.forEach((n, i) => (u[i] += n))
    else missing++
    const t = charge(row, settings)
    if (t.reason) unknown++
    else {
      cash[t.currency] = (cash[t.currency] || 0n) + t.value
      const group = periods[t.period] ??= { cash: {}, count: 0 }
      group.count++
      group.cash[t.currency] = (group.cash[t.currency] || 0n) + t.value
    }
  }
  return { cash, periods, u, missing, unknown, count: rows.length }
}
function cashText(stat, places = 6) {
  const text = Object.entries(stat.cash)
    .map(([c, v]) => formatPrice(v, c, places))
    .join(' + ')
  return text ? text + (stat.unknown ? ' *' : '') : stat.missing ? '缺用量' : stat.unknown ? '待定价' : '—'
}

const { createElement: h, Fragment, useState, useRef, useEffect } = require('react')
const css = `
.dpm-toggle.dpm-toggle{width:29px;height:29px;display:inline-grid;place-items:center;flex:none;cursor:pointer;color:var(--dsw-alias-label-secondary,#66707d);background:transparent;border:1px solid var(--dsw-alias-border-l2,#dde2eb);padding:0;border-radius:50% !important;transition:background .13s,color .13s;position:relative}
.dpm-toggle.dpm-toggle:hover{background:color-mix(in srgb,currentColor 9%,transparent)}.dpm-toggle.dpm-toggle[aria-pressed=true]{background:#326eea;border-color:#326eea;color:white;box-shadow:0 0 0 2px #326eea18}.dpm-toggle:focus-visible{outline:2px solid #659afa;outline-offset:2px}.dpm-toggle:disabled{cursor:wait;opacity:.65}.dpm-toggle svg{display:block;pointer-events:none}
@media(prefers-reduced-motion:reduce){.dpm-toggle{transition:none}}
`
async function mode(connection, id, action) {
  const result = await connection.rpc.call('/dsh-zezhizhan-persistent-mode', 'mode', {id,action})
  if (!result.ok || typeof result.value?.on !== 'boolean')
    throw Error(result.error?.message || '持续推理暂不可用，请重启 Harness。')
  return result.value
}
function describe(v) {
  if (!v?.phase) return ''
  const lines = [v.phase + ' · ' + v.seconds + ' 秒 · 续跑 ' + v.round + ' · 复核 ' + v.reviews + ' · 返工 ' + v.repairs]
  if (v.rows?.length) {
    const rows = v.rows.filter(r => r.extra)
    const n = rows.reduce((total,r) => total + (r.u || []).slice(0,4).reduce((a,b)=>a+b,0),0)
    let cost = '待定价'
    try {
      const prefs = JSON.parse(localStorage.getItem('dsh-chat-meter.v1') || '{}')
      cost = cashText(totals(rows,prefs))
    } catch {}
    if (rows.length) lines.push('续跑与复核合计约 ' + cost + ' · ' + n.toLocaleString() + ' Token' +
      (v.truncated || rows.some(r=>!r.u) ? '（部分用量缺失）' : ''))
  }
  return lines.join('\n')
}
function Toggle({ connection, id, useSession, useProjection, notice }) {
  const [detail,setDetail] = useState(null),
    [on, setOn] = useState(false),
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
        const v = await mode(connection, id, 'get')
        if (live && ticket === version.current) {
          setOn(v.on)
          setDetail(v)
          setError('')
        }
      } catch {
        if (live && ticket === version.current) setError('持续推理服务暂未就绪，点击重试')
      }
    }
    read()
    const timer = on ? window.setInterval(read, running ? 2200 : 10000) : null
    window.addEventListener('focus', read)
    return () => {
      live = false
      window.clearInterval(timer)
      window.removeEventListener('focus', read)
    }
  }, [id, running, on])
  if (sub || connection?.isLoopback === false) return null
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
      const v = await mode(connection, id, on ? 'off' : 'on')
      setOn(v.on)
      setDetail(v)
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
      ? '持续推理已开启 · 需要时自动复核和返工，再点关闭'
      : '开启持续推理 · 当前对话后续消息生效，续跑和独立复核会消耗 Token')
  return h(
    Fragment,
    null,
    h('style', null, css),
    h(
      'button',
      {
        type: 'button',
        className: 'dpm-toggle',
        title: [title, describe(detail)].filter(Boolean).join('\n'),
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
  inject: ['slots', 'sessions', 'conversation', 'connection'],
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
            connection: ctx.connection,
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

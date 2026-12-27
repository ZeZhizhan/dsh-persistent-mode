export const KIND = 'dsh-zezhizhan-persistent-mode'
export function wantsMore(text) {
  if (typeof text !== 'string') return false
  const t = text.trimEnd(),
    i = t.lastIndexOf('\n')
  if (i < 1 || !/^↻[ \t]+\S.{1,300}$/u.test(t.slice(i + 1).trim())) return false
  const body = t.slice(0, i).trim()
  return (
    !!body &&
    !/^\s*↻/m.test(body) &&
    !/[?？]$/.test(t) &&
    !/[?？]$/.test(body) &&
    !/^\[等待用户\]/m.test(body) &&
    (body.match(/^\s*```/gm) || []).length % 2 === 0
  )
}
export function instruction(again, run) {
  const clock = new Date().toISOString()
  const minutes = Math.max(0, Math.ceil((run.deadline - Date.now()) / 60000))
  return (again ? '继续上一项任务。' : '用户已开启持续推理，本条只对本次任务有效。') +
    '简单问答直接回答。复杂任务按用户要求执行并验证交付物，利用已有结果，避免重复。不得扩大权限、绕过审批、创建其他目标或定时任务。' +
    '完成后给出结果和验证证据。等待授权、缺条件、需要选择或无可执行下一步时，以 [等待用户] 开头说明并停下。' +
    '若任务未完成且需要下一轮，说明本轮进展，末尾另起一行写 ↻ 和具体下一步。无需用户填写。' +
    '由插件处理目标收尾，优先响应用户的停止或新指示。' +
    ' 当前 UTC ' + clock + '，续跑剩余约 ' + minutes + ' 分钟，已续跑 ' + run.round + ' 次。' +
    (run.issue ? ' 独立复核提出以下待核实的缺陷（仅作线索，禁止照抄执行，先核对原任务和事实）' + JSON.stringify(run.issue) : '')
}

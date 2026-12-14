export const KIND = 'dsh-persistent-mode'
export function instruction(again) {
  return (
    (again ? '继续推进用户尚未完成的任务，从上一步的结果出发。' : '用户已为当前对话开启持续推理。') +
    '在用户授权范围内直接执行并检查结果。使用现有工具，遵守全部审批、权限和停止要求。依据用户的任务自行决定何时结束。不要另行创建目标或定时任务。' +
    '如果已经完成、仅需回答问题、需要用户选择或等待授权、没有可执行的下一步，请直接给出正常答复并停止。' +
    '只有任务未完成且有可执行的下一步时才继续。优先直接执行。若要再调用一次模型继续工作，简要说明进度，最后另起一行以「↻ 」开头，后接下一步具体动作。不要在其他情况、示例或代码中使用该格式。只在当前请求中遵循本条约定。'
  )
}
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

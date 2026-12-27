import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import pkg from '../package.json' with { type: 'json' }
import { apply, inject } from '../index.js'

const root = new URL('../', import.meta.url)
const read = (file) => readFileSync(new URL(file, root), 'utf8')

test('包入口、图标与 Cordis 注册名称一致', () => {
  assert.equal(typeof apply, 'function')
  assert.deepEqual(inject, ['agents', 'connection', 'goals', 'llm'])
  for (const file of [...Object.values(pkg.exports), pkg.dsh.bundle.patch, ...pkg.files]) {
    assert.ok(existsSync(new URL(file, root)), file)
  }
  assert.ok(read(pkg.dsh.bundle.patch).includes(`name: ${pkg.name}`))
})

test('浏览器入口加载到模型选择器旁的插槽', () => {
  let module, slot
  const load = (value) => { module = value }
  runInNewContext(read(pkg.exports['./client']), { window: { __ModuleLoader__: { load } } })
  assert.equal(module.id, pkg.name)
  const plugin = module.factory((id) => { assert.equal(id, 'react'); return {} })
  plugin.apply({ slots: {
    inject(name, register) { assert.equal(name, 'conversation.input.right'); register() },
    register(options, component) { slot = options; assert.equal(typeof component, 'function') },
  } })
  assert.equal(slot.name, 'conversation.input.right')
  assert.equal(slot.id, 'persistent-mode')
})
test('发行包使用独立包名，无构建钩子，运行入口均被打包',()=>{
  assert.equal(pkg.name,'dsh-zezhizhan-persistent-mode')
  assert.equal(pkg.repository.url,'git+https://github.com/ZeZhizhan/dsh-persistent-mode.git')
  assert.ok(!pkg.private)
  for(const key of ['prepare','install','postinstall','preinstall','prepack']) assert.equal(pkg.scripts[key],undefined)
  for(const file of ['client.js','index.js','src/policy.js','src/host.js','src/review.js','cordis.patch.yml']) assert.ok(pkg.files.includes(file))
})

test('客户端开关通过原生 RPC 切换并使用计费插件的自定义费率',async()=>{
  let module, entry, index=0
  const values=[], calls=[]
  const prices={'["custom","test"]':{currency:'CNY',rates:[1,3,0,0]}}
  const react={
    createElement:(type,props,...children)=>typeof type==='function'?type(props):{type,props,children},
    Fragment:'fragment',useRef:value=>({current:value}),useEffect(){},
    useState(initial){const k=index++; if(!(k in values))values[k]=initial;return [values[k],v=>{values[k]=v}]},
  }
  runInNewContext(read('client.js'),{window:{__ModuleLoader__:{load:m=>{module=m}}},
    localStorage:{getItem:key=>{assert.equal(key,'dsh-chat-meter.v1');return JSON.stringify({prices})}}})
  const connection={rpc:{async call(path,method,{id,action}){
    calls.push([path,method,id,action]); return {ok:true,value:{on:action==='on',phase:'复核通过',
      round:1,seconds:1,reviews:1,repairs:0,rows:[{p:'custom',m:'test',u:[100,100,0,0,0],extra:true}]}}
  }}}
  module.factory(()=>react).apply({connection,slots:{inject:(_,fn)=>fn(),register:(_,fn)=>{entry=fn}}})
  function render(){
    index=0
    return entry({sessionId:'test',useSession:f=>f({}),useProjection:()=>null}).children[1].props
  }
  await render().onClick()
  assert.equal(render()['aria-pressed'],true)
  assert.match(render().title,/¥0\.000400/)
  await render().onClick()
  assert.equal(render()['aria-pressed'],false)
  assert.deepEqual(calls,['on','off'].map(action=>['/'+pkg.name,'mode','test',action]))
})

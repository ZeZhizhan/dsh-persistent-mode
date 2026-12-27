import { Readable } from 'node:stream'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { apply } from '../index.js'

// Run against a directory containing the DSH dependencies, without starting a profile.

const library=(name,file='index.js')=>process.argv[3]?resolve(process.argv[3],name,'lib',file):resolve(process.argv[2],'node_modules','@deepseek-ai',name,'lib',file)
const load=(name,file)=>import(pathToFileURL(library(name,file)))
const {GoalService,applyGoalProjection,goalProjectionDefinition}=await load('dsh-goal')
const driver=await load('dsh-goal-round-driver')
const hooks={}, clean=[], emit=(key,...args)=>{for(const fn of hooks[key]||[]) fn(...args)}
let state=goalProjectionDefinition.init(), route, client
const session={id:'demo',header:{},seq:0,append(type,data){
  const event={type,data,seq:this.seq++,time:Date.now()}
  state=applyGoalProjection(state,event)
  assert.equal(state.failure,null)
  emit('session/event',this,event)
  return event
}}
const a={id:session.id,session,status:'running',inbox:{nextTurn:[],nextStep:[]},
  followup(message){
    this.inbox.nextTurn.push(message)
    emit('agent/inbox/inserted',{agent:this,message})
  }}
const ctx={
  events:{dispatch(_,args){emit(args[1],args[2]); return []}},
  agents:{get:id=>id===a.id?a:null,list:()=>[a],withoutInitiator:fn=>fn()},
  fiber:{state:2},get:()=>undefined,emit,
  sessions:{flush:async()=>{}},logger:{warn:s=>{throw Error(s)}},
  effect:fn=>{const x=fn();clean.push(x?.next?x.next().value:x)},
  on:(k,fn)=>(hooks[k]??=[]).push(fn),webServer:{register:r=>{route=r}},
  llm:{async *stream(){
    yield {type:'text-delta',text:'{"action":"done"}'}
    yield {type:'finish',reason:{kind:'stop'}}
  }}
}
ctx.goals=Object.create(GoalService.prototype,{
  ctx:{value:ctx},runtimeStates:{value:new WeakMap()},
  goalProjectionHandle:{value:{stateOf:()=>state}},resolved:{value:{defaultMaxGoalRounds:12}},
})
const {HostConnectionService}=await load('dsh-client-connection')
const {installConnection}=await load('dsh-client-connection','client.node.js')
const owner={get:()=>ctx.webServer,effect:fn=>fn()}
ctx.connection=Object.create(HostConnectionService.prototype,{ctx:{value:owner}})
installConnection({provide:(_,c)=>{client=c}},{transport:{ownsHost:true,fetch:async(path,init)=>{
  assert.equal(route.auth,'required')
  assert.equal('/'+path,route.path+'/mode')
  const request=Object.assign(Readable.from([Buffer.from(init.body)]),init,{url:'/'+path})
  const chunks=[]
  let status,headers
  const response={on(){},writeHead(s,h){status=s;headers=h},write(c){chunks.push(c);return true},end(){}}
  await route.handler(request,response,{principal:{kind:'owner'}})
  return new Response(Buffer.concat(chunks),{status,headers})
}}})
driver.apply(ctx)
apply(ctx)
const signal=new AbortController().signal
const pre=async(turn,messages)=>{
  const step=i=>hooks['agent/pre-step'][i]?.({agent:a,turn,messages,signal},()=>step(i+1))??{kind:'enter',messages}
  return step(0)
}
const finish=async(turn,text)=>{
  session.append('assistant/message',{turn,message:{source:{provider:'mock',model:'local'},content:[{type:'text',text}]}})
  for(const fn of hooks['agent/turn-stopping'])await fn({agent:a,turn,signal})
  session.append('turn/end',{turn,reason:{kind:'completed'}})
  a.status='idle'
  emit('agent/status',{agent:a,status:'idle'})
  await new Promise(resolve=>setImmediate(resolve))
}
const result=await client.rpc.call('/dsh-zezhizhan-persistent-mode','mode',{id:a.id,action:'on'})
assert.equal(result.value.on,true)
const initial=await pre(1,[{source:{kind:'user'},content:[{type:'text',text:'验证测试'}]}])
assert.equal(initial.messages.length,2)
await finish(1,'已完成第一步。\n↻ 验证结果')
assert.equal(ctx.goals.get(a)?.phase,'active')
assert.equal(a.inbox.nextTurn.length,1)
a.status='running'
const message=a.inbox.nextTurn.shift()
emit('agent/inbox/claimed',{agent:a,message})
const next=await pre(2,[message])
assert.equal(next.kind,'enter')
assert.equal(next.messages.length,2)
assert.ok(next.startsRequestSeries)
session.append('user/message',message)
assert.equal(ctx.goals.get(a).roundsStarted,1)
await finish(2,'验证全部完成。')
assert.equal(ctx.goals.get(a).phase,'complete')
assert.equal(a.inbox.nextTurn.length,0)
for(const fn of clean.reverse()) if(typeof fn==='function') await fn()
console.log('OK: native service, projection replay, round driver, admission and completion')

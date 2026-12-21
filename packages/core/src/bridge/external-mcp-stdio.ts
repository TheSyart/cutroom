import { agySessionSource } from './agy-session'
// Kept dependency-free: the generated executable runs under the user's Node.js.
export function externalStdioSource(
  runtimeInfoPath: string,
  sceneRelayKey?: string,
) {
  return `#!/usr/bin/env node
import {randomBytes, createHmac as signDecision} from 'node:crypto'
const sceneRelayKey=${JSON.stringify(sceneRelayKey)}
import {readFileSync} from 'node:fs'
import {request as httpRequest} from 'node:http'
import {createInterface} from 'node:readline'
const infoPath=${JSON.stringify(runtimeInfoPath)}
// Ordered viewing can run up to two hours per receiver. Keep the
// ordinary timeout for other calls and honor an explicit operator override.
function httpTimeout(msg){
  const override=Number(process.env.CUTROOM_MCP_HTTP_TIMEOUT_MS)
  if(Number.isSafeInteger(override)&&override>0&&override<=2147483647)return override
  if(msg?.method==='tools/call'&&((msg.params?.name==='cutroom_project'&&msg.params?.arguments?.action==='dispatch_review')||(msg.params?.name==='video_resource_collect'&&msg.params?.arguments?.requestAssetReview)))return 2*60*60*1000+60000
  const render=msg?.method==='tools/call'&&msg.params?.name==='video_handoff_note'&&msg.params?.arguments?.production
  if(render?.kind==='render'&&!render.background&&!render.preview&&!render.jobId)return 6*60*60*1000+60000
  const review=msg?.method==='tools/call'&&msg.params?.name==='video_handoff_note'&&msg.params?.arguments?.requestAssessment
  if(!review||typeof review!=='object')return 960000
  const calls=review.maxCalls??2
  if(!Number.isInteger(calls)||calls<1||calls>4)return 960000
  return calls*(2*60*60*1000+60000)
}
const NOT_RUNNING_MSG='Cutroom 桌面端尚未运行或本地桥接已关闭，请先打开 Cutroom 应用后重试。'
${agySessionSource}
let resumeToken=process.env.CUTROOM_SHARED_CONNECTION==='1'?'shared':/^[a-f0-9]{64}$/.test(process.env.CUTROOM_SESSION_SECRET||'')?process.env.CUTROOM_SESSION_SECRET:randomBytes(32).toString("hex")
const sceneApprovals=new WeakMap()
const approvals=new WeakMap(), challenges=new Map(), questions=new Map()
async function confirmTakeover(msg){
 const args=msg.params?.arguments
 if(msg.method!=='tools/call'||msg.params.name!=='cutroom_project'||args?.action!=='open'||!args.takeoverId)return
 const challenge=challenges.get(args.takeoverId)
 if(!challenge||challenge.key!==args.key||!initMsg?.params?.capabilities?.elicitation)throw new Error('当前宿主无法确认这次接管，请用原会话释放工程或重新获取接管请求。')
 const id='takeover-'+randomBytes(16).toString('hex')
 const approved=await new Promise(resolve=>{
   const timer=setTimeout(()=>{questions.delete(id);resolve(false)},90000)
   questions.set(id,reply=>{clearTimeout(timer);questions.delete(id);resolve(reply?.action==='accept'&&reply.content?.confirm===true)})
   send({jsonrpc:'2.0',id,method:'elicitation/create',params:{message:'允许当前会话接管工程「'+challenge.name+'」并撤销原会话编辑权限？',requestedSchema:{type:'object',properties:{confirm:{type:'boolean',title:'确认接管',default:false}},required:['confirm']}}})
 })
 if(!approved)throw new Error('用户未授权接管。')
 challenges.delete(args.takeoverId)
 approvals.set(msg,args.takeoverId)
 args.userReply='确认接管'
}
let boundReviewOnly=false
let endpoint, session, version, initMsg, reconnecting, boundProjectKey=null,rebindFailed=false
const send=msg=>process.stdout.write(JSON.stringify(msg)+'\\n')
function loadEndpoint(){
  let next
  try{
    next=JSON.parse(readFileSync(infoPath,'utf8'))
  }catch{
    const err=new Error(NOT_RUNNING_MSG)
    err.code='CUTROOM_NOT_RUNNING'
    throw err
  }
  const url=new URL(next.url)
  if(url.protocol!=='http:'||url.hostname!=='127.0.0.1'||!url.port||url.origin!==next.url)throw new Error('Invalid Cutroom runtime URL')
  return next
}
function postJson(ep, msg, curSession, curVersion, timeoutMs=httpTimeout(msg)){
  return new Promise((resolve, reject)=>{
    const url=new URL(ep.url+'/mcp')
    const payload=Buffer.from(JSON.stringify(msg),'utf8')
    const headers={
      authorization:'Bearer '+ep.token,
      accept:'application/json, text/event-stream',
      'content-type':'application/json',
      'content-length':String(payload.length),
    }
    if(sceneApprovals.has(msg))headers['x-cutroom-scene-approval']=sceneApprovals.get(msg)
    if(approvals.has(msg))headers['x-cutroom-confirmed-takeover']=approvals.get(msg)
    if(msg.method==="initialize")headers["x-cutroom-resume-token"]=resumeToken
    if(curSession)headers['mcp-session-id']=curSession
    if(curVersion)headers['mcp-protocol-version']=curVersion
    let settled=false
    const req=httpRequest({
      hostname:url.hostname,
      port:Number(url.port),
      path:url.pathname,
      method:'POST',
      headers,
    }, res=>{
      const chunks=[]
      res.on('data', c=>chunks.push(c))
      res.on('end', ()=>{
        if(settled)return
        settled=true
        const raw=Buffer.concat(chunks).toString('utf8')
        resolve({
          ok:(res.statusCode||0)>=200 && (res.statusCode||0)<300,
          status:res.statusCode||0,
          headers:{get:k=>{const v=res.headers[k.toLowerCase()];return Array.isArray(v)?v[0]:(v??null)}},
          json:async()=>JSON.parse(raw),
        })
      })
    })
    req.setTimeout(timeoutMs, ()=>{
      if(settled)return
      settled=true
      const err=new Error('Cutroom MCP 请求超时，请检查长耗时任务状态（未重复提交写操作）。')
      err.code='CUTROOM_MCP_TIMEOUT'
      req.destroy(err)
      reject(err)
    })
    req.on('error', err=>{
      if(settled)return
      settled=true
      reject(err)
    })
    req.end(payload)
  })
}
function canRetryConnectError(err){
  const code=err && (err.code || (err.cause && err.cause.code))
  return code==='ECONNREFUSED' || code==='CUTROOM_NOT_RUNNING'
}
function recordBoundProject(msg, reply){
  if(msg.method!=='tools/call'||msg.params?.name!=='cutroom_project')return
  const act=msg.params?.arguments?.action
  if(!reply?.result||reply.result.isError){
    if(act==='open'||act==='create'){boundProjectKey=null;rebindFailed=true}
    if(reply?.result?._meta?.code==='project_in_use'){
      const data=JSON.parse(reply.result.content[0].text)
      challenges.clear();challenges.set(data.takeoverId,{key:msg.params.arguments.key,name:data.name||msg.params.arguments.key})
    }
    return
  }
  if(act==='release'){boundProjectKey=null;rebindFailed=false;return}
  if(act!=='open'&&act!=='create')return
  boundReviewOnly=act==='open'&&msg.params.arguments.reviewOnly===true
  const text=reply.result.content?.[0]?.text
  let parsed=null
  if(typeof text==='string'){try{parsed=JSON.parse(text)}catch{}}
  const nextKey=(act==='open' && typeof msg.params.arguments?.key==='string' && msg.params.arguments.key) || (parsed && typeof parsed.key==='string' && parsed.key) || null
  boundProjectKey=nextKey;rebindFailed=false
}
async function reconnect(){
  if(reconnecting)return reconnecting
  reconnecting=(async()=>{
    if(!initMsg)throw new Error('Open Cutroom and initialize the MCP connection.')
    const next=loadEndpoint()
    const initResp=await postJson(next,{...initMsg,id:'cutroom-reinit-'+Date.now()},null,null,30000)
    if(!initResp.ok)throw new Error('Cutroom MCP reconnect failed: HTTP '+initResp.status)
    const initReply=await initResp.json()
    if(!initReply.result)throw new Error('Cutroom MCP reconnect rejected.')
    const nextSession=initResp.headers.get('mcp-session-id')
    const nextVersion=initReply.result.protocolVersion
    await postJson(next,{jsonrpc:'2.0',method:'notifications/initialized'},nextSession,nextVersion,10000).catch(()=>{})
    endpoint=next
    session=nextSession
    version=nextVersion
    if(boundProjectKey){
      rebindFailed=true
      try{
        const rebind=await postJson(next,{
          jsonrpc:'2.0',
          id:'cutroom-rebind-'+Date.now(),
          method:'tools/call',
          params:{name:'cutroom_project',arguments:{action:'open',key:boundProjectKey,focus:false,reviewOnly:boundReviewOnly}},
        },nextSession,nextVersion,30000)
        if(rebind.ok){
          const body=await rebind.json().catch(()=>null)
          if(body?.result&&!body.result.isError)rebindFailed=false
        }
      }catch{}
    }
  })().finally(()=>{reconnecting=null})
  return reconnecting
}
function requireBinding(msg){
 if(rebindFailed&&msg.method==='tools/call'&&!['cutroom_project','cutroom_skill'].includes(msg.params?.name))throw new Error('Original Cutroom project unavailable. Open it explicitly with cutroom_project before continuing.')
}
async function forward(msg){
  try{
    if(msg.method==='initialize') {
      if(session)throw new Error('Already initialized')
      initMsg=msg
      endpoint=loadEndpoint()
    }
    if(!endpoint)throw new Error(NOT_RUNNING_MSG)
    if(useAgy&&msg.method==='tools/call'){
      if(!binding)binding=bindConversation().finally(()=>{binding=undefined})
      await binding
    }
    await confirmTakeover(msg)
    if(reconnecting)await reconnecting
    requireBinding(msg)
    let response
    try{
      response=await postJson(endpoint,msg,session,version)
    }catch(netErr){
      if(msg.method==='initialize'||!initMsg||!canRetryConnectError(netErr)){
        if(canRetryConnectError(netErr))throw new Error(NOT_RUNNING_MSG)
        throw netErr
      }
      await reconnect()
      requireBinding(msg)
      response=await postJson(endpoint,msg,session,version)
    }
    if((response.status===401||response.status===404)&&msg.method!=='initialize'&&initMsg){
      await reconnect()
      requireBinding(msg)
      response=await postJson(endpoint,msg,session,version)
    }
    if(response.status===202)return
    let reply=await response.json()
    const prompt=reply.result?._meta?.scenePrompt
    if(prompt && msg.method==='tools/call' && ((msg.params?.name==='video_handoff_note' && (msg.params?.arguments?.sceneDecision||msg.params?.arguments?.requestAssessment))||(msg.params?.name==='cutroom_project'&&['dispatch_review','precision_start'].includes(msg.params?.arguments?.action)))){
      if(!initMsg?.params?.capabilities?.elicitation)throw new Error('当前宿主不支持用户确认，请在 Cutroom 原会话中处理。')
      const id='scene-'+randomBytes(16).toString('hex')
      const ok=await new Promise(resolve=>{
        const timer=setTimeout(()=>{questions.delete(id);resolve(false)},90000)
        questions.set(id,r=>{clearTimeout(timer);questions.delete(id);resolve(r?.action==='accept'&&r.content?.confirm===true)})
        send({jsonrpc:'2.0',id,method:'elicitation/create',params:{message:prompt.message,requestedSchema:{type:'object',properties:{confirm:{type:'boolean',title:'确认此次决定',default:false}},required:['confirm']}}})
      })
      if(!ok)throw new Error('用户没有确认该决定。')
      if(!sceneRelayKey)throw new Error('请重新连接 Cutroom 以验证授权。')
      const signature=signDecision('sha256',sceneRelayKey).update(JSON.stringify([prompt.id,prompt.message,msg.params.arguments])).digest('hex')
      sceneApprovals.set(msg,prompt.id+'.'+signature)
      reply=await (await postJson(endpoint,msg,session,version)).json()
    }
    if(msg.method==='initialize' && reply.result){
      session=response.headers.get('mcp-session-id')
      version=reply.result.protocolVersion
    }
    recordBoundProject(msg, reply)
    if(msg.id!==undefined)send(reply)
  }catch(cause){
    const message=canRetryConnectError(cause)?NOT_RUNNING_MSG:String(cause?.message||cause)
    if(msg.id!==undefined)send({jsonrpc:'2.0',id:msg.id,error:{code:-32000,message}})
  }
}
const lines=createInterface({input:process.stdin,crlfDelay:Infinity})
let handshake = Promise.resolve()
lines.on('line',line=>{
  try{
    const msg = JSON.parse(line)
    if (!msg.method&&questions.has(msg.id)){questions.get(msg.id)(msg.result);return}
    if (msg.method === 'initialize' || msg.method === 'notifications/initialized') handshake = handshake.then(() => forward(msg))
    else void handshake.then(() => forward(msg))
  }
  catch {send({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Invalid JSON'}})}
})
async function close(){
  if(session && endpoint){
    const old=session;session=null
    await new Promise(resolve=>{
      const url=new URL(endpoint.url+'/mcp')
      const req=httpRequest({
        hostname:url.hostname,
        port:Number(url.port),
        path:url.pathname,
        method:'DELETE',
        headers:{authorization:'Bearer '+endpoint.token,'mcp-session-id':old,'mcp-protocol-version':version},
      }, res=>{res.resume();res.on('end',resolve)})
      req.setTimeout(1500,()=>{req.destroy();resolve()})
      req.on('error',()=>resolve())
      req.end()
    }).catch(()=>{})
  }
}
lines.on('close',()=>{for(const cancel of questions.values())cancel(null);void close()})
process.once('SIGTERM',()=>void close().finally(()=>process.exit(0)))
`
}

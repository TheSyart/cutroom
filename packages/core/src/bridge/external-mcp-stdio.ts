// Kept dependency-free: the generated executable runs under the user's Node.js.
export function externalStdioSource(runtimeInfoPath: string) {
  return `#!/usr/bin/env node
import {readFileSync} from 'node:fs'
import {request as httpRequest} from 'node:http'
import {createInterface} from 'node:readline'
const infoPath=${JSON.stringify(runtimeInfoPath)}
const HTTP_TIMEOUT_MS=Number(process.env.CUTROOM_MCP_HTTP_TIMEOUT_MS)||960000
const NOT_RUNNING_MSG='Cutroom 桌面端尚未运行或本地桥接已关闭，请先打开 Cutroom 应用后重试。'
let endpoint, session, version, initMsg, reconnecting, boundProjectKey=null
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
function postJson(ep, msg, curSession, curVersion, timeoutMs=HTTP_TIMEOUT_MS){
  return new Promise((resolve, reject)=>{
    const url=new URL(ep.url+'/mcp')
    const payload=Buffer.from(JSON.stringify(msg),'utf8')
    const headers={
      authorization:'Bearer '+ep.token,
      accept:'application/json, text/event-stream',
      'content-type':'application/json',
      'content-length':String(payload.length),
    }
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
  if(act!=='open'&&act!=='create')return
  if(!reply?.result||reply.result.isError)return
  const text=reply.result.content?.[0]?.text
  let parsed=null
  if(typeof text==='string'){try{parsed=JSON.parse(text)}catch{}}
  const nextKey=(act==='open' && typeof msg.params.arguments?.key==='string' && msg.params.arguments.key) || (parsed && typeof parsed.key==='string' && parsed.key) || null
  if(nextKey)boundProjectKey=nextKey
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
      try{
        const rebind=await postJson(next,{
          jsonrpc:'2.0',
          id:'cutroom-rebind-'+Date.now(),
          method:'tools/call',
          params:{name:'cutroom_project',arguments:{action:'open',key:boundProjectKey,focus:false}},
        },nextSession,nextVersion,30000)
        if(rebind.ok){
          const body=await rebind.json().catch(()=>null)
          if(body?.result?.isError && body.result?._meta?.code==='project_not_found'){
            boundProjectKey=null
          }
        }
      }catch{}
    }
  })().finally(()=>{reconnecting=null})
  return reconnecting
}
async function forward(msg){
  try{
    if(msg.method==='initialize') {
      if(session)throw new Error('Already initialized')
      initMsg=msg
      endpoint=loadEndpoint()
    }
    if(!endpoint)throw new Error(NOT_RUNNING_MSG)
    let response
    try{
      response=await postJson(endpoint,msg,session,version)
    }catch(netErr){
      if(msg.method==='initialize'||!initMsg||!canRetryConnectError(netErr)){
        if(canRetryConnectError(netErr))throw new Error(NOT_RUNNING_MSG)
        throw netErr
      }
      await reconnect()
      response=await postJson(endpoint,msg,session,version)
    }
    if((response.status===401||response.status===404)&&msg.method!=='initialize'&&initMsg){
      await reconnect()
      response=await postJson(endpoint,msg,session,version)
    }
    if(response.status===202)return
    const reply=await response.json()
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
lines.on('close',()=>void close())
process.once('SIGTERM',()=>void close().finally(()=>process.exit(0)))
`
}

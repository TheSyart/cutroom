// Kept dependency-free: the generated executable runs under the user's Node.js.
export function externalStdioSource(runtimeInfoPath: string) {
  return `#!/usr/bin/env node
import {readFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
const infoPath=${JSON.stringify(runtimeInfoPath)}
let endpoint, session, version, initMsg, reconnecting
const send=msg=>process.stdout.write(JSON.stringify(msg)+'\\n')
function loadEndpoint(){
  const next=JSON.parse(readFileSync(infoPath,'utf8'))
  const url=new URL(next.url)
  if(url.protocol!=='http:'||url.hostname!=='127.0.0.1'||!url.port||url.origin!==next.url)throw new Error('Invalid Cutroom runtime URL')
  return next
}
async function postJson(ep, msg, curSession, curVersion){
  const headers={authorization:'Bearer '+ep.token,accept:'application/json, text/event-stream','content-type':'application/json'}
  if(curSession)headers['mcp-session-id']=curSession
  if(curVersion)headers['mcp-protocol-version']=curVersion
  return fetch(ep.url+'/mcp',{method:'POST',headers,body:JSON.stringify(msg),redirect:'error'})
}
async function reconnect(){
  if(reconnecting)return reconnecting
  reconnecting=(async()=>{
    if(!initMsg)throw new Error('Open Cutroom and initialize the MCP connection.')
    const next=loadEndpoint()
    const initResp=await postJson(next,{...initMsg,id:'cutroom-reinit-'+Date.now()},null,null)
    if(!initResp.ok)throw new Error('Cutroom MCP reconnect failed: HTTP '+initResp.status)
    const initReply=await initResp.json()
    if(!initReply.result)throw new Error('Cutroom MCP reconnect rejected.')
    const nextSession=initResp.headers.get('mcp-session-id')
    const nextVersion=initReply.result.protocolVersion
    await postJson(next,{jsonrpc:'2.0',method:'notifications/initialized'},nextSession,nextVersion).catch(()=>{})
    endpoint=next
    session=nextSession
    version=nextVersion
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
    if(!endpoint)throw new Error('Open Cutroom and initialize the MCP connection.')
    let response
    try{
      response=await postJson(endpoint,msg,session,version)
    }catch(netErr){
      if(msg.method==='initialize'||!initMsg)throw netErr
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
    if(msg.id!==undefined)send(reply)
  }catch(cause){
    if(msg.id!==undefined)send({jsonrpc:'2.0',id:msg.id,error:{code:-32000,message:String(cause?.message||cause)}})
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
    await fetch(endpoint.url+'/mcp',{method:'DELETE',headers:{authorization:'Bearer '+endpoint.token,'mcp-session-id':old,'mcp-protocol-version':version},signal:AbortSignal.timeout(1500),redirect:'error'}).catch(()=>{})
  }
}
lines.on('close',()=>void close())
process.once('SIGTERM',()=>void close().finally(()=>process.exit(0)))
`
}

// Kept dependency-free: the generated executable runs under the user's Node.js.
export function externalStdioSource(runtimeInfoPath: string) {
  return `#!/usr/bin/env node
import {readFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
const infoPath=${JSON.stringify(runtimeInfoPath)}
let endpoint, session, version
const send=msg=>process.stdout.write(JSON.stringify(msg)+'\\n')
async function forward(msg){
  try{
    if(msg.method==='initialize') {
      if(session)throw new Error('Already initialized')
      endpoint=JSON.parse(readFileSync(infoPath,'utf8'))
      const url = new URL(endpoint.url)
      if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port || url.origin !== endpoint.url) throw new Error('Invalid Cutroom runtime URL')
    }
    if(!endpoint)throw new Error('Open Cutroom and initialize the MCP connection.')
    const headers={authorization:'Bearer '+endpoint.token,accept:'application/json, text/event-stream','content-type':'application/json'}
    if(session)headers['mcp-session-id']=session
    if(version)headers['mcp-protocol-version']=version
    const response=await fetch(endpoint.url+'/mcp',{method:'POST',headers,body:JSON.stringify(msg),redirect:'error'})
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

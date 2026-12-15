// Inject into the dependency-free stdio launcher. agy opens its conversation
// *after* MCP initialization. Only the direct parent and its own open database
// names are inspected. Never read conversation data or infer from cwd/recency.
export const agySessionSource = String.raw`
import {execFileSync} from 'node:child_process'
import {homedir} from 'node:os'
import {join,basename} from 'node:path'
import {writeFileSync} from 'node:fs'
import {createHmac} from 'node:crypto'
const parentPid=process.ppid
function parentOutput(command,args){
  return execFileSync(command,args,{encoding:'utf8',timeout:1800,stdio:['ignore','pipe','ignore']})
}
function isAgy(){
  if(process.platform!=='darwin'||process.env.CUTROOM_SHARED_CONNECTION==='1'||/^[a-f0-9]{64}$/.test(process.env.CUTROOM_SESSION_SECRET||''))return false
  try{return basename(parentOutput('/bin/ps',['-p',String(parentPid),'-o','comm=']).trim())==='agy'}catch{return false}
}
const useAgy=isAgy()
let pinnedConversation
function conversation(){
  if(parentPid<=1||process.ppid!==parentPid)throw Error('反重力父进程已退出')
  const prefix='n'+join(homedir(),'.gemini','antigravity-cli','conversations')+'/'
  const files=parentOutput('/usr/sbin/lsof',['-nP','-a','-p',String(parentPid),'-Fn'])
  const ids=new Set(files.split('\n').filter(x=>x.startsWith(prefix)).map(x=>x.slice(prefix.length)).filter(x=>/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.db$/.test(x)))
  if(ids.size!==1)throw Error('无法唯一识别反重力会话，请使用专用会话连接。')
  return [...ids][0]
}
async function bindConversation(){
  const id=conversation()
  if(pinnedConversation&&pinnedConversation!==id)throw Error('反重力会话已切换，请重新连接。')
  if(pinnedConversation)return
  const file=infoPath+'.agy-key'
  try{writeFileSync(file,randomBytes(32),{flag:'wx',mode:0o600})}catch(err){if(err.code!=='EEXIST')throw err}
  const key=readFileSync(file)
  if(key.length!==32)throw Error('反重力会话密钥不可用')
  resumeToken=createHmac('sha256',key).update('agy-cli/'+id).digest('hex')
  await close()
  await reconnect()
  pinnedConversation=id
}
let binding
`

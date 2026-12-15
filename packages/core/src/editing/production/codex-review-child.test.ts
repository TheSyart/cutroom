import { expect, it, vi } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { resolveCodexExecutable } from '../../bridge/cli-executable'
import { withCodexReview } from './codex-review-child'
vi.mock('../../bridge/cli-executable', () => ({
  resolveCodexExecutable: vi.fn(),
}))
it('rejects image-only hosts, model substitution, tool use and foreign turns before accepting Codex AV output', async () => {
  const tmp = await mkdtemp(join(tmpdir(), 'codex-child-test-'))
  const exe = join(tmp, 'fake.cjs')
  try {
    await writeFile(
      exe,
      `#!/usr/bin/env node
const send=o=>console.log(JSON.stringify(o))
require('readline').createInterface({input:process.stdin}).on('line',l=>{
 const {id,method,params:p}=JSON.parse(l)
 if(!id)return
 let result={}
 if(method==='model/list')result={data:['silent','switched','tool','foreign','ok'].map(model=>({model,inputModalities:model==='silent'?['image']:['image','audio']}))}
 if(method==='thread/start'){
  if(!p.ephemeral||p.sandbox!=='read-only'||p.approvalPolicy!=='never')process.exit(2)
  result={thread:{id:p.model},model:p.model==='switched'?'unexpected':p.model}
 }
 if(method==='turn/start'){
  if(p.input.map(i=>i.type).join(',')!=='text,localImage,localAudio')process.exit(3)
  const threadId=p.threadId,turn={id:'abc',status:'completed'}
  send({id,result:{turn}})
  send({method:'turn/started',params:{threadId,turn}})
  send({method:'item/completed',params:{threadId,turnId:threadId==='foreign'?'bad':'abc',item:{type:threadId==='tool'?'commandExecution':'agentMessage',text:'heard'}}})
  send({method:'turn/completed',params:{threadId,turn}})
  return
 }
 send({id,result})
})`,
      { mode: 0o700 },
    )
    vi.mocked(resolveCodexExecutable).mockResolvedValue(exe)
    const run = (model: string) => {
      const input = { model, signal: AbortSignal.timeout(3000), audio: true }
      return withCodexReview(input, (_id, send) =>
        send({
          ...input,
          frames: [Buffer.from('image')],
          sound: Buffer.from('wav'),
          text: 'review',
        }),
      )
    }
    await expect(run('silent')).rejects.toThrow('Unsupported')
    await expect(run('switched')).rejects.toThrow('Unconfirmed')
    for (const m of ['tool', 'foreign'])
      await expect(run(m)).rejects.toThrow('activity')
    await expect(run('ok')).resolves.toBe('heard')
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
})

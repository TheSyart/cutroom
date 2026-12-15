import { filterMotionStyles } from '../../desktop/src/renderer/src/components/editing/motionStyleCatalog.ts'
import { bundle } from './library.mjs'
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const mod = {}
new Function(
  'module',
  'require',
  bundle(
    "export {builtin} from './packages/core/src/editing/reuse/index';export {intent} from './packages/core/src/editing/reuse/contracts';export {rank} from './packages/core/src/editing/reuse/rank'",
  ),
)(mod, createRequire(import.meta.url))
const { builtin, intent, rank } = mod.exports
const tasks = [
  ['雨窗', '雨点顺着窗玻璃一颗颗滑下来。'],
  ['声波', '这个声音在屏幕上变成了起伏的波形。'],
  ['折纸', '一层层纸片叠在一起，景深就出来了。'],
  ['雨夜', '雨夜的街道上，灯光落进水洼里。'],
  ['关系', '点与点连起来，组成一张关系网络。'],
  ['粒子', '小颗粒朝中间聚拢，慢慢拼成一个图案。'],
  ['光标', '光标往右走，字母一个一个出现。'],
  ['钢笔', '这幅图的阴影是一道道钢笔排线。'],
  ['胶片', '老胶片上还有细细的划痕。'],
  ['红纸', '一张红纸，剪出对称的镂空花纹。'],
  ['水墨', '一滴墨在纸上向外晕开了。'],
  ['雷达', '雷达的扫描线绕着中心转了一圈。'],
  ['白板', '把步骤画在白板上，大家就看明白了。'],
  ['地形', '把地形切成一条条等高线。'],
  ['分屏', '把前后两个画面并排，我们来比较一下。'],
  ['爆炸', '把手机拆开，就能看到里面一层层的零件。'],
  ['漫画', '故事被拆进了几格漫画。'],
  ['像素', '像素世界的远景比近景移动得慢。'],
  ['星空', '星空里的亮点被连成了星座。'],
  ['隧道', '视线穿过连续的门框，沿着走廊一直往前。'],
]
const dir = 'dist/reuse-qa/blind'
mkdirSync(dir, { recursive: true })
const result = tasks.map(([query, goal], i) => {
  const old = filterMotionStyles('ALL', query)
    .slice(0, 5)
    .map((x) => x.id)
  const next = rank(
    intent.parse({ goal, query: query + ' ' + goal, kinds: ['recipe'] }),
    builtin,
  )
    .slice(0, 5)
    .map((x) => x.ref.id)
  const flip = createHash('sha256').update(goal).digest()[0] % 2
  return { i, goal, query, old, next, flip }
})
writeFileSync(dir + '/keys.json', JSON.stringify(result, null, 2))
console.log(result.map((x) => [x.i, x.old[0], x.next[0]].join(' ')).join('\n'))

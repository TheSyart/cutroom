# 在 Cutroom 里保留可编辑的空间

### plane · 实录取景、分层视差与真正绕拍

| 素材与目标                               | 做法                                                                                                                                                                            | 回看证据                                                                                                                   |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 真实录屏、Vlog、人像，用户要看清已有细节 | 从真实帧选可裁区，使用镜头轨的推拉或透视变换；没有侧面素材时，可用已有特写、反应镜头或重新构图。工程命令为 `addCameraClip`、`updateCameraClip`。                                | 开头能认出位置，落幅看到真实细节。屏幕边框的透视变化仅代表屏幕平面旋转。                                                   |
| 纸片书、卡片通道、地图界面叠层           | 给各层单独 ID、深度、锚点和变换。由同一个观察点计算近快远慢；正面信息在落幅时可读。                                                                                             | 半程停帧能数出遮挡次序；只改一张卡即可换标题或调整进场。                                                                   |
| 概念模型、机械零件、低多边形转台         | 在本地 HTML/SVG/Canvas 场景内保存顶点、面、局部枢轴、材质与观察点。绕拍时先算部件姿态，再投影和遮挡。需要精细曲面、物理或外部三维渲染时，仅使用当次环境实际提供的引擎和源工程。 | 侧面会露出原先被遮住的几何面。交付外部渲染时分别标明三维源文件和可在 Cutroom 里独立调的合成层；单段 MP4 只能作为素材调度。 |

`draw(root,t,frame,gsap,cm)` 的输入由宿主提供，使用局部帧与秒。不要在对象内导入在线 Three.js、Blender、字体或插件。把三维投影保持为纯函数；原片镜头时间用工程时钟，幕内镜头用场景时钟。两种镜头叠加时说明合成顺序。[有代码的水平摇镜、侧移、推轨与环绕示例](camera-movement.md)

### mesh · 模型、材质与相机怎样独立修改

以“旋转一个带可拆盖的盒体”为例，把盒体和盖分别保存为局部顶点数组及面索引，盖的位置为基础高度加拆出位移。单独记录相机偏航、俯仰和投影尺度。以相机看向正 Z、Y 向上为约定，世界点先减相机位置，再乘相机旋转的逆变换，得到 (x, y, z)；透视投影为 (cx + f·x/z, cy − f·y/z)，z 须在近裁面之前裁剪到可见半空间。等距投影使用固定正交尺度，不除以 z。

- **遮挡。** 凸且互不相交的低模部件可在适用视角做背面剔除、远面先画近面后画；交叉网格或持续出现深度排序错误时，改用逐像素深度或可靠的预渲染。不能把穿插当作材质瑕疵掩盖。
- **贴图。** 每个三角面保留 UV 和材质键。用本地素材生成纹理，图片可通过已绑定的 `cm.asset(key)` 引用。先画纯色检查各机位与接缝，再贴图；照片不能只钉在屏幕中央跟着盒体漂移。
- **对象。** 选择独立返修所需的最小语义单元。多面遮挡必须统一渲染时，保留命名网格、参数表和相机函数，Agent 可以改对应的对象源码后重绘；Canvas 像素本身没有可回读的 DOM 零件。需要工程部件操作的二维转轴可用稳定 SVG 组或 HTML 元素，首选显式 id 或 data-motion-part。
- **返修。** 改单一对象的 `html`/`draw` 时以当前工作副本为基线，保留同幕其他对象。二维图层部件的角度和持续帧用现有 `video_motion_part_read`、`video_motion_part_set`；这是平面部件旋转。三维旋转调整几何与相机参数，然后按原渲染路径重审。
- **复核。** 对照正视、四分之三侧视、侧视和遮挡交叉帧。先跳到中间，再退回起点并重取同一帧；颜色、法线、朝向应一致。用同一组时间位置对照预览与导出。局部返修时额外比较未改部件的接点及字幕安全区。

### box · 可运行对象：双件拆解、转台和贴图

下面是 Cutroom 原创的几何练习。640 × 360、30 fps、120 帧；用作 `video_motion_object` 的一个 `object`。在其它画幅按构图重排对象。盒盖、盒身保留各自的世界坐标；`data-lift` 控制拆出距离，`data-turn` 控制观察方位变化。如果场景绑定了本地图片 `front-photo`，前面板显示原图；无图时可用金色刻线核对朝向。正交投影中的每个面用独立仿射矩阵，所以照片不会漂离面片。重音、标题与尺寸引线可以另建对象。

检查第 0、48、107 帧：初始合盖，中段露出空隙，末段盖子在新的观察角度合回。将 `data-turn` 设为 0，只改 `data-lift`，应看到镜头不动而盒盖仍能独立拆装。

```json
{
  "id": "cutaway-box",
  "name": "盒身、可拆盖与观察点",
  "layer": "stage",
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 640,
    "height": 360
  },
  "markers": [
    {
      "frame": 0,
      "label": "合盖，正面有标记"
    },
    {
      "frame": 48,
      "label": "拆出盒盖"
    },
    {
      "frame": 107,
      "label": "侧后方合回"
    }
  ],
  "html": "<svg viewBox=\"0 0 640 360\" width=\"100%\" height=\"100%\" data-turn=\"118\" data-lift=\"68\"><g data-faces><g data-face=\"body-0\"><rect width=\"1\" height=\"1\"/><image width=\"1\" height=\"1\" preserveAspectRatio=\"xMidYMid slice\"/><path d=\"M.12 .22h.38\" fill=\"none\" stroke=\"#f4d396\" stroke-width=\".035\"/></g><g data-face=\"body-1\"><rect width=\"1\" height=\"1\"/></g><g data-face=\"body-2\"><rect width=\"1\" height=\"1\"/></g><g data-face=\"body-3\"><rect width=\"1\" height=\"1\"/></g><g data-face=\"body-4\"><rect width=\"1\" height=\"1\"/></g><g data-face=\"body-5\"><rect width=\"1\" height=\"1\"/></g><g data-face=\"lid-0\"><rect width=\"1\" height=\"1\"/></g><g data-face=\"lid-1\"><rect width=\"1\" height=\"1\"/></g><g data-face=\"lid-2\"><rect width=\"1\" height=\"1\"/></g><g data-face=\"lid-3\"><rect width=\"1\" height=\"1\"/></g><g data-face=\"lid-4\"><rect width=\"1\" height=\"1\"/></g><g data-face=\"lid-5\"><rect width=\"1\" height=\"1\"/></g></g></svg><img class=\"photo-source\" hidden alt=\"\">",
  "draw": "const svg = root.querySelector('svg');\nconst layer = svg.querySelector('[data-faces]');\nconst tSec = cm.localTime;\nconst turn = cm.segment(tSec, 0.2, 2.8, cm.ease.power2InOut);\nconst lift = cm.segment(tSec, 0.7, 0.9, cm.ease.power2InOut)\n  * (1 - cm.segment(tSec, 2.6, 0.9, cm.ease.power2InOut));\nconst yaw = (25 + Number(svg.dataset.turn) * turn) * Math.PI / 180;\nconst tilt = 0.36;\nconst project = ([x, y, z]) => {\n  const side = Math.cos(yaw) * x - Math.sin(yaw) * z;\n  const toward = Math.sin(yaw) * x + Math.cos(yaw) * z;\n  const up = y * Math.cos(tilt) - toward * Math.sin(tilt);\n  return [320 + side, 218 - up, toward * Math.cos(tilt) + y * Math.sin(tilt)];\n};\nconst parts = [\n  { id:'body', bottom:-45, top:18, size:95, colors:['#305a64','#47747f','#36515e','#203840','#85a09f','#31505a'] },\n  { id:'lid', bottom:18, top:32, size:99, colors:['#c48950','#e2ad69','#a8794f','#aa754c','#f2ce93','#a3714b'] },\n];\nconst quads = [[3,2,6,7],[2,1,5,6],[1,0,4,5],[0,3,7,4],[7,6,5,4],[0,1,2,3]];\nconst faces = [];\nfor (const part of parts) {\n  const offset = part.id === 'lid' ? Number(svg.dataset.lift) * lift : 0;\n  const w = part.size, d = w * 0.68;\n  const corners = [part.bottom,part.top].flatMap(y =>\n    [[-w,y+offset,-d],[w,y+offset,-d],[w,y+offset,d],[-w,y+offset,d]].map(project));\n  for (const [i, indices] of quads.entries()) {\n    const points = indices.map(n => corners[n]);\n    faces.push({id:part.id+'-'+i, color:part.colors[i], points,\n      depth:points.reduce((sum,p) => sum + p[2],0)/4});\n  }\n}\nconst faceTexture = cm.asset('front-photo');\nconst preload = root.querySelector('.photo-source');\nif (faceTexture && preload.getAttribute('src') !== faceTexture) preload.src = faceTexture;\nconst ordered = faces.sort((a,b) => a.depth-b.depth);\nfor (const [index,face] of ordered.entries()) {\n  const node = layer.querySelector('[data-face=\"'+face.id+'\"]');\n  const [a,b,,d] = face.points;\n  node.setAttribute('transform','matrix('+[b[0]-a[0],b[1]-a[1],a[0]-d[0],a[1]-d[1],d[0],d[1]].join(' ')+')');\n  node.querySelector('rect').setAttribute('fill',face.color);\n  const image = node.querySelector('image');\n  if (image && faceTexture && image.getAttribute('href') !== faceTexture) image.setAttribute('href',faceTexture);\n  if (layer.children[index] !== node) layer.insertBefore(node, layer.children[index]);\n}"
}
```

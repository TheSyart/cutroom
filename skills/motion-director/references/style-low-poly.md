# 低多边形造型与照片贴图

低模、Low Poly、低边形、照片拼贴转台、等距小岛。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 低多边形造型与照片贴图的设计规范与三个真实事例

**选用条件**　让观众从轮廓认出主体，再通过转动看见另一侧或通过逐块搭建理解结构。

- **造型**　先定正、侧剪影与接地线。头、耳、四肢等按可命名部件建面；少量大三角面形成轮廓，近邻面保留明暗差。照片按局部材质裁片，纹理坐标跟随顶点。
- **动作**　材质展示用平稳转台，正面和三分之四侧面各留一次辨认；等距生长按地基、墙体、屋顶错开，落地时收住。
- **返修**　分别暴露网格顶点、部件枢轴、贴图键、相机方位。用同一组顶点从每个机位重新投影并按深度遮挡；平面照片单独旋转只适用于纸片道具。
- **验收**　对照正、侧和背面，纹理跟物体走，耳朵经过头部时前后关系正确，循环边界的朝向和角速度一致。

**在 Cutroom 试做**　用可运行的双件转台观察贴图、遮挡和材质键。 读取 `references/spatial-authoring.md#box`。

**真实事例**

- lowpoly-photo-collage · 循环动图 · [橘子小狗 · mandarin-dog](https://github.com/run58669-maker/lowpoly-photo-collage/blob/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/mandarin-dog.gif) · [演示](https://raw.githubusercontent.com/run58669-maker/lowpoly-photo-collage/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/mandarin-dog.gif)。橘皮、果肉、叶片照片贴到几何角色表面，模型转台展示轮廓。
- lowpoly-photo-collage · 循环动图 · [读报角色 · newspaper](https://github.com/run58669-maker/lowpoly-photo-collage/blob/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/newspaper.gif) · [演示](https://raw.githubusercontent.com/run58669-maker/lowpoly-photo-collage/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/newspaper.gif)。用历史报纸的照片纹理做角色手里的报纸。
- Lemo-Opuscar · 样片 · [低多边形等距《长出来的岛》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/lowpoly-island/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/lowpoly-island.mp4)。在固定等距视角中逐格搭起由多面体组成的小岛与村庄，每个地块弹起时都有一个音符。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L81 · 低多边形等距 / Low-poly Isometric Island

**制作与验收**　用少量平面色块建立等距坐标，按地块、建筑、细节排生长顺序；相邻地块共享边界，落块后呈固定形态。

**实片**　[低多边形等距《长出来的岛》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/lowpoly-island/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/lowpoly-island.mp4)。在固定等距视角中逐格搭起由多面体组成的小岛与村庄，每个地块弹起时都有一个音符。

### E01-01 · HyperFrames · Facet Morph

- 动效组件 · [Facet Morph](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/facet-morph) · [演示](https://hyperframes.heygen.com/catalog/components/facet-morph)。形状变换。可调 Forms、Hold last、强调色、Exit

### E02-01 · lowpoly-photo-collage · 太空场景 至 读报角色

- 循环动图 · [太空场景 · space](https://github.com/run58669-maker/lowpoly-photo-collage/blob/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/space.gif) · [演示](https://raw.githubusercontent.com/run58669-maker/lowpoly-photo-collage/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/space.gif)。宇航服、卫星箔片、太阳能板和地球各有照片纹理。
- 循环动图 · [橘子小狗 · mandarin-dog](https://github.com/run58669-maker/lowpoly-photo-collage/blob/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/mandarin-dog.gif) · [演示](https://raw.githubusercontent.com/run58669-maker/lowpoly-photo-collage/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/mandarin-dog.gif)。橘皮、果肉、叶片照片贴到几何角色表面，模型转台展示轮廓。
- 循环动图 · [汉堡薯条套餐 · meal](https://github.com/run58669-maker/lowpoly-photo-collage/blob/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/meal.gif) · [演示](https://raw.githubusercontent.com/run58669-maker/lowpoly-photo-collage/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/meal.gif)。汉堡、薯条、餐盒与托盘，表面由食物与纸张照片裁片构成。
- 循环动图 · [泳池场景 · pool](https://github.com/run58669-maker/lowpoly-photo-collage/blob/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/pool.gif) · [演示](https://raw.githubusercontent.com/run58669-maker/lowpoly-photo-collage/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/pool.gif)。水面、泳圈、毛巾和橡皮鸭分别使用照片纹理。
- 循环动图 · [读报角色 · newspaper](https://github.com/run58669-maker/lowpoly-photo-collage/blob/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/newspaper.gif) · [演示](https://raw.githubusercontent.com/run58669-maker/lowpoly-photo-collage/be1b4143ba3739b48d6144c1d223d6031d953c02/examples/newspaper.gif)。用历史报纸的照片纹理做角色手里的报纸。

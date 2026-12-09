# 16 个原生 1920×1080 镜头与图形范式（Motion Patterns）

全部坐标基于 `1920×1080` 舞台（主内容裁切区 `y ≤ 868`，取代旧版 `640×360` 玩具示例）。

## 一、镜头切换与运镜（Camera & Cuts）

1. **Match Cut（几何匹配剪辑）**：上一幕末尾把核心图形缩放居中至 `width: 180px`，下一幕 `0–0.25s` 以同位置同尺寸自然变形展开为新结构，零割裂。
2. **Occlusion Wipe（前景实心遮罩硬切）**：一条实体钛金竖条或机械闸门在 `0.28s` 内以 `cubic-bezier(0.76,0,0.24,1)` 横扫 `x: -120 → 2040`，在遮挡瞬间完成亮/暗场景切换。
3. **Whip Pan（高速甩镜）**：连续世界容器在 `0.24s` 内横向位移 `1700px` 并叠加轻微水平动态模糊（`blurX` 模拟或拉伸残影），到达后 `0.12s` 轻微过冲回弹落定。
4. **Z Push-Through（纵深穿屏）**：将焦点窗口从 `scale(1)` 推近至 `scale(2.8)` 并淡出，同时新幕从 `scale(0.86)` 推进至 `scale(1)`，适合“从宏观架构钻入具体界面”。
5. **Continuous Rail Track（连续长轨横摇）**：`5400px` 宽世界承载 3 个站点（`x = 960 / 2660 / 4360`），按口播时间段顺滑停靠，末尾 `camScale: 1.0 → 0.44` 拉远成全景。
6. **Isometric Explode（等距分层爆炸）**：把平面界面绕 `rotateX(46deg) rotateZ(-20deg)` 倾斜后，将底片、动效层、字幕层沿 `translateZ(-82px / 0 / +108px)` 依次拉开，清晰交代层级关系。

## 二、实体与数据表达（Objects & Metaphors）

7. **3D Sculpted Brand Logo**：20 层 `translateZ` 挤出官方 SVG，配轻微呼吸偏航 `rotY = -20 + Math.sin(t * 1.4) * 8`，底部柔焦接触阴影。
8. **Empty-Slot Cartridge Drop**：先画 4 个虚线空槽，随台词节拍让硬件卡带从 `translateY(-44px)` 落入槽位并亮起绿色状态灯（`.led.on`）。
9. **Growing Signal Conduit（`growPath`）**：贝塞尔连线按 `stroke-dashoffset` 从源端长到目标端，接通瞬间目标节点触发微缩弹跳与边框高光，连线转为流动虚线。
10. **Live 2.5D App + Cursor Click**：倾斜 2.5D 软件窗口 + `macCursorSvg` 移动至目标按钮 + `0.15s` 点击下压 + 涟漪扩散 + 灵动岛状态文本与 revision 同步跳变。
11. **Terminal-to-Canvas MCP Arc**：左侧深色终端逐字键入指令，回车后射出一道翠绿/朱红弧线飞入右侧软件窗口灵动岛，触发画布节点实时生成。
12. **Acoustic 3D Terrain Pluck**：33 根倾斜 3D 铝制声波柱随时间起伏，红色口癖柱被顶部金属钳精准拔除后两侧正常柱体平滑合拢，直观表达“精剪口癖”。
13. **Laser Gantry Cut + Brass Shield**：透视 3D 胶片带平铺，红色无效段被激光切刀切除，同时核心口播段升起半透明黄铜护盾标明保护区间。
14. **Safe-Zone Laser Caliper**：在爆炸分层画布的底部安全线（如 `y = 876`）投射一道翠绿水平激光标尺与像素读数，证明字幕区零侵入。
15. **Rotating 3D Phone + Optical Loupe**：10 层挤出钛金手机慢速微旋展示 `390px` 真实缩略排版，前方 `2.2×` 圆形光学放大镜掠过正文文字验证清晰度。
16. **Editorial Tribe Depth Ring**：手绘 SVG 角色按椭圆前后双层环绕中心石碑，靠 `depthScale` 与动作相位差制造热闹群像与纵深层次，主角稳居高处形成强视觉反差。

# 制作稿交接

### W1 · 制作稿交接

video_handoff_note 的 taskAction.create 使用 policy.screenplay。video_handoff_read 的 task 返回 policy.screenplay 导演视图和 script.spoken 纯口播。保留每段实际换行和空格，按顺序直接拼接。资料文件状态不代表已确认。

- revision 从 1 递增。segments 每项为 id、speech（原文含段尾分隔）、caption（断句与强调）、motion、camera、bgm、sfx、focus（重点布尔值）、concepts（概念编号列表）、shots（逐镜数组，每项 cue、action、camera、sound）。编号用英文数字下划线短横线。第一段、重点和深度解释段必填镜头。
- concepts 每项为 id、term、question、depth（deep/short/label/none）、reason、demonstration、limit。相同语境只存一次。
- 新写口播 input=topic，提供 creative 以及 opening，含 candidates（3 至 8 项，每项 line、frame、change、sound、comparison）、selected（从零开始）、reason、payoff（兑现段 ID）。选中的 line 原样放在首段开头。定稿 input=lockedScript，originalWording 保留全文，省略 opening。实拍 input=footage 不替换语音。
- 修改调用 taskAction.kind=propose，传 taskId、epoch、完整 policy 和 change，递增 revision。比较待审稿与原版，检查 script.checkSegments 和跨段音乐。只展示最新待确认内容。正式配音逐段使用 speech 或全文，禁止拼入备注。已制作部分只报告差异。

- 每个 deep 概念保留 demonstration 与 limit，并加 experiment。以下为一个概念的字段示例，seg3 须在 segments 中引用 flight，shots 至少一项。任务回读的 script.explanationPlan 用于导演验收，不能拿它冒充实际观察。
```json
{"id":"flight","term":"反馈延迟","depth":"deep","question":"为何点空","reason":"位置变化不可从数字直观看出","demonstration":"同一路径飞两遍","limit":"轨迹是示意","experiment":{"anchor":"同一飞行轨迹","variable":"是否持续更新目标位置","before":"光标停在旧坐标","after":"光标转向当前位置","misreading":"第二次只是飞得更慢","payoff":"seg3"}}
```

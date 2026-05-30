# 更新日志

## 2025-05-30 (续2)

### 预算系统平衡调整
- **初始预算**：20 → 25（更多容错空间）
- **基础保底收入**：3 → 5（确保每回合至少 +5）
- **薪资补贴**：新增 薪资 × 40% 补贴（高薪团队获得更多补贴）
- **里程碑达标奖励**：5 → 8（主要预算来源）
- **里程碑未达标惩罚**：-3 → -2（轻度惩罚）
- **文件**：`js/config.js` + `js/game.js` `settleTurn()`

### 新增：事件持续效果系统
- **activeEvents[]**：新增数组跟踪持续生效的事件
- **生命周期管理**：事件添加 → duration 递减 → 过期移除
- **LOC 计算**：calculateLOC() 现在应用所有活跃事件效果
- **存档持久化**：save/load/reset 均处理 activeEvents
- **说明**：事件的 `duration` 属性现在真正生效，如"核心人员离职"持续 2 回合
- **文件**：`js/store.js` + `js/game.js` `settleTurn()` + `calculateLOC()`

---

## 2025-05-30 (续)

### 新增：里程碑奖励/惩罚系统
- **达标奖励**：周期产出 ≥ 目标时，预算 +5
- **未达标惩罚**：周期产出 < 目标时，预算 -3，全员疲劳 +5
- 周期结束时（每第 4 回合）自动判定并结算
- **文件**：`js/game.js` `settleTurn()`

### 事件逻辑修复（3 项）

#### #8 竞品失误 — 逻辑修正
- **原效果**：预算 +30%（逻辑反了：竞品失误对我有利，但增加预算暗示花钱）
- **新效果**：代码产出直接加成 20%（趁对手失误赶进度）
- **文件**：`js/config.js` `EVENTS`

#### #4 团队管理高效 — 高疲劳触发条件
- **原逻辑**：无条件必定触发，与描述不符
- **新逻辑**：添加 `highFatigueTrigger: true`，开发疲劳 < 60 时不会触发
- **文件**：`js/config.js` + `js/utils.js` `generateEvent()`

#### #6 技术大牛经验分享 — 预算触发条件
- **原逻辑**：等概率随机触发，与描述不符
- **新逻辑**：添加 `budgetWeighted: true`，预算 < 10 时不会触发（预算越高越容易触发）
- **文件**：`js/config.js` + `js/utils.js` `generateEvent()`

---

## 2025-05-30 (初版)

### 新增：福利卡花费系统
- 所有福利卡激活时需要花费预算：咖啡2、团建5、弹性0、培训3、健身房1、股票10、黑客松6、兜底6
- 预算不足时无法激活，弹出提示
- 福利卡 UI 显示对应花费金额

### 删除：变身茄子卡
- 从 `WELFARE_CARDS` 配置中移除
- 清理 `game.js` 中 `applyWelfare` / `activateWelfare` 相关分支
- 更新 `test.js` 中的断言

### Bug 修复

#### Bug 1：选择公司文化后进入主界面仍显示"未选择文化"
- **原因**：`GameLogic.initNewGame()` 调用 `store.reset()` 时把 `selectedCulture` 重置为 null
- **修复**：reset 前保存 `selectedCulture`，reset 后恢复（与 team 处理方式一致）
- **文件**：`js/game.js` 第 4-10 行

#### Bug 2：福利卡取消激活后数值不会回退
- **原因**：`toggleWelfare` 取消时仅从 `activeWelfare` 数组移除，但 outing（疲劳归零）和 training（出错率-10）是永久性修改，无法自动恢复
- **修复**：`applyWelfare()` 中对 outing 记录 `_prevFatigue`、对 training 记录 `_prevErrorRate`；取消激活时根据记录值恢复
- **文件**：`js/game.js` `applyWelfare()` + `js/app.js` `toggleWelfare()`

#### Bug 3：正面事件仍显示"应对/不作为"按钮
- **原因**：事件按钮区域无条件渲染，不区分 `store.currentEvent.type`
- **修复**：按钮区域添加 `v-if="store.currentEvent.type === 'negative'"`，正面事件仅展示描述，效果在结算时自动生效
- **文件**：`js/app.js` GameMain 模板

#### Bug 4：预算不足时仍可点击应对负面事件
- **原因**：`handleEvent('deal')` 直接打开弹窗未做预检；按钮无禁用状态
- **修复**：应对按钮添加 `:disabled="store.budget < store.currentEvent.cost"` 置灰；`handleEvent('deal')` 增加预算预检，不足时 alert 并拦截
- **文件**：`js/app.js` GameMain 模板 + `handleEvent()`

#### Bug 5：福利卡取消激活后已花费预算不会退还
- **原因**：`toggleWelfare` 取消时回退了数值效果，但遗漏了退还预算
- **修复**：取消激活时执行 `store.budget += (card.cost || 0)` 退还已花费预算
- **文件**：`js/app.js` `toggleWelfare()`

#### Bug 6：激活黑客松/咖啡等效率增益福利卡后，界面开发效率数值无变化
- **原因**：`applyWelfare()` 中 hackathon/coffee 只有一行注释，实际效果仅在 `calculateLOC()` 结算时作为临时变量计算，`store.departments.dev.efficiency`（UI 显示值）从未被更新
- **修复**：新增 `updateDevEfficiency()` 辅助函数，根据 `baseEfficiency` + 当前 `activeWelfare` 重新计算显示效率；在 `toggleWelfare` 激活/取消后均调用，确保 UI 即时反馈
- **文件**：`js/app.js` GameMain `setup()`

#### Bug 7：黑客松过期后开发效率显示仍为加成值
- **原因**：`settleTurn()` 中 duration 倒计时移除过期福利后，`dept.efficiency`（显示值）未重新计算
- **修复**：在 GameMain 的 `onMounted` 中调用 `updateDevEfficiency()`，每次回到主界面时根据当前 `activeWelfare` 重算显示值
- **文件**：`js/app.js` GameMain `onMounted()`

#### Bug 8：技术培训/责任兜底缺少 duration 属性导致被提前移除
- **原因**：training 和 safety_net 未设置 `duration`，值为 `undefined`。`settleTurn()` 的过滤器中 `undefined === -1` 和 `undefined > 0` 均为 false，直接 `return false` 被移出 `activeWelfare`
- **修复**：在 `config.js` 中为 training 和 safety_net 添加 `duration: -1`（永久）
- **文件**：`js/config.js` `WELFARE_CARDS`

#### Bug 9：刷新福利卡时已激活福利的效果和预算不会回退
- **原因**：`refreshWelfare()` 直接用新卡替换 `welfareCards`，未处理当前已激活卡片的回退（预算退还、疲劳/出错率恢复、效率显示刷新）
- **修复**：新增 `revertAllActiveWelfare()` 方法，在刷新前遍历当前 `welfareCards` 中所有 `active=true` 的卡片，逐张回退永久性效果并退还预算，再从 `activeWelfare` 中移除；刷新后调用 `updateDevEfficiency()` 重算显示效率
- **文件**：`js/game.js` `refreshWelfare()` + `revertAllActiveWelfare()`，`js/app.js` `refreshWelfare()`

#### Bug 10：5 个部门属性为"幽灵属性"——UI 显示但未参与 LOC 计算
- **原因**：`calculateLOC()` 只读取了 dev效率、dev疲劳、test效率、audit效率 4 个属性。开发出错率、测试疲劳、测试出错率、审计疲劳、审计出错率共 5 个属性从未被读取
- **修复**：
  - 开发出错率：在疲劳倍率后新增 `efficiency *= (1 - errorRate / 100)` 扣减有效产出
  - 测试部门：将原来的 `testEff / 1000` 改为 `有效效率 = testEff × 疲劳倍率 × (1 - errorRate/100)`，使疲劳和出错率均影响测试贡献
  - 审计部门：同理改造为 `有效效率 = auditEff × 疲劳倍率 × (1 - errorRate/100)`
- **文件**：`js/game.js` `calculateLOC()`

### 新增：结算页展示 LOC 计算过程
- `calculateLOC()` 在每个计算步骤记录中间值（label、操作、结果），存为 `_lastBreakdown`
- `settleTurn()` 将 `locBreakdown` 写入 `settlementData`
- WeekSettlement 模板在"代码产出"下方展示逐步计算明细
- 每回合只展示当回合的计算过程，不重复历史回合
- **文件**：`js/game.js` `calculateLOC()` + `settleTurn()`，`js/app.js` WeekSettlement 模板

#### Bug 11：oncePerGame 福利卡（黑客松/责任兜底）可被多次使用
- **原因**：`generateWelfareCards()` 从 `WELFARE_CARDS` 随机抽取时不检查 `oncePerGame` 标记，也无任何地方记录"本局已用过"
- **修复**：
  - `store` 新增 `usedOncePerGame[]` 数组追踪已使用的 oncePerGame 卡
  - `generateWelfareCards()` 过滤掉已记录的卡，不再出现在后续抽卡池中
  - `toggleWelfare()` 激活时将 oncePerGame 卡 id 写入追踪数组
  - `store.reset()` 清空追踪数组，`save/load` 持久化
  - 刷新福利卡不算使用，只有点击激活才算
- **文件**：`js/store.js`，`js/utils.js` `generateWelfareCards()`，`js/app.js` `toggleWelfare()`

### 游戏平衡性修复

#### 预算通胀修复（3 项）
- **基础保底收入**：10 → 3/回合（40 回合总基础收入 400 → 120）
- **投机主义文化**：budgetBonus 25 → 8/回合，同步更新描述文字
- **员工薪资成本**：每回合扣除全员薪资（让薪资属性真正生效），典型团队 ~18/回合
- **文件**：`js/config.js` `CULTURES`，`js/game.js` `settleTurn()`

#### 提前胜利判定
- `settleTurn()` 更新 LOC 后立即检查 `currentLOC >= totalTarget`，达标即触发胜利弹窗
- **文件**：`js/game.js` `settleTurn()`

#### 疲劳自然恢复
- `updateFatigue()` 中每回合疲劳基数 -3，防止死亡螺旋
- 高级开发净疲劳 +7/回合（原 +10），约 14 回合崩溃（原 10 回合）
- **文件**：`js/game.js` `updateFatigue()`

#### Bug 12：旅游团建激活后 LOC 仍正常产出
- **原因**：`calculateLOC()` 未检查 outing 是否在 `activeWelfare` 中，描述说"团建期间无法进行开发"但未实现
- **修复**：`calculateLOC()` 开头检查 outing，若存在直接返回 0 并记录计算过程
- **文件**：`js/game.js` `calculateLOC()`

#### Bug 13：责任兜底福利卡无实际效果
- **原因**：`checkSafetyNet()` 逻辑无效，胜利判定中也未考虑 safety_net
- **修复**：`settleTurn()` 胜利判定中，若 safety_net 已激活，胜利阈值从 `totalTarget` 降为 `totalTarget × 0.5`（即 60K 即可胜利）
- **文件**：`js/game.js` `settleTurn()`

#### Bug 14：用户好评如潮事件的 35% 连带触发未实现
- **原因**：config 中定义了 `moraleChance: 35` 但 `settleTurn()` 从未读取该字段
- **修复**：在正面事件处理中，若事件含 `moraleChance`，按概率给开发部门 `baseEfficiency += 20`（等同士气高涨效果）
- **文件**：`js/game.js` `settleTurn()`

### 全量审查修复（6 项）

#### 文化属性补全
- **negativeEventChance**（投机主义50/狼性30/工程师-10）：`generateEvent()` 中按概率偏向正面或负面事件池
- **predictEvents**（数据驱动3）：`generateNewEvent()` 预生成下一个事件，GameMain 事件面板显示"🔮 数据预知"提示
- **disablePredict**（结果导向）：预知系统中检查该标志，为 true 时不显示预知
- **goodReviewChance**（用户至上50）：`generateEvent()` 中按概率直接选中 good_review 事件
- **goodReviewMultiplier**（用户至上×3）：`calculateLOC()` 中 good_review 的 devEfficiency 放大 3 倍
- **文件**：`js/utils.js` `generateEvent()`，`js/game.js` `generateNewEvent()`/`calculateLOC()`，`js/store.js`，`js/app.js`

#### 福利卡修复
- **coffee**：从仅影响开发部门改为同时提升测试和审计部门的有效效率（×1.05）
- **文件**：`js/game.js` `calculateLOC()` 测试/审计计算区

#### 员工特性实现
- **敏捷开发理论**（高级开发）：`calculateLOC()` 中开发效率额外 ×1.05
- **自动化测试**（高级测试）：`calculateLOC()` 中测试有效效率额外 ×1.1
- **风险预警**（高级审计）：`calculateLOC()` 中审计有效效率额外 ×1.1
- **流程优化**（中级审计）：`updateFatigue()` 中审计部门疲劳速度 ×0.8
- **文件**：`js/game.js` `calculateLOC()`/`updateFatigue()`

#### 死属性清理
- 删除 `generateEmployee()` 中的 `currentEfficiency`/`currentFatigue`/`currentErrorRate`（从未被读取）
- 更新 `test.js` 对应断言
- **文件**：`js/utils.js`，`js/test.js`

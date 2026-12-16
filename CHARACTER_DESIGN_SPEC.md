# Character Design Spec

## 角色关系

### 培培 · Peipei

培培负责陪伴、教学、目标澄清和鼓励。她的视觉锚点是深青色兜帽、铜色罗盘、皮质资料包和暖色轮廓光。姿态开放，手势经常指向路径或学习目标。

### 小黑 · Xiaohei

小黑负责观察、提醒、挑战和错误反馈。它的视觉锚点是炭黑毛色、钴蓝围巾、耳侧黄铜观察镜、记录本和小灯笼。姿态偏侧身和观察，灯笼是证据出现时的暖光信号。

## 母版规范

- 母版：`apps/learner/public/art/characters/peipei-master.png`、`xiaohei-master.png`。
- 头身比例、主色、配件和轮廓固定；动作只改变重心、手势、眼神和灯光，不改变身份特征。
- 当前 Phase 4 先交付可复用全身母版 + 8×2 动作语义注册；动作通过 `motionClass` 和低幅度 CSS 动画保持一致，后续可替换为逐动作透明素材而不改业务接口。
- 不使用头像作为角色系统；地图、课程、成就和首页都使用全身图层。

## 动作注册

培培：Idle、Walk、Think、Explain、Encourage、Celebrate、Confused、Pointing。

小黑：Idle、Walk、Observe、Warning、Think、Challenge、Celebrate、Sleep。

每个动作必须记录 `actionId`、标签、表达意图、使用场景和动效类名，见 `PHASE4_CHARACTER_REGISTRY`。

## 使用边界

角色可以解释、提醒、庆祝，但不替用户完成练习，不遮挡编辑器，不把动画状态写入学习完成状态。学习状态仍由 Learning Runtime 的 Evidence、Mastery 和 Graduation 负责。

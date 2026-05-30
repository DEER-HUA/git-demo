# 产品经理：交付日

## 项目说明

《产品经理：交付日》是一款 H5 回合制公司管理模拟游戏，使用 Vue3 和 Element Plus 开发。

## 项目结构

```
demo/
├── index.html                          # 入口文件
├── css/
│   └── style.css                       # 全局样式（线框风格）
├── js/
│   ├── config.js                       # 游戏配置数据
│   ├── utils.js                        # 工具函数
│   ├── store.js                        # 全局状态管理
│   ├── game.js                         # 核心游戏逻辑
│   └── app.js                          # Vue 应用主文件
├── libs/
│   ├── vue.global.js                   # Vue3 全局构建版本（需下载）
│   └── element-plus/
│       ├── index.full.js               # Element Plus 完整版（需下载）
│       └── index.css                   # Element Plus 样式（需下载）
└── README.md
```

## 本地依赖获取

由于项目要求纯离线运行，需要下载 Vue3 和 Element Plus 的本地文件：

### 1. Vue3 下载

```bash
cd demo/libs
curl -O https://unpkg.com/vue@3/dist/vue.global.js
```

### 2. Element Plus 下载

```bash
cd demo/libs/element-plus
curl -O https://unpkg.com/element-plus/dist/index.full.js
curl -O https://unpkg.com/element-plus/dist/index.css
```

### 3. 验证文件完整性

下载完成后，确保文件存在：

```bash
ls -la demo/libs/vue.global.js
ls -la demo/libs/element-plus/index.full.js
ls -la demo/libs/element-plus/index.css
```

## 技术栈

- **Vue 3.3+** (Global Build)
- **Element Plus 2.3+** (Full Build)
- 纯前端实现，无构建工具
- 使用 localStorage 进行存档
- CSS 线框风格（白底黑线）

## 运行方式

1. 确保已下载所有依赖文件
2. 直接在浏览器中打开 `index.html`
3. 或使用本地服务器运行：

```bash
cd demo
python3 -m http.server 8080
# 然后访问 http://localhost:8080
```

## 游戏特性

### 已实现页面

1. **游戏开始页** - 开始新游戏、继续项目、退出
2. **工牌选择页** - 选择新手/老手路线
3. **项目启动会** - 8种公司文化选择
4. **项目招聘会** - 开发/测试/审计三组人员配置
5. **游戏主界面** - 核心回合循环
6. **本周结算页面** - 周期结算展示

### 福利卡系统（全部实现）

- **免费咖啡** - 全部门效率+5%
- **旅游团建** - 恢复全部门疲劳
- **弹性工作制** - 疲劳速度-20%（散养文化时+20%效率）
- **技术培训** - 出错率-10%，限2次
- **健身房会员** - 疲劳积累速率-10%
- **股票期权** - 防止核心员工离职事件
- **黑客松** - 开发效率+80%，持续一周期
- **变身茄子** - 复制其他福利效果
- **责任兜底** - 50%指标即算完成

### 存档系统

- 使用 localStorage 保存进度
- 支持继续项目功能
- 新手引导完成状态记录

## 注意事项

- 项目完全离线运行，不依赖任何网络请求
- 所有资源均为本地文件
- 适配移动端竖屏（375×812 基准尺寸）
- 使用百分比布局，支持不同屏幕尺寸

## 开发说明

### 代码组织

- `config.js` - 所有游戏配置（文化、福利、事件等）
- `store.js` - 全局响应式状态
- `game.js` - 核心玩法逻辑（回合推进、结算、福利应用等）
- `app.js` - Vue 组件和页面渲染

### 扩展方式

- 添加新文化：在 `config.js` 的 `CULTURES` 数组中添加
- 添加新福利：在 `config.js` 的 `WELFARE_CARDS` 数组中添加，在 `game.js` 中实现逻辑
- 添加新事件：在 `config.js` 的 `EVENTS` 数组中添加

// Vue3 主应用
console.log('=== App loading ===');
console.log('Vue exists:', typeof Vue);
console.log('ElementPlus exists:', typeof ElementPlus);
console.log('Store exists:', typeof store !== 'undefined');

try {
  var { createApp, ref, computed, onMounted, onBeforeUnmount, watch } = Vue;
  // reactive 已在 store.js 中声明，直接使用全局变量
  // Element Plus 消息提示
  var { ElMessage, ElMessageBox } = ElementPlus;
  console.log('Vue destructured successfully');
} catch(e) {
  console.error('Vue destructuring failed:', e);
  document.getElementById('app').innerHTML = '<div style="padding:20px;">Error: ' + e.message + '</div>';
}

// ==================== 组件定义 ====================

// 游戏开始页
const GameStart = {
  template: `
    <div class="page-container">
      <div style="text-align: center; max-width: 90%;">
        <h1 class="page-title" style="font-size: 28px; margin-bottom: 16px;">产品经理：交付日</h1>
        <p style="font-size: 14px; color: #666; margin-bottom: 40px; line-height: 1.6;">
          预算有限，Bug暴涨，老板还在加需求。你能准时交付吗？
        </p>
        <div style="display: flex; flex-direction: column; gap: 12px; align-items: center;">
          <button class="wireframe-btn" @click="startNewGame">开始上任</button>
          <button class="wireframe-btn" :disabled="!store.hasValidSave" @click="continueGame">继续项目</button>
          <button class="wireframe-btn" @click="exitGame">退出</button>
        </div>
      </div>
    </div>
  `,
  setup() {
    const startNewGame = () => {
      store.reset();
      store.navigate('BadgeSelect');
    };

    const continueGame = () => {
      if (store.load()) {
        store.navigate('GameMain');
      }
    };

    const exitGame = () => {
      if (confirm('确定要退出游戏吗？')) {
        window.close();
      }
    };

    return { store, startNewGame, continueGame, exitGame };
  }
};

// 工牌选择页
const BadgeSelect = {
  template: `
    <div class="page-container">
      <h2 class="page-title">请选择你的工牌</h2>
      <p class="page-subtitle">第一次游玩建议先完成引导</p>
      <div class="card-grid" style="max-width: 400px;">
        <div class="wireframe-card" style="cursor: pointer; text-align: center; padding: 20px;" @click="selectRoute('novice')">
          <h3 style="margin-bottom: 8px;">职场小白</h3>
          <p style="font-size: 12px; color: #666;">新手路线，包含完整引导</p>
        </div>
        <div class="wireframe-card" style="cursor: pointer; text-align: center; padding: 20px;" @click="selectRoute('experienced')">
          <h3 style="margin-bottom: 8px;">接盘牛马</h3>
          <p style="font-size: 12px; color: #666;">老手路线，直接开始</p>
        </div>
      </div>
    </div>
  `,
  setup() {
    const selectRoute = (route) => {
      store.route = route;
      store.navigate('ProjectKickoff');
    };
    return { store, selectRoute };
  }
};

// 项目启动会（文化选择）
const ProjectKickoff = {
  template: `
    <div class="page-container">
      <h2 class="page-title">项目启动会</h2>
      <p class="page-subtitle">请选择我们的团队文化</p>
      <div class="culture-grid card-grid" style="grid-template-columns: repeat(2, 1fr); gap: 10px; max-width: 400px; margin-bottom: 20px;">
        <div
          v-for="culture in cultures"
          :key="culture.id"
          class="wireframe-card"
          :class="{ selected: selectedId === culture.id }"
          style="cursor: pointer; padding: 12px;"
          @click="selectCulture(culture)"
        >
          <h4 style="margin-bottom: 4px;">{{ culture.name }}</h4>
          <p style="font-size: 11px; color: #666; line-height: 1.4;">{{ culture.desc }}</p>
        </div>
      </div>
      <button class="wireframe-btn next-btn" :disabled="!selectedId" @click="nextStep">下一步</button>
    </div>
  `,
  setup() {
    const selectedId = ref(null);
    const cultures = CULTURES;

    // 页面加载时激活引导（而不是点击下一步时）
    onMounted(() => {
      if (store.route === 'novice' && !store.hasCompletedTutorial) {
        store.tutorialActive = true;
        store.tutorialContext = 'kickoff';
        store.tutorialStep = 0;
        store.tutorialSteps = TUTORIAL_CONFIG.kickoff.steps;
      }
    });

    const selectCulture = (culture) => {
      selectedId.value = culture.id;
      store.selectedCulture = culture;
    };

    const nextStep = () => {
      // 引导完成后才导航
      store.tutorialActive = false;
      store.navigate('ProjectRecruitment');
    };

    return { store, cultures, selectedId, selectCulture, nextStep };
  }
};

// 项目招聘会
const ProjectRecruitment = {
  template: `
    <div class="page-container" style="overflow-y: auto; justify-content: flex-start; padding-top: 20px;">
      <h2 class="page-title">项目招聘会</h2>
      <p class="page-subtitle">点击卡片查看候选人，刷新可获得新候选人</p>
      <div style="width: 100%; max-width: 400px; margin-bottom: 20px;">
        <div v-for="role in roles" :key="role.key"
             class="flip-card-container"
             :style="{ cursor: canFlip(role.key) ? 'pointer' : 'default' }"
             @click="canFlip(role.key) && flipToFront(role.key)">
          <div class="flip-card-inner" :class="{ 'flipped': flippedRoles[role.key] }">
            <!-- 背面 -->
            <div class="flip-card-back"
                 :class="'quality-glow-' + (store.team[role.key]?.quality || 'white')"
                 :style="{ background: getQualityColor(store.team[role.key]?.quality) }">
              <h4 style="margin-bottom: 8px; text-align: center;">{{ role.label }}</h4>
              <div style="font-size: 12px; color: #333; text-align: center; padding: 10px;">
                <div v-if="!store.team[role.key]?.refreshed">📋 点击查看候选人</div>
                <div v-else>📋 点击查看新候选人</div>
              </div>
              <button
                v-if="!store.team[role.key]?.refreshed"
                class="wireframe-btn refresh-btn"
                :data-role="role.key"
                style="display: block; margin: 8px auto 0; padding: 4px 8px; font-size: 11px; min-width: 60px; background: #fff; border-color: #000;"
                @click.stop="refreshEmployee(role.key)"
              >
                刷新
              </button>
              <div v-else style="text-align: center; font-size: 11px; color: #333; margin-top: 8px;">
                已刷新 ✓
              </div>
            </div>
            <!-- 正面 -->
            <div class="flip-card-front"
                 :class="'quality-glow-' + (store.team[role.key]?.quality || 'white')">
              <h4 style="text-align: center; margin-bottom: 6px;">{{ role.label }}</h4>
              <div v-if="store.team[role.key]" style="font-size: 11px; line-height: 1.5; text-align: center;">
                <div style="font-weight: bold;">{{ store.team[role.key].name }}</div>
                <div style="display: flex; justify-content: center; margin: 4px 0;">
                  <span class="quality-badge" :class="'quality-' + store.team[role.key].quality"></span>
                </div>
                <div>效率: {{ store.team[role.key].efficiency }} | 疲劳: {{ store.team[role.key].fatigueSpeed }}</div>
                <div>薪资: {{ store.team[role.key].salary }} | 出错: {{ store.team[role.key].errorRate }}%</div>
                <div v-if="store.team[role.key].trait" style="color: #0066cc;">特性: {{ store.team[role.key].trait }}</div>
              </div>
              <button
                v-if="!store.team[role.key]?.refreshed"
                class="wireframe-btn refresh-btn"
                :data-role="role.key"
                style="display: block; margin: 6px auto 0; padding: 4px 8px; font-size: 11px; min-width: 60px;"
                @click.stop="refreshEmployee(role.key)"
              >
                刷新
              </button>
              <div v-else style="text-align: center; font-size: 11px; color: #4CAF50; margin-top: 6px;">
                已刷新 ✓
              </div>
            </div>
          </div>
        </div>
      </div>
      <button class="wireframe-btn start-game-btn" @click="startGame">开始游戏</button>
    </div>
  `,
  setup() {
    const roles = [
      { key: 'dev', label: '开发' },
      { key: 'test', label: '测试' },
      { key: 'audit', label: '审计' }
    ];

    // 翻转状态：true=正面，false=背面
    const flippedRoles = reactive({
      dev: false,
      test: false,
      audit: false
    });

    // 品质颜色映射
    const getQualityColor = (quality) => {
      const colors = {
        white: '#ccc',     // 初级 - 灰色
        green: '#90ee90',  // 中级 - 浅绿
        yellow: '#ffd700'  // 高级 - 金色
      };
      return colors[quality] || '#ccc';
    };

    // 初始化员工
    if (!store.team.dev) store.team.dev = Utils.generateEmployee('dev');
    if (!store.team.test) store.team.test = Utils.generateEmployee('test');
    if (!store.team.audit) store.team.audit = Utils.generateEmployee('audit');

    // 判断是否可以翻转（背面时可以翻转，正面+已刷新则锁定）
    const canFlip = (role) => {
      if (flippedRoles[role]) return false;  // 已经是正面，不能再翻
      if (store.team[role]?.refreshed && flippedRoles[role]) return false;  // 已刷新且已翻正面，锁定
      return true;  // 背面状态，可以翻
    };

    // 翻转到正面
    const flipToFront = (role) => {
      if (!flippedRoles[role]) {
        flippedRoles[role] = true;
      }
    };

    // 刷新员工：回到背面 + 更新员工
    const refreshEmployee = (role) => {
      if (store.team[role] && !store.team[role].refreshed) {
        flippedRoles[role] = false;  // 回到背面
        store.team[role] = Utils.generateEmployee(role);
        store.team[role].refreshed = true;
      }
    };

    // 页面加载时激活 recruitment 引导
    onMounted(() => {
      if (store.route === 'novice' && !store.hasCompletedTutorial) {
        setTimeout(() => {
          if (!store.tutorialActive || store.tutorialContext !== 'recruitment') {
            store.tutorialActive = true;
            store.tutorialContext = 'recruitment';
            store.tutorialStep = 0;
            store.tutorialSteps = TUTORIAL_CONFIG.recruitment.steps;
          }
        }, 100);
      }
    });

    const startGame = () => {
      GameLogic.initNewGame();
      // 关闭当前引导，导航后再激活 main 引导
      store.tutorialActive = false;
      store.navigate('GameMain');
      // 延迟激活 main 引导
      if (store.route === 'novice' && !store.hasCompletedTutorial) {
        setTimeout(() => {
          store.tutorialActive = true;
          store.tutorialContext = 'main';
          store.tutorialStep = 0;
          store.tutorialSteps = TUTORIAL_CONFIG.main.steps;
        }, 100);
      }
    };

    return { store, roles, flippedRoles, Utils, canFlip, flipToFront, getQualityColor, refreshEmployee, startGame };
  }
};

// 游戏主界面
const GameMain = {
  template: `
    <div class="page-container" style="overflow-y: auto; justify-content: flex-start; padding-top: 10px; padding-bottom: 80px;">
      <!-- 顶部控制栏：音乐和暂停按钮 -->
      <div style="display: flex; justify-content: space-between; align-items: center; width: 100%; max-width: 400px; margin-bottom: 5px; padding: 0 10px;">
        <!-- 音乐按钮（居左） -->
        <button class="music-btn wireframe-btn" style="padding: 4px 8px; min-width: 30px; border-radius: 50%;" @click="toggleMusic">
          <svg v-if="!musicMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;">
            <path d="M11 5L6 9H2v6h4l5 4V5z"/>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
          </svg>
          <svg v-if="musicMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;">
            <path d="M11 5L6 9H2v6h4l5 4V5z"/>
            <line x1="23" y1="17" x2="17" y2="11"/>
            <line x1="17" y1="17" x2="23" y2="11"/>
          </svg>
        </button>

        <!-- 暂停按钮（居右） -->
        <button class="pause-btn wireframe-btn" style="padding: 4px 8px; min-width: 30px; border-radius: 50%;" @click="togglePauseMenu">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;">
            <line x1="6" y1="4" x2="6" y2="20"/>
            <line x1="18" y1="4" x2="18" y2="20"/>
          </svg>
        </button>
      </div>

      <!-- 暂停菜单弹出 -->
      <div v-if="showPauseMenu" style="position: absolute; top: 45px; right: 10px; background: #fff; border: 2px solid #000; padding: 8px; z-index: 9999; min-width: 100px; max-width: 400px;">
        <div style="padding: 10px; cursor: pointer; border-bottom: 1px solid #000; font-size: 14px;" @click="showHelp">
          📖 帮助
        </div>
        <div style="padding: 10px; cursor: pointer; font-size: 14px;" @click="exitGame">
          🚪 退出
        </div>
      </div>

      <!-- 顶部标题栏：显示文化标语 -->
      <div class="culture-header" style="display: flex; justify-content: space-between; align-items: center; width: 100%; max-width: 400px; margin-bottom: 10px; padding: 10px; border: 2px solid #000; background: #f8f8f8;">
        <div class="culture-tag" style="font-size: 14px; font-weight: bold;">
          {{ store.selectedCulture ? store.selectedCulture.name : '未选择文化' }}
        </div>
        <div class="culture-slogan" style="font-size: 13px; color: #555; text-align: center; flex: 1; padding: 0 10px; font-weight: 500;">
          {{ cultureSlogan }}
        </div>
      </div>

      <!-- 独立事件区（醒目显示） -->
      <div
        v-if="store.currentEvent"
        class="event-panel event-standalone"
        :class="{
          'negative-event': store.currentEvent.type === 'negative',
          'positive-event': store.currentEvent.type === 'positive',
          'event-slide-in': eventAnimating
        }"
        style="width: 100%; max-width: 400px; margin-bottom: 10px; padding: 10px; background: #fff;"
      >
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
          <strong style="font-size: 14px;">⚡ 公司风云</strong>
          <span v-if="store.currentEvent.type === 'positive'" style="font-size: 12px; color: #4CAF50;">✅ 正面</span>
          <span v-if="store.currentEvent.type === 'negative'" style="font-size: 12px; color: #f44336;">⚠️ 负面</span>
        </div>
        <div style="font-size: 12px; margin: 4px 0; font-weight: bold;">{{ store.currentEvent.name }}</div>
        <div style="font-size: 11px; color: #666; margin-bottom: 6px;">{{ store.currentEvent.desc }}</div>
        <!-- 负面事件按钮区域：未处理时显示 -->
        <div v-if="store.currentEvent.type === 'negative' && !store.eventResolved" style="display: flex; gap: 8px; margin-top: 6px;">
          <button class="event-action wireframe-btn" style="padding: 4px 10px; font-size: 11px;" :disabled="store.budget < store.currentEvent.cost" @click="handleEvent('deal')">
            应对(花费{{ store.currentEvent.cost }}预算)
          </button>
          <button class="event-ignore wireframe-btn" style="padding: 4px 10px; font-size: 11px;" @click="handleEvent('ignore')">
            不作为
          </button>
        </div>
        <!-- 已处理状态显示 -->
        <div v-if="store.currentEvent.type === 'negative' && store.eventResolved" style="font-size: 11px; margin-top: 6px;">
          <span v-if="store.eventHandled" style="color: #4CAF50;">✅ 已应对</span>
          <span v-if="!store.eventHandled" style="color: #f44336;">⚠️ 已选择不作为</span>
        </div>
        <!-- 预知信息 -->
        <div v-if="store.predictedEvent" style="font-size: 10px; color: #0066cc; margin-top: 6px; border-top: 1px dashed #ccc; padding-top: 6px;">
          🔮 数据预知: 下一个事件倾向为<strong>{{ store.predictedEvent.type === 'negative' ? '负面' : '正面' }}</strong>
        </div>
        <div v-if="store.auditPredictedEvent" style="font-size: 10px; color: #ff6600; margin-top: 6px; border-top: 1px dashed #ccc; padding-top: 6px;">
          ⚠️ 风险预警: 下回合可能遭遇<strong>{{ store.auditPredictedEvent.name }}</strong>
        </div>
      </div>

      <!-- 核心数据面板（精简版） -->
      <div class="data-panel" style="max-width: 400px; background: #f5f5f5;">
        <div class="panel-title">核心数据</div>
        <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 6px;">
          <span>周期: {{ store.currentSprint }}/{{ totalSprints }}</span>
          <span>回合: {{ store.currentTurn }}/{{ turnsPerSprint }}</span>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 12px; padding: 6px 0; border-top: 1px solid #000;">
          <span>累计目标: {{ accumulatedTargetDisplay }}K</span>
          <span>累计产出: {{ store.currentLOC.toFixed(1) }}K</span>
        </div>
        <div style="font-size: 14px; font-weight: bold; padding: 6px 0; border-top: 1px solid #000;">
          💰 预算: {{ store.budget }}
        </div>
      </div>

      <!-- 公司福利区 -->
      <div class="welfare-section" style="width: 100%; max-width: 400px; margin: 10px 0;">
        <div style="font-weight: bold; margin-bottom: 8px;">公司福利</div>
        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-bottom: 8px;">
          <div
            v-for="card in store.welfareCards"
            :key="card.uid"
            class="welfare-flip-container"
          >
            <div class="welfare-flip-inner" :class="{ 'flipped': welfareFlipped[card.uid] }">
              <!-- 背面：点击翻转 -->
              <div
                class="welfare-flip-back"
                :style="{ cursor: store.budget >= 1 ? 'pointer' : 'not-allowed' }"
                @click="flipWelfare(card)"
              >
                <div class="welfare-back-pattern">🎁</div>
                <div class="welfare-cost-hint">开牌需花费1预算</div>
              </div>
              <!-- 正面：点击激活/取消 -->
              <div
                class="welfare-flip-front welfare-card"
                :class="{ active: card.active, 'welfare-active-glow': card.active }"
                style="cursor: pointer;"
                @click="toggleWelfare(card)"
              >
                <div style="font-weight: bold; font-size: 12px;">{{ card.name }}</div>
                <div style="font-size: 10px; color: #666;">{{ card.desc }}</div>
                <div style="font-size: 10px; margin-top: 4px;">花费: {{ card.cost || 0 }} 预算</div>
              </div>
            </div>
          </div>
        </div>
        <button class="welfare-refresh wireframe-btn" style="width: 100%; font-size: 11px;" @click="refreshWelfare">
          不合我意（刷新耗费x{{ welfareRefreshCost }}）
        </button>
      </div>

      <!-- LOC进度条 -->
      <div class="loc-bar" style="width: 100%; max-width: 400px; margin: 10px 0;">
        <div style="font-size: 12px; margin-bottom: 4px;">代码量进度</div>
        <div class="loc-bar-container">
          <div class="loc-bar-fill" :style="{ width: locProgress + '%' }"></div>
          <div class="loc-bar-text">{{ store.currentLOC.toFixed(1) }}K / {{ totalTarget }}K</div>
        </div>
      </div>

      <!-- 三部门卡片区 -->
      <div style="width: 100%; max-width: 400px; margin: 10px 0;">
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
          <div v-for="dept in displayDepts" :key="dept.role" :class="'dept-card ' + dept.role">
            <div class="dept-title">{{ dept.name }}</div>
            <div style="font-size: 11px; line-height: 1.6;">
              <div :class="{ 'efficiency-highlight': highlightState[dept.role + 'Efficiency'] }">
                {{ dept.role === 'dev' ? '效率' : dept.role === 'test' ? '效率' : '风控' }}: {{ dept.efficiency }}
              </div>
              <div :class="{ 'fatigue-highlight': highlightState[dept.role + 'Fatigue'] }">
                疲劳: {{ Math.round(dept.fatigue) }}% {{ Utils.getFatigueState(dept.fatigue).emoji }}
              </div>
              <div :style="{ color: Utils.getErrorRateLevel(dept.errorRate).color }" :class="{ 'errorRate-highlight': highlightState[dept.role + 'ErrorRate'] }">
                出错: {{ dept.errorRate }}% {{ Utils.getErrorRateLevel(dept.errorRate).emoji }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部操作 -->
      <div style="position: fixed; bottom: 0; left: 0; width: 100%; padding: 10px; background: #fff; border-top: 2px solid #000; display: flex; justify-content: center; z-index: 100;">
        <button class="next-turn-btn wireframe-btn" @click="nextTurn">下一回合</button>
      </div>

      <!-- 事件弹窗 -->
      <div v-if="showEventModal" class="event-modal">
        <div class="event-modal-content">
          <h3 style="margin-bottom: 10px;">{{ eventModalData.name }}</h3>
          <p style="font-size: 12px; margin-bottom: 15px;">{{ eventModalData.desc }}</p>
          <div style="display: flex; gap: 10px; justify-content: center;">
            <button class="wireframe-btn" @click="confirmEventAction('deal')">应对</button>
            <button class="wireframe-btn" @click="confirmEventAction('ignore')">不作为</button>
          </div>
        </div>
      </div>
    </div>
  `,
  setup() {
    const showEventModal = ref(false);
    const eventModalData = ref({});
    const eventAnimating = ref(false);  // 事件动画状态
    const showPauseMenu = ref(false);    // 暂停菜单显示状态
    const musicMuted = ref(false);       // 音乐静音状态

    // 获取页面中的音乐元素
    let bgMusic = null;

    onMounted(() => {
      bgMusic = document.getElementById('bgMusic');
      if (bgMusic) {
        // 监听音乐播放状态
        bgMusic.addEventListener('play', () => { musicMuted.value = false; });
        bgMusic.addEventListener('pause', () => { musicMuted.value = true; });
        // 初始化状态
        musicMuted.value = bgMusic.paused;
      }
    });

    // 福利卡翻转状态：记录每张卡是否已翻到正面
    const welfareFlipped = reactive({});

    // 数值高亮状态：记录哪些数值需要闪烁
    const highlightState = reactive({
      devEfficiency: false,
      devFatigue: false,
      devErrorRate: false,
      testEfficiency: false,
      testFatigue: false,
      testErrorRate: false,
      auditEfficiency: false,
      auditFatigue: false,
      auditErrorRate: false
    });

    // 触发高亮效果
    const triggerHighlight = (type) => {
      highlightState[type] = true;
      setTimeout(() => {
        highlightState[type] = false;
      }, 800);
    };

    const totalSprints = GAME_CONFIG.totalSprints;
    const turnsPerSprint = GAME_CONFIG.turnsPerSprint;
    const totalTarget = GAME_CONFIG.totalTarget;

    // 初始化福利卡翻转状态（全部为背面）
    const initWelfareFlipped = () => {
      store.welfareCards.forEach(card => {
        welfareFlipped[card.uid] = false;
      });
    };

    // 监听事件变化，触发滑入动画
    let lastEventId = null;
    watch(
      () => store.currentEvent,
      (newEvent) => {
        if (newEvent && newEvent.id !== lastEventId) {
          lastEventId = newEvent.id;
          eventAnimating.value = true;
          // 动画结束后移除 class
          setTimeout(() => {
            eventAnimating.value = false;
          }, 600);
        }
      },
      { immediate: true }
    );

    // 文化标语
    const cultureSlogan = computed(() => {
      if (store.selectedCulture) {
        const culture = CULTURES.find(c => c.id === store.selectedCulture.id);
        return culture?.slogan || '';
      }
      return '';
    });

    // 累计目标显示（所有周期目标总和）
    const accumulatedTargetDisplay = computed(() => {
      // 计算累计目标：从第1周期到当前周期的所有目标总和
      let accumulated = 0;
      for (let i = 0; i < store.currentSprint; i++) {
        accumulated += GAME_CONFIG.sprintTargets[i] || 16;
      }
      // 加上本周期的膨胀增量（如果有）
      if (store.sprintInflationAmount > 0) {
        accumulated += store.sprintInflationAmount;
      }
      return accumulated.toFixed(1);
    });

    // 本周期基础目标（用于显示）
    const currentSprintBaseTarget = computed(() => {
      return GAME_CONFIG.sprintTargets[store.currentSprint - 1] || 16;
    });

    const locProgress = computed(() => {
      return Math.min(100, (store.currentLOC / totalTarget) * 100);
    });

    const welfareRefreshCost = computed(() => {
      return 2 * (store.welfareRefreshCount + 1);
    });

    const displayDepts = computed(() => {
      return Object.values(store.departments).filter(d => d && d.name);
    });

    // 初始化事件
    onMounted(() => {
      if (!store.currentEvent && !store.eventHandled) {
        store.currentEvent = Utils.generateEvent(store.selectedCulture);
      }
      // 重新计算显示效率（处理过期福利卡被移除的情况）
      updateAllEfficiency();
      // 初始化福利卡翻转状态
      initWelfareFlipped();
    });

    // 监听福利卡列表变化（只在数组长度变化时重置，不监听 deep）
    watch(
      () => store.welfareCards.length,
      () => {
        initWelfareFlipped();
      }
    );

    // 监听福利卡 UID 变化（新卡生成时重置）
    watch(
      () => store.welfareCards.map(c => c.uid).join(','),
      () => {
        initWelfareFlipped();
      }
    );

    // 翻转福利卡（花费1预算）
    const flipWelfare = (card) => {
      // 已经翻转或预算不足，不做任何操作
      if (welfareFlipped[card.uid] || store.budget < 1) {
        if (store.budget < 1) ElMessage.warning('预算不足，无法开牌！');
        return;
      }
      store.budget -= 1;  // 开牌花费1预算，不退还
      welfareFlipped[card.uid] = true;
    };

    // 切换暂停菜单显示
    const togglePauseMenu = () => {
      showPauseMenu.value = !showPauseMenu.value;
    };

    // 切换音乐播放/暂停
    const toggleMusic = () => {
      if (bgMusic) {
        if (bgMusic.paused) {
          bgMusic.play();
        } else {
          bgMusic.pause();
        }
      }
    };

    // 显示帮助信息
    const showHelp = () => {
      showPauseMenu.value = false;  // 关闭菜单
      ElMessageBox.alert(
        '· 开发部门负责产出代码\n· 测试部门减少代码回退\n· 审计部门降低事件概率\n· 疲劳过高会降低效率\n· 合理使用福利提升产出',
        '帮助信息',
        { confirmButtonText: '知道了' }
      );
    };

    // 退出游戏
    const exitGame = () => {
      showPauseMenu.value = false;  // 关闭菜单
      ElMessageBox.confirm(
        '确定要退出游戏吗？',
        '退出确认',
        {
          confirmButtonText: '确定退出',
          cancelButtonText: '继续游戏',
          type: 'warning'
        }
      ).then(() => {
        store.clearSave();
        store.reset();
        store.navigate('GameStart');
      }).catch(() => {
        // 用户取消，不做任何操作
      });
    };

    const handleEvent = (action) => {
      // 已处理过的事件不可再次操作
      if (store.eventResolved) return;

      if (action === 'deal') {
        if (store.budget < (store.currentEvent.cost || 0)) {
          ElMessage.warning('预算不足，无法应对！');
          return;
        }
        eventModalData.value = store.currentEvent;
        showEventModal.value = true;
      } else {
        // 不作为：标记为已选择
        store.eventHandled = false;
        store.eventResolved = true;
      }
    };

    const confirmEventAction = (action) => {
      if (action === 'deal') {
        const cost = eventModalData.value.cost || 0;
        if (store.budget >= cost) {
          store.budget -= cost;
          store.eventHandled = true;
          store.eventResolved = true;
        } else {
          ElMessage.warning('预算不足，无法应对！');
        }
      } else if (action === 'ignore') {
        store.eventHandled = false;
        store.eventResolved = true;
      }
      showEventModal.value = false;
    };

    // 根据 baseEfficiency + 当前激活福利重新计算所有部门显示效率
    const updateAllEfficiency = () => {
      ['dev', 'test', 'audit'].forEach(role => {
        const dept = store.departments[role];
        if (!dept) return;
        let eff = dept.baseEfficiency;
        store.activeWelfare.forEach(w => {
          if (w.id === 'coffee') eff *= 1.05;  // 全部门效率+5%
          if (w.id === 'snack') eff *= 1.03;   // 全部门效率+3%
          if (w.id === 'overtime' && role === 'dev') eff *= 1.3;  // 开发效率+30%
          if (w.id === 'code_review') eff *= 0.9;  // 全部门效率-10%
          if (w.id === 'tech_share' && w._selectedRole === role) eff *= 1.25;  // 随机部门效率+25%
          if (w.id === 'hackathon' && role === 'dev') eff *= 1.8;  // 只有开发效率+80%
        });
        dept.efficiency = Math.round(eff);
      });
    };

    const toggleWelfare = (card) => {
      // 只有正面状态下才能激活/取消
      if (!welfareFlipped[card.uid]) return;

      if (card.active) {
        // 取消当前激活的卡
        card.active = false;
        store.activeWelfare = store.activeWelfare.filter(w => w.uid !== card.uid);
        // 回退永久性效果
        if (card.id === 'outing' && card._prevFatigue) {
          Object.entries(store.departments).forEach(([key, d]) => {
            if (d && card._prevFatigue[key] !== undefined) {
              d.fatigue = card._prevFatigue[key];
            }
          });
        }
        if (card.id === 'snack' && card._prevFatigue) {
          Object.entries(store.departments).forEach(([key, d]) => {
            if (d && card._prevFatigue[key] !== undefined) {
              d.fatigue = card._prevFatigue[key];
            }
          });
        }
        if (card.id === 'overtime' && card._prevFatigue) {
          if (store.departments.dev && card._prevFatigue['dev'] !== undefined) {
            store.departments.dev.fatigue = card._prevFatigue['dev'];
          }
        }
        if (card.id === 'code_review' && card._prevErrorRate) {
          Object.entries(store.departments).forEach(([key, d]) => {
            if (d && card._prevErrorRate[key] !== undefined) {
              d.errorRate = card._prevErrorRate[key];
            }
          });
        }
        if (card.id === 'training' && card._prevErrorRate) {
          Object.entries(store.departments).forEach(([key, d]) => {
            if (d && card._prevErrorRate[key] !== undefined) {
              d.errorRate = card._prevErrorRate[key];
            }
          });
        }
        // 退还已花费的预算（不含开牌费用）
        store.budget += (card.cost || 0);
        // 重新计算显示效率
        updateAllEfficiency();
      } else {
        // 四选一逻辑：先自动取消其他已激活的卡
        store.welfareCards.forEach(c => {
          if (c.active && c.uid !== card.uid) {
            c.active = false;
            store.activeWelfare = store.activeWelfare.filter(w => w.uid !== c.uid);
            // 回退永久性效果
            if (c.id === 'outing' && c._prevFatigue) {
              Object.entries(store.departments).forEach(([key, d]) => {
                if (d && c._prevFatigue[key] !== undefined) {
                  d.fatigue = c._prevFatigue[key];
                }
              });
            }
            if (c.id === 'snack' && c._prevFatigue) {
              Object.entries(store.departments).forEach(([key, d]) => {
                if (d && c._prevFatigue[key] !== undefined) {
                  d.fatigue = c._prevFatigue[key];
                }
              });
            }
            if (c.id === 'overtime' && c._prevFatigue) {
              if (store.departments.dev && c._prevFatigue['dev'] !== undefined) {
                store.departments.dev.fatigue = c._prevFatigue['dev'];
              }
            }
            if (c.id === 'code_review' && c._prevErrorRate) {
              Object.entries(store.departments).forEach(([key, d]) => {
                if (d && c._prevErrorRate[key] !== undefined) {
                  d.errorRate = c._prevErrorRate[key];
                }
              });
            }
            if (c.id === 'training' && c._prevErrorRate) {
              Object.entries(store.departments).forEach(([key, d]) => {
                if (d && c._prevErrorRate[key] !== undefined) {
                  d.errorRate = c._prevErrorRate[key];
                }
              });
            }
            // 退还已花费的预算
            store.budget += (c.cost || 0);
          }
        });

        // 检查预算是否足够
        const cost = card.cost || 0;
        if (store.budget < cost) {
          ElMessage.warning('预算不足，无法激活该福利！');
          return;
        }
        // 检查责任兜底的 LOC 条件
        if (card.requireLOCBelow && store.currentLOC / GAME_CONFIG.totalTarget >= card.requireLOCBelow) {
          ElMessage.warning('当前进度已超过' + Math.round(card.requireLOCBelow * 100) + '%，无法激活责任兜底！');
          return;
        }
        store.budget -= cost;
        card.active = true;
        // 记录激活次数（用于效果递减）
        store.welfareActivationCount[card.id] = (store.welfareActivationCount[card.id] || 0) + 1;
        store.activeWelfare.push(card);
        // 记录 oncePerGame 卡已使用
        if (card.oncePerGame && !store.usedOncePerGame.includes(card.id)) {
          store.usedOncePerGame.push(card.id);
        }
        GameLogic.applyWelfare(card);
        // 触发数值高亮效果
        triggerWelfareHighlight(card);
        // 重新计算显示效率
        updateAllEfficiency();
      }
    };

    // 根据福利卡类型触发对应数值的高亮
    const triggerWelfareHighlight = (card) => {
      switch (card.id) {
        case 'coffee':
          // 全部门效率提高
          triggerHighlight('devEfficiency');
          triggerHighlight('testEfficiency');
          triggerHighlight('auditEfficiency');
          break;
        case 'outing':
          // 恢复全部门疲劳
          triggerHighlight('devFatigue');
          triggerHighlight('testFatigue');
          triggerHighlight('auditFatigue');
          break;
        case 'training':
          // 降低出错率
          triggerHighlight('devErrorRate');
          triggerHighlight('testErrorRate');
          triggerHighlight('auditErrorRate');
          break;
        case 'gym':
        case 'flexible':
          // 疲劳相关
          triggerHighlight('devFatigue');
          triggerHighlight('testFatigue');
          triggerHighlight('auditFatigue');
          break;
        case 'hackathon':
          // 开发效率大幅提高
          triggerHighlight('devEfficiency');
          break;
        case 'snack':
          // 全部门效率+3%，疲劳-5%
          triggerHighlight('devEfficiency');
          triggerHighlight('testEfficiency');
          triggerHighlight('auditEfficiency');
          triggerHighlight('devFatigue');
          triggerHighlight('testFatigue');
          triggerHighlight('auditFatigue');
          break;
        case 'overtime':
          // 开发效率+30%，疲劳+15%
          triggerHighlight('devEfficiency');
          triggerHighlight('devFatigue');
          break;
        case 'code_review':
          // 全部门出错率-15%，效率-10%
          triggerHighlight('devEfficiency');
          triggerHighlight('testEfficiency');
          triggerHighlight('auditEfficiency');
          triggerHighlight('devErrorRate');
          triggerHighlight('testErrorRate');
          triggerHighlight('auditErrorRate');
          break;
        case 'tech_share':
          // 随机部门效率+25%，根据选择的部门触发高亮
          const selectedRole = card._selectedRole;
          if (selectedRole) {
            triggerHighlight(selectedRole + 'Efficiency');
          }
          break;
      }
    };

    const refreshWelfare = () => {
      if (GameLogic.refreshWelfare()) {
        // 刷新成功，重置所有福利卡到背面状态
        initWelfareFlipped();
        ElMessage.success('福利卡已刷新！');
        updateAllEfficiency();
      } else {
        ElMessage.warning('预算不足！');
      }
    };

    const nextTurn = () => {
      GameLogic.settleTurn();
      store.save();
      store.navigate('WeekSettlement');
    };

    return {
      store, Utils, totalSprints, turnsPerSprint, totalTarget,
      cultureSlogan, accumulatedTargetDisplay, currentSprintBaseTarget, locProgress, welfareRefreshCost, displayDepts,
      showEventModal, eventModalData, eventAnimating, showPauseMenu, musicMuted, togglePauseMenu, toggleMusic, showHelp, exitGame, handleEvent,
      confirmEventAction, toggleWelfare, refreshWelfare,
      welfareFlipped, flipWelfare, highlightState, nextTurn
    };
  }
};

// 本周结算页面
const WeekSettlement = {
  template: `
    <div class="page-container">
      <h2 class="page-title">本周结算</h2>
      <div style="width: 100%; max-width: 400px; margin-bottom: 20px;">
        <div class="data-panel" style="margin-bottom: 15px;">
          <div class="panel-title">本周预算奖励</div>
          <div style="font-size: 24px; text-align: center; padding: 20px;">
            {{ settlementData ? settlementData.budgetChange : 0 }}
          </div>
          <div v-if="settlementData && settlementData.budgetBreakdown && settlementData.budgetBreakdown.length" style="font-size: 10px; border-top: 1px dashed #999; padding: 6px; line-height: 1.8;">
            <div v-for="(step, idx) in settlementData.budgetBreakdown" :key="idx" style="display: flex; justify-content: space-between;">
              <span>{{ step.label }}</span>
              <span>{{ step.op }} → {{ step.total }}</span>
            </div>
          </div>
        </div>
        <div class="data-panel">
          <div class="panel-title">预算明细</div>
          <div style="font-size: 12px; line-height: 2;">
            <div style="display: flex; justify-content: space-between;">
              <span>Sprint {{ settlementData ? settlementData.sprint : 1 }}</span>
              <span>回合 {{ settlementData ? settlementData.turn : 1 }}</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span>代码产出</span>
              <span>{{ settlementData ? settlementData.locProduced.toFixed(1) : '0.0' }}K</span>
            </div>
            <div v-if="settlementData && settlementData.locBreakdown && settlementData.locBreakdown.length" style="font-size: 10px; border: 1px dashed #999; padding: 6px; margin: 4px 0; line-height: 1.8;">
              <div v-for="(step, idx) in settlementData.locBreakdown" :key="idx" style="display: flex; justify-content: space-between;">
                <span>{{ step.label }}</span>
                <span>{{ step.op }} → {{ step.val }}</span>
              </div>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span>累计代码</span>
              <span>{{ settlementData ? settlementData.currentLOC.toFixed(1) : '0.0' }}K</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span>预算变动</span>
              <span>{{ settlementData ? settlementData.budgetChange : 0 }}</span>
            </div>
            <div style="display: flex; justify-content: space-between; border-top: 1px solid #000; margin-top: 8px; padding-top: 8px;">
              <span>当前预算</span>
              <span>{{ store.budget }}</span>
            </div>
          </div>
        </div>

        <!-- 周期结算弹窗（第4回合时显示） -->
        <div v-if="isSprintEnd && sprintData" class="data-panel" style="margin-top: 15px; border: 2px solid #000; background: #f5f5f5;">
          <div class="panel-title" style="background: #333; color: #fff;">
            周期 {{ sprintData.sprint }} 结算
          </div>
          <div style="padding: 15px; text-align: center;">
            <div style="font-size: 18px; margin-bottom: 10px;">
              {{ sprintData.metTarget ? '✅ 累计达标！' : '❌ 累计未达标' }}
            </div>
            <div style="font-size: 12px; line-height: 2;">
              <div>本周期产出: {{ sprintData.sprintLOC.toFixed(1) }}K</div>
              <div style="border-top: 1px dashed #ccc; margin-top: 4px; padding-top: 4px;">
                <strong>累计产出: {{ sprintData.accumulatedLOC.toFixed(1) }}K</strong>
              </div>
              <div>
                <strong>累计目标: {{ sprintData.accumulatedTarget.toFixed(1) }}K</strong>
              </div>
              <div style="border-top: 1px dashed #999; margin-top: 8px; padding-top: 8px;">
                <span v-if="sprintData.metTarget" style="color: #4CAF50;">
                  🎉 奖励: 预算 +{{ sprintData.reward }}
                </span>
                <span v-if="!sprintData.metTarget" style="color: #f44336;">
                  ⚠️ 惩罚: 预算 -{{ sprintData.penalty }}，疲劳 +{{ sprintData.fatiguePenalty }}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <button v-if="!store.gameOver" class="wireframe-btn" @click="nextPeriod">{{ isSprintEnd ? '进入下一周期' : '继续游戏' }}</button>
      <button v-if="store.gameOver" class="wireframe-btn" @click="restartGame" style="background: #f44336; color: #fff;">重新开始</button>

      <!-- 游戏结束弹窗 -->
      <div v-if="store.gameOver" class="game-over-modal">
        <div class="game-over-content">
          <h2 style="margin-bottom: 15px;">{{ gameOverTitle }}</h2>
          <p style="margin-bottom: 20px; font-size: 14px;">{{ gameOverMessage }}</p>
          <button class="wireframe-btn" @click="restartGame">重新开始</button>
        </div>
      </div>
    </div>
  `,
  setup() {
    const settlementData = computed(() => store.settlementData);

    // 是否周期结束（第4回合）
    const isSprintEnd = computed(() => {
      return settlementData.value && settlementData.value.turn === GAME_CONFIG.turnsPerSprint;
    });

    // 周期结算数据
    const sprintData = computed(() => store.sprintSettlementData);

    const gameOverTitle = computed(() => {
      return store.gameResult === 'win' ? '恭喜通关！' : '项目失败';
    });

    const gameOverMessage = computed(() => {
      if (store.gameResult === 'win') {
        return `你在 ${store.currentSprint} 个 Sprint 内完成了项目目标！\n累计代码: ${store.currentLOC.toFixed(1)}K`;
      }
      if (store.loseReason) {
        return store.loseReason;
      }
      return `项目未能在规定时间内完成。\n累计代码: ${store.currentLOC.toFixed(1)}K / ${GAME_CONFIG.totalTarget}K`;
    });

    const nextPeriod = () => {
      // 应用周期结算奖惩
      if (isSprintEnd.value && sprintData.value && !store.gameOver) {
        if (sprintData.value.metTarget) {
          store.budget += sprintData.value.reward;
        } else {
          store.budget -= sprintData.value.penalty;
          Object.values(store.departments).forEach(d => {
            if (d) d.fatigue = Math.min(100, d.fatigue + sprintData.value.fatiguePenalty);
          });
        }
        store.showSprintSettlement = false;
      }
      if (!store.gameOver) {
        store.navigate('GameMain');
      }
    };

    const restartGame = () => {
      store.clearSave();
      store.reset();
      store.navigate('GameStart');
    };

    return { store, settlementData, isSprintEnd, sprintData, gameOverTitle, gameOverMessage, nextPeriod, restartGame };
  }
};

// 周期结算页面
const SprintSettlement = {
  template: `
    <div class="page-container">
      <h2 class="page-title">周期 {{ sprintData ? sprintData.sprint : 1 }} 结算</h2>
      <div style="width: 100%; max-width: 400px; margin-bottom: 20px;">
        <div class="data-panel" style="margin-bottom: 15px;">
          <div class="panel-title">{{ metTarget ? '✅ 累计达标！' : '❌ 累计未达标' }}</div>
          <div style="font-size: 14px; padding: 15px; line-height: 2;">
            <div style="display: flex; justify-content: space-between;">
              <span>本周期产出</span>
              <span>{{ sprintData ? sprintData.sprintLOC.toFixed(1) : 0 }}K</span>
            </div>
            <div style="display: flex; justify-content: space-between; border-top: 1px dashed #ccc; padding-top: 4px;">
              <span><strong>累计产出</strong></span>
              <span><strong>{{ sprintData ? sprintData.accumulatedLOC.toFixed(1) : 0 }}K</strong></span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span><strong>累计目标</strong></span>
              <span><strong>{{ sprintData ? sprintData.accumulatedTarget.toFixed(1) : 0 }}K</strong></span>
            </div>
          </div>
        </div>
        <div class="data-panel" style="margin-bottom: 15px;">
          <div class="panel-title">奖惩结果</div>
          <div style="font-size: 12px; padding: 10px; line-height: 2;">
            <div v-if="metTarget" style="color: #4CAF50;">
              🎉 累计达标奖励：预算 +{{ sprintData ? sprintData.reward : 0 }}
            </div>
            <div v-if="!metTarget" style="color: #f44336;">
              ⚠️ 累计未达标惩罚：预算 -{{ sprintData ? sprintData.penalty : 0 }}，疲劳 +{{ sprintData ? sprintData.fatiguePenalty : 0 }}%
            </div>
          </div>
        </div>
      </div>
      <button class="wireframe-btn" @click="continueGame">继续游戏</button>
    </div>
  `,
  setup() {
    const sprintData = computed(() => store.sprintSettlementData);
    const metTarget = computed(() => sprintData.value?.metTarget || false);

    const continueGame = () => {
      // 应用奖惩效果
      if (sprintData.value) {
        if (sprintData.value.metTarget) {
          store.budget += sprintData.value.reward;
        } else {
          store.budget -= sprintData.value.penalty;
          Object.values(store.departments).forEach(d => {
            if (d) d.fatigue = Math.min(100, d.fatigue + sprintData.value.fatiguePenalty);
          });
        }
      }
      store.showSprintSettlement = false;
      store.navigate('GameMain');
    };

    return { store, sprintData, metTarget, continueGame };
  }
};

// 引导遮罩组件
const TutorialOverlay = {
  template: `
    <div class="tutorial-overlay">
      <div class="tutorial-darken" @click="nextStep"></div>
      <!-- 高亮框：突出显示目标元素（位置稳定后才显示） -->
      <div v-if="currentStep && positionStable && highlightStyle" class="tutorial-highlight" :style="highlightStyle"></div>
      <!-- 提示框（位置稳定后才显示） -->
      <div v-if="currentStep && positionStable && targetRect" class="tutorial-tooltip" :style="tooltipStyle" @click.stop>
        {{ currentStep.text }}
        <div style="font-size: 11px; color: #666; margin-top: 8px; text-align: center;">点击空白处继续</div>
      </div>
      <!-- 加载提示（位置未稳定时显示，也允许点击继续） -->
      <div v-if="currentStep && !positionStable" class="tutorial-loading" style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 12px; color: #fff; background: #333; padding: 12px 20px; border-radius: 8px;">
        <div>正在定位目标元素...</div>
        <div style="font-size: 10px; color: #aaa; margin-top: 6px;">点击任意空白处跳过</div>
      </div>
    </div>
  `,
  setup() {
    const currentStep = computed(() => {
      if (!store.tutorialActive || !store.tutorialSteps.length) return null;
      return store.tutorialSteps[store.tutorialStep];
    });

    // 位置稳定标记
    const positionStable = ref(false);
    // 上一次记录的位置
    let lastPosition = null;
    // 稳定计数器（连续相同位置的帧数）
    let stableCount = 0;
    // rAF ID 用于取消
    let rafId = null;

    // 计算目标元素的位置矩形
    const targetRect = ref(null);

    // 检测位置稳定的函数
    const checkPositionStability = () => {
      const step = currentStep.value;
      if (!step || !step.target) {
        positionStable.value = false;
        return;
      }

      const targetEl = document.querySelector(step.target);
      if (!targetEl) {
        positionStable.value = false;
        // 继续检测
        rafId = requestAnimationFrame(checkPositionStability);
        return;
      }

      // 滚动到目标元素，确保可见
      targetEl.scrollIntoView({ behavior: 'instant', block: 'center' });

      const rect = targetEl.getBoundingClientRect();
      const currentPosition = `${rect.top},${rect.left},${rect.width},${rect.height}`;

      // 比较位置是否变化
      if (lastPosition === currentPosition) {
        stableCount++;
        // 连续3帧位置相同，认为稳定
        if (stableCount >= 3) {
          positionStable.value = true;
          targetRect.value = rect;
          return;
        }
      } else {
        // 位置变化，重置计数
        stableCount = 0;
        lastPosition = currentPosition;
      }

      // 继续检测
      rafId = requestAnimationFrame(checkPositionStability);
    };

    // 监听引导步骤变化，重新检测位置
    watch(currentStep, (newStep) => {
      // 重置状态
      positionStable.value = false;
      lastPosition = null;
      stableCount = 0;
      targetRect.value = null;

      // 取消之前的检测
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }

      if (newStep) {
        // 开始新的位置检测
        rafId = requestAnimationFrame(checkPositionStability);
      }
    }, { immediate: true });

    // 清理
    onBeforeUnmount(() => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
    });

    // 高亮框样式
    const highlightStyle = computed(() => {
      const rect = targetRect.value;
      if (!rect) return null;

      // 添加小的左偏移补偿（某些CSS可能影响定位）
      const leftOffset = -2;

      return {
        top: rect.top + 'px',
        left: (rect.left + leftOffset) + 'px',
        width: rect.width + 'px',
        height: rect.height + 'px'
      };
    });

    // 提示框位置样式
    const tooltipStyle = computed(() => {
      const rect = targetRect.value;
      if (!rect) {
        return {
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)'
        };
      }

      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const tooltipWidth = 280;
      const tooltipHeight = 80;
      const gap = 15;

      let top, left, transform;

      // 默认：目标下方
      if (rect.bottom + tooltipHeight + gap <= viewportHeight) {
        top = rect.bottom + gap;
        transform = 'translateX(-50%)';
      }
      // 目标上方
      else if (rect.top - tooltipHeight - gap >= 0) {
        top = rect.top - tooltipHeight - gap;
        transform = 'translateX(-50%)';
      }
      // 居中
      else {
        top = Math.max(10, Math.min(viewportHeight - tooltipHeight - 10, (viewportHeight - tooltipHeight) / 2));
        transform = 'translateX(-50%)';
      }

      left = rect.left + rect.width / 2;

      // 不超出左右边界
      if (left - tooltipWidth / 2 < 10) {
        left = tooltipWidth / 2 + 10;
      } else if (left + tooltipWidth / 2 > viewportWidth - 10) {
        left = viewportWidth - tooltipWidth / 2 - 10;
      }

      return {
        top: top + 'px',
        left: left + 'px',
        transform: transform
      };
    });

    const nextStep = () => {
      store.tutorialStep++;
      if (store.tutorialStep >= store.tutorialSteps.length) {
        // 当前页面的引导完成
        store.tutorialActive = false;
        // 只有 main 引导完成时才设置全局完成标记
        if (store.tutorialContext === 'main') {
          store.hasCompletedTutorial = true;
        }
      }
    };

    return { store, currentStep, positionStable, targetRect, highlightStyle, tooltipStyle, nextStep };
  }
};

// ==================== 创建 Vue 应用 ====================
const app = createApp({
  components: {
    GameStart,
    BadgeSelect,
    ProjectKickoff,
    ProjectRecruitment,
    GameMain,
    WeekSettlement,
    SprintSettlement,
    TutorialOverlay
  },
  setup() {
    // 全局音乐和暂停控制
    const showPauseMenu = ref(false);
    const musicMuted = ref(false);
    let bgMusic = null;

    onMounted(() => {
      bgMusic = document.getElementById('bgMusic');
      if (bgMusic) {
        bgMusic.addEventListener('play', () => { musicMuted.value = false; });
        bgMusic.addEventListener('pause', () => { musicMuted.value = true; });
        musicMuted.value = bgMusic.paused;
      }
    });

    // 切换音乐
    const toggleMusic = () => {
      if (bgMusic) {
        if (bgMusic.paused) {
          bgMusic.play();
        } else {
          bgMusic.pause();
        }
      }
    };

    // 切换暂停菜单
    const togglePauseMenu = () => {
      showPauseMenu.value = !showPauseMenu.value;
    };

    // 显示帮助
    const showHelp = () => {
      showPauseMenu.value = false;
      ElMessageBox.alert(
        '· 开发部门负责产出代码\n· 测试部门减少代码回退\n· 审计部门降低事件概率\n· 疲劳过高会降低效率\n· 合理使用福利提升产出',
        '帮助信息',
        { confirmButtonText: '知道了' }
      );
    };

    // 退出游戏
    const exitGame = () => {
      showPauseMenu.value = false;
      ElMessageBox.confirm(
        '确定要退出游戏吗？',
        '退出确认',
        {
          confirmButtonText: '确定退出',
          cancelButtonText: '继续游戏',
          type: 'warning'
        }
      ).then(() => {
        store.clearSave();
        store.reset();
        store.navigate('GameStart');
      }).catch(() => {});
    };

    return { store, showPauseMenu, musicMuted, toggleMusic, togglePauseMenu, showHelp, exitGame };
  },
  template: `
    <div class="app-container">
      <!-- 全局控制栏（GameStart页面除外） -->
      <div v-if="store.currentPage !== 'GameStart'" class="global-control-bar">
        <!-- 音乐按钮 -->
        <button class="music-btn wireframe-btn" @click="toggleMusic">
          <svg v-if="!musicMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;">
            <path d="M11 5L6 9H2v6h4l5 4V5z"/>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
          </svg>
          <svg v-if="musicMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;">
            <path d="M11 5L6 9H2v6h4l5 4V5z"/>
            <line x1="23" y1="17" x2="17" y2="11"/>
            <line x1="17" y1="17" x2="23" y2="11"/>
          </svg>
        </button>
        <!-- 暂停按钮 -->
        <button class="pause-btn wireframe-btn" @click="togglePauseMenu">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;">
            <line x1="6" y1="4" x2="6" y2="20"/>
            <line x1="18" y1="4" x2="18" y2="20"/>
          </svg>
        </button>
      </div>
      <!-- 暂停菜单 -->
      <div v-if="showPauseMenu && store.currentPage !== 'GameStart'" class="pause-menu-popup">
        <div class="pause-menu-item" @click="showHelp">📖 帮助</div>
        <div class="pause-menu-item" @click="exitGame">🚪 退出</div>
      </div>
      <transition name="page-fade" mode="out-in">
        <component :is="store.currentPage" :key="store.currentPage"></component>
      </transition>
      <TutorialOverlay v-if="store.tutorialActive" />
    </div>
  `
    </div>
  `
});

// 使用 Element Plus
app.use(ElementPlus);

// 挂载
app.mount('#app');

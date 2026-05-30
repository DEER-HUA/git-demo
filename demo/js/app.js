// Vue3 主应用
console.log('=== App loading ===');
console.log('Vue exists:', typeof Vue);
console.log('ElementPlus exists:', typeof ElementPlus);
console.log('Store exists:', typeof store !== 'undefined');

try {
  var { createApp, ref, computed, onMounted, onBeforeUnmount } = Vue;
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
      <div class="card-grid" style="grid-template-columns: repeat(2, 1fr); gap: 10px; max-width: 400px; margin-bottom: 20px;">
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
      <button class="wireframe-btn" :disabled="!selectedId" @click="nextStep">下一步</button>
    </div>
  `,
  setup() {
    const selectedId = ref(null);
    const cultures = CULTURES;

    const selectCulture = (culture) => {
      selectedId.value = culture.id;
      store.selectedCulture = culture;
    };

    const nextStep = () => {
      if (store.route === 'novice' && !store.hasCompletedTutorial) {
        store.tutorialActive = true;
        store.tutorialContext = 'kickoff';
        store.tutorialStep = 0;
        store.tutorialSteps = TUTORIAL_CONFIG.kickoff.steps;
      }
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
      <p class="page-subtitle">分工合作，取长补短</p>
      <div style="width: 100%; max-width: 400px; margin-bottom: 20px;">
        <div v-for="role in roles" :key="role.key" class="employee-card" style="margin-bottom: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <h4>{{ role.label }}</h4>
            <button
              class="wireframe-btn"
              :data-role="role.key"
              style="padding: 4px 8px; font-size: 11px; min-width: 60px;"
              :disabled="store.team[role.key] && store.team[role.key].refreshed"
              @click="refreshEmployee(role.key)"
            >
              刷新
            </button>
          </div>
          <div v-if="store.team[role.key]" style="font-size: 12px; line-height: 1.8;">
            <div style="display: flex; justify-content: space-between;">
              <span>岗位: {{ store.team[role.key].name }}</span>
              <span
                class="quality-badge"
                :class="'quality-' + store.team[role.key].quality"
              ></span>
            </div>
            <div>效率: {{ store.team[role.key].efficiency }}</div>
            <div>疲劳速度: {{ store.team[role.key].fatigueSpeed }}</div>
            <div>薪资: {{ store.team[role.key].salary }}</div>
            <div>出错率: {{ store.team[role.key].errorRate }}%</div>
            <div v-if="store.team[role.key].trait" style="color: #0066cc;">特性: {{ store.team[role.key].trait }}</div>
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

    // 初始化员工
    if (!store.team.dev) store.team.dev = Utils.generateEmployee('dev');
    if (!store.team.test) store.team.test = Utils.generateEmployee('test');
    if (!store.team.audit) store.team.audit = Utils.generateEmployee('audit');

    const refreshEmployee = (role) => {
      if (store.team[role] && !store.team[role].refreshed) {
        store.team[role] = Utils.generateEmployee(role);
        store.team[role].refreshed = true;
      }
    };

    const startGame = () => {
      GameLogic.initNewGame();
      if (store.route === 'novice') {
        store.tutorialActive = true;
        store.tutorialContext = 'main';
        store.tutorialStep = 0;
        store.tutorialSteps = TUTORIAL_CONFIG.main.steps;
      }
      store.navigate('GameMain');
    };

    return { store, roles, refreshEmployee, startGame };
  }
};

// 游戏主界面
const GameMain = {
  template: `
    <div class="page-container" style="overflow-y: auto; justify-content: flex-start; padding-top: 10px; padding-bottom: 80px;">
      <!-- 顶部标题栏 -->
      <div style="display: flex; justify-content: space-between; align-items: center; width: 100%; max-width: 400px; margin-bottom: 10px; padding: 8px; border: 2px solid #000;">
        <div class="culture-tag" style="font-size: 12px;">
          {{ store.selectedCulture ? store.selectedCulture.name : '未选择文化' }}
        </div>
        <button class="help-btn wireframe-btn" style="padding: 4px 8px; min-width: 30px;" @click="showHelp">?</button>
      </div>

      <!-- 数据面板 -->
      <div class="data-panel" style="max-width: 400px;">
        <div class="panel-title">数据面板</div>
        <div class="sprint-info" style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 8px;">
          <span>当前周期: {{ store.currentSprint }}/{{ totalSprints }}</span>
          <span>回合数: {{ store.currentTurn }}/{{ turnsPerSprint }}</span>
        </div>
        <div class="summary-panel" style="font-size: 11px; margin-bottom: 8px;">
          <div style="border: 1px solid #000; padding: 6px; margin-bottom: 4px;">
            <strong>汇总洞察</strong>
            <div>本周目标: {{ sprintTarget }}K</div>
            <div>当前累计: {{ Math.floor(store.currentLOC) }}K</div>
          </div>
        </div>
        <div class="event-panel" style="border: 1px solid #000; padding: 6px; margin-bottom: 8px;" v-if="store.currentEvent">
          <strong>公司风云</strong>
          <div style="font-size: 11px; margin: 4px 0;">{{ store.currentEvent.name }}</div>
          <div style="font-size: 10px; color: #666; margin-bottom: 4px;">{{ store.currentEvent.desc }}</div>
          <div style="display: flex; gap: 8px; margin-top: 4px;">
            <button class="event-action wireframe-btn" style="padding: 2px 6px; font-size: 10px; min-width: 60px;" @click="handleEvent('deal')">
              应对(花费{{ store.currentEvent.cost }}预算)
            </button>
            <button class="event-ignore wireframe-btn" style="padding: 2px 6px; font-size: 10px; min-width: 60px;" @click="handleEvent('ignore')">
              不作为
            </button>
          </div>
        </div>
        <div class="budget-panel" style="font-size: 12px;">
          <strong>可支配预算: {{ store.budget }}</strong>
        </div>
      </div>

      <!-- 公司福利区 -->
      <div class="welfare-section" style="width: 100%; max-width: 400px; margin: 10px 0;">
        <div style="font-weight: bold; margin-bottom: 8px;">公司福利</div>
        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-bottom: 8px;">
          <div
            v-for="card in store.welfareCards"
            :key="card.uid"
            class="welfare-card"
            :class="{ active: card.active }"
            @click="toggleWelfare(card)"
          >
            <div style="font-weight: bold; font-size: 12px;">{{ card.name }}</div>
            <div style="font-size: 10px; color: #666;">{{ card.desc }}</div>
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
          <div class="loc-bar-text">{{ Math.floor(store.currentLOC) }}K / {{ totalTarget }}K</div>
        </div>
      </div>

      <!-- 三部门卡片区 -->
      <div style="width: 100%; max-width: 400px; margin: 10px 0;">
        <div v-for="dept in displayDepts" :key="dept.role" :class="'dept-card ' + dept.role" style="margin-bottom: 10px;">
          <div class="dept-title">{{ dept.name }}</div>
          <div style="font-size: 12px; line-height: 1.8;">
            <div>{{ dept.role === 'dev' ? '开发效率' : dept.role === 'test' ? '测试效率' : '风险控制' }}: {{ dept.efficiency }}</div>
            <div>疲劳程度: {{ dept.fatigue }}% {{ Utils.getFatigueState(dept.fatigue).emoji }}</div>
            <div>出错率: {{ dept.errorRate }}%</div>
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

    const totalSprints = GAME_CONFIG.totalSprints;
    const turnsPerSprint = GAME_CONFIG.turnsPerSprint;
    const totalTarget = GAME_CONFIG.totalTarget;

    const sprintTarget = computed(() => {
      return GameLogic.getCurrentSprintTarget();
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
    });

    const showHelp = () => {
      alert('帮助信息：\n\n' +
        '· 开发部门负责产出代码\n' +
        '· 测试部门减少代码回退\n' +
        '· 审计部门降低事件概率\n' +
        '· 疲劳过高会降低效率\n' +
        '· 合理使用福利提升产出');
    };

    const handleEvent = (action) => {
      if (action === 'deal') {
        eventModalData.value = store.currentEvent;
        showEventModal.value = true;
      } else {
        // 不作为：标记为未处理，但保留事件对象以便 settleTurn 处理
        store.eventHandled = false;
        // 不移除 store.currentEvent，让 settleTurn 统一处理
      }
    };

    const confirmEventAction = (action) => {
      if (action === 'deal') {
        const cost = eventModalData.value.cost || 0;
        if (store.budget >= cost) {
          store.budget -= cost;
          store.eventHandled = true;
          // 不移除 store.currentEvent，让 settleTurn 统一处理
        } else {
          alert('预算不足，无法应对！');
        }
      } else if (action === 'ignore') {
        store.eventHandled = false;
        // 不移除 store.currentEvent，让 settleTurn 统一处理
      }
      showEventModal.value = false;
    };

    const toggleWelfare = (card) => {
      if (card.active) {
        card.active = false;
        store.activeWelfare = store.activeWelfare.filter(w => w.uid !== card.uid);
      } else {
        card.active = true;
        store.activeWelfare.push(card);
        GameLogic.applyWelfare(card);
      }
    };

    const refreshWelfare = () => {
      if (GameLogic.refreshWelfare()) {
        alert('福利卡已刷新！');
      } else {
        alert('预算不足！');
      }
    };

    const nextTurn = () => {
      GameLogic.settleTurn();
      store.save();
      store.navigate('WeekSettlement');
    };

    return {
      store, Utils, totalSprints, turnsPerSprint, totalTarget,
      sprintTarget, locProgress, welfareRefreshCost, displayDepts,
      showEventModal, eventModalData, showHelp, handleEvent,
      confirmEventAction, toggleWelfare, refreshWelfare, nextTurn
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
              <span>{{ settlementData ? settlementData.locProduced : 0 }}K</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span>累计代码</span>
              <span>{{ settlementData ? Math.floor(settlementData.currentLOC) : 0 }}K</span>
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
      </div>
      <button class="wireframe-btn" @click="nextPeriod">进入下一周期</button>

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

    const gameOverTitle = computed(() => {
      return store.gameResult === 'win' ? '恭喜通关！' : '项目失败';
    });

    const gameOverMessage = computed(() => {
      if (store.gameResult === 'win') {
        return `你在 ${store.currentSprint} 个 Sprint 内完成了项目目标！\n累计代码: ${Math.floor(store.currentLOC)}K`;
      }
      return `项目未能在规定时间内完成。\n累计代码: ${Math.floor(store.currentLOC)}K / ${GAME_CONFIG.totalTarget}K`;
    });

    const nextPeriod = () => {
      if (!store.gameOver) {
        store.navigate('GameMain');
      }
    };

    const restartGame = () => {
      store.clearSave();
      store.reset();
      store.navigate('GameStart');
    };

    return { store, settlementData, gameOverTitle, gameOverMessage, nextPeriod, restartGame };
  }
};

// 引导遮罩组件
const TutorialOverlay = {
  template: `
    <div class="tutorial-overlay">
      <div class="tutorial-darken" @click="nextStep"></div>
      <div v-if="currentStep" class="tutorial-tooltip" :style="tooltipStyle" @click.stop>
        {{ currentStep.text }}
        <div style="font-size: 11px; color: #666; margin-top: 8px; text-align: center;">点击空白处继续</div>
      </div>
    </div>
  `,
  setup() {
    const currentStep = computed(() => {
      if (!store.tutorialActive || !store.tutorialSteps.length) return null;
      return store.tutorialSteps[store.tutorialStep];
    });

    const tooltipStyle = computed(() => {
      const step = currentStep.value;
      if (!step || !step.target) {
        return {
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)'
        };
      }

      // 等待 DOM 更新后计算位置
      const targetEl = document.querySelector(step.target);
      if (!targetEl) {
        return {
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)'
        };
      }

      const rect = targetEl.getBoundingClientRect();
      const tooltipTop = rect.bottom + 10;
      const tooltipLeft = rect.left + rect.width / 2;

      return {
        top: tooltipTop + 'px',
        left: tooltipLeft + 'px',
        transform: 'translateX(-50%)'
      };
    });

    const nextStep = () => {
      store.tutorialStep++;
      if (store.tutorialStep >= store.tutorialSteps.length) {
        store.tutorialActive = false;
        store.hasCompletedTutorial = true;
      }
    };

    return { store, currentStep, tooltipStyle, nextStep };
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
    TutorialOverlay
  },
  setup() {
    return { store };
  },
  template: `
    <div class="app-container">
      <component :is="store.currentPage"></component>
      <TutorialOverlay v-if="store.tutorialActive" />
    </div>
  `
});

// 使用 Element Plus
app.use(ElementPlus);

// 挂载
app.mount('#app');

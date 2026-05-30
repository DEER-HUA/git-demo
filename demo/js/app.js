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
      <p class="page-subtitle">分工合作，取长补短</p>
      <div style="width: 100%; max-width: 400px; margin-bottom: 20px;">
        <div v-for="role in roles" :key="role.key" class="employee-card" style="margin-bottom: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <h4>{{ role.label }}</h4>
            <button
              class="wireframe-btn refresh-btn"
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

    // 页面加载时激活 recruitment 引导
    // 条件：新手路线 + kickoff 引导已完成（或跳过） + 本页面引导未激活
    onMounted(() => {
      if (store.route === 'novice' && !store.hasCompletedTutorial) {
        // 延迟激活，确保 kickoff 引导状态已清除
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

    const refreshEmployee = (role) => {
      if (store.team[role] && !store.team[role].refreshed) {
        store.team[role] = Utils.generateEmployee(role);
        store.team[role].refreshed = true;
      }
    };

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

    return { store, roles, refreshEmployee, startGame };
  }
};

// 游戏主界面
const GameMain = {
  template: `
    <div class="page-container" style="overflow-y: auto; justify-content: flex-start; padding-top: 10px; padding-bottom: 80px;">
      <!-- 顶部标题栏：显示文化标语 -->
      <div class="culture-header" style="display: flex; justify-content: space-between; align-items: center; width: 100%; max-width: 400px; margin-bottom: 10px; padding: 10px; border: 2px solid #000; background: #f8f8f8;">
        <div class="culture-tag" style="font-size: 12px; font-weight: bold;">
          {{ store.selectedCulture ? store.selectedCulture.name : '未选择文化' }}
        </div>
        <div class="culture-slogan" style="font-size: 11px; color: #666; text-align: center; flex: 1; padding: 0 10px;">
          {{ cultureSlogan }}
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
            <div>目标: {{ sprintTargetDisplay }}</div>
            <div>当前累计: {{ store.currentLOC.toFixed(1) }}K</div>
          </div>
        </div>
        <div class="event-panel" style="border: 1px solid #000; padding: 6px; margin-bottom: 8px;" v-if="store.currentEvent">
          <strong>公司风云</strong>
          <div style="font-size: 11px; margin: 4px 0;">{{ store.currentEvent.name }}</div>
          <div style="font-size: 10px; color: #666; margin-bottom: 4px;">{{ store.currentEvent.desc }}</div>
          <!-- 负面事件按钮区域：未处理时显示 -->
          <div v-if="store.currentEvent.type === 'negative' && !store.eventResolved" style="display: flex; gap: 8px; margin-top: 4px;">
            <button class="event-action wireframe-btn" style="padding: 2px 6px; font-size: 10px; min-width: 60px;" :disabled="store.budget < store.currentEvent.cost" @click="handleEvent('deal')">
              应对(花费{{ store.currentEvent.cost }}预算)
            </button>
            <button class="event-ignore wireframe-btn" style="padding: 2px 6px; font-size: 10px; min-width: 60px;" @click="handleEvent('ignore')">
              不作为
            </button>
          </div>
          <!-- 已处理状态显示 -->
          <div v-if="store.currentEvent.type === 'negative' && store.eventResolved" style="font-size: 10px; margin-top: 4px;">
            <span v-if="store.eventHandled" style="color: #4CAF50;">✅ 已应对</span>
            <span v-if="!store.eventHandled" style="color: #f44336;">⚠️ 已选择不作为</span>
          </div>
          <div v-if="store.predictedEvent" style="font-size: 10px; color: #0066cc; margin-top: 4px; border-top: 1px dashed #ccc; padding-top: 4px;">
            🔮 数据预知: 下一个事件倾向为<strong>{{ store.predictedEvent.type === 'negative' ? '负面' : '正面' }}</strong>
          </div>
          <!-- 风险预警预知（高级审计特性） -->
          <div v-if="store.auditPredictedEvent" style="font-size: 10px; color: #ff6600; margin-top: 4px; border-top: 1px dashed #ccc; padding-top: 4px;">
            ⚠️ 风险预警: 下回合可能遭遇<strong>{{ store.auditPredictedEvent.name }}</strong>
            <div style="font-size: 9px; color: #999;">{{ store.auditPredictedEvent.desc }}</div>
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
            <div style="font-size: 10px; margin-top: 4px;">花费: {{ card.cost || 0 }} 预算</div>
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
        <div v-for="dept in displayDepts" :key="dept.role" :class="'dept-card ' + dept.role" style="margin-bottom: 10px;">
          <div class="dept-title">{{ dept.name }}</div>
          <div style="font-size: 12px; line-height: 1.8;">
            <div>{{ dept.role === 'dev' ? '开发效率' : dept.role === 'test' ? '测试效率' : '风险控制' }}: {{ dept.efficiency }}</div>
            <div>疲劳程度: {{ Math.round(dept.fatigue) }}% {{ Utils.getFatigueState(dept.fatigue).emoji }}</div>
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

    // 文化标语
    const cultureSlogan = computed(() => {
      if (store.selectedCulture) {
        const culture = CULTURES.find(c => c.id === store.selectedCulture.id);
        return culture?.slogan || '';
      }
      return '';
    });

    const sprintTarget = computed(() => {
      return GameLogic.getCurrentSprintTarget();
    });

    // 周期目标显示（完整计算过程）
    const sprintTargetDisplay = computed(() => {
      const currentSprint = store.currentSprint;
      const baseTarget = GAME_CONFIG.sprintTargets[currentSprint - 1] || 15;
      const inflation = store.sprintInflationAmount || 0;
      const previousAccumulated = currentSprint > 1 ? (store.adjustedSprintTarget || 0) : 0;
      const finalTarget = sprintTarget.value;

      // 第1周期
      if (currentSprint === 1) {
        const adjusted = store.adjustedSprintTarget || baseTarget;
        // 如果有累计目标调整（膨胀），显示计算过程
        if (adjusted !== baseTarget) {
          const prevInflation = adjusted - baseTarget;
          return `${baseTarget}+${prevInflation}=${adjusted}K`;
        }
        if (inflation > 0) {
          return `${baseTarget}+${inflation}=${finalTarget}K`;
        }
        return `${baseTarget}K`;
      }

      // 其他周期
      const parts = [];
      parts.push(previousAccumulated); // 上周期累计
      parts.push(baseTarget); // 本周期基础
      if (inflation > 0) {
        parts.push(inflation); // 本周期膨胀
      }
      return parts.join('+') + `=${finalTarget}K`;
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
      updateDevEfficiency();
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
      // 已处理过的事件不可再次操作
      if (store.eventResolved) return;

      if (action === 'deal') {
        if (store.budget < (store.currentEvent.cost || 0)) {
          alert('预算不足，无法应对！');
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
          alert('预算不足，无法应对！');
        }
      } else if (action === 'ignore') {
        store.eventHandled = false;
        store.eventResolved = true;
      }
      showEventModal.value = false;
    };

    // 根据 baseEfficiency + 当前激活福利重新计算开发部门显示效率
    const updateDevEfficiency = () => {
      const dept = store.departments.dev;
      if (!dept) return;
      let eff = dept.baseEfficiency;
      store.activeWelfare.forEach(w => {
        if (w.id === 'coffee') eff *= 1.05;
        if (w.id === 'hackathon') eff *= 1.8;
      });
      dept.efficiency = Math.round(eff);
    };

    const toggleWelfare = (card) => {
      if (card.active) {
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
        if (card.id === 'training' && card._prevErrorRate) {
          Object.entries(store.departments).forEach(([key, d]) => {
            if (d && card._prevErrorRate[key] !== undefined) {
              d.errorRate = card._prevErrorRate[key];
            }
          });
        }
        // 退还已花费的预算
        store.budget += (card.cost || 0);
        // 重新计算显示效率
        updateDevEfficiency();
      } else {
        // 检查预算是否足够
        const cost = card.cost || 0;
        if (store.budget < cost) {
          alert('预算不足，无法激活该福利！');
          return;
        }
        // 检查责任兜底的 LOC 条件
        if (card.requireLOCBelow && store.currentLOC / GAME_CONFIG.totalTarget >= card.requireLOCBelow) {
          alert('当前进度已超过' + Math.round(card.requireLOCBelow * 100) + '%，无法激活责任兜底！');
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
        // 重新计算显示效率
        updateDevEfficiency();
      }
    };

    const refreshWelfare = () => {
      if (GameLogic.refreshWelfare()) {
        alert('福利卡已刷新！');
        updateDevEfficiency();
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
      cultureSlogan, sprintTarget, sprintTargetDisplay, locProgress, welfareRefreshCost, displayDepts,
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
              <span>{{ settlementData ? settlementData.locProduced : 0 }}K</span>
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
              {{ sprintData.metTarget ? '✅ 达标！' : '❌ 未达标' }}
            </div>
            <div style="font-size: 12px; line-height: 2;">
              <div>本周期产出: {{ sprintData.sprintLOC.toFixed(1) }}K</div>
              <div>周期目标: {{ sprintData.sprintTarget }}K</div>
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
      <button class="wireframe-btn" @click="nextPeriod">{{ isSprintEnd ? '进入下一周期' : '继续游戏' }}</button>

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
          <div class="panel-title">{{ metTarget ? '✅ 达标！' : '❌ 未达标' }}</div>
          <div style="font-size: 14px; padding: 15px; line-height: 2;">
            <div style="display: flex; justify-content: space-between;">
              <span>本周期产出</span>
              <span>{{ sprintData ? sprintData.sprintLOC.toFixed(1) : 0 }}K</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span>周期目标</span>
              <span>{{ sprintData ? sprintData.sprintTarget : 0 }}K</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span>累计目标</span>
              <span>{{ sprintData ? sprintData.accumulatedTarget : 0 }}K</span>
            </div>
          </div>
        </div>
        <div class="data-panel" style="margin-bottom: 15px;">
          <div class="panel-title">奖惩结果</div>
          <div style="font-size: 12px; padding: 10px; line-height: 2;">
            <div v-if="metTarget" style="color: #4CAF50;">
              🎉 达标奖励：预算 +{{ sprintData ? sprintData.reward : 0 }}
            </div>
            <div v-if="!metTarget" style="color: #f44336;">
              ⚠️ 未达标惩罚：预算 -{{ sprintData ? sprintData.penalty : 0 }}，疲劳 +{{ sprintData ? sprintData.fatiguePenalty : 0 }}%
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
      <!-- 高亮框：突出显示目标元素 -->
      <div v-if="currentStep && highlightStyle" class="tutorial-highlight" :style="highlightStyle"></div>
      <!-- 提示框 -->
      <div v-if="currentStep && targetRect" class="tutorial-tooltip" :style="tooltipStyle" @click.stop>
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

    // 计算目标元素的位置矩形
    const targetRect = computed(() => {
      const step = currentStep.value;
      if (!step || !step.target) return null;

      const targetEl = document.querySelector(step.target);
      if (!targetEl) return null;

      // 滚动到目标元素，确保可见
      targetEl.scrollIntoView({ behavior: 'instant', block: 'center' });

      return targetEl.getBoundingClientRect();
    });

    // 高亮框样式
    const highlightStyle = computed(() => {
      const rect = targetRect.value;
      if (!rect) return null;

      return {
        top: rect.top + 'px',
        left: rect.left + 'px',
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

    return { store, currentStep, targetRect, highlightStyle, tooltipStyle, nextStep };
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

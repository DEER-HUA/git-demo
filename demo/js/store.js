// 全局状态管理（使用 Vue3 reactive）
const { reactive } = Vue;

const store = reactive({
  // 存档相关
  hasCompletedTutorial: false,
  hasValidSave: false,

  // 游戏状态
  route: '',
  currentPage: 'GameStart',
  currentSprint: 1,
  currentTurn: 1,

  // 公司文化
  selectedCulture: null,

  // 团队配置
  team: {
    dev: null,
    test: null,
    audit: null
  },

  // 进度数据
  currentLOC: 0,
  budget: 20,
  adjustedSprintTarget: null, // 需求膨胀后的调整目标
  sprintInflationAmount: 0, // 本周期膨胀增量
  nextSprintStartLOC: 0, // 本周期开始时的累计 LOC（用于计算周期产出）

  // 福利系统
  activeWelfare: [],
  welfareCards: [],
  welfareRefreshCount: 0,
  usedOncePerGame: [],
  welfareActivationCount: {}, // 记录每种福利卡激活次数（用于效果递减）

  // 部门状态
  departments: {
    dev: { name: '开发', efficiency: 0, fatigue: 0, errorRate: 0, baseEfficiency: 0, locProduced: 0 },
    test: { name: '测试', efficiency: 0, fatigue: 0, errorRate: 0, baseEfficiency: 0 },
    audit: { name: '审计', efficiency: 0, fatigue: 0, errorRate: 0, baseEfficiency: 0 }
  },

  // 事件
  currentEvent: null,
  eventHandled: false,
  eventResolved: false, // 事件已处理（应对或不作为后不可再点击）
  activeEvents: [], // 持续生效的事件列表

  // 结算数据
  settlementData: null,

  // 引导状态
  tutorialActive: false,
  tutorialStep: 0,
  tutorialContext: '',
  tutorialSteps: [],

  // 游戏结束
  gameOver: false,
  gameResult: '',
  loseReason: '',
  keyLeaveCount: 0, // 核心人员离职累计次数
  showSprintSettlement: false, // 显示周期结算页面
  sprintSettlementData: null, // 周期结算数据

  // 预知事件（数据驱动文化）
  predictedEvent: null,

  // 风险预警预知事件（高级审计特性）
  auditPredictedEvent: null,

  // 方法
  reset() {
    this.currentSprint = 1;
    this.currentTurn = 1;
    this.selectedCulture = null;
    this.team = { dev: null, test: null, audit: null };
    this.currentLOC = 0;
    this.budget = GAME_CONFIG.initialBudget;
    this.adjustedSprintTarget = null;
    this.sprintInflationAmount = 0;
    this.nextSprintStartLOC = 0;
    this.activeWelfare = [];
    this.welfareCards = [];
    this.welfareRefreshCount = 0;
    this.usedOncePerGame = [];
    this.welfareActivationCount = {};
    this.departments = {
      dev: { name: '开发', efficiency: 0, fatigue: 0, errorRate: 0, baseEfficiency: 0, locProduced: 0 },
      test: { name: '测试', efficiency: 0, fatigue: 0, errorRate: 0, baseEfficiency: 0 },
      audit: { name: '审计', efficiency: 0, fatigue: 0, errorRate: 0, baseEfficiency: 0 }
    };
    this.currentEvent = null;
    this.eventHandled = false;
    this.eventResolved = false;
    this.activeEvents = [];
    this.settlementData = null;
    this.tutorialActive = false;
    this.tutorialStep = 0;
    this.tutorialContext = '';
    this.tutorialSteps = [];
    this.gameOver = false;
    this.gameResult = '';
    this.loseReason = '';
    this.keyLeaveCount = 0;
    this.showSprintSettlement = false;
    this.sprintSettlementData = null;
    this.predictedEvent = null;
    this.auditPredictedEvent = null;
  },

  // 导航
  navigate(page) {
    this.currentPage = page;
  },

  // 保存进度
  save() {
    try {
      const data = {
        hasCompletedTutorial: this.hasCompletedTutorial,
        currentSprint: this.currentSprint,
        currentTurn: this.currentTurn,
        selectedCulture: this.selectedCulture,
        team: this.team,
        currentLOC: this.currentLOC,
        budget: this.budget,
        activeWelfare: this.activeWelfare,
        welfareRefreshCount: this.welfareRefreshCount,
        welfareCards: this.welfareCards,
        usedOncePerGame: this.usedOncePerGame,
        departments: this.departments,
        route: this.route,
        eventHandled: this.eventHandled,
        currentEvent: this.currentEvent,
        activeEvents: this.activeEvents,
        tutorialActive: this.tutorialActive,
        tutorialStep: this.tutorialStep,
        tutorialContext: this.tutorialContext,
        tutorialSteps: this.tutorialSteps,
        gameOver: this.gameOver,
        gameResult: this.gameResult,
        settlementData: this.settlementData,
        nextSprintStartLOC: this.nextSprintStartLOC,
        adjustedSprintTarget: this.adjustedSprintTarget
      };
      localStorage.setItem('product_manager_save', JSON.stringify(data));
      this.hasValidSave = true;
    } catch (e) {
      console.error('存档失败:', e);
    }
  },

  // 加载进度
  load() {
    try {
      const data = localStorage.getItem('product_manager_save');
      if (data) {
        const parsed = JSON.parse(data);
        Object.assign(this, parsed);
        // 兼容旧存档：为缺失字段设置默认值
        if (this.welfareRefreshCount === undefined) this.welfareRefreshCount = 0;
        if (this.welfareCards === undefined) this.welfareCards = [];
        if (this.eventHandled === undefined) this.eventHandled = false;
        if (this.currentEvent === undefined) this.currentEvent = null;
        if (this.tutorialActive === undefined) this.tutorialActive = false;
        if (this.tutorialStep === undefined) this.tutorialStep = 0;
        if (this.tutorialContext === undefined) this.tutorialContext = '';
        if (this.tutorialSteps === undefined) this.tutorialSteps = [];
        if (this.gameOver === undefined) this.gameOver = false;
        if (this.gameResult === undefined) this.gameResult = '';
        if (this.settlementData === undefined) this.settlementData = null;
        if (this.usedOncePerGame === undefined) this.usedOncePerGame = [];
        if (this.activeEvents === undefined) this.activeEvents = [];
        if (this.nextSprintStartLOC === undefined) this.nextSprintStartLOC = 0;
        if (this.adjustedSprintTarget === undefined) this.adjustedSprintTarget = null;
        return true;
      }
    } catch (e) {
      console.error('读档失败:', e);
    }
    return false;
  },

  // 清除存档
  clearSave() {
    try {
      localStorage.removeItem('product_manager_save');
      this.hasValidSave = false;
    } catch (e) {
      console.error('清除存档失败:', e);
    }
  }
});

// 初始化时检查存档
try {
  const saved = localStorage.getItem('product_manager_save');
  if (saved) {
    store.hasValidSave = true;
  }
} catch (e) {
  console.error('检查存档失败:', e);
}

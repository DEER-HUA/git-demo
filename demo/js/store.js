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

  // 福利系统
  activeWelfare: [],
  welfareCards: [],
  welfareRefreshCount: 0,

  // 部门状态
  departments: {
    dev: { name: '开发', efficiency: 0, fatigue: 0, errorRate: 0, baseEfficiency: 0, locProduced: 0 },
    test: { name: '测试', efficiency: 0, fatigue: 0, errorRate: 0, baseEfficiency: 0 },
    audit: { name: '审计', efficiency: 0, fatigue: 0, errorRate: 0, baseEfficiency: 0 }
  },

  // 事件
  currentEvent: null,
  eventHandled: false,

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

  // 方法
  reset() {
    this.currentSprint = 1;
    this.currentTurn = 1;
    this.selectedCulture = null;
    this.team = { dev: null, test: null, audit: null };
    this.currentLOC = 0;
    this.budget = 20;
    this.activeWelfare = [];
    this.welfareCards = [];
    this.welfareRefreshCount = 0;
    this.departments = {
      dev: { name: '开发', efficiency: 0, fatigue: 0, errorRate: 0, baseEfficiency: 0, locProduced: 0 },
      test: { name: '测试', efficiency: 0, fatigue: 0, errorRate: 0, baseEfficiency: 0 },
      audit: { name: '审计', efficiency: 0, fatigue: 0, errorRate: 0, baseEfficiency: 0 }
    };
    this.currentEvent = null;
    this.eventHandled = false;
    this.settlementData = null;
    this.tutorialActive = false;
    this.tutorialStep = 0;
    this.tutorialContext = '';
    this.tutorialSteps = [];
    this.gameOver = false;
    this.gameResult = '';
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
        departments: this.departments,
        route: this.route,
        eventHandled: this.eventHandled,
        currentEvent: this.currentEvent,
        tutorialActive: this.tutorialActive,
        tutorialStep: this.tutorialStep,
        tutorialContext: this.tutorialContext,
        tutorialSteps: this.tutorialSteps,
        gameOver: this.gameOver,
        gameResult: this.gameResult,
        settlementData: this.settlementData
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

// 游戏配置数据
const GAME_CONFIG = {
  sprintTargets: [15, 18, 22, 25, 28, 32, 35, 40, 45, 40], // 累计=300K=总目标，每周期不低于10K
  totalTarget: 300,
  initialBudget: 25,
  totalSprints: 10,
  turnsPerSprint: 4
};

// 公司文化配置
const CULTURES = [
  { id: 'normal', name: '一般管理', desc: '无奖励无惩罚', slogan: '稳扎稳打，步步为营', effects: {} },
  { id: 'free_range', name: '散养文化', desc: '开发效率-20%，疲劳固定为0，出错率-2%', slogan: '自由随性，快乐至上', effects: { devEfficiency: -20, fatigueFixed: true, errorRateBonus: -2 } },
  { id: 'opportunism', name: '投机主义', desc: '每回合预算+8，负面事件概率+50%，出错率+3%', slogan: '赌一把赢一把', effects: { budgetBonus: 8, negativeEventChance: 50, errorRateBonus: 3 } },
  { id: 'wolf', name: '狼性文化', desc: '开发效率+60%，疲劳+40%，负面概率+30%，出错率+3%', slogan: '不疯魔不成活', effects: { devEfficiency: 60, fatigueSpeed: 40, negativeEventChance: 30, errorRateBonus: 3 } },
  { id: 'engineer', name: '工程师文化', desc: '效率+10%，疲劳-10%，负面概率-10%，出错率-2%', slogan: '技术为王，匠心筑梦', effects: { devEfficiency: 10, fatigueSpeed: -10, negativeEventChance: -10, errorRateBonus: -2 } },
  { id: 'data_driven', name: '数据驱动', desc: '效率+5%，出错率-1%，预知负面事件', slogan: '数据说话，未卜先知', effects: { devEfficiency: 5, predictEvents: 3, errorRateBonus: -1 } },
  { id: 'user_first', name: '用户至上', desc: '好评如潮概率+50%，效果×3', slogan: '用户满意，就是胜利', effects: { goodReviewChance: 50, goodReviewMultiplier: 3 } },
  { id: 'result_oriented', name: '结果导向', desc: '效率+50%，疲劳+20%，出错率+2%，预知失效', slogan: '只看结果，不问过程', effects: { devEfficiency: 50, fatigueSpeed: 20, disablePredict: true, errorRateBonus: 2 } }
];

// 员工作成模板
const EMPLOYEE_TEMPLATES = {
  dev: [
    { name: '初级开发', efficiency: 80, fatigueSpeed: 15, salary: 3, errorRate: 8, quality: 'white', trait: '' },
    { name: '中级开发', efficiency: 100, fatigueSpeed: 12, salary: 5, errorRate: 5, quality: 'green', trait: '经验丰富' },
    { name: '高级开发', efficiency: 130, fatigueSpeed: 10, salary: 8, errorRate: 3, quality: 'yellow', trait: '敏捷开发理论' }
  ],
  test: [
    { name: '初级测试', efficiency: 70, fatigueSpeed: 12, salary: 3, errorRate: 6, quality: 'white', trait: '' },
    { name: '中级测试', efficiency: 90, fatigueSpeed: 10, salary: 4, errorRate: 4, quality: 'green', trait: '工程思维' },
    { name: '高级测试', efficiency: 110, fatigueSpeed: 8, salary: 6, errorRate: 2, quality: 'yellow', trait: '自动化测试' }
  ],
  audit: [
    { name: '初级审计', efficiency: 60, fatigueSpeed: 10, salary: 4, errorRate: 5, quality: 'white', trait: '完美主义' },
    { name: '中级审计', efficiency: 80, fatigueSpeed: 8, salary: 6, errorRate: 3, quality: 'green', trait: '流程优化' },
    { name: '高级审计', efficiency: 100, fatigueSpeed: 6, salary: 9, errorRate: 1, quality: 'yellow', trait: '风险预警' }
  ]
};

// 福利卡配置（全部实现）
const WELFARE_CARDS = [
  { id: 'coffee', name: '免费咖啡', desc: '全部门效率提高5%（仅本回合）', type: 'buff', duration: 1, cost: 2 },
  { id: 'outing', name: '旅游团建', desc: '恢复全部门所有疲劳度，但团建期间无法进行开发', type: 'special', duration: 1, cost: 5 },
  { id: 'flexible', name: '弹性工作制', desc: '疲劳速度-20%（散养文化时改为+20%效率）', type: 'buff', duration: -1, cost: 0 },
  { id: 'training', name: '技术培训', desc: '出错率降低10%，限用2次', type: 'buff', duration: -1, maxUses: 2, cost: 3 },
  { id: 'gym', name: '健身房会员', desc: '疲劳积累速率-10%', type: 'buff', duration: -1, cost: 1 },
  { id: 'stock', name: '股票期权', desc: '本局内不会触发核心员工离职事件', type: 'buff', duration: -1, cost: 10, oncePerGame: true },
  { id: 'hackathon', name: '黑客松', desc: '开发效率+80%，持续一回合，一局限一次', type: 'buff', duration: 1, oncePerGame: true, cost: 6 },
  { id: 'safety_net', name: '责任兜底', desc: '完成75%指标即算完成，只能在LOC<75%时激活', type: 'special', duration: -1, oncePerGame: true, cost: 6, requireLOCBelow: 0.75 },
  // 新增福利卡
  { id: 'snack', name: '下午茶点心', desc: '全部门效率+3%，疲劳-5%（小额增益）', type: 'buff', duration: 1, cost: 1 },
  { id: 'overtime', name: '加班补贴', desc: '开发效率+30%，但开发疲劳+15%（高风险）', type: 'buff', duration: 1, cost: 3 },
  { id: 'code_review', name: '代码审查强化', desc: '全部门出错率-15%，但效率-10%（稳健）', type: 'buff', duration: 1, cost: 2 },
  { id: 'tech_share', name: '技术分享会', desc: '随机提升某一部门效率+25%（不确定性）', type: 'buff', duration: 1, cost: 2 }
];

// 事件配置
const EVENTS = [
  { id: 'morale_high', name: '人员士气高涨', desc: '开发效率+20%，持续一段时间', type: 'positive', effect: { devEfficiency: 20 }, duration: 2, cost: 0 },
  { id: 'scope_creep', name: '需求膨胀', desc: '里程碑代码量增加20%', type: 'negative', effect: { locIncrease: 20 }, duration: 1, cost: 5 },
  { id: 'key_leave', name: '核心人员离职', desc: '开发效率降低30%，持续一段时间', type: 'negative', effect: { devEfficiency: -30 }, duration: 2, cost: 8 },
  { id: 'efficient_mgmt', name: '团队管理高效', desc: '高疲劳时开发效率加成，疲劳积累降低', type: 'positive', effect: { fatigueReduction: 20, devEfficiency: 10 }, duration: -1, cost: 0, highFatigueTrigger: true },
  { id: 'internal_conflict', name: '团队内讧', desc: '效率-50%，持续一段时间（狼性文化专属）', type: 'negative', effect: { devEfficiency: -50 }, duration: 2, cost: 6, requireCulture: 'wolf' },
  { id: 'expert_share', name: '技术大牛经验分享', desc: '出错率降低15%，持续一段时间', type: 'positive', effect: { errorRate: -15 }, duration: 2, cost: 3, budgetWeighted: true },
  { id: 'tool_upgrade', name: '工具链升级', desc: '开发效率+20%', type: 'positive', effect: { devEfficiency: 20 }, duration: 1, cost: 4 },
  { id: 'competitor_fail', name: '竞品失误', desc: '趁对手失误赶进度，代码产出直接加成20%', type: 'positive', effect: { locBonus: 20 }, duration: 1, cost: 0 },
  { id: 'investor', name: '投资人追加投资', desc: '下一个Sprint预算+50%', type: 'positive', effect: { budgetBonus: 50 }, duration: 1, cost: 0 },
  { id: 'open_source', name: '开源社区贡献', desc: '代码量直接加成25%', type: 'positive', effect: { locBonus: 25 }, duration: 1, cost: 0 },
  { id: 'copyright', name: '版权纠纷', desc: '使用可用预算进行一次性固定值支付，不作为对应支付数值不定', type: 'negative', effect: { budgetPenalty: 10 }, duration: 1, cost: 10 },
  { id: 'good_review', name: '用户好评如潮', desc: '开发效率+25%，35%概率连带触发人员士气高涨', type: 'positive', effect: { devEfficiency: 25, moraleChance: 35 }, duration: 2, cost: 0 },
  // 出错率专属事件
  { id: 'bug_outbreak', name: 'Bug大爆发', desc: '代码回退20%产出，出错率+5%。应对：回退和出错率减半', type: 'negative', effect: { locRollback: 20, errorRate: 5 }, duration: 1, cost: 6, highErrorRateTrigger: true },
  { id: 'customer_complaint', name: '客户投诉', desc: '预算损失10，出错率+3%。应对：损失和出错率减半', type: 'negative', effect: { budgetPenalty: 10, errorRate: 3 }, duration: 1, cost: 5, highErrorRateTrigger: true },
  { id: 'code_review', name: '代码审查通过', desc: '出错率降低20%，开发效率+10%', type: 'positive', effect: { errorRate: -20, devEfficiency: 10 }, duration: 1, cost: 0, lowErrorRateTrigger: true }
];

// 新手引导配置
const TUTORIAL_CONFIG = {
  kickoff: {
    steps: [
      { target: '.page-title', text: '本页用于选择团队文化，不同文化具有不同特性，请慎重选择', highlight: true },
      { target: '.culture-grid', text: '点击任意文化卡进行选择' },
      { target: '.next-btn', text: '点击此按钮，进入下一步' }
    ]
  },
  recruitment: {
    steps: [
      { target: '.page-container', text: '此页面选择你的成员，并有一次刷新机会' },
      { target: '.refresh-btn[data-role="dev"]', text: '刷新一次后无法再次刷新，可以点击空白区域跳过当前提示' },
      { target: '.refresh-btn[data-role="test"]', text: '刷新一次后无法再次刷新' },
      { target: '.refresh-btn[data-role="audit"]', text: '刷新一次后无法再次刷新' },
      { target: '.start-game-btn', text: '选择完成后，点击开始游戏，即可进行游玩' }
    ]
  },
  main: {
    steps: [
      { target: '.culture-tag', text: '这是你的公司文化' },
      { target: '.help-btn', text: '点击此处可查看帮助信息' },
      { target: '.data-panel', text: '数据面板展示当前游戏状态' },
      { target: '.sprint-info', text: '当前周期和回合数' },
      { target: '.summary-panel', text: '汇总洞察展示整体进度' },
      { target: '.event-panel', text: '公司风云展示当前事件' },
      { target: '.event-action', text: '应对按钮可处理当前事件' },
      { target: '.event-ignore', text: '不作为按钮可忽略当前事件' },
      { target: '.budget-panel', text: '可支配预算展示当前可用预算' },
      { target: '.welfare-section', text: '公司福利提供各种增益效果' },
      { target: '.welfare-refresh', text: '刷新按钮可更换福利卡' },
      { target: '.loc-bar', text: 'LOC进度条展示代码量进度' },
      { target: '.dept-card.dev', text: '开发部门负责代码产出' },
      { target: '.dept-card.test', text: '测试部门负责质量把控' },
      { target: '.dept-card.audit', text: '审计部门负责风险控制' },
      { target: '.next-turn-btn', text: '点击下一回合进入结算' }
    ]
  }
};

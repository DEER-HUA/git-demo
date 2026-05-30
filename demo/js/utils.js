// 工具函数
const Utils = {
  // 随机数生成
  random(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },

  // 生成随机员工
  generateEmployee(role) {
    const templates = EMPLOYEE_TEMPLATES[role];
    const template = templates[Math.floor(Math.random() * templates.length)];
    return {
      ...template,
      role,
      refreshed: false,
      currentEfficiency: template.efficiency,
      currentFatigue: 0,
      currentErrorRate: template.errorRate
    };
  },

  // 生成福利卡池
  generateWelfareCards() {
    const cards = [];
    const usedIds = new Set();
    while (cards.length < 4) {
      const card = WELFARE_CARDS[Math.floor(Math.random() * WELFARE_CARDS.length)];
      if (!usedIds.has(card.id)) {
        usedIds.add(card.id);
        cards.push({
          ...card,
          uid: Date.now() + Math.random(),
          uses: 0,
          active: false
        });
      }
    }
    return cards;
  },

  // 生成随机事件
  generateEvent(culture) {
    let availableEvents = [...EVENTS];
    // 根据文化过滤
    if (culture && culture.id === 'wolf') {
      availableEvents = availableEvents.filter(e => e.requireCulture !== 'wolf' || e.id === 'internal_conflict');
    } else {
      availableEvents = availableEvents.filter(e => !e.requireCulture);
    }
    const event = availableEvents[Math.floor(Math.random() * availableEvents.length)];
    return { ...event };
  },

  // 格式化数字
  formatNumber(num) {
    return num.toLocaleString('zh-CN');
  },

  // 获取品质颜色
  getQualityColor(quality) {
    const colors = { white: '#fff', green: '#90ee90', yellow: '#ffd700' };
    return colors[quality] || '#fff';
  },

  // 计算疲劳状态
  getFatigueState(fatigue) {
    if (fatigue >= 100) return { emoji: '💀', label: '崩溃', multiplier: 0 };
    if (fatigue >= 80) return { emoji: '😫', label: '重度疲劳', multiplier: 0.5 };
    if (fatigue >= 60) return { emoji: '😴', label: '轻度疲劳', multiplier: 0.8 };
    return { emoji: '😊', label: '正常', multiplier: 1 };
  }
};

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
      refreshed: false
    };
  },

  // 生成福利卡池
  generateWelfareCards() {
    // 过滤掉本局已使用过的 oncePerGame 卡
    const pool = WELFARE_CARDS.filter(c => !c.oncePerGame || !store.usedOncePerGame.includes(c.id));
    const cards = [];
    const usedIds = new Set();
    while (cards.length < 4 && pool.length > usedIds.size) {
      const card = pool[Math.floor(Math.random() * pool.length)];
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

    // 过滤需要高疲劳触发的事件（疲劳 < 60 时移除）
    const devFatigue = store.departments.dev ? store.departments.dev.fatigue : 0;
    if (devFatigue < 60) {
      availableEvents = availableEvents.filter(e => !e.highFatigueTrigger);
    }

    // 过滤出错率触发的事件
    const devErrorRate = store.departments.dev ? store.departments.dev.errorRate : 0;
    // 高出错率(>8%)才能触发 Bug大爆发、客户投诉
    if (devErrorRate <= 8) {
      availableEvents = availableEvents.filter(e => !e.highErrorRateTrigger);
    }
    // 低出错率(<=3%)才能触发 代码审查通过
    if (devErrorRate > 3) {
      availableEvents = availableEvents.filter(e => !e.lowErrorRateTrigger);
    }

    // 过滤预算权重事件（预算越低概率越低，预算 < 10 时移除）
    if (store.budget < 10) {
      availableEvents = availableEvents.filter(e => !e.budgetWeighted);
    }

    // 特性影响负面事件概率
    const auditTrait = store.team.audit ? store.team.audit.trait : '';
    const devTrait = store.team.dev ? store.team.dev.trait : '';

    // 完美主义（初级审计）：降低开发类负面事件概率×0.9（降低10%）
    // 流程优化（中级审计）：负面事件概率降低程度减少（降低5%）
    // 风险预警（高级审计）：不降低负面事件概率，但提前1周预知
    let negativeEventModifier = 1;
    if (auditTrait === '完美主义') {
      negativeEventModifier *= 0.9; // 降低10%
    } else if (auditTrait === '流程优化') {
      negativeEventModifier *= 0.95; // 降低5%（程度减少）
    }
    // 风险预警不提供概率降低

    // 经验丰富（中级开发）：开发类负面事件概率×0.85（降低15%）
    if (devTrait === '经验丰富') {
      negativeEventModifier *= 0.85;
    }

    // 出错率影响负面事件概率：高出错率增加负面事件概率
    if (devErrorRate > 6) {
      // 出错率每超过6%一点，负面概率+2%
      const errorRateBonus = (devErrorRate - 6) * 2;
      negativeEventModifier *= (1 + errorRateBonus / 100);
    }

    // negativeEventChance：调整正面/负面事件权重
    const negChance = (culture && culture.effects && culture.effects.negativeEventChance) || 0;
    if (negChance !== 0) {
      const roll = Math.random() * 100;
      // 应用特性对负面事件概率的修改
      const adjustedNegChance = negChance > 0 ? negChance * negativeEventModifier : negChance;
      if (adjustedNegChance > 0 && roll < adjustedNegChance) {
        // 偏向负面：从负面事件中选
        const negatives = availableEvents.filter(e => e.type === 'negative');
        if (negatives.length > 0) {
          const event = negatives[Math.floor(Math.random() * negatives.length)];
          return { ...event };
        }
      } else if (adjustedNegChance < 0 && roll < Math.abs(adjustedNegChance)) {
        // 偏向正面：从正面事件中选
        const positives = availableEvents.filter(e => e.type === 'positive');
        if (positives.length > 0) {
          const event = positives[Math.floor(Math.random() * positives.length)];
          return { ...event };
        }
      }
    }

    // 用户至上文化：提高 good_review 事件出现概率
    const goodReviewChance = (culture && culture.effects && culture.effects.goodReviewChance) || 0;
    if (goodReviewChance > 0) {
      const roll = Math.random() * 100;
      if (roll < goodReviewChance) {
        const goodReview = availableEvents.find(e => e.id === 'good_review');
        if (goodReview) return { ...goodReview };
      }
    }

    // 风险预警（高级审计）：预知下回合负面事件（在GameLogic.generateNewEvent中处理）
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

  // 计算疲劳状态（5档阶梯）
  getFatigueState(fatigue) {
    if (fatigue > 100) return { emoji: '💀', label: '崩溃', multiplier: 0 };
    if (fatigue >= 81) return { emoji: '😫', label: '重度疲劳', multiplier: 0.5 };
    if (fatigue >= 61) return { emoji: '😴', label: '中度疲劳', multiplier: 0.7 };
    if (fatigue >= 41) return { emoji: '😐', label: '轻微疲劳', multiplier: 0.9 };
    if (fatigue >= 21) return { emoji: '😊', label: '正常', multiplier: 1 };
    return { emoji: '⚡', label: '精力充沛', multiplier: 1.1 };
  },

  // 获取出错率等级（用于视觉反馈和事件触发）
  getErrorRateLevel(errorRate) {
    if (errorRate <= 3) return { level: 'excellent', color: '#4CAF50', label: '优秀', emoji: '✅' };
    if (errorRate <= 6) return { level: 'normal', color: '#666', label: '正常', emoji: '📋' };
    if (errorRate <= 10) return { level: 'warning', color: '#ff9800', label: '警告', emoji: '⚠️' };
    return { level: 'danger', color: '#f44336', label: '危险', emoji: '🔴' };
  },

  // 计算LOC回退风险（基于出错率）
  calculateRollbackRisk(errorRate) {
    // 出错率越高，回退概率越大，回退量越多
    if (errorRate <= 3) return { chance: 0, maxRollback: 0 };  // 优秀：无回退风险
    if (errorRate <= 6) return { chance: 5, maxRollback: 0.1 }; // 正常：5%概率，最多回退10%产出
    if (errorRate <= 10) return { chance: 15, maxRollback: 0.2 }; // 警告：15%概率，最多回退20%产出
    return { chance: 30, maxRollback: 0.3 };  // 危险：30%概率，最多回退30%产出
  }
};

// 核心游戏逻辑
const GameLogic = {
  // 初始化新游戏
  initNewGame() {
    // 保存招聘阶段生成的员工（reset会清空team）
    const savedTeam = store.team;
    store.reset();
    store.team = savedTeam;
    store.budget = GAME_CONFIG.initialBudget;
    store.welfareCards = Utils.generateWelfareCards();
    this.initDepartments();
    // 生成初始事件
    this.generateNewEvent();
  },

  // 生成新事件
  generateNewEvent() {
    // 检查股票期权（防止核心员工离职）
    let event = Utils.generateEvent(store.selectedCulture);
    if (event.id === 'key_leave') {
      const hasStock = store.activeWelfare.some(w => w.id === 'stock');
      if (hasStock) {
        // 重新生成事件
        event = Utils.generateEvent(store.selectedCulture);
      }
    }
    store.currentEvent = event;
    store.eventHandled = false;
  },

  // 初始化部门状态
  initDepartments() {
    const roles = ['dev', 'test', 'audit'];
    roles.forEach(role => {
      const emp = store.team[role];
      if (emp) {
        store.departments[role] = {
          name: role === 'dev' ? '开发' : role === 'test' ? '测试' : '审计',
          efficiency: emp.efficiency,
          fatigue: 0,
          errorRate: emp.errorRate,
          baseEfficiency: emp.efficiency,
          locProduced: 0,
          role: role
        };
      }
    });
  },

  // 计算本回合LOC产出
  calculateLOC() {
    const dept = store.departments.dev;
    if (!dept) return 0;

    let efficiency = dept.baseEfficiency;

    // 文化加成
    if (store.selectedCulture) {
      const culture = CULTURES.find(c => c.id === store.selectedCulture.id);
      if (culture) {
        if (culture.effects.devEfficiency) {
          efficiency += culture.effects.devEfficiency;
        }
      }
    }

    // 福利加成
    let hasCoffee = false;
    store.activeWelfare.forEach(w => {
      if (w.id === 'coffee') {
        hasCoffee = true;
        efficiency *= 1.05;
      }
      if (w.id === 'hackathon') {
        efficiency *= 1.8;
      }
      if (w.id === 'flexible' && store.selectedCulture && store.selectedCulture.id === 'free_range') {
        efficiency *= 1.2;
      }
    });

    // 咖啡续命特性加成
    if (hasCoffee && store.team.dev && store.team.dev.trait === '咖啡续命') {
      efficiency *= 1.2;
    }

    // 事件影响
    if (store.currentEvent && store.currentEvent.effect) {
      const isPositive = store.currentEvent.type === 'positive';
      const isHandled = store.eventHandled;

      // 正面事件始终生效；负面事件仅在未应对（不作为）时生效
      if (isPositive || !isHandled) {
        if (store.currentEvent.effect.devEfficiency) {
          efficiency += store.currentEvent.effect.devEfficiency;
        }
      }
    }

    // 疲劳影响
    const fatigueState = Utils.getFatigueState(dept.fatigue);
    efficiency *= fatigueState.multiplier;

    // 狼性文化专属事件
    if (store.selectedCulture && store.selectedCulture.id === 'wolf') {
      if (store.currentEvent && store.currentEvent.id === 'internal_conflict') {
        // 只在未应对时生效
        if (!store.eventHandled) {
          efficiency *= 0.5;
        }
      }
    }

    // 计算产出
    let loc = (efficiency / 100) * 10;

    // 测试部门减错
    if (store.departments.test) {
      const testEff = store.departments.test.efficiency;
      loc *= (1 + (testEff / 1000));
    }

    // 审计部门效果
    if (store.departments.audit) {
      const auditEff = store.departments.audit.efficiency;
      loc *= (1 + (auditEff / 2000));
    }

    // 事件 locBonus 效果（正面始终生效，负面不作为时生效）
    if (store.currentEvent && store.currentEvent.effect) {
      const isPositive = store.currentEvent.type === 'positive';
      const isHandled = store.eventHandled;

      if ((isPositive || !isHandled) && store.currentEvent.effect.locBonus) {
        loc *= (1 + store.currentEvent.effect.locBonus / 100);
      }
    }

    return Math.max(0, Math.floor(loc));
  },

  // 应用福利效果
  applyWelfare(welfare) {
    switch (welfare.id) {
      case 'coffee':
        // 全部门效率+5% - 在calculateLOC中处理
        break;
      case 'outing':
        // 恢复所有疲劳
        Object.values(store.departments).forEach(d => { if (d) d.fatigue = 0; });
        break;
      case 'flexible':
        // 疲劳速度-20% - 在settle中处理
        break;
      case 'training':
        // 出错率-10%，限用2次
        if (!welfare.maxUses || (welfare.uses || 0) < welfare.maxUses) {
          Object.values(store.departments).forEach(d => {
            if (d) d.errorRate = Math.max(0, d.errorRate - 10);
          });
          welfare.uses = (welfare.uses || 0) + 1;
        }
        break;
      case 'gym':
        // 疲劳积累速率-10% - 在settle中处理
        break;
      case 'stock':
        // 防止核心员工离职 - 在事件触发时检查
        break;
      case 'hackathon':
        // 开发效率+80% - 在calculateLOC中处理
        break;
      case 'eggplant':
        // 复制其他福利 - 需要用户选择
        break;
      case 'safety_net':
        // 50%指标即算完成 - 在结算时检查
        break;
    }
  },

  // 激活福利
  activateWelfare(welfare, copyTarget = null) {
    if (welfare.id === 'eggplant' && copyTarget) {
      // 变身茄子：复制目标福利
      const copied = { ...copyTarget, uid: Date.now() + Math.random(), copyOf: welfare.uid };
      store.activeWelfare.push(copied);
      this.applyWelfare(copied);
    } else if (welfare.id === 'safety_net') {
      // 责任兜底：标记为已激活
      welfare.active = true;
      store.activeWelfare.push(welfare);
    } else {
      store.activeWelfare.push(welfare);
      this.applyWelfare(welfare);
    }
  },

  // 结算回合
  settleTurn() {
    const locProduced = this.calculateLOC();
    const sprintTarget = GAME_CONFIG.sprintTargets[store.currentSprint - 1] || 16;

    // 应用需求膨胀事件
    let adjustedTarget = sprintTarget;

    // 计算预算变化
    let budgetChange = 0;

    // 处理当前事件效果
    if (store.currentEvent && store.currentEvent.effect) {
      const isPositive = store.currentEvent.type === 'positive';
      const isHandled = store.eventHandled;
      const effect = store.currentEvent.effect;

      if (isPositive) {
        // 正面事件：总是生效
        if (effect.budgetBonus) {
          budgetChange += effect.budgetBonus;
        }
        if (effect.errorRate && store.departments.dev) {
          store.departments.dev.errorRate = Math.max(0, store.departments.dev.errorRate + effect.errorRate);
        }
        if (effect.fatigueReduction) {
          Object.values(store.departments).forEach(d => {
            if (d) d.fatigue = Math.max(0, d.fatigue - effect.fatigueReduction);
          });
        }
      } else {
        // 负面事件
        if (!isHandled) {
          // 不作为：承受全部效果
          if (effect.budgetPenalty) {
            budgetChange -= effect.budgetPenalty;
          }
          if (effect.locIncrease) {
            adjustedTarget = Math.floor(sprintTarget * (1 + effect.locIncrease / 100));
          }
          if (effect.errorRate && store.departments.dev) {
            store.departments.dev.errorRate = Math.max(0, store.departments.dev.errorRate + effect.errorRate);
          }
        }
        // 应对后：避免主要负面效果
      }
    }

    // 文化预算加成
    if (store.selectedCulture && store.selectedCulture.effects && store.selectedCulture.effects.budgetBonus) {
      budgetChange += store.selectedCulture.effects.budgetBonus;
    }

    // 更新LOC
    store.currentLOC += locProduced;
    store.departments.dev.locProduced = locProduced;

    // 更新预算
    store.budget += budgetChange;
    store.budget = Math.max(0, store.budget);

    // 计算疲劳增长
    this.updateFatigue();

    // 生成结算数据
    store.settlementData = {
      sprint: store.currentSprint,
      turn: store.currentTurn,
      locProduced,
      targetLOC: adjustedTarget,
      budgetChange,
      currentLOC: store.currentLOC,
      departments: JSON.parse(JSON.stringify(store.departments))
    };

    // 检查是否达到Sprint目标
    const sprintLOC = store.currentLOC % (GAME_CONFIG.totalTarget / GAME_CONFIG.totalSprints) || 0;

    // 推进回合
    store.currentTurn++;
    if (store.currentTurn > GAME_CONFIG.turnsPerSprint) {
      store.currentTurn = 1;
      store.currentSprint++;

      // 检查游戏结束
      if (store.currentSprint > GAME_CONFIG.totalSprints) {
        this.checkGameEnd();
      }
    }

    // 重置事件状态并生成新事件
    store.eventHandled = false;
    if (store.currentSprint <= GAME_CONFIG.totalSprints) {
      this.generateNewEvent();
    }

    // 刷新福利卡
    store.welfareCards = Utils.generateWelfareCards();
    store.activeWelfare = [];
  },

  // 更新疲劳
  updateFatigue() {
    Object.values(store.departments).forEach(dept => {
      if (!dept) return;

      let fatigueGain = store.team[dept.role] ? store.team[dept.role].fatigueSpeed : 10;

      // 散养文化疲劳固定为0
      if (store.selectedCulture && store.selectedCulture.id === 'free_range') {
        dept.fatigue = 0;
        return;
      }

      // 弹性工作制
      const hasFlexible = store.activeWelfare.some(w => w.id === 'flexible');
      if (hasFlexible && !(store.selectedCulture && store.selectedCulture.id === 'free_range')) {
        fatigueGain *= 0.8;
      }

      // 健身房会员
      const hasGym = store.activeWelfare.some(w => w.id === 'gym');
      if (hasGym) {
        fatigueGain *= 0.9;
      }

      // 狼性文化疲劳加速
      if (store.selectedCulture && store.selectedCulture.id === 'wolf') {
        fatigueGain *= 1.4;
      }

      // 结果导向疲劳加速
      if (store.selectedCulture && store.selectedCulture.id === 'result_oriented') {
        fatigueGain *= 1.2;
      }

      // 工程师文化疲劳减速
      if (store.selectedCulture && store.selectedCulture.id === 'engineer') {
        fatigueGain *= 0.9;
      }

      dept.fatigue = Math.min(100, Math.max(0, dept.fatigue + fatigueGain));
    });
  },

  // 检查游戏结束
  checkGameEnd() {
    store.gameOver = true;
    if (store.currentLOC >= GAME_CONFIG.totalTarget) {
      store.gameResult = 'win';
    } else {
      store.gameResult = 'lose';
    }
  },

  // 处理事件应对
  handleEventAction(action) {
    if (action === 'deal') {
      // 应对：花费预算减少影响
      const cost = store.currentEvent.cost || 0;
      if (store.budget >= cost) {
        store.budget -= cost;
        store.eventHandled = true;
        return true;
      }
      return false;
    } else if (action === 'ignore') {
      // 不作为：承受全部影响
      store.eventHandled = false;
      return true;
    }
    return false;
  },

  // 刷新福利卡
  refreshWelfare() {
    const cost = 2 * (store.welfareRefreshCount + 1);
    if (store.budget >= cost) {
      store.budget -= cost;
      store.welfareRefreshCount++;
      store.welfareCards = Utils.generateWelfareCards();
      return true;
    }
    return false;
  },

  // 获取当前Sprint目标
  getCurrentSprintTarget() {
    return GAME_CONFIG.sprintTargets[store.currentSprint - 1] || 16;
  },

  // 检查是否触发责任兜底
  checkSafetyNet() {
    const safetyNet = store.activeWelfare.find(w => w.id === 'safety_net');
    if (safetyNet && safetyNet.active) {
      const sprintTarget = this.getCurrentSprintTarget();
      const sprintProgress = store.currentLOC % (GAME_CONFIG.totalTarget / GAME_CONFIG.totalSprints);
      if (sprintProgress >= sprintTarget * 0.5) {
        // 移除责任兜底
        store.activeWelfare = store.activeWelfare.filter(w => w.id !== 'safety_net');
        return true;
      }
    }
    return false;
  }
};

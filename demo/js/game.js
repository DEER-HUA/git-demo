// 核心游戏逻辑
const GameLogic = {
  // 初始化新游戏
  initNewGame() {
    // 保存招聘阶段生成的员工和已选文化（reset会清空）
    const savedTeam = store.team;
    const savedCulture = store.selectedCulture;
    store.reset();
    store.team = savedTeam;
    store.selectedCulture = savedCulture;
    store.budget = GAME_CONFIG.initialBudget;
    store.welfareCards = Utils.generateWelfareCards();
    store.nextSprintStartLOC = 0;  // 第1周期开始时的累计 LOC
    this.initDepartments();
    // 生成初始事件
    this.generateNewEvent();
  },

  // 生成新事件
  generateNewEvent() {
    // 检查股票期权（防止核心员工离职）
    const hasStock = store.activeWelfare.some(w => w.id === 'stock');
    let event;
    let attempts = 0;
    do {
      event = Utils.generateEvent(store.selectedCulture);
      attempts++;
    } while (event.id === 'key_leave' && hasStock && attempts < 5);

    store.currentEvent = event;
    store.eventHandled = false;
    store.eventResolved = false;

    // 数据驱动预知：预生成下一个事件类型提示
    const canPredict = store.selectedCulture && store.selectedCulture.effects && store.selectedCulture.effects.predictEvents;
    const disablePredict = store.selectedCulture && store.selectedCulture.effects && store.selectedCulture.effects.disablePredict;
    if (canPredict && !disablePredict) {
      const nextEvent = Utils.generateEvent(store.selectedCulture);
      store.predictedEvent = { type: nextEvent.type, name: nextEvent.name };
    } else {
      store.predictedEvent = null;
    }

    // 风险预警（高级审计）：提前1周预知负面事件
    const auditTrait = store.team.audit ? store.team.audit.trait : '';
    if (auditTrait === '风险预警') {
      // 预生成下回合事件，如果是负面事件则存储
      const nextEvent = Utils.generateEvent(store.selectedCulture);
      if (nextEvent.type === 'negative') {
        store.auditPredictedEvent = { type: nextEvent.type, name: nextEvent.name, desc: nextEvent.desc };
      } else {
        store.auditPredictedEvent = null;
      }
    } else {
      store.auditPredictedEvent = null;
    }
  },

  // 初始化部门状态
  initDepartments() {
    const roles = ['dev', 'test', 'audit'];
    // 获取文化的出错率加成
    const errorRateBonus = store.selectedCulture && store.selectedCulture.effects && store.selectedCulture.effects.errorRateBonus || 0;
    roles.forEach(role => {
      const emp = store.team[role];
      if (emp) {
        // 应用文化出错率加成（乘法）
        let initialErrorRate = emp.errorRate;
        if (errorRateBonus !== 0) {
          initialErrorRate = Math.round(initialErrorRate * (1 + errorRateBonus / 100));
          initialErrorRate = Math.max(0, Math.min(100, initialErrorRate));
        }
        store.departments[role] = {
          name: role === 'dev' ? '开发' : role === 'test' ? '测试' : '审计',
          efficiency: emp.efficiency,
          fatigue: 0,
          errorRate: initialErrorRate,
          baseEfficiency: emp.efficiency,
          locProduced: 0,
          role: role
        };
      }
    });
  },

  // 格式化数值（保留两位小数，整数不显示小数）
  _fmt(n) {
    return Number.isInteger(n) ? String(n) : n.toFixed(2);
  },

  // 计算本回合LOC产出（同时记录计算过程）
  calculateLOC() {
    // 旅游团建：团建期间无法进行开发
    if (store.activeWelfare.some(w => w.id === 'outing')) {
      this._lastBreakdown = [
        { label: '旅游团建', op: '团建期间无法开发', val: '0' },
        { label: '最终产出', op: '保留一位小数', val: '0' }
      ];
      return 0;
    }

    const dept = store.departments.dev;
    if (!dept) { this._lastBreakdown = []; return 0; }

    const steps = [];
    const addStep = (label, op, val) => {
      steps.push({ label, op, val: this._fmt(val) });
    };

    let efficiency = dept.baseEfficiency;
    addStep('基础效率', '', efficiency);

    // 文化加成
    if (store.selectedCulture) {
      const culture = CULTURES.find(c => c.id === store.selectedCulture.id);
      if (culture && culture.effects.devEfficiency) {
        const bonus = culture.effects.devEfficiency;
        efficiency += bonus;
        addStep(culture.name, '+' + bonus, efficiency);
      }
    }

    // 开发特性效果
    // 经验丰富（中级开发）：效率×1.15
    if (store.team.dev && store.team.dev.trait === '经验丰富') {
      efficiency *= 1.15;
      addStep('经验丰富', '×1.15', efficiency);
    }
    // 敏捷开发理论（高级开发）：效率×1.2
    if (store.team.dev && store.team.dev.trait === '敏捷开发理论') {
      efficiency *= 1.2;
      addStep('敏捷开发理论', '×1.2', efficiency);
    }

    // 审计特性效果（影响开发效率）
    const auditTrait = store.team.audit ? store.team.audit.trait : '';
    // 完美主义（初级审计）：降低开发效率×0.95
    // 流程优化（中级审计）：审计不再降低开发效率（取消惩罚）
    // 风险预警（高级审计）：审计不再降低开发效率（取消惩罚）
    if (auditTrait === '完美主义') {
      efficiency *= 0.95;
      addStep('完美主义(审计)', '×0.95', efficiency);
    }

    // 测试特性效果
    // 工程思维（中级测试）：开发效率×0.95
    if (store.team.test && store.team.test.trait === '工程思维') {
      efficiency *= 0.95;
      addStep('工程思维(测试)', '×0.95', efficiency);
    }

    // 福利加成（效果递减机制）
    let hasCoffee = false;
    const welfareOps = [];
    store.activeWelfare.forEach(w => {
      // 获取激活次数并计算递减效果
      const activationCount = store.welfareActivationCount[w.id] || 1;
      const decayFactor = Math.max(0.4, 1 - 0.2 * (activationCount - 1)); // 最低40%效果

      if (w.id === 'coffee') {
        hasCoffee = true;
        const coffeeEffect = 1 + 0.05 * decayFactor;
        efficiency *= coffeeEffect;
        welfareOps.push('咖啡×' + coffeeEffect.toFixed(2));
      }
      if (w.id === 'hackathon') {
        const hackathonEffect = 1 + 0.8 * decayFactor;
        efficiency *= hackathonEffect;
        welfareOps.push('黑客松×' + hackathonEffect.toFixed(2));
      }
      if (w.id === 'snack') {
        const snackEffect = 1 + 0.03 * decayFactor;
        efficiency *= snackEffect;
        welfareOps.push('下午茶×' + snackEffect.toFixed(2));
      }
      if (w.id === 'overtime') {
        const overtimeEffect = 1 + 0.3 * decayFactor;
        efficiency *= overtimeEffect;
        welfareOps.push('加班×' + overtimeEffect.toFixed(2));
      }
      if (w.id === 'tech_share' && w._selectedRole === 'dev') {
        const techShareEffect = 1 + 0.25 * decayFactor;
        efficiency *= techShareEffect;
        welfareOps.push('技术分享(开发)×' + techShareEffect.toFixed(2));
      }
      if (w.id === 'code_review') {
        const codeReviewEffect = 1 - 0.1 * decayFactor;
        efficiency *= codeReviewEffect;
        welfareOps.push('代码审查×' + codeReviewEffect.toFixed(2));
      }
      if (w.id === 'flexible' && store.selectedCulture && store.selectedCulture.id === 'free_range') {
        const flexibleEffect = 1 + 0.2 * decayFactor;
        efficiency *= flexibleEffect;
        welfareOps.push('弹性×' + flexibleEffect.toFixed(2));
      }
    });
    if (hasCoffee && store.team.dev && store.team.dev.trait === '咖啡续命') {
      efficiency *= 1.2; welfareOps.push('咖啡续命×1.2');
    }
    if (welfareOps.length) {
      addStep('福利加成', welfareOps.join(' '), efficiency);
    }

    // 当前事件影响
    if (store.currentEvent && store.currentEvent.effect) {
      const isPositive = store.currentEvent.type === 'positive';
      const isHandled = store.eventHandled;
      if (isPositive || !isHandled) {
        if (store.currentEvent.effect.devEfficiency) {
          let bonus = store.currentEvent.effect.devEfficiency;
          // 用户至上文化：good_review 事件效果放大
          if (store.currentEvent.id === 'good_review' && store.selectedCulture && store.selectedCulture.effects && store.selectedCulture.effects.goodReviewMultiplier) {
            bonus *= store.selectedCulture.effects.goodReviewMultiplier;
          }
          // 工程师文化：tool_upgrade 事件效果X2
          if (store.currentEvent.id === 'tool_upgrade' && store.selectedCulture && store.selectedCulture.id === 'engineer') {
            bonus *= 2;
          }
          efficiency += bonus;
          addStep(store.currentEvent.name, (bonus >= 0 ? '+' : '') + bonus, efficiency);
        }
      }
    }

    // 持续事件影响（activeEvents）
    if (store.activeEvents && store.activeEvents.length > 0) {
      store.activeEvents.forEach(activeEvent => {
        if (activeEvent.effect && activeEvent.effect.devEfficiency) {
          const bonus = activeEvent.effect.devEfficiency;
          efficiency += bonus;
          addStep(activeEvent.name + '(持续)', (bonus >= 0 ? '+' : '') + bonus, efficiency);
        }
      });
    }

    // 疲劳影响
    const fatigueState = Utils.getFatigueState(dept.fatigue);
    if (fatigueState.multiplier < 1) {
      efficiency *= fatigueState.multiplier;
      addStep('疲劳(' + Math.round(dept.fatigue) + '% ' + fatigueState.label + ')', '×' + fatigueState.multiplier, efficiency);
    }

    // 狼性文化专属事件（团队内讧）
    if (store.selectedCulture && store.selectedCulture.id === 'wolf') {
      // 当前事件
      if (store.currentEvent && store.currentEvent.id === 'internal_conflict' && !store.eventHandled) {
        efficiency *= 0.5;
        addStep('团队内讧', '×0.5', efficiency);
      }
      // 持续事件
      if (store.activeEvents && store.activeEvents.some(e => e.id === 'internal_conflict')) {
        efficiency *= 0.5;
        addStep('团队内讧(持续)', '×0.5', efficiency);
      }
    }

    // 开发出错率扣减（含特性影响）
    if (dept.errorRate > 0) {
      let effectiveErrorRate = dept.errorRate;
      // 敏捷开发理论（高级开发）：出错率×1.05（增加5%出错率）
      if (store.team.dev && store.team.dev.trait === '敏捷开发理论') {
        effectiveErrorRate *= 1.05;
      }

      // 计算扣减系数
      let errMult = 1 - effectiveErrorRate / 100;

      // 工程思维（中级测试）：降低出错LOC降低幅度（扣减效果减半）
      if (store.team.test && store.team.test.trait === '工程思维') {
        // 原本扣减 effectiveErrorRate%，现在只扣减一半
        errMult = 1 - (effectiveErrorRate / 100) * 0.5;
      }

      efficiency *= errMult;
      addStep('出错率(' + this._fmt(effectiveErrorRate) + '%)', '×' + errMult.toFixed(2), efficiency);
    }

    // 计算产出
    let loc = efficiency / 10;
    addStep('基础产出', '÷10', loc);

    // 测试部门
    if (store.departments.test) {
      const testDept = store.departments.test;
      // 使用 baseEfficiency + 福利加成计算实际效率
      let testEff = testDept.baseEfficiency;
      store.activeWelfare.forEach(w => {
        const activationCount = store.welfareActivationCount[w.id] || 1;
        const decayFactor = Math.max(0.4, 1 - 0.2 * (activationCount - 1));
        if (w.id === 'coffee') testEff *= 1.05 * decayFactor;
        if (w.id === 'snack') testEff *= 1.03 * decayFactor;
        if (w.id === 'tech_share' && w._selectedRole === 'test') testEff *= 1.25 * decayFactor;
        if (w.id === 'code_review') testEff *= 0.9;
      });
      const testFatigueMult = Utils.getFatigueState(testDept.fatigue).multiplier;
      const testErrorMult = 1 - testDept.errorRate / 100;
      const effectiveTestEff = testEff * testFatigueMult * testErrorMult;
      const testMult = 1 + effectiveTestEff / 1000;
      loc *= testMult;
      addStep('测试加成(有效' + this._fmt(effectiveTestEff) + ')', '×' + testMult.toFixed(4), loc);
    }

    // 审计部门
    if (store.departments.audit) {
      const auditDept = store.departments.audit;
      // 使用 baseEfficiency + 福利加成计算实际效率
      let auditEff = auditDept.baseEfficiency;
      store.activeWelfare.forEach(w => {
        const activationCount = store.welfareActivationCount[w.id] || 1;
        const decayFactor = Math.max(0.4, 1 - 0.2 * (activationCount - 1));
        if (w.id === 'coffee') auditEff *= 1.05 * decayFactor;
        if (w.id === 'snack') auditEff *= 1.03 * decayFactor;
        if (w.id === 'tech_share' && w._selectedRole === 'audit') auditEff *= 1.25 * decayFactor;
        if (w.id === 'code_review') auditEff *= 0.9;
      });
      const auditFatigueMult = Utils.getFatigueState(auditDept.fatigue).multiplier;
      const auditErrorMult = 1 - auditDept.errorRate / 100;
      const effectiveAuditEff = auditEff * auditFatigueMult * auditErrorMult;
      const auditMult = 1 + effectiveAuditEff / 2000;
      loc *= auditMult;
      addStep('审计加成(有效' + this._fmt(effectiveAuditEff) + ')', '×' + auditMult.toFixed(4), loc);
    }

    // 事件 locBonus 效果
    if (store.currentEvent && store.currentEvent.effect) {
      const isPositive = store.currentEvent.type === 'positive';
      const isHandled = store.eventHandled;
      if ((isPositive || !isHandled) && store.currentEvent.effect.locBonus) {
        const bonus = store.currentEvent.effect.locBonus;
        loc *= (1 + bonus / 100);
        addStep(store.currentEvent.name + '(代码量)', '+' + bonus + '%', loc);
      }
    }

    const finalLoc = Math.max(0, Math.round(loc * 10) / 10);
    addStep('最终产出', '保留一位小数', finalLoc);

    this._lastBreakdown = steps;
    return finalLoc;
  },

  // 应用福利效果
  applyWelfare(welfare) {
    switch (welfare.id) {
      case 'coffee':
        // 全部门效率+5% - 在calculateLOC中处理
        break;
      case 'outing':
        // 恢复所有疲劳，记录原始值用于回退
        welfare._prevFatigue = {};
        Object.entries(store.departments).forEach(([key, d]) => {
          if (d) {
            welfare._prevFatigue[key] = d.fatigue;
            d.fatigue = 0;
          }
        });
        break;
      case 'flexible':
        // 疲劳速度-20% - 在settle中处理
        break;
      case 'training':
        // 出错率降低10%（乘法：×0.9），限用2次，记录原始值用于回退
        if (!welfare.maxUses || (welfare.uses || 0) < welfare.maxUses) {
          welfare._prevErrorRate = {};
          Object.entries(store.departments).forEach(([key, d]) => {
            if (d) {
              welfare._prevErrorRate[key] = d.errorRate;
              d.errorRate = Math.max(0, Math.round(d.errorRate * 0.9));
            }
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
      case 'safety_net':
        // 50%指标即算完成 - 在结算时检查
        break;
      case 'snack':
        // 下午茶点心：疲劳-5%，记录原始值用于回退
        welfare._prevFatigue = {};
        Object.entries(store.departments).forEach(([key, d]) => {
          if (d) {
            welfare._prevFatigue[key] = d.fatigue;
            d.fatigue = Math.max(0, d.fatigue - 5);
          }
        });
        break;
      case 'overtime':
        // 加班补贴：开发疲劳+15%，记录原始值用于回退
        welfare._prevFatigue = {};
        if (store.departments.dev) {
          welfare._prevFatigue['dev'] = store.departments.dev.fatigue;
          store.departments.dev.fatigue = Math.min(100, store.departments.dev.fatigue + 15);
        }
        break;
      case 'code_review':
        // 代码审查强化：全部门出错率-15%，记录原始值用于回退
        welfare._prevErrorRate = {};
        Object.entries(store.departments).forEach(([key, d]) => {
          if (d) {
            welfare._prevErrorRate[key] = d.errorRate;
            d.errorRate = Math.max(0, Math.round(d.errorRate * 0.85));  // 出错率×0.85
          }
        });
        break;
      case 'tech_share':
        // 技术分享会：随机选择一个部门效率+25%，记录选择用于回退和效率计算
        const roles = ['dev', 'test', 'audit'];
        welfare._selectedRole = roles[Math.floor(Math.random() * roles.length)];
        // 效率加成在 calculateLOC 和 updateAllEfficiency 中处理
        break;
    }
  },

  // 激活福利
  activateWelfare(welfare) {
    if (welfare.id === 'safety_net') {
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
    let locProduced = this.calculateLOC();
    // 累计目标系统：上周期累计 + 本周期基础增量
    const baseSprintTarget = GAME_CONFIG.sprintTargets[store.currentSprint - 1] || 16;
    const previousAccumulated = store.currentSprint > 1 ? (store.adjustedSprintTarget || 0) : 0;
    // 记录结算开始时的累计值，用于判断本周期是否有膨胀
    const initialAdjusted = store.adjustedSprintTarget;
    // 本周期目标 = 上周期累计 + 本周期基础（第一周期只有基础）
    const sprintTarget = store.currentSprint === 1
      ? (store.adjustedSprintTarget || baseSprintTarget)
      : previousAccumulated + baseSprintTarget;

    // 计算预算变化
    let budgetChange = 0;
    const budgetSteps = [];

    // 处理当前事件效果
    if (store.currentEvent && store.currentEvent.effect) {
      const isPositive = store.currentEvent.type === 'positive';
      const isHandled = store.eventHandled;
      const effect = store.currentEvent.effect;

      if (isPositive) {
        // 正面事件：总是生效
        if (effect.budgetBonus) {
          budgetChange += effect.budgetBonus;
          budgetSteps.push({ label: store.currentEvent.name, op: '+' + effect.budgetBonus, total: budgetChange });
        }
        // 出错率降低：乘法而非减法
        if (effect.errorRate && store.departments.dev) {
          const newErrorRate = Math.round(store.departments.dev.errorRate * (1 + effect.errorRate / 100));
          store.departments.dev.errorRate = Math.max(0, Math.min(100, newErrorRate));
        }
        if (effect.fatigueReduction) {
          Object.values(store.departments).forEach(d => {
            if (d) d.fatigue = Math.max(0, d.fatigue - effect.fatigueReduction);
          });
        }
        // 用户好评如潮：35%概率连带触发人员士气高涨
        if (effect.moraleChance && Math.random() * 100 < effect.moraleChance) {
          store.departments.dev.baseEfficiency += 20;
          budgetSteps.push({ label: '士气高涨(连带触发)', op: '效率+20', total: budgetChange });
        }
      } else {
        // 负面事件
        if (!isHandled) {
          // 不作为：承受全部效果
          // 版权纠纷：随机扣预算（1~全部）
          if (effect.budgetPenalty) {
            let penalty = effect.budgetPenalty;
            if (store.currentEvent.id === 'copyright') {
              penalty = Math.max(1, Math.floor(Math.random() * (store.budget + 1)));
            }
            budgetChange -= penalty;
            budgetSteps.push({ label: store.currentEvent.name + '(不作为)', op: '-' + penalty, total: budgetChange });
          }
          // LOC回退效果（Bug大爆发专属）
          if (effect.locRollback) {
            const rollbackAmount = locProduced * (effect.locRollback / 100);
            locProduced = Math.max(0, locProduced - rollbackAmount);
            budgetSteps.push({ label: '代码回退', op: '-' + rollbackAmount.toFixed(1) + 'K', total: budgetChange });
          }
          // 需求膨胀：增量随周期数递增（最低10K，基础10K + 周期数×2K）
          if (effect.locIncrease) {
            const baseIncrease = 10; // 基础增量（最低10K）
            const cycleBonus = store.currentSprint * 2; // 周期递增（每周期+2K）
            const totalIncrease = baseIncrease + cycleBonus;
            const newTarget = sprintTarget + totalIncrease;
            store.adjustedSprintTarget = newTarget;
            store.sprintInflationAmount = totalIncrease; // 记录本周期膨胀增量
            budgetSteps.push({ label: '需求膨胀生效', op: '+' + totalIncrease + 'K → ' + newTarget + 'K', total: budgetChange });
          }
          // 核心人员离职：累计计数
          if (store.currentEvent.id === 'key_leave') {
            store.keyLeaveCount = (store.keyLeaveCount || 0) + 1;
            budgetSteps.push({ label: '核心离职累计', op: '+' + store.keyLeaveCount + '/3', total: budgetChange });
            // 第三次离职直接失败
            if (store.keyLeaveCount >= 3) {
              store.gameOver = true;
              store.gameResult = 'lose';
              store.loseReason = '你的部下全部跑路，光杆司令喽！';
            }
          }
          // 出错率增加：乘法而非加法
          // 自动化测试（高级测试）：降低出错率累积效率×1.3（效果降低30%）
          if (effect.errorRate && store.departments.dev) {
            let errorRateEffect = effect.errorRate;
            if (store.team.test && store.team.test.trait === '自动化测试') {
              errorRateEffect *= 0.7; // 效果降低30%
            }
            const newErrorRate = Math.round(store.departments.dev.errorRate * (1 + errorRateEffect / 100));
            store.departments.dev.errorRate = Math.max(0, Math.min(100, newErrorRate));
          }
        } else {
          // 应对后：Bug大爆发和客户投诉效果减半
          if (store.currentEvent.id === 'bug_outbreak') {
            // LOC回退减半
            const rollbackAmount = locProduced * (effect.locRollback / 100 / 2);
            locProduced = Math.max(0, locProduced - rollbackAmount);
            budgetSteps.push({ label: 'Bug修复(部分)', op: '-' + rollbackAmount.toFixed(1) + 'K', total: budgetChange });
            // 出错率增加减半
            if (store.departments.dev) {
              const newErrorRate = Math.round(store.departments.dev.errorRate * (1 + effect.errorRate / 100 / 2));
              store.departments.dev.errorRate = Math.max(0, Math.min(100, newErrorRate));
            }
          }
          if (store.currentEvent.id === 'customer_complaint') {
            // 预算损失减半
            const penalty = Math.floor(effect.budgetPenalty / 2);
            budgetChange -= penalty;
            budgetSteps.push({ label: '客户安抚(部分)', op: '-' + penalty, total: budgetChange });
            // 出错率增加减半
            if (store.departments.dev) {
              const newErrorRate = Math.round(store.departments.dev.errorRate * (1 + effect.errorRate / 100 / 2));
              store.departments.dev.errorRate = Math.max(0, Math.min(100, newErrorRate));
            }
          }
        }
      }
    }

    // 文化预算加成
    if (store.selectedCulture && store.selectedCulture.effects && store.selectedCulture.effects.budgetBonus) {
      budgetChange += store.selectedCulture.effects.budgetBonus;
      budgetSteps.push({ label: store.selectedCulture.name, op: '+' + store.selectedCulture.effects.budgetBonus, total: budgetChange });
    }

    // 员工薪资成本（每回合扣除）
    const salaryCost = Object.values(store.team).reduce((sum, e) => sum + (e ? e.salary : 0), 0);
    if (salaryCost > 0) {
      budgetChange -= salaryCost;
      budgetSteps.push({ label: '团队薪资', op: '-' + salaryCost, total: budgetChange });
    }

    // 基础保底预算 + 薪资补贴（确保低薪团队微盈利，高薪团队不破产）
    const baseBudgetGain = 8;
    const salarySubsidy = Math.floor(salaryCost * 0.5);
    budgetChange += baseBudgetGain;
    budgetSteps.push({ label: '基础保底', op: '+' + baseBudgetGain, total: budgetChange });
    budgetChange += salarySubsidy;
    budgetSteps.push({ label: '薪资补贴', op: '+' + salarySubsidy, total: budgetChange });

    // 里程碑奖励/惩罚（周期结束时用累计产出与累计目标比较）
    if (store.currentTurn === GAME_CONFIG.turnsPerSprint) {
      // 计算累计目标：所有已完成周期的目标总和 + 当前周期目标
      let accumulatedTarget = 0;
      for (let i = 0; i < store.currentSprint; i++) {
        accumulatedTarget += GAME_CONFIG.sprintTargets[i] || 16;
      }
      // 加上需求膨胀的累计增量
      if (store.adjustedSprintTarget) {
        // adjustedSprintTarget 已经包含了之前的膨胀，需要计算增量部分
        const baseAccumulated = accumulatedTarget - GAME_CONFIG.sprintTargets[store.currentSprint - 1];
        accumulatedTarget = baseAccumulated + store.adjustedSprintTarget;
      }

      // 累计产出 vs 累计目标
      const accumulatedLOC = store.currentLOC;
      const metAccumulatedTarget = accumulatedLOC >= accumulatedTarget;

      if (metAccumulatedTarget) {
        // 达标奖励：预算 +8
        budgetChange += 8;
        budgetSteps.push({ label: '累计达标奖励', op: '+8', total: budgetChange });
      } else {
        // 未达标惩罚：预算 -2，全员疲劳 +5
        budgetChange -= 2;
        budgetSteps.push({ label: '累计未达标惩罚', op: '-2', total: budgetChange });
        Object.values(store.departments).forEach(d => {
          if (d) d.fatigue = Math.min(100, d.fatigue + 5);
        });
      }
    }

    // 出错率随机回退机制
    const devErrorRate = store.departments.dev ? store.departments.dev.errorRate : 0;
    const rollbackRisk = Utils.calculateRollbackRisk(devErrorRate);
    if (rollbackRisk.chance > 0 && locProduced > 0) {
      const roll = Math.random() * 100;
      if (roll < rollbackRisk.chance) {
        // 触发回退
        const rollbackPercent = Math.random() * rollbackRisk.maxRollback;
        const rollbackAmount = locProduced * rollbackPercent;
        locProduced -= rollbackAmount;
        budgetSteps.push({ label: '代码Bug回退', op: '-' + rollbackAmount.toFixed(1) + 'K', total: budgetChange });
      }
    }

    // 更新LOC
    store.currentLOC += locProduced;
    store.departments.dev.locProduced = locProduced;

    // 检查提前胜利
    const hasSafetyNet = store.activeWelfare.some(w => w.id === 'safety_net' && w.active);
    const winThreshold = hasSafetyNet ? GAME_CONFIG.totalTarget * 0.75 : GAME_CONFIG.totalTarget;
    if (store.currentLOC >= winThreshold) {
      store.gameOver = true;
      store.gameResult = 'win';
    }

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
      locBreakdown: this._lastBreakdown || [],
      targetLOC: sprintTarget, // 使用调整后的目标
      budgetChange,
      budgetBreakdown: budgetSteps,
      currentLOC: store.currentLOC,
      departments: JSON.parse(JSON.stringify(store.departments))
    };

    // 检查责任兜底福利
    this.checkSafetyNet();

    // 推进回合
    store.currentTurn++;
    if (store.currentTurn > GAME_CONFIG.turnsPerSprint) {
      store.currentTurn = 1;

      // 周期结束：生成周期结算数据（在WeekSettlement页面显示）
      // 计算累计目标：所有周期目标总和
      let accumulatedTarget = 0;
      for (let i = 0; i < store.currentSprint; i++) {
        accumulatedTarget += GAME_CONFIG.sprintTargets[i] || 16;
      }
      // 加上需求膨胀的累计增量
      if (store.adjustedSprintTarget) {
        const baseAccumulated = accumulatedTarget - GAME_CONFIG.sprintTargets[store.currentSprint - 1];
        accumulatedTarget = baseAccumulated + store.adjustedSprintTarget;
      }

      // 累计产出 = 当前总LOC（所有周期的总和）
      const accumulatedLOC = store.currentLOC;

      // 核心判断：累计产出 >= 累计目标 才算达标
      const metTarget = accumulatedLOC >= accumulatedTarget;

      // 本周期产出（用于显示）
      const sprintStartLOC = store.nextSprintStartLOC || 0;
      const sprintLOC = store.currentLOC - sprintStartLOC;

      store.sprintSettlementData = {
        sprint: store.currentSprint,
        sprintLOC: sprintLOC,           // 本周期产出（显示用）
        accumulatedLOC: accumulatedLOC, // 累计产出
        accumulatedTarget: accumulatedTarget, // 累计目标
        metTarget: metTarget,           // 累计达标判断
        reward: metTarget ? 8 : 0,
        penalty: metTarget ? 0 : 2,
        fatiguePenalty: metTarget ? 0 : 5,
        previousLOC: sprintStartLOC
      };

      // ===== 整局失败逻辑：任一周期未达标即失败 =====
      if (!metTarget) {
        store.gameOver = true;
        store.gameResult = 'lose';
        store.loseReason = `第${store.currentSprint}周期未达标！累计产出 ${accumulatedLOC.toFixed(1)}K < 累计目标 ${accumulatedTarget.toFixed(1)}K`;
      }

      // 为下一周期记录起始 LOC（如果游戏没有结束）
      store.nextSprintStartLOC = store.currentLOC;
      // 更新累计目标（包含膨胀）
      store.adjustedSprintTarget = accumulatedTarget;
      store.sprintInflationAmount = 0;

      store.currentSprint++;


      // 检查游戏结束
      if (store.currentSprint > GAME_CONFIG.totalSprints) {
        this.checkGameEnd();
      }
    }

    // 管理持续事件的生命周期
    // 1. 将当前事件添加到 activeEvents（如果有 duration 且不是永久事件）
    if (store.currentEvent && store.currentEvent.duration && store.currentEvent.duration > 0) {
      // 只添加负面事件的持续效果（正面事件效果在结算时已生效）
      if (store.currentEvent.type === 'negative' && !store.eventHandled) {
        store.activeEvents.push({
          ...store.currentEvent,
          remainingDuration: store.currentEvent.duration
        });
      }
    }

    // 2. 减少所有活跃事件的持续时间，移除过期事件
    store.activeEvents = store.activeEvents.filter(e => {
      if (e.remainingDuration > 0) {
        e.remainingDuration--;
        return e.remainingDuration > 0;
      }
      return false;
    });

    // 重置事件状态并生成新事件
    store.eventHandled = false;
    store.eventResolved = false;
    if (store.currentSprint <= GAME_CONFIG.totalSprints) {
      this.generateNewEvent();
    }

    // 刷新福利卡
    store.welfareCards = Utils.generateWelfareCards();

    // 每回合结算完成后清除膨胀增量（已体现在 adjustedSprintTarget 中）
    store.sprintInflationAmount = 0;

    // 管理已激活福利的生命周期
    store.activeWelfare = store.activeWelfare.filter(w => {
      if (w.duration === -1) return true; // 永久福利
      if (w.duration > 0) {
        w.duration--;
        return w.duration > 0;
      }
      return false;
    });
  },

  // 更新疲劳
  updateFatigue() {
    Object.values(store.departments).forEach(dept => {
      if (!dept) return;

      let fatigueGain = store.team[dept.role] ? store.team[dept.role].fatigueSpeed : 10;

      // 特性：流程优化（中级审计）→ 审计部门疲劳速度-20%
      if (dept.role === 'audit' && store.team.audit && store.team.audit.trait === '流程优化') {
        fatigueGain *= 0.8;
      }

      // 自然恢复（每回合 -3 疲劳）
      fatigueGain -= 3;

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

  // 刷新福利卡
  refreshWelfare() {
    const cost = 2 * (store.welfareRefreshCount + 1);
    if (store.budget >= cost) {
      // 先回退当前所有已激活福利的效果和预算
      this.revertAllActiveWelfare();
      store.budget -= cost;
      store.welfareRefreshCount++;
      store.welfareCards = Utils.generateWelfareCards();
      return true;
    }
    return false;
  },

  // 回退所有当前回合已激活福利的效果和预算
  revertAllActiveWelfare() {
    store.welfareCards.forEach(card => {
      if (!card.active) return;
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
      // 退还预算
      store.budget += (card.cost || 0);
    });
  },

  // 获取当前Sprint目标（含膨胀调整）
  getCurrentSprintTarget() {
    const baseSprintTarget = GAME_CONFIG.sprintTargets[store.currentSprint - 1] || 16;
    const previousAccumulated = store.currentSprint > 1 ? (store.adjustedSprintTarget || 0) : 0;
    // 第1周期：使用调整后的目标（如果有膨胀）
    if (store.currentSprint === 1) {
      return store.adjustedSprintTarget || baseSprintTarget;
    }
    // 其他周期：上周期累计 + 本周期基础
    return previousAccumulated + baseSprintTarget;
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

// ==================== 自动化测试框架 ====================
(function() {
  'use strict';

  const results = [];
  let currentSuite = null;
  let passCount = 0;
  let failCount = 0;
  let skipCount = 0;

  function describe(suiteName, fn) {
    currentSuite = { name: suiteName, tests: [] };
    try {
      fn();
    } catch (e) {
      currentSuite.tests.push({
        name: 'Suite setup error',
        status: 'fail',
        error: e.stack || e.message
      });
      failCount++;
    }
    results.push(currentSuite);
    currentSuite = null;
  }

  function it(testName, fn) {
    if (!currentSuite) {
      currentSuite = { name: 'Default', tests: [] };
      results.push(currentSuite);
    }
    try {
      fn();
      currentSuite.tests.push({ name: testName, status: 'pass' });
      passCount++;
    } catch (e) {
      currentSuite.tests.push({
        name: testName,
        status: 'fail',
        error: e.stack || e.message
      });
      failCount++;
    }
  }

  function itSkip(testName) {
    if (!currentSuite) {
      currentSuite = { name: 'Default', tests: [] };
      results.push(currentSuite);
    }
    currentSuite.tests.push({ name: testName, status: 'skip' });
    skipCount++;
  }

  // 断言工具
  const assert = {
    equal(actual, expected, msg) {
      if (actual !== expected) {
        throw new Error((msg || 'Assertion failed') + `\n  Expected: ${expected}\n  Actual: ${actual}`);
      }
    },
    notEqual(actual, expected, msg) {
      if (actual === expected) {
        throw new Error((msg || 'Assertion failed') + `\n  Expected not: ${expected}\n  Actual: ${actual}`);
      }
    },
    true(value, msg) {
      if (value !== true) {
        throw new Error((msg || 'Assertion failed') + `\n  Expected: true\n  Actual: ${value}`);
      }
    },
    false(value, msg) {
      if (value !== false) {
        throw new Error((msg || 'Assertion failed') + `\n  Expected: false\n  Actual: ${value}`);
      }
    },
    deepEqual(actual, expected, msg) {
      const actualStr = JSON.stringify(actual);
      const expectedStr = JSON.stringify(expected);
      if (actualStr !== expectedStr) {
        throw new Error((msg || 'Assertion failed') + `\n  Expected: ${expectedStr}\n  Actual: ${actualStr}`);
      }
    },
    throws(fn, msg) {
      let threw = false;
      try { fn(); } catch (e) { threw = true; }
      if (!threw) {
        throw new Error((msg || 'Assertion failed') + '\n  Expected function to throw');
      }
    },
    ok(value, msg) {
      if (!value) {
        throw new Error((msg || 'Assertion failed') + `\n  Expected truthy value, got: ${value}`);
      }
    },
    approximately(actual, expected, tolerance, msg) {
      if (Math.abs(actual - expected) > tolerance) {
        throw new Error((msg || 'Assertion failed') + `\n  Expected ~${expected} (±${tolerance})\n  Actual: ${actual}`);
      }
    },
    greaterThan(actual, expected, msg) {
      if (!(actual > expected)) {
        throw new Error((msg || 'Assertion failed') + `\n  Expected: > ${expected}\n  Actual: ${actual}`);
      }
    },
    lessThanOrEqual(actual, expected, msg) {
      if (!(actual <= expected)) {
        throw new Error((msg || 'Assertion failed') + `\n  Expected: <= ${expected}\n  Actual: ${actual}`);
      }
    }
  };

  // ==================== 测试：Utils 模块 ====================
  describe('Utils 模块', function() {

    it('random(min, max) 返回 [min, max] 范围内的整数', function() {
      for (let i = 0; i < 100; i++) {
        const val = Utils.random(1, 10);
        assert.ok(val >= 1 && val <= 10, `random(1,10) 返回 ${val}，不在 [1,10] 范围内`);
      }
    });

    it('random(0, 0) 返回 0', function() {
      assert.equal(Utils.random(0, 0), 0);
    });

    it('random(5, 5) 返回 5', function() {
      assert.equal(Utils.random(5, 5), 5);
    });

    it('generateEmployee(role) 生成正确结构的员工对象', function() {
      const emp = Utils.generateEmployee('dev');
      assert.ok(emp, '员工对象不为 null');
      assert.ok(emp.name, '员工有 name');
      assert.ok(typeof emp.efficiency === 'number', '员工有 efficiency');
      assert.ok(typeof emp.fatigueSpeed === 'number', '员工有 fatigueSpeed');
      assert.ok(typeof emp.salary === 'number', '员工有 salary');
      assert.ok(typeof emp.errorRate === 'number', '员工有 errorRate');
      assert.ok(emp.quality, '员工有 quality');
      assert.equal(emp.role, 'dev', 'role 正确');
      assert.equal(emp.refreshed, false, 'refreshed 初始为 false');
      assert.ok(!emp.currentEfficiency, 'currentEfficiency 已移除');
      assert.ok(!emp.currentFatigue, 'currentFatigue 已移除');
      assert.ok(!emp.currentErrorRate, 'currentErrorRate 已移除');
    });

    it('generateEmployee("test") 生成测试岗位员工', function() {
      const emp = Utils.generateEmployee('test');
      assert.equal(emp.role, 'test');
      assert.ok(emp.name);
    });

    it('generateEmployee("audit") 生成审计岗位员工', function() {
      const emp = Utils.generateEmployee('audit');
      assert.equal(emp.role, 'audit');
      assert.ok(emp.name);
    });

    it('generateWelfareCards() 生成 4 张不重复的福利卡', function() {
      const cards = Utils.generateWelfareCards();
      assert.equal(cards.length, 4, '生成 4 张卡');
      const ids = cards.map(c => c.id);
      const uniqueIds = [...new Set(ids)];
      assert.equal(uniqueIds.length, 4, '4 张卡的 id 不重复');
      cards.forEach(card => {
        assert.ok(card.uid, '每张卡有 uid');
        assert.equal(card.uses, 0, 'uses 初始为 0');
        assert.equal(card.active, false, 'active 初始为 false');
      });
    });

    it('generateEvent(culture) 返回有效事件对象', function() {
      const event = Utils.generateEvent(null);
      assert.ok(event, '事件不为 null');
      assert.ok(event.id, '事件有 id');
      assert.ok(event.name, '事件有 name');
      assert.ok(event.type, '事件有 type');
    });

    it('generateEvent({id: "wolf"}) 过滤狼性文化专属事件', function() {
      // 狼性文化时，非 internal_conflict 且 requireCulture === 'wolf' 的事件不应出现
      // 但 internal_conflict 可以出现
      for (let i = 0; i < 50; i++) {
        const event = Utils.generateEvent({ id: 'wolf' });
        if (event.requireCulture === 'wolf') {
          assert.equal(event.id, 'internal_conflict', '狼性文化下只有 internal_conflict 可出现');
        }
      }
    });

    it('formatNumber(num) 格式化数字', function() {
      assert.equal(Utils.formatNumber(1000), '1,000', '1000 格式化为 1,000');
      assert.equal(Utils.formatNumber(1234567), '1,234,567', '1234567 格式化为 1,234,567');
    });

    it('getQualityColor(quality) 返回正确颜色', function() {
      assert.equal(Utils.getQualityColor('white'), '#fff');
      assert.equal(Utils.getQualityColor('green'), '#90ee90');
      assert.equal(Utils.getQualityColor('yellow'), '#ffd700');
      assert.equal(Utils.getQualityColor('unknown'), '#fff', '未知品质返回默认值');
    });

    it('getFatigueState(fatigue) 返回正确状态', function() {
      const state0 = Utils.getFatigueState(0);
      assert.equal(state0.label, '正常');
      assert.equal(state0.multiplier, 1);

      const state60 = Utils.getFatigueState(60);
      assert.equal(state60.label, '轻度疲劳');
      assert.equal(state60.multiplier, 0.8);

      const state80 = Utils.getFatigueState(80);
      assert.equal(state80.label, '重度疲劳');
      assert.equal(state80.multiplier, 0.5);

      const state100 = Utils.getFatigueState(100);
      assert.equal(state100.label, '崩溃');
      assert.equal(state100.multiplier, 0);
    });
  });

  // ==================== 测试：GAME_CONFIG 配置 ====================
  describe('GAME_CONFIG 配置', function() {

    it('GAME_CONFIG 存在且有正确属性', function() {
      assert.ok(GAME_CONFIG, 'GAME_CONFIG 存在');
      assert.ok(Array.isArray(GAME_CONFIG.sprintTargets), 'sprintTargets 是数组');
      assert.equal(GAME_CONFIG.sprintTargets.length, 10, 'sprintTargets 长度为 10');
      assert.equal(GAME_CONFIG.totalTarget, 120, 'totalTarget 为 120');
      assert.equal(GAME_CONFIG.initialBudget, 20, 'initialBudget 为 20');
      assert.equal(GAME_CONFIG.totalSprints, 10, 'totalSprints 为 10');
      assert.equal(GAME_CONFIG.turnsPerSprint, 4, 'turnsPerSprint 为 4');
    });
  });

  // ==================== 测试：CULTURES 配置 ====================
  describe('CULTURES 配置', function() {

    it('CULTURES 是数组且不为空', function() {
      assert.ok(Array.isArray(CULTURES), 'CULTURES 是数组');
      assert.greaterThan(CULTURES.length, 0, 'CULTURES 不为空');
    });

    it('每个文化有 id, name, desc, effects', function() {
      CULTURES.forEach(c => {
        assert.ok(c.id, '文化有 id');
        assert.ok(c.name, '文化有 name');
        assert.ok(c.desc, '文化有 desc');
        assert.ok(c.effects, '文化有 effects');
      });
    });

    it('包含所有预定义文化', function() {
      const ids = CULTURES.map(c => c.id);
      assert.ok(ids.includes('normal'), '包含 normal');
      assert.ok(ids.includes('free_range'), '包含 free_range');
      assert.ok(ids.includes('opportunism'), '包含 opportunism');
      assert.ok(ids.includes('wolf'), '包含 wolf');
      assert.ok(ids.includes('engineer'), '包含 engineer');
      assert.ok(ids.includes('data_driven'), '包含 data_driven');
      assert.ok(ids.includes('user_first'), '包含 user_first');
      assert.ok(ids.includes('result_oriented'), '包含 result_oriented');
    });
  });

  // ==================== 测试：EMPLOYEE_TEMPLATES 配置 ====================
  describe('EMPLOYEE_TEMPLATES 配置', function() {

    it('包含 dev, test, audit 三个岗位', function() {
      assert.ok(EMPLOYEE_TEMPLATES.dev, '有 dev 模板');
      assert.ok(EMPLOYEE_TEMPLATES.test, '有 test 模板');
      assert.ok(EMPLOYEE_TEMPLATES.audit, '有 audit 模板');
    });

    it('每个岗位有 3 个模板', function() {
      assert.equal(EMPLOYEE_TEMPLATES.dev.length, 3, 'dev 有 3 个模板');
      assert.equal(EMPLOYEE_TEMPLATES.test.length, 3, 'test 有 3 个模板');
      assert.equal(EMPLOYEE_TEMPLATES.audit.length, 3, 'audit 有 3 个模板');
    });

    it('每个模板有正确的属性', function() {
      ['dev', 'test', 'audit'].forEach(role => {
        EMPLOYEE_TEMPLATES[role].forEach(t => {
          assert.ok(typeof t.name === 'string', '模板有 name');
          assert.ok(typeof t.efficiency === 'number', '模板有 efficiency');
          assert.ok(typeof t.fatigueSpeed === 'number', '模板有 fatigueSpeed');
          assert.ok(typeof t.salary === 'number', '模板有 salary');
          assert.ok(typeof t.errorRate === 'number', '模板有 errorRate');
          assert.ok(t.quality, '模板有 quality');
        });
      });
    });
  });

  // ==================== 测试：WELFARE_CARDS 配置 ====================
  describe('WELFARE_CARDS 配置', function() {

    it('WELFARE_CARDS 是数组且不为空', function() {
      assert.ok(Array.isArray(WELFARE_CARDS), 'WELFARE_CARDS 是数组');
      assert.greaterThan(WELFARE_CARDS.length, 0, 'WELFARE_CARDS 不为空');
    });

    it('每个福利卡有 id, name, desc, type', function() {
      WELFARE_CARDS.forEach(c => {
        assert.ok(c.id, '福利卡有 id');
        assert.ok(c.name, '福利卡有 name');
        assert.ok(c.desc, '福利卡有 desc');
        assert.ok(c.type, '福利卡有 type');
      });
    });

    it('包含所有预定义福利卡', function() {
      const ids = WELFARE_CARDS.map(c => c.id);
      const expectedIds = ['coffee', 'outing', 'flexible', 'training', 'gym', 'stock', 'hackathon', 'safety_net'];
      expectedIds.forEach(id => {
        assert.ok(ids.includes(id), `包含 ${id}`);
      });
    });
  });

  // ==================== 测试：EVENTS 配置 ====================
  describe('EVENTS 配置', function() {

    it('EVENTS 是数组且不为空', function() {
      assert.ok(Array.isArray(EVENTS), 'EVENTS 是数组');
      assert.greaterThan(EVENTS.length, 0, 'EVENTS 不为空');
    });

    it('每个事件有 id, name, desc, type, effect', function() {
      EVENTS.forEach(e => {
        assert.ok(e.id, '事件有 id');
        assert.ok(e.name, '事件有 name');
        assert.ok(e.desc, '事件有 desc');
        assert.ok(e.type, '事件有 type');
        assert.ok(e.effect, '事件有 effect');
      });
    });
  });

  // ==================== 测试：TUTORIAL_CONFIG 配置 ====================
  describe('TUTORIAL_CONFIG 配置', function() {

    it('TUTORIAL_CONFIG 存在', function() {
      assert.ok(TUTORIAL_CONFIG, 'TUTORIAL_CONFIG 存在');
    });

    it('包含 kickoff, recruitment, main 三个引导', function() {
      assert.ok(TUTORIAL_CONFIG.kickoff, '有 kickoff 引导');
      assert.ok(TUTORIAL_CONFIG.recruitment, '有 recruitment 引导');
      assert.ok(TUTORIAL_CONFIG.main, '有 main 引导');
    });

    it('每个引导有 steps 数组', function() {
      Object.keys(TUTORIAL_CONFIG).forEach(key => {
        assert.ok(Array.isArray(TUTORIAL_CONFIG[key].steps), `${key} 有 steps 数组`);
        assert.greaterThan(TUTORIAL_CONFIG[key].steps.length, 0, `${key} 的 steps 不为空`);
      });
    });
  });

  // ==================== 测试：Store 模块 ====================
  describe('Store 模块', function() {

    it('store 存在且有正确的初始属性', function() {
      assert.ok(store, 'store 存在');
      assert.equal(store.currentPage, 'GameStart', '初始页面为 GameStart');
      assert.equal(store.currentSprint, 1, '初始 Sprint 为 1');
      assert.equal(store.currentTurn, 1, '初始 Turn 为 1');
      assert.equal(store.budget, 20, '初始预算为 20');
      assert.equal(store.currentLOC, 0, '初始 LOC 为 0');
      assert.equal(store.welfareRefreshCount, 0, '初始 welfareRefreshCount 为 0');
    });

    it('store.reset() 重置所有状态', function() {
      store.currentSprint = 5;
      store.budget = 100;
      store.reset();
      assert.equal(store.currentSprint, 1, 'Sprint 重置为 1');
      assert.equal(store.currentTurn, 1, 'Turn 重置为 1');
      assert.equal(store.budget, 20, '预算重置为 20');
      assert.equal(store.currentLOC, 0, 'LOC 重置为 0');
      assert.equal(store.currentPage, 'GameStart', '页面重置为 GameStart');
      assert.equal(store.activeWelfare.length, 0, 'activeWelfare 清空');
      assert.equal(store.welfareRefreshCount, 0, 'welfareRefreshCount 重置');
    });

    it('store.navigate(page) 切换页面', function() {
      store.navigate('TestPage');
      assert.equal(store.currentPage, 'TestPage');
      store.navigate('GameStart');
    });

    it('store.save() 和 store.load() 工作正常', function() {
      store.currentSprint = 3;
      store.budget = 50;
      store.save();
      const saved = localStorage.getItem('product_manager_save');
      assert.ok(saved, '存档已保存到 localStorage');

      store.reset();
      const loaded = store.load();
      assert.ok(loaded, 'load() 返回 true');
      assert.equal(store.currentSprint, 3, 'Sprint 正确恢复');
      assert.equal(store.budget, 50, '预算正确恢复');

      store.reset();
      store.clearSave();
    });

    it('store.clearSave() 清除存档', function() {
      store.save();
      store.clearSave();
      const saved = localStorage.getItem('product_manager_save');
      assert.equal(saved, null, '存档已清除');
      assert.equal(store.hasValidSave, false, 'hasValidSave 为 false');
    });

    it('store 的 team 初始为 null', function() {
      store.reset();
      assert.equal(store.team.dev, null, 'dev 初始为 null');
      assert.equal(store.team.test, null, 'test 初始为 null');
      assert.equal(store.team.audit, null, 'audit 初始为 null');
    });

    it('store.departments 有 dev, test, audit', function() {
      assert.ok(store.departments.dev, '有 dev 部门');
      assert.ok(store.departments.test, '有 test 部门');
      assert.ok(store.departments.audit, '有 audit 部门');
    });
  });

  // ==================== 测试：GameLogic 模块 ====================
  describe('GameLogic 模块', function() {

    it('GameLogic 存在', function() {
      assert.ok(GameLogic, 'GameLogic 存在');
    });

    it('GameLogic.initNewGame() 初始化游戏', function() {
      store.reset();
      store.team.dev = Utils.generateEmployee('dev');
      store.team.test = Utils.generateEmployee('test');
      store.team.audit = Utils.generateEmployee('audit');
      store.selectedCulture = CULTURES[0];
      GameLogic.initNewGame();
      assert.equal(store.currentSprint, 1, 'Sprint 为 1');
      assert.equal(store.currentTurn, 1, 'Turn 为 1');
      assert.ok(store.welfareCards.length > 0, '福利卡已生成');
      assert.ok(store.currentEvent, '初始事件已生成');
    });

    it('GameLogic.initDepartments() 初始化部门状态', function() {
      store.reset();
      store.team.dev = Utils.generateEmployee('dev');
      store.team.test = Utils.generateEmployee('test');
      store.team.audit = Utils.generateEmployee('audit');
      GameLogic.initDepartments();
      assert.ok(store.departments.dev, 'dev 部门已初始化');
      assert.ok(store.departments.test, 'test 部门已初始化');
      assert.ok(store.departments.audit, 'audit 部门已初始化');
      assert.equal(store.departments.dev.fatigue, 0, 'dev 疲劳为 0');
      assert.equal(store.departments.test.fatigue, 0, 'test 疲劳为 0');
      assert.equal(store.departments.audit.fatigue, 0, 'audit 疲劳为 0');
    });

    it('GameLogic.calculateLOC() 计算 LOC 产出', function() {
      store.reset();
      store.team.dev = Utils.generateEmployee('dev');
      store.team.test = Utils.generateEmployee('test');
      store.team.audit = Utils.generateEmployee('audit');
      GameLogic.initDepartments();
      const loc = GameLogic.calculateLOC();
      assert.ok(typeof loc === 'number', 'LOC 是数字');
      assert.ok(loc >= 0, 'LOC >= 0');
    });

    it('GameLogic.calculateLOC() 受文化影响', function() {
      store.reset();
      store.team.dev = Utils.generateEmployee('dev');
      store.team.test = Utils.generateEmployee('test');
      store.team.audit = Utils.generateEmployee('audit');
      GameLogic.initDepartments();

      const baseLoc = GameLogic.calculateLOC();

      store.selectedCulture = CULTURES.find(c => c.id === 'wolf');
      const wolfLoc = GameLogic.calculateLOC();

      assert.ok(wolfLoc >= baseLoc, '狼性文化提高 LOC');
    });

    it('GameLogic.applyWelfare() 应用福利效果', function() {
      store.reset();
      store.team.dev = Utils.generateEmployee('dev');
      store.team.test = Utils.generateEmployee('test');
      store.team.audit = Utils.generateEmployee('audit');
      GameLogic.initDepartments();

      const outingWelfare = { id: 'outing', name: '旅游团建', type: 'special' };
      store.departments.dev.fatigue = 50;
      store.departments.test.fatigue = 60;
      store.departments.audit.fatigue = 70;
      GameLogic.applyWelfare(outingWelfare);
      assert.equal(store.departments.dev.fatigue, 0, 'outing 恢复 dev 疲劳');
      assert.equal(store.departments.test.fatigue, 0, 'outing 恢复 test 疲劳');
      assert.equal(store.departments.audit.fatigue, 0, 'outing 恢复 audit 疲劳');
    });

    it('GameLogic.activateWelfare() 激活福利', function() {
      store.reset();
      const welfare = { id: 'coffee', name: '免费咖啡', type: 'buff', duration: -1 };
      GameLogic.activateWelfare(welfare);
      assert.ok(store.activeWelfare.some(w => w.id === 'coffee'), 'coffee 福利已激活');
    });

    it('GameLogic.activateWelfare() safety_net 特殊处理', function() {
      store.reset();
      const safetyNet = { id: 'safety_net', name: '责任兜底', type: 'special', oncePerGame: true };
      GameLogic.activateWelfare(safetyNet);
      assert.ok(store.activeWelfare.some(w => w.id === 'safety_net'), 'safety_net 已激活');
      assert.equal(safetyNet.active, true, 'safety_net active 为 true');
    });

    it('GameLogic.settleTurn() 结算回合', function() {
      store.reset();
      store.team.dev = Utils.generateEmployee('dev');
      store.team.test = Utils.generateEmployee('test');
      store.team.audit = Utils.generateEmployee('audit');
      store.selectedCulture = CULTURES[0];
      GameLogic.initNewGame();
      const beforeTurn = store.currentTurn;
      GameLogic.settleTurn();
      assert.equal(store.currentTurn, beforeTurn + 1, 'Turn 增加');
      assert.ok(store.settlementData, 'settlementData 已生成');
    });

    it('GameLogic.settleTurn() 推进 Sprint', function() {
      store.reset();
      store.team.dev = Utils.generateEmployee('dev');
      store.team.test = Utils.generateEmployee('test');
      store.team.audit = Utils.generateEmployee('audit');
      store.selectedCulture = CULTURES[0];
      GameLogic.initNewGame();
      store.currentTurn = 4;
      store.currentSprint = 1;
      GameLogic.settleTurn();
      assert.equal(store.currentTurn, 1, 'Turn 重置为 1');
      assert.equal(store.currentSprint, 2, 'Sprint 增加');
    });

    it('GameLogic.updateFatigue() 更新疲劳度', function() {
      store.reset();
      store.team.dev = Utils.generateEmployee('dev');
      store.team.test = Utils.generateEmployee('test');
      store.team.audit = Utils.generateEmployee('audit');
      GameLogic.initDepartments();
      const beforeFatigue = store.departments.dev.fatigue;
      GameLogic.updateFatigue();
      assert.ok(store.departments.dev.fatigue >= beforeFatigue, '疲劳度增加或不变');
    });

    it('GameLogic.updateFatigue() 散养文化疲劳固定为 0', function() {
      store.reset();
      store.team.dev = Utils.generateEmployee('dev');
      store.team.test = Utils.generateEmployee('test');
      store.team.audit = Utils.generateEmployee('audit');
      store.selectedCulture = CULTURES.find(c => c.id === 'free_range');
      GameLogic.initDepartments();
      store.departments.dev.fatigue = 50;
      GameLogic.updateFatigue();
      assert.equal(store.departments.dev.fatigue, 0, '散养文化疲劳固定为 0');
    });

    it('GameLogic.checkGameEnd() 判定胜利', function() {
      store.reset();
      store.currentLOC = 150;
      GameLogic.checkGameEnd();
      assert.equal(store.gameOver, true, 'gameOver 为 true');
      assert.equal(store.gameResult, 'win', '结果为胜利');
    });

    it('GameLogic.checkGameEnd() 判定失败', function() {
      store.reset();
      store.currentLOC = 50;
      GameLogic.checkGameEnd();
      assert.equal(store.gameOver, true, 'gameOver 为 true');
      assert.equal(store.gameResult, 'lose', '结果为失败');
    });

    it('GameLogic.refreshWelfare() 刷新福利卡', function() {
      store.reset();
      store.budget = 10;
      const beforeCount = store.welfareRefreshCount;
      const result = GameLogic.refreshWelfare();
      assert.ok(result, '刷新成功');
      assert.equal(store.welfareRefreshCount, beforeCount + 1, '刷新次数增加');
    });

    it('GameLogic.refreshWelfare() 预算不足时失败', function() {
      store.reset();
      store.budget = 0;
      const result = GameLogic.refreshWelfare();
      assert.equal(result, false, '预算不足时刷新失败');
    });

    it('GameLogic.getCurrentSprintTarget() 返回正确目标', function() {
      store.reset();
      store.currentSprint = 1;
      assert.equal(GameLogic.getCurrentSprintTarget(), GAME_CONFIG.sprintTargets[0], 'Sprint 1 目标正确');
      store.currentSprint = 5;
      assert.equal(GameLogic.getCurrentSprintTarget(), GAME_CONFIG.sprintTargets[4], 'Sprint 5 目标正确');
    });

    it('GameLogic.checkSafetyNet() 检查责任兜底', function() {
      store.reset();
      const safetyNet = { id: 'safety_net', active: true };
      store.activeWelfare.push(safetyNet);
      store.currentLOC = 60;
      const result = GameLogic.checkSafetyNet();
      assert.equal(result, true, '责任兜底触发');
    });

    it('GameLogic.generateNewEvent() 生成新事件', function() {
      store.reset();
      GameLogic.generateNewEvent();
      assert.ok(store.currentEvent, '事件已生成');
      assert.equal(store.eventHandled, false, 'eventHandled 为 false');
    });

    it('GameLogic.generateNewEvent() 股票期权防止核心员工离职', function() {
      store.reset();
      store.activeWelfare.push({ id: 'stock' });
      let hasKeyLeave = false;
      for (let i = 0; i < 50; i++) {
        GameLogic.generateNewEvent();
        if (store.currentEvent.id === 'key_leave') {
          hasKeyLeave = true;
        }
      }
      assert.equal(hasKeyLeave, false, '有股票期权时不会生成核心员工离职事件');
    });
  });

  // ==================== 测试：边界条件 ====================
  describe('边界条件测试', function() {

    it('calculateLOC 无 dev 部门时返回 0', function() {
      store.reset();
      store.team.dev = null;
      const loc = GameLogic.calculateLOC();
      assert.equal(loc, 0, '无 dev 部门时 LOC 为 0');
    });

    it('calculateLOC 无 test 部门时仍能计算', function() {
      store.reset();
      store.team.dev = Utils.generateEmployee('dev');
      store.team.test = null;
      store.team.audit = null;
      GameLogic.initDepartments();
      const loc = GameLogic.calculateLOC();
      assert.ok(typeof loc === 'number', 'LOC 是数字');
      assert.ok(loc >= 0, 'LOC >= 0');
    });

    it('updateFatigue 无 team 成员时不报错', function() {
      store.reset();
      store.team.dev = null;
      store.team.test = null;
      store.team.audit = null;
      try {
        GameLogic.updateFatigue();
        assert.ok(true, 'updateFatigue 不报错');
      } catch (e) {
        throw new Error('updateFatigue 在无 team 成员时报错: ' + e.message);
      }
    });

    it('settleTurn 预算为 0 时仍能运行', function() {
      store.reset();
      store.team.dev = Utils.generateEmployee('dev');
      store.team.test = Utils.generateEmployee('test');
      store.team.audit = Utils.generateEmployee('audit');
      store.selectedCulture = CULTURES[0];
      store.budget = 0;
      GameLogic.initNewGame();
      try {
        GameLogic.settleTurn();
        assert.ok(true, 'settleTurn 在预算为 0 时不报错');
      } catch (e) {
        throw new Error('settleTurn 在预算为 0 时报错: ' + e.message);
      }
    });

    it('getFatigueState 极端值处理', function() {
      const stateNeg = Utils.getFatigueState(-10);
      assert.equal(stateNeg.label, '正常', '负疲劳度视为正常');

      const stateOver = Utils.getFatigueState(200);
      assert.equal(stateOver.label, '崩溃', '超过 100 疲劳度视为崩溃');
    });

    it('random 大范围测试', function() {
      for (let i = 0; i < 200; i++) {
        const val = Utils.random(0, 100);
        assert.ok(val >= 0 && val <= 100, `random(0,100) 返回 ${val}`);
      }
    });

    it('formatNumber 处理负数和小数', function() {
      assert.equal(Utils.formatNumber(-1000), '-1,000', '负数格式化');
      assert.equal(Utils.formatNumber(1000.5), '1,000.5', '小数格式化');
    });

    it('store.save 和 load 处理空对象', function() {
      store.reset();
      store.team.dev = Utils.generateEmployee('dev');
      store.save();
      store.team.dev = null;
      store.load();
      assert.ok(store.team.dev, 'team.dev 恢复');
      store.reset();
      store.clearSave();
    });
  });

  // ==================== 测试：Vue 全局可用性 ====================
  describe('Vue 全局可用性', function() {

    it('Vue 全局存在', function() {
      assert.ok(typeof Vue !== 'undefined', 'Vue 全局存在');
    });

    it('Vue.reactive 可用', function() {
      assert.ok(typeof Vue.reactive === 'function', 'Vue.reactive 是函数');
    });

    it('Vue.createApp 可用', function() {
      assert.ok(typeof Vue.createApp === 'function', 'Vue.createApp 是函数');
    });
  });

  // ==================== 渲染测试结果 ====================
  function renderResults() {
    const summaryEl = document.getElementById('summary');
    const resultsEl = document.getElementById('results');

    let totalTests = 0;
    let html = '';

    results.forEach(suite => {
      html += '<div class="suite">';
      html += '<div class="suite-header">' + escapeHtml(suite.name) + '</div>';
      suite.tests.forEach(test => {
        totalTests++;
        const cls = test.status === 'pass' ? 'test-pass' : (test.status === 'fail' ? 'test-fail' : 'test-skip');
        const icon = test.status === 'pass' ? '✅' : (test.status === 'fail' ? '❌' : '⏭️');
        html += '<div class="test-case ' + cls + '">' + icon + ' ' + escapeHtml(test.name) + '</div>';
        if (test.error) {
          html += '<div class="error-detail">' + escapeHtml(test.error) + '</div>';
        }
      });
      html += '</div>';
    });

    resultsEl.innerHTML = html;

    const total = passCount + failCount + skipCount;
    summaryEl.innerHTML =
      '总计: ' + total + ' 个测试 | ' +
      '<span class="pass">通过: ' + passCount + '</span> | ' +
      '<span class="fail">失败: ' + failCount + '</span> | ' +
      '<span class="test-skip">跳过: ' + skipCount + '</span>';

    if (failCount === 0) {
      summaryEl.style.background = '#e8f8e8';
    } else {
      summaryEl.style.background = '#fff0f0';
    }
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // 等待 DOM 加载完成后渲染
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderResults);
  } else {
    renderResults();
  }
})();

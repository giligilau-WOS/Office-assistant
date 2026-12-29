/* =========================================================================
 * 公立示範國民中學（XP）3D 數位孿生 — 水電消防 73 張竣工圖 BIM 透視圖層
 * File: layers/layer-mep-bim.js
 * Contract: classic <script> IIFE pushing to window.XIPU_3D_LAYERS (NO ES modules)
 * Encoding: UTF-8 without BOM
 * Blueprints: 99年校舍新建工程（水電部份 水電竣工圖冊全套）、
 *             CASE-A 水塔整修工程、115年教育局開會資料（07/08 通用規範示意）
 * Zero PII: 僅含工程技術規格、圖號、容量與路徑，不含廠商、個人姓名、電話或金額。
 * ========================================================================= */
(function () {
  'use strict';

  var BLUEPRINTS = [
    { code: 'M-1', title: '99年校舍水電竣工圖總索引（共 73 張）', year: '99', path: '' },
    { code: 'E-0', title: '電氣索引表與工程說明（涵蓋 E-0~E-21，共 22 張）', year: '99', path: '' },
    { code: 'E-1', title: '電氣結構材料規範例說明', year: '99', path: '' },
    { code: 'E-2', title: '電氣系統昇位圖（主幹線與垂直配線）', year: '99', path: '' },
    { code: 'E-4', title: '單線圖二（EMP/MR/MPA/1WP/E1WP/E1SP1/E1SP2・50kVA/20kVA 下游變壓器）', year: '99', path: '' },
    { code: 'E-5', title: '單線圖三（1F 機械室 1P、1R1/1R2、1AC1~1AC7）', year: '99', path: '' },
    { code: 'E-7', title: '單線圖五（2F 機械室 2P、2AC1~2AC8、RKP→司令台 1L1）', year: '99', path: '' },
    { code: 'E-9', title: '單線圖七（3F 機械室 3P、E3P、3R、3AC1、3AC3~3AC8）', year: '99', path: '' },
    { code: 'E-10', title: '單線圖八（3R1 美術／3R2 資訊／3R3 理化實驗）', year: '99', path: '' },
    { code: 'E-13', title: '全區電氣平面圖（MP→舊廚房 1R/17-2 屋頂 RKP→司令台 1L1）', year: '99', path: '' },
    { code: 'E-14', title: '壹層照明平面圖、筏基層電氣平面圖（含避雷針 E-18/19）', year: '99', path: '' },
    { code: 'T-1', title: '弱電索引表、圖例與說明（涵蓋 T-1~T-15，共 15 張）', year: '99', path: '' },
    { code: 'T-6', title: '壹層電信弱電平面圖（含總配線室 36U 機櫃詳圖）', year: '99', path: '' },
    { code: 'W-1', title: '給水圖例、施工說明與水泵規格（3HP×2 揚水泵／7.5HP×2 噴灌泵）', year: '99', path: '' },
    { code: 'W-2', title: '給水昇位圖（1½" 進水／1F 5T 臥式水塔／RF 4 只 2½" 閘閥／男女雙閥／理化 1" 閥）', year: '99', path: '' },
    { code: 'W-3', title: '全區給水、噴灌配置圖（警衛室旁既設水表／五區噴灌非屬該工程）', year: '99', path: '' },
    { code: 'W-4', title: '壹層給水平面圖（1F 北側格柵水箱室 5T 臥式水塔與 3HP×2 揚水泵／B 梯下噴灌水池）', year: '99', path: '' },
    { code: 'W-5', title: '貳層～參層給水平面圖（B 梯管道兼掃具間閥位／教室洗手台獨立）', year: '99', path: '' },
    { code: 'W-9', title: '原屋頂 FRP（16T SMC/GRP）組合式儲水箱大樣圖（已由 CASE-A 五座不鏽鋼水塔取代）', year: '99', path: '' },
    { code: 'P-1', title: '污排水圖例、施工說明與索引（涵蓋 P-1~P-9，共 9 張）', year: '99', path: '' },
    { code: 'P-5', title: '壹層污排水平面圖（西側 FRP 槽於 B 梯西端／東西污水集水陰井與 1HP×2 污水泵）', year: '99', path: '' },
    { code: 'F-1', title: '消防索引表、圖例與水池計算式（涵蓋 F-1~F-11，共 11 張）', year: '99', path: '' },
    { code: 'F-4', title: '全區消防配置圖', year: '99', path: '' },
    { code: 'F-5', title: '壹層消防平面圖（消防栓 3 組、滅火器 6 具・99年原設計）', year: '99', path: '' },
    { code: 'F-6', title: '貳／參層消防平面圖（各 3 栓 5 滅・99年原設計）', year: '99', path: '' },
    { code: 'F-7', title: '屋頂層消防平面圖（1-1/2" 測試出水口 1 處・99年原設計）', year: '99', path: '' },
    { code: 'F-8', title: '受電室／發電機室與消防泵浦大樣圖（含油箱與排風）', year: '99', path: '' },
    { code: 'EE-1', title: '原建置太陽光電 3.78kWp 詳圖（涵蓋 EE-1~EE-3 昇降機）', year: '99 光電', path: '' },
    { code: 'CASE-A', title: '示範國中水塔整修工程（5噸不鏽鋼立式水塔×5座，取代原屋頂 FRP 儲水箱）', year: '111', path: '' },
    { code: '07-排水通氣', title: '【規範示意・非本校實況】圖4-8 排水通氣系統圖（教育局說明會通用參考圖）', year: '規範示意', path: '' },
    { code: '08-存水灣', title: '【規範示意・非本校實況】圖4-18-1 個別／集合式總存水灣（教育局說明會通用參考圖）', year: '規範示意', path: '' }
  ];

  // 99年原設計消防設備（嚴格維持 F-1~F-7 核定數量：栓 3/3/3, RF 1, 滅 6/5/5, 出口 5/1/1, 方向 0/9/9, 緊急照明 1/3/2, 緩降機 0/2/2）
  var FIRE_HYDRANTS = [
    { id: 'FH-1F-W', floor: 1, rx: 13.50, rz: 10.60, y: 2.40,  code: 'F-5', label: '1F 西側消防栓（依 F-5，99年原設計，需現場核對）' },
    { id: 'FH-1F-C', floor: 1, rx: 40.60, rz: 10.60, y: 2.40,  code: 'F-5', label: '1F 中段消防栓（依 F-5，99年原設計，需現場核對）' },
    { id: 'FH-1F-E', floor: 1, rx: 67.50, rz: 10.60, y: 2.40,  code: 'F-5', label: '1F 東側消防栓（依 F-5，99年原設計，需現場核對）' },
    { id: 'FH-2F-W', floor: 2, rx: 13.50, rz: 10.60, y: 6.20,  code: 'F-6', label: '2F 西側消防栓（依 F-6，99年原設計，需現場核對）' },
    { id: 'FH-2F-C', floor: 2, rx: 40.60, rz: 10.60, y: 6.20,  code: 'F-6', label: '2F 中段消防栓（依 F-6，99年原設計，需現場核對）' },
    { id: 'FH-2F-E', floor: 2, rx: 67.50, rz: 10.60, y: 6.20,  code: 'F-6', label: '2F 東側消防栓（依 F-6，99年原設計，需現場核對）' },
    { id: 'FH-3F-W', floor: 3, rx: 13.50, rz: 10.60, y: 10.00, code: 'F-6', label: '3F 西側消防栓（依 F-6，99年原設計，需現場核對）' },
    { id: 'FH-3F-C', floor: 3, rx: 40.60, rz: 10.60, y: 10.00, code: 'F-6', label: '3F 中段消防栓（依 F-6，99年原設計，需現場核對）' },
    { id: 'FH-3F-E', floor: 3, rx: 67.50, rz: 10.60, y: 10.00, code: 'F-6', label: '3F 東側消防栓（依 F-6，99年原設計，需現場核對）' },
    { id: 'FH-RF-E', floor: 4, rx: 76.40, rz: 1.20,  y: 13.45, code: 'F-7', label: 'RF 1½" 測試出水口（依 F-7，99年原設計，需現場核對）' }
  ];

  var FIRE_EXTINGUISHERS = [
    { id: 'EX-1F-1', floor: 1, rx: 14.40, rz: 10.70, y: 1.65, code: 'F-5', label: '1F 滅火器（栓箱旁・依 F-5，99年原設計，需現場核對）' },
    { id: 'EX-1F-2', floor: 1, rx: 41.30, rz: 10.70, y: 1.65, code: 'F-5', label: '1F 滅火器（栓箱旁・依 F-5，99年原設計，需現場核對）' },
    { id: 'EX-1F-3', floor: 1, rx: 68.30, rz: 10.70, y: 1.65, code: 'F-5', label: '1F 滅火器（栓箱旁・依 F-5，99年原設計，需現場核對）' },
    { id: 'EX-1F-4', floor: 1, rx: 74.60, rz: 6.60,  y: 1.65, code: 'F-5', label: '1F 滅火器（昇降梯機械室・依 F-5，99年原設計，需現場核對）' },
    { id: 'EX-1F-5', floor: 1, rx: 79.00, rz: 5.10,  y: 1.65, code: 'F-5', label: '1F 滅火器（東側機械室・依 F-5，99年原設計，需現場核對）' },
    { id: 'EX-1F-6', floor: 1, rx: 79.10, rz: 11.30, y: 0.90, code: 'F-5', label: '1F 滅火器（發電機室樓梯旁・依 F-5，99年原設計，需現場核對）' },
    { id: 'EX-2F-1', floor: 2, rx: 12.70, rz: 10.70, y: 5.45, code: 'F-6', label: '2F 滅火器（栓箱旁・依 F-6，99年原設計，需現場核對）' },
    { id: 'EX-2F-2', floor: 2, rx: 41.30, rz: 10.70, y: 5.45, code: 'F-6', label: '2F 滅火器（栓箱旁・依 F-6，99年原設計，需現場核對）' },
    { id: 'EX-2F-3', floor: 2, rx: 68.30, rz: 10.70, y: 5.45, code: 'F-6', label: '2F 滅火器（栓箱旁・依 F-6，99年原設計，需現場核對）' },
    { id: 'EX-2F-4', floor: 2, rx: 74.60, rz: 6.60,  y: 5.45, code: 'F-6', label: '2F 滅火器（昇降梯機械室・依 F-6，99年原設計，需現場核對）' },
    { id: 'EX-2F-5', floor: 2, rx: 79.00, rz: 5.10,  y: 5.45, code: 'F-6', label: '2F 滅火器（東側機械室・依 F-6，99年原設計，需現場核對）' },
    { id: 'EX-3F-1', floor: 3, rx: 12.70, rz: 10.70, y: 9.25, code: 'F-6', label: '3F 滅火器（栓箱旁・依 F-6，99年原設計，需現場核對）' },
    { id: 'EX-3F-2', floor: 3, rx: 41.30, rz: 10.70, y: 9.25, code: 'F-6', label: '3F 滅火器（栓箱旁・依 F-6，99年原設計，需現場核對）' },
    { id: 'EX-3F-3', floor: 3, rx: 68.30, rz: 10.70, y: 9.25, code: 'F-6', label: '3F 滅火器（栓箱旁・依 F-6，99年原設計，需現場核對）' },
    { id: 'EX-3F-4', floor: 3, rx: 74.60, rz: 6.60,  y: 9.25, code: 'F-6', label: '3F 滅火器（昇降梯機械室・依 F-6，99年原設計，需現場核對）' },
    { id: 'EX-3F-5', floor: 3, rx: 79.00, rz: 5.10,  y: 9.25, code: 'F-6', label: '3F 滅火器（東側機械室・依 F-6，99年原設計，需現場核對）' }
  ];

  var SLOW_DESCENDERS = [
    { id: 'SD-2F-W', floor: 2, rx: 11.70, rz: 10.40, y: 6.15, code: 'F-6', label: '2F 西側緩降機（依 F-6，99年原設計，需現場核對）' },
    { id: 'SD-2F-E', floor: 2, rx: 57.40, rz: 12.40, y: 6.15, code: 'F-6', label: '2F 東側緩降機（依 F-6，99年原設計，需現場核對）' },
    { id: 'SD-3F-W', floor: 3, rx: 15.00, rz: 10.50, y: 9.95, code: 'F-6', label: '3F 西側緩降機（依 F-6，99年原設計，需現場核對）' },
    { id: 'SD-3F-E', floor: 3, rx: 60.00, rz: 12.60, y: 9.95, code: 'F-6', label: '3F 東側緩降機（依 F-6，99年原設計，需現場核對）' }
  ];

  // 出口指標 ×7（F-5：1F 5；F-6：2F 1、3F 1）
  var EXIT_SIGNS = [
    { id: 'EXIT-1F-1', floor: 1, rx: 7.80,  rz: 6.50,  y: 3.45,  code: 'F-5', label: '1F 出口指標（樓梯 B 前・依 F-5）' },
    { id: 'EXIT-1F-2', floor: 1, rx: 17.20, rz: 7.70,  y: 3.45,  code: 'F-5', label: '1F 出口指標（校長室東側門・依 F-5）' },
    { id: 'EXIT-1F-3', floor: 1, rx: 36.80, rz: 7.60,  y: 3.45,  code: 'F-5', label: '1F 出口指標（輔導室西側門・依 F-5）' },
    { id: 'EXIT-1F-4', floor: 1, rx: 53.20, rz: 7.60,  y: 3.45,  code: 'F-5', label: '1F 出口指標（穿堂西側辦公室東門・依 F-5）' },
    { id: 'EXIT-1F-5', floor: 1, rx: 73.20, rz: 10.80, y: 3.45,  code: 'F-5', label: '1F 出口指標（樓梯 A 前走廊・依 F-5）' },
    { id: 'EXIT-2F-1', floor: 2, rx: 62.20, rz: 7.70,  y: 7.25,  code: 'F-6', label: '2F 出口指標（教師辦公室東側門・依 F-6）' },
    { id: 'EXIT-3F-1', floor: 3, rx: 26.20, rz: 7.60,  y: 11.05, code: 'F-6', label: '3F 出口指標（生物理化實驗教室東側門・依 F-6）' }
  ];

  // 避難方向指標 ×18（F-6：2F、3F 各 9＝向左 3、向右 5、雙向 1；F-5 一樓圖面無此項）
  var DIRECTION_SIGNS = [
    { id: 'DIR-2F-1', floor: 2, rx: 5.20,  rz: 6.60,  y: 7.25,  code: 'F-6', label: '2F 避難方向指標（樓梯 B 梯口・依 F-6）' },
    { id: 'DIR-2F-2', floor: 2, rx: 9.00,  rz: 8.40,  y: 7.25,  code: 'F-6', label: '2F 避難方向指標（指向西・依 F-6）' },
    { id: 'DIR-2F-3', floor: 2, rx: 18.00, rz: 8.90,  y: 7.25,  code: 'F-6', label: '2F 避難方向指標（指向西・依 F-6）' },
    { id: 'DIR-2F-4', floor: 2, rx: 27.00, rz: 8.40,  y: 7.25,  code: 'F-6', label: '2F 避難方向指標（指向西・依 F-6）' },
    { id: 'DIR-2F-5', floor: 2, rx: 36.00, rz: 8.90,  y: 7.25,  code: 'F-6', label: '2F 避難方向指標（雙向・依 F-6）' },
    { id: 'DIR-2F-6', floor: 2, rx: 45.00, rz: 8.40,  y: 7.25,  code: 'F-6', label: '2F 避難方向指標（指向東・依 F-6）' },
    { id: 'DIR-2F-7', floor: 2, rx: 58.50, rz: 8.40,  y: 7.25,  code: 'F-6', label: '2F 避難方向指標（指向東・依 F-6）' },
    { id: 'DIR-2F-8', floor: 2, rx: 72.00, rz: 8.90,  y: 7.25,  code: 'F-6', label: '2F 避難方向指標（指向東・依 F-6）' },
    { id: 'DIR-2F-9', floor: 2, rx: 76.30, rz: 11.60, y: 7.25,  code: 'F-6', label: '2F 避難方向指標（樓梯 A 梯口・依 F-6）' },
    { id: 'DIR-3F-1', floor: 3, rx: 5.20,  rz: 6.60,  y: 11.05, code: 'F-6', label: '3F 避難方向指標（樓梯 B 梯口・依 F-6）' },
    { id: 'DIR-3F-2', floor: 3, rx: 9.00,  rz: 8.90,  y: 11.05, code: 'F-6', label: '3F 避難方向指標（指向西・依 F-6）' },
    { id: 'DIR-3F-3', floor: 3, rx: 18.00, rz: 8.40,  y: 11.05, code: 'F-6', label: '3F 避難方向指標（指向西・依 F-6）' },
    { id: 'DIR-3F-4', floor: 3, rx: 27.00, rz: 8.90,  y: 11.05, code: 'F-6', label: '3F 避難方向指標（指向西・依 F-6）' },
    { id: 'DIR-3F-5', floor: 3, rx: 36.00, rz: 8.40,  y: 11.05, code: 'F-6', label: '3F 避難方向指標（雙向・依 F-6）' },
    { id: 'DIR-3F-6', floor: 3, rx: 45.00, rz: 8.90,  y: 11.05, code: 'F-6', label: '3F 避難方向指標（指向東・依 F-6）' },
    { id: 'DIR-3F-7', floor: 3, rx: 58.50, rz: 8.40,  y: 11.05, code: 'F-6', label: '3F 避難方向指標（指向東・依 F-6）' },
    { id: 'DIR-3F-8', floor: 3, rx: 72.00, rz: 8.40,  y: 11.05, code: 'F-6', label: '3F 避難方向指標（指向東・依 F-6）' },
    { id: 'DIR-3F-9', floor: 3, rx: 76.30, rz: 11.60, y: 11.05, code: 'F-6', label: '3F 避難方向指標（樓梯 A 梯口・依 F-6）' }
  ];

  // 緊急照明燈 ×6（F-5：1F 1；F-6：2F 3、3F 2）
  var EMERGENCY_LIGHTS = [
    { id: 'EML-1F-1', floor: 1, rx: 76.40, rz: 16.10, y: 3.65,  code: 'F-5', label: '1F 緊急照明燈（發電機室／消防泵浦室・依 F-5）' },
    { id: 'EML-2F-1', floor: 2, rx: 6.50,  rz: 0.20,  y: 7.45,  code: 'F-6', label: '2F 緊急照明燈（樓梯 B 北牆・依 F-6）' },
    { id: 'EML-2F-2', floor: 2, rx: 61.50, rz: 1.00,  y: 7.45,  code: 'F-6', label: '2F 緊急照明燈（休息室兼哺乳室・依 F-6）' },
    { id: 'EML-2F-3', floor: 2, rx: 58.50, rz: 5.30,  y: 7.45,  code: 'F-6', label: '2F 緊急照明燈（教師辦公室・依 F-6）' },
    { id: 'EML-3F-1', floor: 3, rx: 6.50,  rz: 0.20,  y: 11.25, code: 'F-6', label: '3F 緊急照明燈（樓梯 B 北牆・依 F-6）' },
    { id: 'EML-3F-2', floor: 3, rx: 12.20, rz: 4.60,  y: 11.25, code: 'F-6', label: '3F 緊急照明燈（檔案室・依 F-6）' }
  ];

  window.XIPU_3D_LAYERS = window.XIPU_3D_LAYERS || [];
  window.XIPU_3D_LAYERS.push({
    id: 'mep-bim',
    title: '水電消防 73 張竣工圖 BIM 透視',
    category: '機電與消防',
    defaultVisible: false,
    subLayers: [
      { id: 'elec', title: '電力系統 (E-0~21 / EE-1~3・示意需現場核對)', defaultVisible: true },
      { id: 'telecom', title: '弱電通訊 (T-1~15・示意需現場核對)', defaultVisible: true },
      { id: 'plumbing', title: '給排水與水塔 (W-1~10 / P-1~9 / CASE-A)', defaultVisible: true },
      { id: 'fire', title: '消防系統 (F-1~11・99年原設計需現場核對)', defaultVisible: true },
      { id: 'hvac', title: '空調通風 (現況補充・99年73張原圖無空調圖)', defaultVisible: true }
    ],
    blueprints: BLUEPRINTS,

    build: function (ctx) {
      var THREE = ctx.THREE;
      var gx = ctx.gx;
      var gz = ctx.gz;
      var ELEV = ctx.ELEV || { GL: 0.0, F1: 1.20, F2: 5.00, F3: 8.80, RF: 12.60 };
      var GRID_X = ctx.GRID_X || [0, 9, 18, 27, 36, 45, 54, 63, 72, 79.05, 82.7];
      var SITE = ctx.SITE || {};
      var ST = SITE.stage || { cx: 9.1, cz: 76.1, w: 11.0, d: 6.6 };
      var S2 = SITE.storage172 || { cx: 3.7, cz: 88.0, w: 13.6, d: 14.0 };
      var registerMarker = typeof ctx.registerMarker === 'function' ? ctx.registerMarker : function () {};

      var rkpX = S2.cx;
      var rkpZ = S2.cz - S2.d * 0.35; // 17-2 公用儲藏室（舊廚房 1R）北段屋頂
      var rkpY = 4.45;
      var l1X = ST.cx + 4.25;         // 司令台後牆壁畫東側
      var l1Z = ST.cz + 2.75;
      var l1Y = 2.50;

      var root = new THREE.Group();
      root.name = 'BIM_MEP_73Sheets_Root';

      var elecGroup = new THREE.Group(); elecGroup.name = 'MEP_Electrical';
      var telecomGroup = new THREE.Group(); telecomGroup.name = 'MEP_Telecom';
      var plumbingGroup = new THREE.Group(); plumbingGroup.name = 'MEP_Plumbing';
      var waterGroup = new THREE.Group(); waterGroup.name = 'MEP_Water_Supply';
      var sewageGroup = new THREE.Group(); sewageGroup.name = 'MEP_Drainage_Sewage';
      plumbingGroup.add(waterGroup, sewageGroup);

      var fireGroup = new THREE.Group(); fireGroup.name = 'MEP_Fire';
      var hvacGroup = new THREE.Group(); hvacGroup.name = 'MEP_HVAC';

      root.add(elecGroup, telecomGroup, plumbingGroup, fireGroup, hvacGroup);
      root.userData.subGroups = {
        elec: elecGroup,
        telecom: telecomGroup,
        plumbing: plumbingGroup,
        fire: fireGroup,
        hvac: hvacGroup
      };
      root.userData.maintGroups = {
        elec: elecGroup,
        water: waterGroup,
        sewage: sewageGroup,
        fire: fireGroup,
        telecom: telecomGroup,
        hvac: hvacGroup
      };

      function mkPipeMat(hex, opacity) {
        return new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.42,
          roughness: 0.28,
          metalness: 0.35,
          transparent: opacity < 1,
          opacity: opacity == null ? 0.92 : opacity
        });
      }
      function mkGlassMat(hex, opacity) {
        return new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.28,
          roughness: 0.25,
          metalness: 0.15,
          transparent: true,
          opacity: opacity == null ? 0.36 : opacity,
          depthWrite: false
        });
      }
      function mkEdgeMat(hex) {
        return new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.9 });
      }

      var MAT = {
        elec: mkPipeMat(0xf59e0b, 0.94),
        elecBright: mkPipeMat(0xfbbf24, 0.96),
        elecTray: mkGlassMat(0xf59e0b, 0.46),
        elecWire: mkEdgeMat(0xfde68a),

        telecom: mkPipeMat(0x06b6d4, 0.94),
        telecomBright: mkPipeMat(0x22d3ee, 0.96),
        telecomGlass: mkGlassMat(0x06b6d4, 0.38),
        telecomWire: mkEdgeMat(0x67e8f9),

        water: mkPipeMat(0x2563eb, 0.94),
        waterLight: mkPipeMat(0x38bdf8, 0.94),
        waterGlass: mkGlassMat(0x3b82f6, 0.36),
        tankSteel: new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          emissive: 0x0284c7,
          emissiveIntensity: 0.22,
          roughness: 0.22,
          metalness: 0.78
        }),
        sewage: mkPipeMat(0x10b981, 0.94),
        sewageSoil: mkPipeMat(0xb45309, 0.94),
        vent: mkPipeMat(0x14b8a6, 0.94),
        sewageGlass: mkGlassMat(0x10b981, 0.38),
        plumbWire: mkEdgeMat(0x7dd3fc),

        fire: mkPipeMat(0xef4444, 0.95),
        fireBright: mkPipeMat(0xf87171, 0.96),
        fireAmber: mkPipeMat(0xfb923c, 0.96),
        fireGlass: mkGlassMat(0xef4444, 0.32),
        fireWire: mkEdgeMat(0xfca5a5),

        exitSign: mkPipeMat(0x22c55e, 0.96),
        dirSign: mkPipeMat(0x84cc16, 0.95),
        emergLight: mkPipeMat(0xe0f2fe, 0.96),

        hvac: mkPipeMat(0xa855f7, 0.92),
        hvacIndigo: mkPipeMat(0x6366f1, 0.92),
        hvacGlass: mkGlassMat(0xa855f7, 0.42),
        hvacWire: mkEdgeMat(0xd8b4fe)
      };

      function tagFloor(obj, fl) {
        if (obj && fl != null) obj.userData.mepFloor = fl;
        return obj;
      }

      function addBoxR(grp, w, h, d, rx, y, rz, mat, wireMat, fl) {
        var geo = new THREE.BoxGeometry(w, h, d);
        var mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(gx(rx), y, gz(rz));
        tagFloor(mesh, fl);
        grp.add(mesh);
        if (wireMat) {
          var edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo), wireMat);
          edge.position.copy(mesh.position);
          tagFloor(edge, fl);
          grp.add(edge);
        }
        return mesh;
      }

      function addPipeSegment(grp, p1, p2, radius, mat, segs, fl) {
        var a = new THREE.Vector3(gx(p1[0]), p1[1], gz(p1[2]));
        var b = new THREE.Vector3(gx(p2[0]), p2[1], gz(p2[2]));
        var dir = new THREE.Vector3().subVectors(b, a);
        var len = dir.length();
        if (len < 0.01) return null;
        var geo = new THREE.CylinderGeometry(radius, radius, len, segs || 8);
        var mesh = new THREE.Mesh(geo, mat);
        mesh.position.addVectors(a, b).multiplyScalar(0.5);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        tagFloor(mesh, fl);
        grp.add(mesh);
        return mesh;
      }

      function addPipeRun(grp, pts, radius, mat, segs, fl) {
        for (var i = 0; i < pts.length - 1; i++) {
          addPipeSegment(grp, pts[i], pts[i + 1], radius, mat, segs, fl);
        }
      }

      function addCylR(grp, rTop, rBot, h, rx, y, rz, mat, segs, fl) {
        var mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs || 16), mat);
        mesh.position.set(gx(rx), y, gz(rz));
        tagFloor(mesh, fl);
        grp.add(mesh);
        return mesh;
      }

      function addWireFrameR(grp, w, h, d, rx, y, rz, lineMat, fl) {
        var geo = new THREE.BoxGeometry(w, h, d);
        var edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat);
        edge.position.set(gx(rx), y, gz(rz));
        tagFloor(edge, fl);
        grp.add(edge);
        return edge;
      }

      function addValveR(grp, rx, y, rz, fl) {
        addBoxR(grp, 0.34, 0.34, 0.34, rx, y, rz, MAT.water, MAT.plumbWire, fl);
        addCylR(grp, 0.24, 0.24, 0.06, rx, y + 0.24, rz, MAT.waterLight, 10, fl);
      }

      // =====================================================================
      // 1. 電力系統 (ELEC: E-0~21, E-4/5/7/9/10/13, F-8/F-11, EE-1~3)
      // =====================================================================
      // 1F 東側配電／發電機室（消防泵浦室）：台電直接受電 MP、下游 50kVA(MR)／20kVA(MPA)、ATS+100kW發電機→EMP
      addBoxR(elecGroup, 2.36, 2.75, 5.32, 77.62, 0.45 + 1.375, 13.75, MAT.elecTray, MAT.elecWire, 1);
      addBoxR(elecGroup, 0.58, 2.05, 3.50, 78.50, 0.45 + 1.025, 12.95, MAT.elec, MAT.elecWire, 1);
      addBoxR(elecGroup, 1.05, 1.15, 2.05, 77.45, 0.45 + 0.575, 13.65, MAT.elecBright, MAT.elecWire, 1);
      addPipeRun(elecGroup, [[77.45, 1.65, 14.68], [79.55, 1.65, 14.68], [79.55, 4.95, 14.68], [80.25, 4.95, 14.68]], 0.11, MAT.elecBright, 8, 1);
      [11.4, 13.2, 15.0].forEach(function (gzPos) {
        addCylR(elecGroup, 0.05, 0.05, 1.65, 79.45, -0.45, gzPos, MAT.elecBright, 8, 0);
      });
      addPipeSegment(elecGroup, [78.50, 0.35, 11.4], [79.45, 0.35, 11.4], 0.05, MAT.elecBright, 8, 0);
      addPipeSegment(elecGroup, [79.45, 0.35, 11.4], [79.45, 0.35, 15.0], 0.05, MAT.elecBright, 8, 0);

      // 台電屋外 KWH 錶箱地下引進 MP (mepFloor = 0) 與 MP→東側機械室（配電室）幹線
      addPipeRun(elecGroup, [[106.0, -0.45, 12.6], [78.50, -0.45, 12.6], [78.50, 1.2, 12.6]], 0.13, MAT.elec, 8, 0);
      addPipeRun(elecGroup, [[78.50, 1.20, 11.40], [78.74, -0.30, 11.40], [78.74, -0.30, 5.28], [78.74, 0.35, 5.28]], 0.09, MAT.elecBright, 8, 0);

      // M1 / A1：1F 配電室 MP → 東側電氣手孔 #1(85,12.6) → 景觀水池以東南下 → #3(85,80.5) → 操場南側西行 → 17-2 屋頂 RKP → 司令台後牆 1L1（E-13 / B-08，完全繞開跑道橢圓區；註：E-13 手孔 #2 在往警衛室線上，不在本幹管）
      addPipeRun(elecGroup, [
        [78.50, 1.20, 12.60],
        [78.50, -0.35, 12.60],
        [85.00, -0.35, 12.60],
        [85.00, -0.35, 80.50],
        [rkpX, -0.35, 80.50],
        [rkpX, -0.35, rkpZ],
        [rkpX, rkpY, rkpZ]
      ], 0.085, MAT.elec, 8, 0);
      // 電氣手孔 #1 與 #3 地面蓋盒（mepFloor = 0；#2 位於往警衛室路線，不在此條幹管）
      [[85.00, 12.60], [85.00, 80.50]].forEach(function (mh) {
        addBoxR(elecGroup, 0.85, 0.14, 0.85, mh[0], 0.05, mh[1], MAT.elecBright, MAT.elecWire, 0);
      });
      // RKP 配電盤箱（17-2 屋頂）
      addBoxR(elecGroup, 0.72, 0.85, 0.42, rkpX, rkpY, rkpZ, MAT.elecBright, MAT.elecWire, 0);
      // RKP → 司令台後牆壁畫東側 1L1
      addPipeRun(elecGroup, [
        [rkpX, rkpY - 0.35, rkpZ],
        [rkpX, 1.55, rkpZ],
        [rkpX, 1.55, l1Z + 0.55],
        [l1X, 1.55, l1Z + 0.55],
        [l1X, l1Y, l1Z]
      ], 0.065, MAT.elecBright, 8, 0);
      // 1L1 配電盤箱（司令台後牆東側）
      addBoxR(elecGroup, 0.42, 0.64, 0.24, l1X, l1Y, l1Z, MAT.elecBright, MAT.elecWire, 0);

      // 跨層垂直電力主立管 (東側機械室／配電室內 rx=78.74, rz=5.28 + 西側 B 梯管道兼掃具間內 rx=3.65, rz=5.05)
      [
        { rx: 78.74, rz: 5.28, r: 0.10 },
        { rx: 3.65,  rz: 5.05, r: 0.09 }
      ].forEach(function (st) {
        addPipeSegment(elecGroup, [st.rx, 0.35, st.rz], [st.rx, ELEV.RF + 0.55, st.rz], st.r, MAT.elecBright, 8, 'riser');
      });

      // A4：1F~3F 機械室（配電室）靠東牆並排落地盤（1P+E1P/1R、2P+E2P/2R、3P+E3P/3R，依 E-15~E-17）與各教室／辦公室內門口東側或西側隔間牆分電箱（略過 1F 開放穿堂）
      var SUB_PANELS_BY_FLOOR = {
        1: [
          { rx: 17.85, rz: 7.08 }, // 102 班（東門口內東牆）
          { rx: 18.15, rz: 6.45 }, // 8-1 圖書室（西側 D16 雙開門內西牆，避開軸④無隔間牆）
          { rx: 44.85, rz: 7.08 }, // 101 班（東門口內東牆）
          { rx: 53.84, rz: 7.08 }, // 10-1 總務處（東門口內東牆，避開穿堂外柱）
          { rx: 63.15, rz: 6.45 }, // 10-2 人事會計（西門口內西牆）
          { rx: 71.84, rz: 7.08 }  // 7-1 健康中心（東門口內東牆）
        ],
        2: [
          { rx: 17.85, rz: 7.08 }, { rx: 26.85, rz: 7.08 }, { rx: 35.85, rz: 7.08 },
          { rx: 44.85, rz: 7.08 }, { rx: 53.85, rz: 7.08 }, { rx: 62.85, rz: 7.08 },
          { rx: 71.84, rz: 7.08 }
        ],
        3: [
          { rx: 15.45, rz: 7.08 }, // 2-5 資源班（東隔間 X=15.6 西側門旁）
          { rx: 26.85, rz: 7.08 }, // 2-4 理化實驗室（3R3，東門口內東牆）
          { rx: 35.85, rz: 7.08 }, // 2-3 生科教室
          { rx: 44.85, rz: 7.08 }, // 2-2 資訊教室（3R2）
          { rx: 53.85, rz: 7.08 }, // 2-1 藝術教室（3R1）
          { rx: 62.85, rz: 7.08 }, // 1-6 202 班
          { rx: 71.84, rz: 7.08 }  // 1-5 201 班
        ]
      };
      [ELEV.F1, ELEV.F2, ELEV.F3].forEach(function (flY, idx) {
        var flNum = idx + 1;
        var trayY = flY + 3.22;
        var spanX0 = 5.4, spanX1 = 78.74;
        addBoxR(elecGroup, spanX1 - spanX0, 0.12, 0.34, (spanX0 + spanX1) * 0.5, trayY, 9.35, MAT.elecTray, MAT.elecWire, flNum);
        addPipeSegment(elecGroup, [spanX0, trayY + 0.08, 9.35], [spanX1, trayY + 0.08, 9.35], 0.06, MAT.elecBright, 8, flNum);
        addPipeRun(elecGroup, [[5.4, trayY, 9.35], [3.65, trayY, 9.35], [3.65, trayY, 5.05]], 0.05, MAT.elecBright, 8, flNum);
        // 機械室（配電室）靠東牆並排雙主配電盤（北：1P/2P/3P，南：E1P/1R、E2P/2R、E3P/3R）
        addBoxR(elecGroup, 0.32, 1.96, 0.76, 78.74, flY + 0.98, 3.88, MAT.elecBright, MAT.elecWire, flNum);
        addBoxR(elecGroup, 0.32, 1.96, 0.76, 78.74, flY + 0.98, 4.72, MAT.elec, MAT.elecWire, flNum);
        addPipeRun(elecGroup, [[78.74, trayY, 9.35], [78.74, trayY, 3.88], [78.74, flY + 1.96, 3.88]], 0.055, MAT.elecBright, 8, flNum);
        addPipeSegment(elecGroup, [78.74, trayY, 4.72], [78.74, flY + 1.96, 4.72], 0.055, MAT.elec, 8, flNum);
        // 教室／辦公室室內門口旁分電箱（設於室內東側或西側隔間牆面，由走廊 TRAY 穿牆進箱）
        (SUB_PANELS_BY_FLOOR[flNum] || []).forEach(function (sp) {
          addBoxR(elecGroup, 0.14, 0.58, 0.42, sp.rx, flY + 1.50, sp.rz, MAT.elec, MAT.elecWire, flNum);
          addPipeRun(elecGroup, [[sp.rx, trayY, 9.35], [sp.rx, trayY, sp.rz], [sp.rx, flY + 1.79, sp.rz]], 0.032, MAT.elec, 8, flNum);
        });
      });

      // 屋頂層電力幹線 + 避雷針系統 + 原 99 年光電 (mepFloor = 4)
      addPipeRun(elecGroup, [[78.74, ELEV.RF + 0.55, 5.28], [75.8, ELEV.RF + 0.55, 3.80]], 0.075, MAT.elecBright, 8, 4);
      [36.0, 74.0].forEach(function (lx, i) {
        var lz = i === 0 ? 5.4 : 4.2;
        var baseY = i === 0 ? 14.95 : ELEV.RF + 0.25;
        addCylR(elecGroup, 0.04, 0.08, 5.2, lx, baseY + 2.6, lz, MAT.elecBright, 10, 4);
        addCylR(elecGroup, 0.02, 0.14, 0.65, lx, baseY + 5.5, lz, MAT.elecBright, 10, 4);
        var coneGeo = new THREE.ConeGeometry(8.8, 5.8, 24, 1, true);
        var coneMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false });
        var cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.set(gx(lx), baseY + 2.8, gz(lz));
        tagFloor(cone, 4);
        elecGroup.add(cone);
      });

      addWireFrameR(elecGroup, 2.05, 16.5, 2.25, 73.1, 6.75, 6.52, MAT.elecWire, 'riser');
      addBoxR(elecGroup, 1.4, 0.55, 1.5, 73.1, ELEV.RF + 1.65, 6.52, MAT.elecTray, MAT.elecWire, 4);

      addWireFrameR(elecGroup, 6.4, 0.45, 3.6, 22.5, 14.85, 10.6, MAT.elecWire, 4);
      addPipeRun(elecGroup, [[22.5, 14.6, 10.6], [22.5, ELEV.RF + 0.35, 9.35], [78.74, ELEV.RF + 0.35, 9.35]], 0.05, MAT.elecBright, 8, 4);

      // =====================================================================
      // 2. 弱電通訊 (TELECOM: T-1~15)
      // =====================================================================
      addBoxR(telecomGroup, 1.60, 2.25, 1.85, 68.5, ELEV.F1 + 1.125, 6.20, MAT.telecomGlass, MAT.telecomWire, 1);
      addBoxR(telecomGroup, 0.72, 1.95, 0.80, 68.5, ELEV.F1 + 0.975, 6.20, MAT.telecomBright, MAT.telecomWire, 1);
      addPipeRun(telecomGroup, [[106.0, -0.55, 6.20], [71.3, -0.55, 6.20], [71.3, ELEV.F1 + 1.0, 8.40]], 0.09, MAT.telecom, 8, 0);

      [71.3, 36.2, 4.8].forEach(function (tx) {
        addPipeSegment(telecomGroup, [tx, -0.45, 8.40], [tx, ELEV.RF + 0.25, 8.40], 0.085, MAT.telecomBright, 8, 'riser');
      });

      [ELEV.F1, ELEV.F2, ELEV.F3].forEach(function (flY, idx) {
        var flNum = idx + 1;
        var rwY = flY + 3.46;
        addBoxR(telecomGroup, 71.3 - 4.8, 0.09, 0.24, (71.3 + 4.8) * 0.5, rwY, 8.75, MAT.telecomGlass, MAT.telecomWire, flNum);
        addPipeSegment(telecomGroup, [4.8, rwY + 0.05, 8.75], [71.3, rwY + 0.05, 8.75], 0.045, MAT.telecomBright, 8, flNum);
        for (var i = 1; i <= 8; i++) {
          if (flNum === 1 && i === 7) continue; // 1F 軸 ⑦–⑧ 為開放穿堂，無南牆可設資訊出線盒
          var cx = GRID_X[i] - 4.5;
          addBoxR(telecomGroup, 0.28, 0.42, 0.16, cx, flY + 2.35, 8.02, MAT.telecom, MAT.telecomWire, flNum);
          addPipeRun(telecomGroup, [[cx, rwY, 8.75], [cx, rwY, 8.02], [cx, flY + 2.55, 8.02]], 0.03, MAT.telecom, 8, flNum);
        }
      });

      [[0.4, 11.2], [58.5, 11.2], [79.2, 11.2], [79.2, -0.5]].forEach(function (pt) {
        addPipeSegment(telecomGroup, [pt[0], ELEV.F2 + 1.0, pt[1]], [pt[0], ELEV.F2 + 1.85, pt[1]], 0.045, MAT.telecomBright, 8, 2);
        addBoxR(telecomGroup, 0.26, 0.22, 0.34, pt[0], ELEV.F2 + 1.9, pt[1] + 0.18, MAT.telecomBright, null, 2);
      });
      addCylR(telecomGroup, 0.05, 0.05, 1.5, 79.45, -0.45, 6.20, MAT.telecomBright, 8, 0);

      // =====================================================================
      // 3A. 給水與關水閥 (WATER -> waterGroup inside plumbingGroup)
      // =====================================================================
      // A5：大門 14-1 警衛室旁既設水表 (1½" 進水) + 3/4" 支管供消防水池 + 進水管直入 1F 北側格柵水箱室東端進水閥
      addBoxR(waterGroup, 0.65, 0.55, 0.55, 117.8, 0.28, 38.2, MAT.waterLight, MAT.plumbWire, 0);
      addPipeRun(waterGroup, [
        [117.8, -0.40, 38.2],
        [117.8, -0.40, -2.95],
        [67.48, -0.40, -2.95],
        [67.48, 1.12, -2.95]
      ], 0.075, MAT.water, 8, 0);
      // 3/4" 消防水池補水支管（自警衛室水表下游往消防蓄水池）
      addPipeRun(waterGroup, [
        [117.8, -0.45, 14.90],
        [74.9, -0.45, 14.90]
      ], 0.045, MAT.waterLight, 8, 0);

      // A6：1F 地面 5 噸臥式不鏽鋼水塔與 3HP×2 揚水泵（軸 ⑧～⑨ 北側格柵圍欄水箱室內，X=63.26..67.74, Z=-4.14..-1.90，E1WP 盤）
      var hTankShell = addCylR(waterGroup, 0.67, 0.67, 2.70, 66.05, 1.12, -2.95, MAT.waterGlass, 18, 1);
      hTankShell.rotation.z = Math.PI / 2;
      [64.75, 67.35].forEach(function (rxRing) {
        var ring = addCylR(waterGroup, 0.68, 0.68, 0.05, rxRing, 1.12, -2.95, MAT.waterLight, 18, 1);
        ring.rotation.z = Math.PI / 2;
      });
      addValveR(waterGroup, 67.48, 1.12, -2.95, 1); // 進水定水位閥
      addBoxR(waterGroup, 0.92, 0.52, 0.86, 63.95, 0.68, -2.95, MAT.waterLight, MAT.plumbWire, 1); // 3HP×2 揚水泵組
      addPipeSegment(waterGroup, [64.72, 0.68, -2.95], [64.41, 0.68, -2.95], 0.07, MAT.waterLight, 8, 1); // 水塔至泵吸水管
      addValveR(waterGroup, 63.95, 1.08, -2.95, 1); // 泵側制水閥
      // 揚水泵幹管經水箱室南側背牆外東行至樓梯 A 屋頂 5 座立式水塔
      addPipeRun(waterGroup, [[63.95, 1.08, -2.95], [63.95, 1.08, -1.98], [72.65, 1.08, -1.98], [72.65, 1.08, 9.50]], 0.085, MAT.waterLight, 8, 1);
      addPipeSegment(waterGroup, [72.65, 1.08, 9.50], [72.65, ELEV.RF + 3.05, 9.50], 0.085, MAT.waterLight, 8, 'riser');

      // 屋頂 5T×5座 不鏽鋼立式水塔（111年 CASE-A 更新，於樓梯 A 屋頂原基座取代原 FRP 儲水箱／W-9 16T 組合式水箱）
      addPipeRun(waterGroup, [[72.65, ELEV.RF + 3.05, 9.50], [74.75, ELEV.RF + 3.05, 9.50], [74.75, ELEV.RF + 3.05, 15.70]], 0.06, MAT.waterLight, 8, 4);
      [9.50, 11.05, 12.60, 14.15, 15.70].forEach(function (tz) {
        addCylR(waterGroup, 0.61, 0.61, 1.94, 74.75, ELEV.RF + 1.76, tz, MAT.waterGlass, 18, 4);
        addCylR(waterGroup, 0.62, 0.62, 0.05, 74.75, ELEV.RF + 2.68, tz, MAT.waterLight, 18, 4);
        addCylR(waterGroup, 0.62, 0.62, 0.05, 74.75, ELEV.RF + 0.84, tz, MAT.waterLight, 18, 4);
        addPipeSegment(waterGroup, [74.18, ELEV.RF + 0.55, tz], [73.45, ELEV.RF + 0.55, tz], 0.055, MAT.waterLight, 8, 4);
        addValveR(waterGroup, 73.80, ELEV.RF + 0.55, tz, 4);
      });
      addPipeRun(waterGroup, [[73.45, ELEV.RF + 0.55, 15.70], [73.45, ELEV.RF + 0.75, 9.50], [73.45, ELEV.RF + 0.75, 0.75]], 0.08, MAT.waterLight, 8, 4);

      // A8：屋頂 4" 橫幹管與 4 只 2½" 主要關水閘閥（W-2；東端接 A 梯女廁北側管道間 2" 立管，西端接 B 梯管道兼掃具間立管）
      addPipeRun(waterGroup, [[75.48, ELEV.RF + 0.75, 0.42], [75.48, ELEV.RF + 0.75, 0.75], [2.75, ELEV.RF + 0.75, 0.75], [2.75, ELEV.RF + 0.75, 4.60]], 0.08, MAT.water, 8, 4);
      [63.5, 45.2, 27.0, 12.5].forEach(function (vx) {
        addValveR(waterGroup, vx, ELEV.RF + 0.75, 0.75, 4);
      });

      // A9：RF B 梯側立管端 3F 理化教室 1" 閘閥（W-2）
      addValveR(waterGroup, 18.5, ELEV.RF + 0.75, 0.75, 4);

      // 給水垂直立管 (mepFloor = 'riser')
      [
        { rx: 2.75, rz: 4.60 }, // 西側 B 梯管道兼掃具間
        { rx: 45.2, rz: 8.15 }, // 中央飲水機
        { rx: 75.48, rz: 0.42 } // 東側 A 梯女廁／北側管道間靠北牆（CASE-D W-02/W-03）
      ].forEach(function (wr) {
        addPipeSegment(waterGroup, [wr.rx, ELEV.F1 + 0.2, wr.rz], [wr.rx, ELEV.RF + 0.75, wr.rz], 0.065, MAT.waterLight, 8, 'riser');
      });

      // M3 / M4 / A7：B 梯正下方北半部「DN 噴灌水池」(7.0, 2.0)＋7.5HP×2 恆壓變頻噴灌泵 (7.0, 3.1)（1WP 盤）＋雙深井補水（MPA 盤）
      addBoxR(waterGroup, 3.00, 1.15, 2.40, 7.0, -0.58, 2.0, MAT.waterGlass, MAT.plumbWire, 0);
      addBoxR(waterGroup, 1.15, 0.75, 0.85, 7.0, 0.40, 3.1, MAT.waterLight, MAT.plumbWire, 0); // 7.5HP×2 噴灌泵
      // A 井（景觀水池東南側 81.5, 51.0）→ 僅補水景觀水池 (75.0, 46.1)（MPA 盤 A 泵：3/10H 啟、9/10H 停）
      addCylR(waterGroup, 0.45, 0.45, 0.65, 81.5, 0.25, 51.0, MAT.waterLight, 12, 0);
      addPipeRun(waterGroup, [[81.5, -0.45, 51.0], [75.0, -0.45, 46.1]], 0.055, MAT.waterLight, 8, 0);
      // B 井（主校舍北側約軸 ⑤ 37.0, -4.0）→ 沿北側地下補水 B 梯下噴灌水池 (7.0, 2.0)（MPA 盤 B 泵：7/10H 啟、10/10H 停）
      addCylR(waterGroup, 0.45, 0.45, 0.65, 37.0, 0.25, -4.0, MAT.waterLight, 12, 0);
      addPipeRun(waterGroup, [[37.0, -0.45, -4.0], [7.0, -0.45, -4.0], [7.0, -0.45, 2.0]], 0.06, MAT.water, 8, 0);
      // 噴灌出水管自 B 梯下 (7.0, 2.0) 往西繞出 (-1.5, 2.0) 南下接操場噴灌環管
      var spRing = [];
      for (var k = 0; k <= 24; k++) {
        var ang = (k / 24) * Math.PI * 2;
        spRing.push([10.5 + Math.cos(ang) * 14.0, -0.35, 46.5 + Math.sin(ang) * 13.5]);
      }
      addPipeRun(waterGroup, spRing, 0.05, MAT.waterLight, 6, 0);
      addPipeRun(waterGroup, [[7.0, 0.35, 2.0], [7.0, -0.35, 2.0], [-1.5, -0.35, 2.0], [-1.5, -0.35, 46.5], [-3.5, -0.35, 46.5]], 0.06, MAT.water, 8, 0);
      [[10.5, 46.5], [10.5, 38.0], [10.5, 55.0], [2.5, 46.5], [18.5, 46.5]].forEach(function (hd) {
        addCylR(waterGroup, 0.14, 0.14, 0.08, hd[0], 0.04, hd[1], MAT.waterLight, 10, 0);
      });

      // A8：1F~3F 東西廁所給水閥（西側 B 梯依 99 年 W-5 收進管道兼掃具間設男女雙閥；東側 A 梯依 115 年 CASE-D A-03/W-02/W-03 於女廁北側管道間靠北牆每層設 1 只 1½" 總閥；1F 橫管依 W-4 避開軸 ⑦–⑧ 開放穿堂）
      [ELEV.F1, ELEV.F2, ELEV.F3].forEach(function (flY, idx) {
        var flNum = idx + 1;
        if (flNum === 1) {
          addPipeRun(waterGroup, [[2.75, flY + 2.95, 4.60], [2.75, flY + 2.95, 0.75], [53.2, flY + 2.95, 0.75]], 0.045, MAT.water, 8, flNum);
          addPipeRun(waterGroup, [[63.8, flY + 2.95, 0.75], [75.48, flY + 2.95, 0.75], [75.48, flY + 2.95, 0.42]], 0.045, MAT.water, 8, flNum);
        } else {
          addPipeRun(waterGroup, [[2.75, flY + 2.95, 4.60], [2.75, flY + 2.95, 0.75], [75.48, flY + 2.95, 0.75], [75.48, flY + 2.95, 0.42]], 0.045, MAT.water, 8, flNum);
        }
        // 西側 B 梯管道兼掃具間內男女廁各 1 閥
        addValveR(waterGroup, 3.15, flY + 1.45, 4.22, flNum);
        addPipeRun(waterGroup, [[2.75, flY + 1.45, 4.60], [2.75, flY + 1.45, 4.22], [3.48, flY + 1.45, 4.22]], 0.040, MAT.waterLight, 8, flNum);
        addValveR(waterGroup, 3.15, flY + 1.45, 4.98, flNum);
        addPipeRun(waterGroup, [[2.75, flY + 1.45, 4.60], [2.75, flY + 1.45, 4.98], [3.48, flY + 1.45, 4.98]], 0.040, MAT.waterLight, 8, flNum);
        // 東側 A 梯女廁（2F 洗手台後）北側管道間靠北牆 1½" 總閥（1F/2F/3F 各 1 只）
        addValveR(waterGroup, 75.05, flY + 1.45, 0.42, flNum);
        addPipeRun(waterGroup, [[75.48, flY + 1.45, 0.42], [74.76, flY + 1.45, 0.42], [74.76, flY + 0.55, 0.42]], 0.042, MAT.waterLight, 8, flNum);
      });

      // =====================================================================
      // 3B. 污排水、存水灣與清潔口 (SEWAGE -> sewageGroup inside plumbingGroup)
      // =====================================================================
      // A10：西側 25 人份 FRP 污水槽移至 B 梯廁所西端外側 (-2.6, 3.8)；東側維持北側 (76.2, -2.15)
      [
        { rx: -2.6, rz: 3.80, w: 2.10, d: 3.20, mx: -2.6, mz0: 3.15, mz1: 4.45, pipeTo: [1.8, 3.80] },
        { rx: 76.2, rz: -2.15, w: 3.20, d: 2.10, mx: null, mz0: -2.15, mz1: -2.15, pipeTo: [74.82, 0.86] }
      ].forEach(function (t) {
        addBoxR(sewageGroup, t.w, 1.35, t.d, t.rx, -0.78, t.rz, MAT.sewageGlass, MAT.plumbWire, 0);
        if (t.mx != null) {
          addCylR(sewageGroup, 0.36, 0.36, 0.16, t.mx, 0.04, t.mz0, MAT.sewageSoil, 12, 0);
          addCylR(sewageGroup, 0.36, 0.36, 0.16, t.mx, 0.04, t.mz1, MAT.sewageSoil, 12, 0);
        } else {
          addCylR(sewageGroup, 0.36, 0.36, 0.16, t.rx - 0.65, 0.04, t.rz, MAT.sewageSoil, 12, 0);
          addCylR(sewageGroup, 0.36, 0.36, 0.16, t.rx + 0.65, 0.04, t.rz, MAT.sewageSoil, 12, 0);
        }
        addPipeRun(sewageGroup, [[t.rx, -0.45, t.rz], [t.pipeTo[0], -0.45, t.pipeTo[1]]], 0.085, MAT.sewageSoil, 8, 0);
      });

      // M5 / A10：東西兩側「污水集水陰井＋沉水式污水泵 1HP×2（壓力管送出）」（依 P-5：西陰井(2)在西水肥槽西邊、東陰井(1)在東水肥槽北邊）
      [
        { rx: -4.6, rz: 3.8, fromX: -2.6, fromZ: 3.8, outX: -4.6, outZ: 0.5 },
        { rx: 74.5, rz: -4.3, fromX: 76.2, fromZ: -2.15, outX: 80.5, outZ: -4.3 }
      ].forEach(function (sump) {
        addBoxR(sewageGroup, 1.30, 1.15, 1.30, sump.rx, -0.58, sump.rz, MAT.sewageSoil, MAT.plumbWire, 0);
        addCylR(sewageGroup, 0.24, 0.24, 0.45, sump.rx - 0.25, -0.35, sump.rz, MAT.sewage, 10, 0);
        addCylR(sewageGroup, 0.24, 0.24, 0.45, sump.rx + 0.25, -0.35, sump.rz, MAT.sewage, 10, 0);
        addPipeRun(sewageGroup, [[sump.fromX, -0.45, sump.fromZ], [sump.rx, -0.45, sump.rz]], 0.07, MAT.sewageSoil, 8, 0);
        addPipeRun(sewageGroup, [[sump.rx, -0.35, sump.rz], [sump.outX, -0.35, sump.outZ]], 0.06, MAT.sewage, 8, 0);
      });

      // 東西兩側 SP (琥珀棕) / WP (翠綠) / VP 伸頂通氣 (青綠) 垂直立管（東側收進女廁北側管道間南半部 rz=0.86，與靠北牆 rz=0.42 給水立管／閘閥並排避碰）
      [
        { spX: 1.80,  wpX: 2.35,  vpX: 2.90,  z: 0.52, branchEnd: 4.60,  trapX: 3.35,  trapZ: 1.35 },
        { spX: 74.82, wpX: 75.20, vpX: 75.58, z: 0.86, branchEnd: 77.62, trapX: 76.25, trapZ: 1.35 }
      ].forEach(function (sr) {
        addPipeSegment(sewageGroup, [sr.spX, -0.65, sr.z], [sr.spX, ELEV.RF + 1.45, sr.z], 0.075, MAT.sewageSoil, 8, 'riser');
        addPipeSegment(sewageGroup, [sr.wpX, -0.65, sr.z], [sr.wpX, ELEV.RF + 1.45, sr.z], 0.065, MAT.sewage, 8, 'riser');
        addPipeSegment(sewageGroup, [sr.vpX, 0.85, sr.z],  [sr.vpX, ELEV.RF + 1.65, sr.z], 0.055, MAT.vent, 8, 'riser');

        [ELEV.F1, ELEV.F2, ELEV.F3].forEach(function (flY, idx) {
          var flNum = idx + 1;
          addPipeSegment(sewageGroup, [sr.spX, flY + 2.45, sr.z], [sr.branchEnd, flY + 2.45, sr.z], 0.04, MAT.vent, 8, flNum);
          addBoxR(sewageGroup, 0.42, 0.24, 0.42, sr.trapX, flY - 0.18, sr.trapZ, MAT.vent, MAT.plumbWire, flNum);
          addPipeRun(sewageGroup, [[sr.trapX, flY - 0.18, sr.trapZ], [sr.wpX, flY - 0.18, sr.z]], 0.04, MAT.sewage, 8, flNum);
        });
      });

      // RP 雨水落水管 (跨層 riser) 與地面陰井 (0)
      [0.25, 18.0, 36.0, 54.0, 72.0].forEach(function (dx) {
        addPipeSegment(sewageGroup, [dx, 0.05, -0.35], [dx, ELEV.RF + 0.15, -0.35], 0.055, MAT.waterLight, 8, 'riser');
        addBoxR(sewageGroup, 0.56, 0.22, 0.56, dx, 0.04, -0.35, MAT.waterLight, MAT.plumbWire, 0);
      });

      // =====================================================================
      // 4. 消防系統 (FIRE: F-1~11，嚴格保留既有 F-1~F-7 實測座標與數量)
      // =====================================================================
      addBoxR(fireGroup, 5.20, 1.25, 4.40, 74.9, -0.82, 14.90, MAT.fireGlass, MAT.fireWire, 0);
      addBoxR(fireGroup, 1.45, 1.05, 1.05, 74.85, 0.45 + 0.60, 15.60, MAT.fire, MAT.fireWire, 1);
      addPipeRun(fireGroup, [[74.85, 0.45, 15.60], [74.85, -0.60, 15.60]], 0.09, MAT.fire, 8, 0);
      addPipeRun(fireGroup, [[74.85, 1.50, 15.60], [74.85, 1.50, 10.60], [67.50, 1.50, 10.60]], 0.09, MAT.fireBright, 8, 1);

      [13.50, 40.60, 67.50].forEach(function (fx, fIdx) {
        var topY = fIdx === 2 ? ELEV.RF + 0.85 : ELEV.F3 + 3.45;
        addPipeSegment(fireGroup, [fx, 0.60, 10.60], [fx, topY, 10.60], 0.08, MAT.fireBright, 8, 'riser');
      });
      addPipeRun(fireGroup, [[67.50, ELEV.RF + 0.85, 10.60], [73.45, ELEV.RF + 0.85, 10.60]], 0.065, MAT.fireBright, 8, 4);
      addPipeRun(fireGroup, [[73.45, ELEV.RF + 0.85, 10.60], [76.40, ELEV.RF + 0.85, 10.60], [76.40, ELEV.RF + 0.85, 1.20]], 0.065, MAT.fireBright, 8, 4);

      FIRE_HYDRANTS.forEach(function (h) {
        addBoxR(fireGroup, 0.56, 0.88, 0.26, h.rx, h.y, h.rz, h.floor === 4 ? MAT.fireBright : MAT.fire, MAT.fireWire, h.floor);
      });
      FIRE_EXTINGUISHERS.forEach(function (ex) {
        addCylR(fireGroup, 0.13, 0.13, 0.56, ex.rx, ex.y, ex.rz, MAT.fireAmber, 10, ex.floor);
      });

      [ELEV.F1, ELEV.F2, ELEV.F3].forEach(function (flY, idx) {
        addPipeSegment(fireGroup, [13.50, flY + 3.55, 10.60], [67.50, flY + 3.55, 10.60], 0.065, MAT.fire, 8, idx + 1);
      });
      addPipeSegment(fireGroup, [13.50, 0.60, 10.60], [67.50, 0.60, 10.60], 0.075, MAT.fire, 8, 0);

      addBoxR(fireGroup, 0.28, 1.35, 1.60, 53.75, ELEV.F1 + 1.50, 1.90, MAT.fireBright, MAT.fireWire, 1);

      SLOW_DESCENDERS.forEach(function (sd) {
        addBoxR(fireGroup, 0.50, 0.54, 0.42, sd.rx, sd.y, sd.rz, MAT.fireBright, MAT.fireWire, sd.floor);
      });
      EXIT_SIGNS.forEach(function (es) {
        addBoxR(fireGroup, 0.62, 0.24, 0.14, es.rx, es.y, es.rz, MAT.exitSign, null, es.floor);
      });
      DIRECTION_SIGNS.forEach(function (ds) {
        addBoxR(fireGroup, 0.46, 0.22, 0.12, ds.rx, ds.y, ds.rz, MAT.dirSign, null, ds.floor);
      });
      EMERGENCY_LIGHTS.forEach(function (em) {
        addBoxR(fireGroup, 0.34, 0.20, 0.16, em.rx, em.y, em.rz, MAT.emergLight, null, em.floor);
      });

      // =====================================================================
      // 5. 空調通風 (HVAC: 99年73張原圖無空調圖；依 E-5/E-7/E-9 與建築本體北窗上楣室外機平台對位，1F 軸 ⑦–⑧ 穿堂無冷氣)
      // =====================================================================
      var hvacUnitsByFloor = {
        1: [
          [14.52, 15.42], [23.40, 24.30], [32.40, 33.30],
          [41.40, 42.30], [50.37, 51.27], [68.40, 69.30]
        ],
        2: [
          [14.52, 15.42], [23.40, 24.30], [32.40, 33.30],
          [41.40, 42.30], [50.40, 51.30], [59.40, 60.30], [68.40, 69.30]
        ],
        3: [
          [13.90, 14.80], [23.05, 23.95], [32.40, 33.30],
          [41.40, 42.30], [50.40, 51.30], [59.40, 60.30], [68.40, 69.30]
        ]
      };
      [ELEV.F1, ELEV.F2, ELEV.F3].forEach(function (flY, idx) {
        var flNum = idx + 1;
        var pairs = hvacUnitsByFloor[flNum] || [];
        pairs.forEach(function (pair) {
          pair.forEach(function (ux) {
            addBoxR(hvacGroup, 0.82, 0.60, 0.36, ux, flY + 3.15, -0.34, MAT.hvacGlass, MAT.hvacWire, flNum);
            addPipeSegment(hvacGroup, [ux + 0.28, flY + 3.15, -0.18], [ux + 0.28, flY + 3.15, 0.16], 0.03, MAT.hvac, 8, flNum);
            addPipeSegment(hvacGroup, [ux - 0.24, flY + 2.86, -0.18], [ux - 0.24, flY + 2.74, -0.12], 0.025, MAT.hvacIndigo, 8, flNum);
          });
        });
        if (flNum === 1) {
          addPipeSegment(hvacGroup, [14.20, flY + 2.74, -0.12], [53.88, flY + 2.74, -0.12], 0.035, MAT.hvacIndigo, 8, flNum);
          addPipeSegment(hvacGroup, [68.10, flY + 2.74, -0.12], [72.00, flY + 2.74, -0.12], 0.035, MAT.hvacIndigo, 8, flNum);
        } else if (flNum === 2) {
          addPipeSegment(hvacGroup, [14.20, flY + 2.74, -0.12], [72.00, flY + 2.74, -0.12], 0.035, MAT.hvacIndigo, 8, flNum);
        } else {
          addPipeSegment(hvacGroup, [13.60, flY + 2.74, -0.12], [72.00, flY + 2.74, -0.12], 0.035, MAT.hvacIndigo, 8, flNum);
        }
      });

      [2.6, 75.8].forEach(function (vx) {
        addPipeSegment(hvacGroup, [vx, ELEV.F1 + 2.8, 3.60], [vx, ELEV.RF + 0.95, 3.60], 0.14, MAT.hvacIndigo, 8, 'riser');
        addBoxR(hvacGroup, 0.85, 0.48, 0.85, vx, ELEV.RF + 1.15, 3.60, MAT.hvacGlass, MAT.hvacWire, 4);
      });

      // =====================================================================
      // 6. 設施檢修 3D 標記點 (Zero PII；全數具 subLayerId / maintGroup / floor / 需現場核對)
      // =====================================================================
      var markers = [
        // ---------- ⚡ 電力檢修節點 (elec) ----------
        {
          id: 'mep-elec-main',
          subLayerId: 'elec',
          maintGroup: 'elec',
          floor: 1,
          title: '1F 消防泵浦室（發電機室）MP 主受電盤與 100kW 發電機',
          category: '電力系統',
          rx: 77.8, y: 2.2, rz: 13.8,
          year: '99',
          blueprintCode: 'E-4',
          blueprintPath: '',
          specs: {
            '盤號與位置': 'MP / SC / ATS / EMP / MR / MPA（1F 消防泵浦室兼發電機室；99 年原設計，需現場核對）',
            '上游電源（跳電查線）': '台電 3φ4W 220/380V → 屋外 KWH 錶箱 → MP 直接受電；MP 下游設 50 kVA 供 MR（插座總盤）、20 kVA 供 MPA（深井泵）',
            '供應範圍': '1P～3P（照明/冷氣）、MR（插座）、RKP（舊廚房／司令台）、1L（球場／操場）、1WP（噴灌泵）、MPA（深井泵）',
            '檢修要點': '停電時 100kW 發電機經 ATS 只供 EMP（E1P～E3P、守衛室 E1PB、消防泵、昇降機、機坑排水泵、E1WP、E1SP1、E1SP2）；一般照明、冷氣和插座不會復電'
          }
        },
        {
          id: 'mep-elec-1p',
          subLayerId: 'elec',
          maintGroup: 'elec',
          floor: 1,
          title: '1F 機械室（配電室）配電盤 1P / E1P / 1R',
          category: '電力系統',
          rx: 78.58, y: 3.35, rz: 4.30,
          year: '99',
          blueprintCode: 'E-5',
          blueprintPath: '',
          specs: {
            '盤號與位置': '1P / E1P / 1R（1F 東側廁所區機械室／配電室內靠東牆並排設置；各教室／辦公室內門口東側或西側隔間牆設分電箱；99 年原設計，需現場核對）',
            '上游電源（跳電查線）': 'MP → 1P（一般）；EMP → E1P（緊急）。插座跳電查 MR（下游為 1R、1R1、1R2、1RB 守衛室），照明／冷氣跳電查 1P～3P',
            '供應範圍': '1F 照明、風扇、電熱水器與冷氣分盤（1AC1～1AC7）；插座由 MR→1R/1R1/1R2 供電',
            '檢修要點': '單區跳電先查教室或辦公室內門口旁分電箱，再回機械室（配電室）區分插座（查 MR→1R）與照明／冷氣（查 1P）避免跑錯盤'
          }
        },
        {
          id: 'mep-elec-rkp',
          subLayerId: 'elec',
          maintGroup: 'elec',
          floor: 0,
          title: '17-2 公用儲藏室（舊廚房 1R）屋頂 RKP 配電盤',
          category: '電力系統',
          rx: rkpX, y: rkpY + 0.55, rz: rkpZ,
          year: '99',
          blueprintCode: 'E-13',
          blueprintPath: '',
          specs: {
            '盤號與位置': 'RKP 配電箱（司令台正後方南側「1R 既設廚房」，即現 17-2 公用儲藏室屋頂，依 E-13 / E-7；99 年原設計，需現場核對）',
            '上游電源（跳電查線）': '1F 消防泵浦室 MP → 校舍東側電氣手孔 #1 → 景觀水池以東南下至東南角手孔 #3 → 沿操場南側地下幹管（XLPE 80×1/C-4 E14，繞開操場）→ 17-2 屋頂 RKP',
            '供應範圍': '1KP 既設廚房分電箱（經變壓器 TR 3φ 50kVA 380V→220V）及司令台 1L1（經變壓器 TR 1φ 3kVA 380V→110/220V，依 E-7 / E-13）',
            '檢修要點': '司令台完全無電時，先查司令台 1L1，無效再回查 17-2 公用儲藏室屋頂 RKP（2P 15/100 與 TR 1φ 3kVA）與 1F MP（非西側新建廚房）'
          }
        },
        {
          id: 'mep-elec-1l1',
          subLayerId: 'elec',
          maintGroup: 'elec',
          floor: 0,
          title: '司令台後牆 1L1 配電盤（17-2 屋頂 RKP 供電）',
          category: '電力系統',
          rx: l1X, y: l1Y + 0.15, rz: l1Z,
          year: '99',
          blueprintCode: 'E-13',
          blueprintPath: '',
          specs: {
            '盤號與位置': '1L1 防水配電箱（司令台後牆壁畫東側，依 CASE-H B-08 及 E-13；99 年原設計，需現場核對）',
            '上游電源（跳電查線）': '司令台後方舊廚房（現 17-2 公用儲藏室）屋頂 RKP → 司令台後牆 1L1',
            '供應範圍': '投光燈 × 2 迴路（各 250VA / 220V）、防水型插座附蓋板（180VA×2 / 110V，依 E-7）',
            '檢修要點': '主開關 2P 15/50（無熔絲開關）；分路 2P 15/50，均為漏電斷路器（30mA），依 E-7（115 年整修更換後實際額定請現場核對）；若上游無電回查 17-2 屋頂 RKP（2P 15/100 與 TR 1φ 3kVA）及 1F MP'
          }
        },
        {
          id: 'mep-elec-2p',
          subLayerId: 'elec',
          maintGroup: 'elec',
          floor: 2,
          title: '2F 機械室（配電室）配電盤 2P / E2P / 2R',
          category: '電力系統',
          rx: 78.58, y: 7.15, rz: 4.30,
          year: '99',
          blueprintCode: 'E-7',
          blueprintPath: '',
          specs: {
            '盤號與位置': '2P / E2P / 2R（2F 東側廁所區機械室／配電室內靠東牆並排設置；各教室／辦公室內門口東側或西側隔間牆設分電箱；99 年原設計，需現場核對）',
            '上游電源（跳電查線）': 'MP → 2P（一般）；EMP → E2P（緊急）。插座跳電查 MR（下游為 2R），照明／冷氣跳電查 1P～3P',
            '供應範圍': '2F 照明、風扇、即熱型電能熱水器 9.9kW（依 E-7 第 15 迴路）與冷氣分盤（2AC1～2AC8）；插座由 MR→2R 供電',
            '檢修要點': '全層照明/冷氣停電查 1F MP；單間先查室內門口旁分電箱，插座無電再查機械室 2R 與上游 MR'
          }
        },
        {
          id: 'mep-elec-3p',
          subLayerId: 'elec',
          maintGroup: 'elec',
          floor: 3,
          title: '3F 機械室（配電室）配電盤 3P / E3P / 3R',
          category: '電力系統',
          rx: 78.58, y: 10.95, rz: 4.30,
          year: '99',
          blueprintCode: 'E-9',
          blueprintPath: '',
          specs: {
            '盤號與位置': '3P / E3P / 3R（3F 東側廁所區機械室／配電室內靠東牆並排設置；各教室／辦公室內門口東側或西側隔間牆設分電箱；99 年原設計，需現場核對）',
            '上游電源（跳電查線）': 'MP → 3P（一般）；EMP → E3P（緊急）。插座跳電查 MR（下游為 3R），照明／冷氣跳電查 1P～3P',
            '供應範圍': '3F 照明、風扇與冷氣分盤（3AC1、3AC3～3AC8，第 17 迴路預留空位，依 E-9 / E-10）；插座 3R 下游依 E-10 為 3R1＝美術、3R2＝資訊、3R3＝理化實驗',
            '檢修要點': '專科教室高負載插座跳電先查室內門口旁 3R1/3R2/3R3 分電箱與 MR，冷氣/照明跳電再查機械室 3P'
          }
        },
        {
          id: 'mep-elec-tray',
          subLayerId: 'elec',
          maintGroup: 'elec',
          floor: 2,
          title: '校舍走廊電纜拖架與西側垂直立管',
          category: '電力系統',
          rx: 9.0, y: 8.3, rz: 9.35,
          year: '99',
          blueprintCode: 'E-14',
          blueprintPath: '',
          specs: {
            '盤號與位置': '1F~3F 走廊烤漆板 TRAY 與西側管道間立管（距地約 +3.22m；99 年原設計，需現場核對）',
            '上游電源（跳電查線）': '1F 配電室 MP → 走廊主幹拖架分接各層機械室 1P~3P 與支盤',
            '供應範圍': '1F~3F 西中東區教室支盤與照明電源幹線',
            '檢修要點': '拉線檢修須斷電上鎖；與弱電線槽錯開配置避免電磁干擾'
          }
        },
        {
          id: 'mep-elec-lightning',
          subLayerId: 'elec',
          maintGroup: 'elec',
          floor: 4,
          title: '屋頂避雷針防護系統',
          category: '電力系統',
          rx: 36.0, y: 17.5, rz: 5.4,
          year: '99',
          blueprintCode: 'E-14',
          blueprintPath: '',
          specs: {
            '盤號與位置': '主校舍中段與東段屋頂避雷針（共 2 處保護錐示意；99 年原設計，需現場核對）',
            '上游電源（跳電查線）': '被動式接地防護系統，引下線直連地下避雷接地銅棒',
            '供應範圍': '主校舍屋頂設備、光電陣列與水塔防雷保護',
            '檢修要點': '每年汛期前量測避雷接地電阻 R≤10Ω（銅棒深打 ≥3m）'
          }
        },
        {
          id: 'mep-elec-elevator',
          subLayerId: 'elec',
          maintGroup: 'elec',
          floor: 2,
          title: '無障礙昇降機井道與機房',
          category: '電力系統',
          rx: 73.1, y: 9.2, rz: 6.52,
          year: '99',
          blueprintCode: 'EE-1',
          blueprintPath: '',
          specs: {
            '盤號與位置': '主校舍東側電梯井道與 RF 屋頂機房（600kg/9P，3 停；99 年原設計，需現場核對）',
            '上游電源（跳電查線）': '1F 配電室 EMP 緊急電源迴路（停電時發電機可供電）',
            '供應範圍': '1F / 2F / 3F 無障礙垂直動線（Travel=7.6m、OH=3.9m、PIT=1.5m）',
            '檢修要點': '故障叫修先確認機坑排水泵（E1SP1）與 RF 機房控制盤錯誤碼，禁止自行開門救人'
          }
        },
        {
          id: 'mep-elec-solar99',
          subLayerId: 'elec',
          maintGroup: 'elec',
          floor: 4,
          title: '99年建置太陽光電原系統（EE-1）',
          category: '光電系統',
          rx: 22.5, y: 15.1, rz: 10.6,
          year: '99 光電',
          blueprintCode: 'EE-1',
          blueprintPath: '',
          specs: {
            '盤號與位置': '主校舍屋頂南側（315W × 12 片 = 3.78 kWp 原建置；99 年原設計，需現場核對）',
            '上游電源（跳電查線）': '併網線徑 XLPE 5.5×2, G-2.0, PVC 3/4"×1 → 1F MP',
            '供應範圍': '原建置併網發電（擴建光電請見「光電與法規」圖層）',
            '檢修要點': '檢修須先切斷直流匯流與交流斷路器；防範屋頂高溫與感電'
          }
        },

        // ---------- 弱電通訊 (telecom) ----------
        {
          id: 'mep-telecom-mdf',
          subLayerId: 'telecom',
          maintGroup: 'telecom',
          floor: 1,
          title: '1F 總配線室（MDF / 36U 機櫃）',
          category: '弱電通訊',
          rx: 68.5, y: 2.5, rz: 6.20,
          year: '99',
          blueprintCode: 'T-6',
          blueprintPath: '',
          specs: {
            '機櫃配置': '19" Rack 36U × 1、UPS 1KVA（99 年原設計，需現場核對）',
            '整合系統': '電話總機、資訊網路、DVR/CCTV、業務廣播 300W',
            '接地標準': '弱電接地 R≤50Ω'
          }
        },
        {
          id: 'mep-telecom-west',
          subLayerId: 'telecom',
          maintGroup: 'telecom',
          floor: 2,
          title: '西側弱電垂直管道間',
          category: '弱電通訊',
          rx: 4.8, y: 6.8, rz: 8.40,
          year: '99',
          blueprintCode: 'T-6',
          blueprintPath: '',
          specs: {
            '垂直連線': '1F~3F 弱電管道間連接 CAT6-4P、5C2V、22AWG（99 年原設計，需現場核對）',
            '走廊佈線': '水平線槽距樓地板約 +3.46m'
          }
        },

        // ---------- 💧 給水與關水閥 (water) ----------
        {
          id: 'mep-water-main-meter',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 0,
          title: '警衛室旁既設水表（1½" 進水，閥件現場確認）',
          category: '給排水系統',
          rx: 117.8, y: 0.75, rz: 38.2,
          year: '99',
          blueprintCode: 'W-3',
          blueprintPath: '',
          specs: {
            '閥件與位置': '大門 14-1 警衛室旁既設水表（1½" 進水，閥件型式與位置現場確認；99 年原設計，需現場核對）',
            '上游水源': '台灣自來水公司市政配水管線',
            '關此閥影響範圍': '全校 1F 生活水塔進水與地下消防水池補水同時停止（另有 3/4" 支管供消防水池，關閉會停消防水池補水）',
            '漏水緊急處置': '主進水管爆裂時關閉表旁總閥並立即通知水電廠商與自來水公司，同步留意消防水池水位'
          }
        },
        {
          id: 'mep-plumbing-tank',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 1,
          title: '1F 地面 5 噸臥式不鏽鋼水塔與 3HP×2 揚水泵',
          category: '給排水系統',
          rx: 65.5, y: 2.35, rz: -2.95,
          year: '99',
          blueprintCode: 'W-2',
          blueprintPath: '',
          specs: {
            '閥件與位置': '1F 辦公室／健康中心北側格柵圍欄水箱室（軸 ⑧～⑨ 北側圍欄內）5 噸臥式不鏽鋼水塔（含進水定水位閥）與 3HP×2 揚水泵（含泵側閥；380 L/min、H=20 m、交替運轉，電源在 E1WP 盤；99 年原設計，需現場核對）',
            '上游水源': '大門警衛室旁既設 1½" 水表 → 1F 臥式不鏽鋼水塔（含進水定水位閥）',
            '關此閥影響範圍': '關閉進水或泵側閥會停止補水至屋頂水塔；地下為消防水池，非生活蓄水池',
            '漏水緊急處置': '泵不動先查 E1WP 盤；111 年整修（CASE-A）拆除樓梯 A 屋頂原 FRP 儲水箱改裝 5 座 5 噸不鏽鋼立式水塔，1F 臥式水塔是否仍在用需現場核對'
          }
        },
        {
          id: 'mep-plumbing-tower',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 4,
          title: 'RF 5噸×5座 不鏽鋼立式水塔（CASE-A）',
          category: '給排水系統',
          rx: 74.75, y: 15.8, rz: 12.60,
          year: '111',
          blueprintCode: 'CASE-A',
          blueprintPath: '',
          specs: {
            '閥件與位置': '東側樓梯 A 屋頂平台 5 噸不鏽鋼立式水塔 × 5 座（合計 25 噸）；111 年整修更新（CASE-A）拆除原 FRP 儲水箱（99 年圖面 W-9 標示 16T SMC/GRP 組合式水箱），於原 5 支 RC 水泥墩基座改設 5 座立式不鏽鋼水塔（結算照片可見各座出水管設個別閥件；是否有單一總出水閥，以及 1F 臥式水塔目前是否仍在用均需現場核對）',
            '上游水源': '1F 地面 5 噸臥式不鏽鋼水塔 → 3HP×2 揚水泵（E1WP 盤）上屋頂水塔',
            '關此閥影響範圍': '111 年結算照片可見各塔出水管設個別閥件，關閉單座閥不影響其餘水塔供水；是否有單一總出水閥需現場核對',
            '漏水緊急處置': '清洗或爆管時可搭配關閉屋頂 4" 橫幹管上的 4 只 2½" 主閘閥止水'
          }
        },
        {
          id: 'mep-water-rf-header-valves',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 4,
          title: 'RF 屋頂 4" 幹管 4 只 2½" 主要關水閘閥',
          category: '給排水系統',
          rx: 45.2, y: 13.75, rz: 0.75,
          year: '99',
          blueprintCode: 'W-2',
          blueprintPath: '',
          specs: {
            '閥件與位置': '屋頂 4" 給水橫幹管上 4 只 2½" 主要關水閘閥（依 W-2 昇位圖；99 年原設計，需現場核對）',
            '上游水源': 'RF 屋頂 5 座不鏽鋼立式水塔匯流出口',
            '關此閥影響範圍': '依區段切斷主校舍下水立管（A 梯東側／中段／B 梯西側廁所與飲水機重力供水）',
            '漏水緊急處置': '整棟立管漏水時優先上屋頂關閉對應之 2½" 主閘閥'
          }
        },
        {
          id: 'mep-water-valve-lab3f',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 4,
          title: 'RF B 梯側立管端 3F 理化教室 1" 閘閥',
          category: '給排水系統',
          rx: 18.5, y: 13.75, rz: 0.75,
          year: '99',
          blueprintCode: 'W-2',
          blueprintPath: '',
          specs: {
            '閥件與位置': '屋頂層 B 梯側立管端 1" 閘閥（依 W-2 昇位圖；教室內有無另一只支閥需現場確認；99 年原設計，需現場核對）',
            '上游水源': 'RF 屋頂 4" 橫幹管',
            '關此閥影響範圍': '僅停 3F 生物理化實驗室實驗水槽給水（不影響各層廁所）',
            '漏水緊急處置': '理化教室漏水或寒暑假關水時於屋頂關閉此 1" 閘閥，並現場確認室內有無小支閥'
          }
        },
        {
          id: 'mep-water-well-a',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 0,
          title: 'A 井深水井泵（景觀水池旁・MPA 盤）',
          category: '給排水系統',
          rx: 81.5, y: 0.75, rz: 51.0,
          year: '99',
          blueprintCode: 'W-3',
          blueprintPath: '',
          specs: {
            '閥件與位置': '景觀水池東南側深水井 A 井（接 MPA 盤，依 W-3 / E-4；99 年原設計，需現場核對）',
            '上游水源': '地下水源（深井泵 A 泵專供景觀水池補水：3/10H 啟、9/10H 停）',
            '關此閥影響範圍': '僅停止景觀水池補水（不影響操場噴灌水池與校舍生活用水）',
            '漏水緊急處置': '景觀水池無法補水先查 MPA 盤 A 泵保護開關與液位浮球'
          }
        },
        {
          id: 'mep-water-well-b',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 0,
          title: 'B 井深水井泵（建物北側軸 ⑤・校園澆灌補水）',
          category: '給排水系統',
          rx: 37.0, y: 0.75, rz: -4.0,
          year: '99',
          blueprintCode: 'W-3',
          blueprintPath: '',
          specs: {
            '閥件與位置': '主校舍北側約軸 ⑤ 深水井 B 井（W-3 註「校園澆灌使用」，接 MPA 盤；99 年原設計，需現場核對）',
            '上游水源': '地下水源（深井泵 B 泵補水至 B 梯下噴灌水池：7/10H 啟、10/10H 停）',
            '關此閥影響範圍': '停止補水至西側 B 梯下方 DN 噴灌水池（不影響景觀水池與校舍廁所）',
            '漏水緊急處置': '噴灌水池無水時先查 MPA 盤 B 泵保護開關與水位控制'
          }
        },
        {
          id: 'mep-plumbing-sprinkler',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 0,
          title: '西側 B 梯正下方北半部噴灌水池與 7.5HP×2 噴灌泵（1WP）',
          category: '給排水系統',
          rx: 7.0, y: 0.75, rz: 2.0,
          year: '99',
          blueprintCode: 'W-4',
          blueprintPath: '',
          specs: {
            '閥件與位置': '西側 B 梯正下方北半部「DN 噴灌水池」、南側相鄰恆壓變頻噴灌泵 7.5HP×2（1WP 盤）及分區閘閥 2"/2½"（(1)(4)(5) 近 B 梯、(2)(3) 近 A 梯；W-3 註明噴灌設備不屬該工程，99 年原設計，需現場核對）',
            '上游水源': 'B 井（建物北側約軸 ⑤，MPA 盤 B 泵：7/10H 啟、10/10H 停，校園澆灌補水；另景觀水池旁 A 井專補景觀水池）',
            '關此閥影響範圍': '關閉 1WP 或分區閘閥僅停止操場五區草皮自動噴灌，不影響校舍廁所與洗手台',
            '漏水緊急處置': '不噴或亂噴時依序查 1WP 盤、5 站時間控制器、雨水感知器、電磁閥與北側 B 井補水（MPA 盤）'
          }
        },
        {
          id: 'mep-water-valve-b1f-f',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 1,
          title: '西側 B 梯 1F 女廁給水閥（1½"・管道兼掃具間）',
          category: '給排水系統',
          rx: 3.15, y: 2.75, rz: 4.22,
          year: '99',
          blueprintCode: 'W-5',
          blueprintPath: '',
          specs: {
            '閥件與位置': '1F 西側 B 梯管道兼掃具間內北側女廁 1½" 閘閥（依 W-2 / W-5；99 年原設計，需現場核對）',
            '上游水源': 'RF 屋頂水塔 → 4" 橫幹管 2½" 主閘閥 → B 梯立管',
            '關此閥影響範圍': '僅停 1F 西側女廁；教室陽台洗手台另有支管與閥，關廁所閥不會停教室洗手台',
            '漏水緊急處置': '關閉本閥後報修；若仍流水請確認男廁閥與屋頂 2½" 閘閥'
          }
        },
        {
          id: 'mep-water-valve-b1f-m',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 1,
          title: '西側 B 梯 1F 男廁給水閥（1½"・管道兼掃具間）',
          category: '給排水系統',
          rx: 3.15, y: 2.75, rz: 4.98,
          year: '99',
          blueprintCode: 'W-5',
          blueprintPath: '',
          specs: {
            '閥件與位置': '1F 西側 B 梯管道兼掃具間內南側男廁 1½" 閘閥（依 W-2 / W-5；99 年原設計，需現場核對）',
            '上游水源': 'RF 屋頂水塔 → 4" 橫幹管 2½" 主閘閥 → B 梯立管',
            '關此閥影響範圍': '僅停 1F 西側男廁；教室陽台洗手台另有支管與閥，關廁所閥不會停教室洗手台',
            '漏水緊急處置': '關閉本閥止水後通知總務處報修'
          }
        },
        {
          id: 'mep-water-valve-b2f-f',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 2,
          title: '西側 B 梯 2F 女廁給水閥（1½"・管道兼掃具間）',
          category: '給排水系統',
          rx: 3.15, y: 6.55, rz: 4.22,
          year: '99',
          blueprintCode: 'W-5',
          blueprintPath: '',
          specs: {
            '閥件與位置': '2F 西側 B 梯管道兼掃具間內北側女廁 1½" 閘閥（依 W-2 / W-5；99 年原設計，需現場核對）',
            '上游水源': 'RF 屋頂水塔 → 4" 橫幹管 2½" 主閘閥 → B 梯立管',
            '關此閥影響範圍': '僅停 2F 西側女廁；教室陽台洗手台另有支管與閥，關廁所閥不會停教室洗手台',
            '漏水緊急處置': '關閉本閥止水並檢查 1F 吊頂有無滲漏'
          }
        },
        {
          id: 'mep-water-valve-b2f-m',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 2,
          title: '西側 B 梯 2F 男廁給水閥（1½"・管道兼掃具間）',
          category: '給排水系統',
          rx: 3.15, y: 6.55, rz: 4.98,
          year: '99',
          blueprintCode: 'W-5',
          blueprintPath: '',
          specs: {
            '閥件與位置': '2F 西側 B 梯管道兼掃具間內南側男廁 1½" 閘閥（依 W-2 / W-5；99 年原設計，需現場核對）',
            '上游水源': 'RF 屋頂水塔 → 4" 橫幹管 2½" 主閘閥 → B 梯立管',
            '關此閥影響範圍': '僅停 2F 西側男廁；教室陽台洗手台另有支管與閥，關廁所閥不會停教室洗手台',
            '漏水緊急處置': '關閉本閥止水並檢查 1F 吊頂有無滲漏'
          }
        },
        {
          id: 'mep-water-valve-b3f-f',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 3,
          title: '西側 B 梯 3F 女廁給水閥（2"・管道兼掃具間）',
          category: '給排水系統',
          rx: 3.15, y: 10.35, rz: 4.22,
          year: '99',
          blueprintCode: 'W-5',
          blueprintPath: '',
          specs: {
            '閥件與位置': '3F 西側 B 梯管道兼掃具間內北側女廁 2" 閘閥（依 W-2 / W-5；99 年原設計，需現場核對）',
            '上游水源': 'RF 屋頂水塔 → 4" 橫幹管 2½" 主閘閥 → B 梯立管',
            '關此閥影響範圍': '僅停 3F 西側女廁；教室陽台洗手台另有支管與閥，關廁所閥不會停教室洗手台',
            '漏水緊急處置': '關閉本閥止水並檢查 2F 吊頂有無滲漏'
          }
        },
        {
          id: 'mep-water-valve-b3f-m',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 3,
          title: '西側 B 梯 3F 男廁給水閥（2"・管道兼掃具間）',
          category: '給排水系統',
          rx: 3.15, y: 10.35, rz: 4.98,
          year: '99',
          blueprintCode: 'W-5',
          blueprintPath: '',
          specs: {
            '閥件與位置': '3F 西側 B 梯管道兼掃具間內南側男廁 2" 閘閥（依 W-2 / W-5；99 年原設計，需現場核對）',
            '上游水源': 'RF 屋頂水塔 → 4" 橫幹管 2½" 主閘閥 → B 梯立管',
            '關此閥影響範圍': '僅停 3F 西側男廁；教室陽台洗手台另有支管與閥，關廁所閥不會停教室洗手台',
            '漏水緊急處置': '關閉本閥止水並檢查 2F 吊頂有無滲漏'
          }
        },
        {
          id: 'mep-water-valve-a1f',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 1,
          title: '東側 A 梯 1F 廁所給水總閥（1½"・女廁北側管道間靠北牆）',
          category: '給排水系統',
          rx: 75.05, y: ELEV.F1 + 1.55, rz: 0.42,
          year: '115',
          blueprintCode: 'CASE-D-CHG1',
          blueprintPath: '',
          specs: {
            '閥件與位置': '1F 東側 A 梯女廁北側管道間內靠北牆處 1½" 砲金銅閘閥 GV×1（依 115 年廁所整修第一次變更設計 A-03 / B-02 / W-01~W-03，取代原 99 年設計，需現場核對）',
            '上游水源': 'RF 屋頂 5 座不鏽鋼水塔 → 4" 橫幹管 2½" 主閘閥 → 1F~3F 北側管道間 2" 立管',
            '關此閥影響範圍': '單閥總控 1F 東側廁所全區（女廁、男廁、洗手台、拖布盆及無障礙廁所）；教室陽台洗手台另有支管，不致受影響',
            '漏水緊急處置': '開啟女廁西向檢修門於管道間北牆側關閉此 1½" 閘閥止水後派員檢查角閥'
          }
        },
        {
          id: 'mep-water-valve-a2f',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 2,
          title: '東側 A 梯 2F 廁所給水總閥（1½"・北側管道間靠北牆）',
          category: '給排水系統',
          rx: 75.05, y: ELEV.F2 + 1.55, rz: 0.42,
          year: '115',
          blueprintCode: 'CASE-D-CHG1',
          blueprintPath: '',
          specs: {
            '閥件與位置': '2F 東側 A 梯性別友善廁所北側洗手台後方管道間內靠北牆處 1½" 砲金銅閘閥 GV×1（依 115 年廁所整修第一次變更設計 A-03 / B-13 / W-01~W-03，取代原 99 年設計，需現場核對）',
            '上游水源': 'RF 屋頂 5 座不鏽鋼水塔 → 4" 橫幹管 2½" 主閘閥 → 1F~3F 北側管道間 2" 立管',
            '關此閥影響範圍': '單閥總控 2F 東側性別友善廁所全區（坐式、小便斗、蹲式、雙側洗手台及無障礙廁所）；教室陽台洗手台另有支管，不致受影響',
            '漏水緊急處置': '開啟北側洗手台後方管道間西向檢修門於北牆側關閉此 1½" 閘閥，並巡視 1F 廁所吊頂有無滲漏'
          }
        },
        {
          id: 'mep-water-valve-a3f',
          subLayerId: 'plumbing',
          maintGroup: 'water',
          floor: 3,
          title: '東側 A 梯 3F 廁所給水總閥（1½"・女廁北側管道間靠北牆）',
          category: '給排水系統',
          rx: 75.05, y: ELEV.F3 + 1.55, rz: 0.42,
          year: '115',
          blueprintCode: 'CASE-D-CHG1',
          blueprintPath: '',
          specs: {
            '閥件與位置': '3F 東側 A 梯女廁北側管道間內靠北牆處 1½" 砲金銅閘閥 GV×1（依 115 年廁所整修第一次變更設計 A-03 / B-02 / W-01~W-03，取代原 99 年設計，需現場核對）',
            '上游水源': 'RF 屋頂 5 座不鏽鋼水塔 → 4" 橫幹管 2½" 主閘閥 → 1F~3F 北側管道間 2" 立管',
            '關此閥影響範圍': '單閥總控 3F 東側廁所全區（女廁、男廁、洗手台、拖布盆及無障礙廁所）；教室陽台洗手台另有支管，不致受影響',
            '漏水緊急處置': '開啟女廁西向檢修門於管道間北牆側關閉此 1½" 閘閥，並巡視 2F 廁所吊頂有無滲漏'
          }
        },

        // ---------- 🚽 污排水、污水泵與清通 (sewage) ----------
        {
          id: 'mep-plumbing-sewage-w',
          subLayerId: 'plumbing',
          maintGroup: 'sewage',
          floor: 0,
          title: '西側 B 梯西端 FRP 污水槽抽水肥人孔（25人份）',
          category: '給排水系統',
          rx: -2.6, y: 0.5, rz: 3.80,
          year: '99',
          blueprintCode: 'P-5',
          blueprintPath: '',
          specs: {
            '設施位置與容量': 'B 梯廁所西端外側 25 人份 FRP 預鑄式污水處理設施（99 年原設計，需現場核對）',
            '分流顏色': '琥珀棕＝SP 糞管與人孔、翠綠＝WP 雜排水、青綠＝VP 通氣管',
            '查修與抽水肥': '排水不通／冒水先查污水泵（1HP×2，E1WP／E1SP2），再判斷是否抽水肥；發臭／異味先查曝氣鼓風機（1/4HP，E1WP／E1SP2 各 1 台；E1SP2 另有 1/2HP 排風機）；機坑／雜排水查廢水泵（E1SP1 盤）',
            '安全提醒': '開人孔嚴禁明火並先通風，防止沼氣危害'
          }
        },
        {
          id: 'mep-sewage-frp-e',
          subLayerId: 'plumbing',
          maintGroup: 'sewage',
          floor: 0,
          title: '東側 FRP 污水槽抽水肥人孔（25人份）',
          category: '給排水系統',
          rx: 76.2, y: 0.5, rz: -2.15,
          year: '99',
          blueprintCode: 'P-5',
          blueprintPath: '',
          specs: {
            '設施位置與容量': '東側 A 梯北側 25 人份 FRP 預鑄式污水處理設施（99 年原設計，需現場核對）',
            '分流顏色': '琥珀棕＝SP 糞管與人孔、翠綠＝WP 雜排水、青綠＝VP 通氣管',
            '查修與抽水肥': '排水不通／冒水先查污水泵（1HP×2，E1WP／E1SP2），再判斷是否抽水肥；發臭／異味先查曝氣鼓風機（1/4HP，E1WP／E1SP2 各 1 台；E1SP2 另有 1/2HP 排風機）；機坑／雜排水查廢水泵（E1SP1 盤）',
            '安全提醒': '開人孔作業須圍設警示錐並通風'
          }
        },
        {
          id: 'mep-sewage-pump-w',
          subLayerId: 'plumbing',
          maintGroup: 'sewage',
          floor: 0,
          title: '西側污水集水陰井(2)與沉水式污水泵（1HP×2）',
          category: '給排水系統',
          rx: -4.6, y: 0.65, rz: 3.80,
          year: '99',
          blueprintCode: 'P-5',
          blueprintPath: '',
          specs: {
            '設施位置與規格': '西側水肥槽西邊污水集水陰井(2)＋沉水式污水泵 1HP×2 壓力管送出（依 P-5 / E-4；99 年原設計，需現場核對）',
            '電源與盤號': '東西兩組污水泵與鼓風機分接 E1WP、E1SP2 盤（哪一盤管哪一側現場確認；E1SP2 另有 1/2HP 排風機；機坑廢水泵接 E1SP1 盤）',
            '查修步驟': '排水不通／冒水先查污水泵（1HP×2，E1WP／E1SP2），再判斷是否抽水肥；發臭／異味先查曝氣鼓風機（1/4HP，E1WP／E1SP2 各 1 台）；機坑／雜排水查廢水泵（E1SP1 盤）'
          }
        },
        {
          id: 'mep-sewage-pump-e',
          subLayerId: 'plumbing',
          maintGroup: 'sewage',
          floor: 0,
          title: '東側污水集水陰井(1)與沉水式污水泵（1HP×2）',
          category: '給排水系統',
          rx: 74.5, y: 0.65, rz: -4.30,
          year: '99',
          blueprintCode: 'P-5',
          blueprintPath: '',
          specs: {
            '設施位置與規格': '東側水肥槽北邊污水集水陰井(1)＋沉水式污水泵 1HP×2 壓力管送出（依 P-5 / E-4；99 年原設計，需現場核對）',
            '電源與盤號': '東西兩組污水泵與鼓風機分接 E1WP、E1SP2 盤（哪一盤管哪一側現場確認；E1SP2 另有 1/2HP 排風機；機坑廢水泵接 E1SP1 盤）',
            '查修步驟': '排水不通／冒水先查污水泵（1HP×2，E1WP／E1SP2），再判斷是否抽水肥；發臭／異味先查曝氣鼓風機（1/4HP，E1WP／E1SP2 各 1 台）；機坑／雜排水查廢水泵（E1SP1 盤）'
          }
        },
        {
          id: 'mep-sewage-co-w',
          subLayerId: 'plumbing',
          maintGroup: 'sewage',
          floor: 1,
          title: '【規範示意・非本校實況】個別／集合式總存水灣（CUD）參考',
          category: '給排水系統',
          rx: 3.35, y: 1.3, rz: 1.35,
          year: '規範示意',
          blueprintCode: '08-存水灣',
          blueprintPath: '',
          specs: {
            '文件性質': '【規範示意・非本校實況】教育局說明會通用規範圖（圖4-18-1，含浴缸示意，非本校竣工圖）',
            '查修參考': '規範示意，非本校實況，實際管件需現場核對；個別 P 型或集合式 CUD 存水灣須避免雙重存水灣阻塞'
          }
        },
        {
          id: 'mep-plumbing-vent-trap',
          subLayerId: 'plumbing',
          maintGroup: 'sewage',
          floor: 3,
          title: '【規範示意・非本校實況】排水通氣系統圖（VP）參考',
          category: '給排水系統',
          rx: 75.7, y: 9.8, rz: 0.55,
          year: '規範示意',
          blueprintCode: '07-排水通氣',
          blueprintPath: '',
          specs: {
            '文件性質': '【規範示意・非本校實況】教育局說明會通用規範圖（圖4-8，非本校竣工圖）',
            '查修參考': '規範示意，非本校實況，實際管件需現場核對；沖水異聲或臭氣回流時可檢視屋頂 VP 透氣口是否阻塞'
          }
        },
        {
          id: 'mep-sewage-rain-mh',
          subLayerId: 'plumbing',
          maintGroup: 'sewage',
          floor: 0,
          title: '北側雨水落水管與地面陰井',
          category: '給排水系統',
          rx: 36.0, y: 0.35, rz: -0.35,
          year: '99',
          blueprintCode: 'P-5',
          blueprintPath: '',
          specs: {
            '分流系統': 'RP 雨水獨立排放（不得誤接 SP 糞管或 FRP 污水槽；99 年原設計，需現場核對）',
            '積水清通處置': '汛期豪雨走廊積水，優先檢查屋頂落水罩與地面陰井格柵是否有落葉淤積'
          }
        },

        // ---------- 🧯 消防系統 (fire，維持第 3 輪 F-1~F-7 核定資料) ----------
        {
          id: 'mep-fire-pump',
          subLayerId: 'fire',
          maintGroup: 'fire',
          floor: 0,
          title: '消防泵浦室與地下消防蓄水池（F-8）',
          category: '消防系統',
          rx: 74.85, y: 1.8, rz: 15.60,
          year: '99',
          blueprintCode: 'F-8',
          blueprintPath: '',
          specs: {
            '主泵規格': '7.46KW（10HP）、H=50M、Q=300L/min（依 F-8，99年原設計，需現場核對）',
            '蓄水池量': '水池 21.2m²×0.85m＝18.02T；有效水量 5.51T（需求 5.2T，依 F-1）',
            '設置位置': '1F 樓梯 A 下方 L 形機房與地下筏基層'
          }
        },
        {
          id: 'mep-fire-facp',
          subLayerId: 'fire',
          maintGroup: 'fire',
          floor: 1,
          title: 'P型複合式火警受信總機與避難燈具總覽',
          category: '消防系統',
          rx: 53.7, y: 2.7, rz: 1.90,
          year: '99',
          blueprintCode: 'F-5',
          blueprintPath: '',
          specs: {
            '火警主機': 'P型複合式 30L 總機（1F 辦公室）＋副機（警衛室）（依 F-3/F-4/F-5，99年原設計，需現場核對）',
            '廣播主機': '10L 300W 緊急廣播主機（壁掛喇叭 52 具、崁頂 3 具）',
            '探測滅火': '差動式 69 具、偵煙式 1 具；滅火器 ABC-10 型 16 具（1F:6 / 2F:5 / 3F:5）',
            '避難設備': '出口指標 7、避難方向指標 18、緊急照明燈 6（依 F-1 圖例）'
          }
        },
        {
          id: 'mep-fire-roof',
          subLayerId: 'fire',
          maintGroup: 'fire',
          floor: 4,
          title: 'RF 1½" 測試出水口與緩降機（F-7 / F-6）',
          category: '消防系統',
          rx: 76.40, y: 14.20, rz: 1.20,
          year: '99',
          blueprintCode: 'F-7',
          blueprintPath: '',
          specs: {
            '室內消防栓': '1F:3、2F:3、3F:3（走廊外側 rz=10.6m）及 RF 1½" 測試出水口:1（76.4, 1.2）（依 F-5/F-6/F-7，99年原設計，需現場核對）',
            '緩降機配置': '2F、3F 各 2 組（西側、東側走廊），旁附避難器具位置標示牌（依 F-6）'
          }
        },

        // ---------- 空調通風 (hvac) ----------
        {
          id: 'mep-hvac-supplement',
          subLayerId: 'hvac',
          maintGroup: 'hvac',
          floor: 2,
          title: '教室分離式空調室外機群（原圖無 AC 圖）',
          category: '空調通風',
          rx: 32.85, y: ELEV.F2 + 3.60, rz: -0.34,
          year: '115',
          blueprintCode: 'M-1',
          blueprintPath: '',
          specs: {
            '圖說查證': '99 年水電竣工圖總索引 M-1（73張）未含空調圖面，末 3 張為 EE-1~EE-3；E-5/E-7/E-9 僅載空調分盤電源：1F 1AC1～1AC7（避開軸 ⑦–⑧ 開放穿堂）、2F 2AC1～2AC8、3F 3AC1 及 3AC3～3AC8（99 年原設計，需現場核對）',
            '現況補充': '本子圖層依班班有冷氣分離式空調及北窗上楣室外機平台對位配置（1F 穿堂軸 ⑦–⑧ 無牆體與冷氣；2F 輔導／諮商室、3F 教室含後陽台室外機；需現場核對）'
          }
        }
      ];

      markers.forEach(function (m) { registerMarker(m); });

      return root;
    }
  });
})();

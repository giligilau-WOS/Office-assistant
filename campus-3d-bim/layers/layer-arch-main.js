/* ============================================================================
 * 示範國中 3D 數位孿生擴充圖層：主校舍建築與室內專科圖說 (arch-main)
 * ----------------------------------------------------------------------------
 * - 規範：傳統 <script> IIFE、無 ES import/export、UTF-8 無 BOM、零個資 (Zero PII)
 * - 座標系：原點 (0,0) = 主校舍 ①×D（西北角）；+X 東、+Z 南、+Y 高程
 * - 轉換：gx(rx) = rx - 32.0、gz(rz) = rz - 18.0
 * - 對齊：嚴格對照 A1-1~A1-3 竣工平面圖、A3-p9/p10 立剖面、CASE-E、CASE-K、
 *         CASE-B 及 CASE-D 圖說，避開 index.html 既有機電／屋頂／廁所／家具物件，
 *         不產生重疊與 z-fighting。
 * ============================================================================ */
(function () {
  'use strict';

  var LAYERS = (window.XIPU_3D_LAYERS = window.XIPU_3D_LAYERS || []);

  LAYERS.push({
    id: 'arch-main',
    title: '主校舍建築與室內專科圖說',
    category: '建築與室內',
    defaultVisible: true,
    subLayers: [
      { id: 'se-eco-pond', title: '東南生態水池景觀與步道 (ARCH-A1-1)', defaultVisible: true, year: '99-103' },
      { id: 'south-facade', title: '南向立面深遮陽與飾帶 (A3-p9)', defaultVisible: true, year: '99-103' },
      { id: 'roof-waterproof', title: '待辦需求：屋頂防水評估參考（未施作）', defaultVisible: false, year: '待辦需求' },
      { id: 'library-interior', title: '1F 圖書館室內配置與整修', defaultVisible: true, year: '115' },
      { id: 'specialist-rooms', title: '3F 專科教室與廁所索引', defaultVisible: true, year: '112/115' }
    ],
    blueprints: [
      {
        code: 'ARCH-A0-2',
        title: '各層面積計算示意圖（主校舍 99 年新建竣工）',
        year: '99-103',
        path: ''
      },
      {
        code: 'ARCH-A1-1',
        title: '壹層平面圖（含 ①–⑪ 軸線、圖書室、穿堂、東南水池）',
        year: '99-103',
        path: ''
      },
      {
        code: 'ARCH-A1-2',
        title: '貳層平面圖（教室、行政辦公區、斜向露台）',
        year: '99-103',
        path: ''
      },
      {
        code: 'ARCH-A1-3',
        title: '參層平面圖（資源班、理化、生科、資訊、美術、東側廁所）',
        year: '99-103',
        path: ''
      },
      {
        code: 'A3-p9',
        title: '初步規劃報告書 p.9 南向／北向立面深遮陽與飾材示意',
        year: '99-103',
        path: ''
      },
      {
        code: 'A3-p10',
        title: '初步規劃報告書 p.10 立剖面圖',
        year: '99-103',
        path: ''
      },
      {
        code: 'SITE-115',
        title: '115 年示範國中校區配置圖（1150209 更新）',
        year: '115',
        path: ''
      },
      {
        code: 'CASE-B',
        title: '生科教室整修工程配置簡報（工作桌／角鋼櫃 6 組／緊急斷電）',
        year: '112',
        path: ''
      },
      {
        code: 'CASE-D-CHG1',
        title: '115年廁所整修工程細部設計圖（第五版暨 115.09 第一次變更設計定稿）',
        year: '115',
        path: ''
      },
      {
        code: 'REF-ROOF-WP',
        title: '屋頂防水現況照片與需求評估圖（114.12 評估資料・未發包未施作）',
        year: '待辦需求',
        path: ''
      },
      {
        code: 'CASE-K-LIB',
        title: '圖書館整修工程計畫書與預算表（造型沙發、折合桌、燈組、塑鋼椅）',
        year: '115',
        path: ''
      }
    ],

    build: function (ctx) {
      var THREE = ctx.THREE;
      var gx = ctx.gx;
      var gz = ctx.gz;
      var ELEV = ctx.ELEV || { GL: 0.0, F1: 1.20, F2: 5.00, F3: 8.80, RF: 12.60 };
      var FLOOR_H = ctx.FLOOR_H || 3.80;
      var GRID_Z = ctx.GRID_Z || { D: 0, C: 7.85, B: 10.85, A: 15.75 };
      var SITE = ctx.SITE || {};
      var registerMarker = typeof ctx.registerMarker === 'function' ? ctx.registerMarker : function () {};

      var root = new THREE.Group();
      root.name = 'Layer_ArchMain';
      var subGroups = {};
      root.userData.subGroups = subGroups;

      function makeSubGroup(id, name) {
        var g = new THREE.Group();
        g.name = name;
        subGroups[id] = g;
        root.add(g);
        return g;
      }

      function stdMat(color, opts) {
        var p = { color: color, roughness: 0.72, metalness: 0.08 };
        if (opts) {
          for (var k in opts) {
            if (Object.prototype.hasOwnProperty.call(opts, k)) p[k] = opts[k];
          }
        }
        return new THREE.MeshStandardMaterial(p);
      }

      function addBox(parent, w, h, d, rx, y, rz, mat, cast, recv) {
        var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(gx(rx), y, gz(rz));
        if (cast !== false) m.castShadow = true;
        if (recv !== false) m.receiveShadow = true;
        parent.add(m);
        return m;
      }

      function addCyl(parent, rt, rb, h, seg, rx, y, rz, mat, cast) {
        var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat);
        m.position.set(gx(rx), y, gz(rz));
        if (cast !== false) m.castShadow = true;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      }

      // 共用低多邊形材質庫
      var MAT = {
        curbStone: stdMat(0x9e9a92, { roughness: 0.88 }),
        soil: stdMat(0x5b4632, { roughness: 0.96 }),
        shrubDark: stdMat(0x3f6b43, { roughness: 0.90 }),
        shrubMid: stdMat(0x5c8c4c, { roughness: 0.88 }),
        flowerPink: stdMat(0xe08aa0, { roughness: 0.80 }),
        flowerYellow: stdMat(0xecc24c, { roughness: 0.78 }),
        lilyPad: stdMat(0x4b7f48, { roughness: 0.65 }),
        reed: stdMat(0x69884c, { roughness: 0.85 }),
        stepStone: stdMat(0xb8b2a6, { roughness: 0.85 }),
        benchWood: stdMat(0x9c6d42, { roughness: 0.74 }),
        ironDark: stdMat(0x3b424c, { roughness: 0.50, metalness: 0.55 }),
        bollardGlow: stdMat(0xfef08a, { roughness: 0.25, emissive: 0xfde047, emissiveIntensity: 0.6 }),
        // 南向立面
        finBronze: stdMat(0x8c5a3c, { roughness: 0.48, metalness: 0.35 }),
        finTerracotta: stdMat(0xc47551, { roughness: 0.68, metalness: 0.08 }),
        washedStone: stdMat(0xd4cec3, { roughness: 0.85 }),
        trimRail: stdMat(0x5d6874, { roughness: 0.42, metalness: 0.55 }),
        // 屋頂防水
        wpMembrane: stdMat(0x7d939e, { roughness: 0.62, metalness: 0.06, transparent: true, opacity: 0.86 }),
        wpUpturn: stdMat(0x4d7c86, { roughness: 0.55, metalness: 0.12 }),
        wpSeam: stdMat(0x3b5360, { roughness: 0.72 }),
        drainArrow: stdMat(0xe2f1f8, { roughness: 0.42, emissive: 0x38bdf8, emissiveIntensity: 0.25 }),
        scupper: stdMat(0x334155, { roughness: 0.50, metalness: 0.45 }),
        // 圖書館
        libFloorWood: stdMat(0x8f6138, { roughness: 0.64 }),
        libShelfWood: stdMat(0x784f2f, { roughness: 0.72 }),
        sofaSage: stdMat(0x6c9680, { roughness: 0.88 }),
        sofaCoral: stdMat(0xc87d63, { roughness: 0.88 }),
        tableTop: stdMat(0xd9be94, { roughness: 0.66 }),
        chairYellow: stdMat(0xe8bd3b, { roughness: 0.52 }),
        deskWhite: stdMat(0xe6e4de, { roughness: 0.58 }),
        ledPanel: stdMat(0xf8fafc, { roughness: 0.25, emissive: 0xfef9c3, emissiveIntensity: 0.85 }),
        spotBlack: stdMat(0x272c34, { roughness: 0.45, metalness: 0.55 }),
        bookColors: [
          stdMat(0xc0524c, { roughness: 0.8 }),
          stdMat(0x4b77a8, { roughness: 0.8 }),
          stdMat(0x5b9468, { roughness: 0.8 }),
          stdMat(0xd4a446, { roughness: 0.8 }),
          stdMat(0x7d659c, { roughness: 0.8 })
        ],
        // 專科教室
        rackSteel: stdMat(0x525d69, { roughness: 0.48, metalness: 0.55 }),
        rackWood: stdMat(0xc29e6d, { roughness: 0.72 }),
        safetyRed: stdMat(0xc93832, { roughness: 0.48, metalness: 0.22 }),
        safetyYellow: stdMat(0xeab308, { roughness: 0.50 }),
        monitorDark: stdMat(0x1f2937, { roughness: 0.30, metalness: 0.45 }),
        monitorScreen: stdMat(0x38bdf8, { roughness: 0.22, emissive: 0x0284c7, emissiveIntensity: 0.45 }),
        labTeal: stdMat(0x3b8c88, { roughness: 0.55 }),
        rugBlue: stdMat(0x5b82a6, { roughness: 0.92 }),
        canvasWhite: stdMat(0xf5f0e6, { roughness: 0.86 })
      };

      // =======================================================================
      // 1. 東南生態水池景觀與步道 (se-eco-pond) — 依 A1-1 壹層平面圖 + 既有梅花噴水池
      // =======================================================================
      (function buildSeEcoPond() {
        var g = makeSubGroup('se-eco-pond', 'ArchMain_SE_EcoPond');
        var PD = SITE.pond || { cx: 75.0, cz: 46.1, plazaR: 8.0, waterR: 3.0 };
        var cx = PD.cx;
        var cz = PD.cz;

        // 1A. 水池水面內緣：五瓣梅花外緣生態荷葉與水生蘆葦（y=0.415 避開水體頂 0.40 與中央噴水座 r<=1.05）
        for (var i = 0; i < 5; i++) {
          var ang = (i / 5) * Math.PI * 2 + 0.628;
          var lr = 2.05;
          var lx = cx + Math.cos(ang) * lr;
          var lz = cz + Math.sin(ang) * lr;
          // 荷葉叢
          var pad1 = addCyl(g, 0.30, 0.30, 0.025, 10, lx, 0.418, lz, MAT.lilyPad, false);
          pad1.scale.set(1.0, 1.0, 0.92);
          addCyl(g, 0.20, 0.20, 0.022, 9, lx + Math.cos(ang + 0.4) * 0.42, 0.416, lz + Math.sin(ang + 0.4) * 0.42, MAT.lilyPad, false);
          // 粉紅睡蓮花點
          if (i % 2 === 0) {
            var fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), MAT.flowerPink);
            fl.position.set(gx(lx + 0.08), 0.46, gz(lz - 0.06));
            g.add(fl);
          }
          // 池緣蘆葦小叢
          var rx0 = cx + Math.cos(ang - 0.25) * 2.52;
          var rz0 = cz + Math.sin(ang - 0.25) * 2.52;
          for (var r = 0; r < 3; r++) {
            var reed = addCyl(g, 0.015, 0.028, 0.55 + r * 0.14, 6, rx0 + (r - 1) * 0.12, 0.62 + r * 0.05, rz0 + (r % 2) * 0.08, MAT.reed, false);
            reed.rotation.z = (r - 1) * 0.10;
          }
        }

        // 1B. 廣場外緣弧形生態花台（4 段，避開北側穿堂動線、東側大門軸線與西側跑道邊界）
        var planterArcs = [
          { a0: 0.26, a1: 0.95 }, // 東南花台
          { a0: 1.72, a1: 2.38 }, // 南西花台
          { a0: 2.86, a1: 3.45 }, // 西側低矮花台
          { a0: 5.20, a1: 5.75 }  // 東北景觀花台
        ];
        var innerR = 8.08;
        var outerR = 9.48;
        planterArcs.forEach(function (arc, idx) {
          var steps = 10;
          var sp = new THREE.Shape();
          for (var s = 0; s <= steps; s++) {
            var a = arc.a0 + (arc.a1 - arc.a0) * (s / steps);
            var px = Math.cos(a) * outerR;
            var py = -Math.sin(a) * outerR;
            if (s === 0) sp.moveTo(px, py); else sp.lineTo(px, py);
          }
          for (var s2 = steps; s2 >= 0; s2--) {
            var a2 = arc.a0 + (arc.a1 - arc.a0) * (s2 / steps);
            sp.lineTo(Math.cos(a2) * innerR, -Math.sin(a2) * innerR);
          }
          sp.closePath();

          var curbGeo = new THREE.ExtrudeGeometry(sp, { depth: 0.34, bevelEnabled: false });
          var curb = new THREE.Mesh(curbGeo, MAT.curbStone);
          curb.rotation.x = -Math.PI / 2;
          curb.position.set(gx(cx), 0.04, gz(cz));
          curb.castShadow = true;
          curb.receiveShadow = true;
          g.add(curb);

          // 弧形植栽土面（略內縮、避免破面）
          var spSoil = new THREE.Shape();
          for (var j = 0; j <= steps; j++) {
            var aj = arc.a0 + 0.02 + (arc.a1 - arc.a0 - 0.04) * (j / steps);
            var sx = Math.cos(aj) * (outerR - 0.16);
            var sy = -Math.sin(aj) * (outerR - 0.16);
            if (j === 0) spSoil.moveTo(sx, sy); else spSoil.lineTo(sx, sy);
          }
          for (var j2 = steps; j2 >= 0; j2--) {
            var aj2 = arc.a0 + 0.02 + (arc.a1 - arc.a0 - 0.04) * (j2 / steps);
            spSoil.lineTo(Math.cos(aj2) * (innerR + 0.16), -Math.sin(aj2) * (innerR + 0.16));
          }
          spSoil.closePath();
          var soilMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(spSoil, { depth: 0.28, bevelEnabled: false }), MAT.soil);
          soilMesh.rotation.x = -Math.PI / 2;
          soilMesh.position.set(gx(cx), 0.06, gz(cz));
          soilMesh.receiveShadow = true;
          g.add(soilMesh);

          // 灌木與季節性植栽
          var shrubCount = 5;
          for (var k = 0; k < shrubCount; k++) {
            var ak = arc.a0 + 0.08 + (arc.a1 - arc.a0 - 0.16) * (k / (shrubCount - 1));
            var sr = (innerR + outerR) * 0.5 + ((k % 2 === 0) ? -0.14 : 0.14);
            var rad = 0.42 + (k % 3) * 0.08;
            var bush = new THREE.Mesh(
              new THREE.IcosahedronGeometry(rad, 0),
              (k + idx) % 2 === 0 ? MAT.shrubDark : MAT.shrubMid
            );
            bush.scale.set(1.15, 0.78, 1.05);
            bush.position.set(gx(cx + Math.cos(ak) * sr), 0.52, gz(cz + Math.sin(ak) * sr));
            bush.castShadow = true;
            g.add(bush);
            if (k % 2 === 1) {
              var bloom = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.14, 0),
                idx % 2 === 0 ? MAT.flowerYellow : MAT.flowerPink
              );
              bloom.position.set(gx(cx + Math.cos(ak) * (sr + 0.1)), 0.80, gz(cz + Math.sin(ak) * (sr - 0.08)));
              g.add(bloom);
            }
          }
        });

        // 1C. 環池觀景休閒椅（3 組）＋ 低矮景觀燈柱（4 座），位於廣場內側 r=6.6m、高於廣場鋪面 0.07m
        [0.62, 2.05, 5.45].forEach(function (ang) {
          var bx = cx + Math.cos(ang) * 6.55;
          var bz = cz + Math.sin(ang) * 6.55;
          var bGrp = new THREE.Group();
          bGrp.position.set(gx(bx), 0.075, gz(bz));
          bGrp.rotation.y = -ang + Math.PI / 2;
          var seat = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.07, 0.48), MAT.benchWood);
          seat.position.y = 0.44;
          seat.castShadow = true;
          bGrp.add(seat);
          var back = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.34, 0.06), MAT.benchWood);
          back.position.set(0, 0.68, 0.21);
          back.rotation.x = 0.16;
          back.castShadow = true;
          bGrp.add(back);
          [-0.68, 0.68].forEach(function (lx) {
            var leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.42), MAT.ironDark);
            leg.position.set(lx, 0.21, 0);
            bGrp.add(leg);
          });
          g.add(bGrp);
        });

        [1.25, 2.65, 3.85, 5.95].forEach(function (ang) {
          var px = cx + Math.cos(ang) * 7.62;
          var pz = cz + Math.sin(ang) * 7.62;
          addCyl(g, 0.065, 0.08, 0.72, 10, px, 0.43, pz, MAT.ironDark, true);
          addCyl(g, 0.07, 0.07, 0.16, 10, px, 0.85, pz, MAT.bollardGlow, false);
          addCyl(g, 0.10, 0.10, 0.05, 10, px, 0.95, pz, MAT.ironDark, false);
        });

        // 1D. 東南踏石步道（接連廣場東南緣與草地生態角，y=0.09 避開 plazaDisk 頂面 0.07）
        for (var st = 0; st < 7; st++) {
          var t = st / 6;
          var sx = cx + 6.4 + t * 5.2;
          var sz = cz + 5.6 + Math.sin(t * Math.PI) * 1.15 + t * 2.2;
          var stone = addCyl(g, 0.44, 0.48, 0.07, 7, sx, 0.095, sz, MAT.stepStone, false);
          stone.scale.set(1.22, 1.0, 0.88);
          stone.rotation.y = st * 0.45;
        }

        // 1E. A1-1 標註之陰井(A) 鑄鐵檢修孔位置（位於水池東北與北側排水銜接點）
        [[cx + 7.2, cz - 7.8], [cx - 4.8, cz - 8.6]].forEach(function (pt) {
          addBox(g, 0.68, 0.04, 0.68, pt[0], 0.085, pt[1], MAT.curbStone, false, true);
          addCyl(g, 0.24, 0.24, 0.05, 12, pt[0], 0.095, pt[1], MAT.scupper, false);
        });

        registerMarker({
          id: 'arch-se-pond',
          subLayerId: 'se-eco-pond',
          title: '東南生態水池景觀區（梅花噴水池）',
          category: '建築與景觀',
          rx: cx,
          y: 1.5,
          rz: cz,
          year: '99-103',
          blueprintCode: 'ARCH-A1-1',
          blueprintPath: '',
          specs: {
            圓形廣場半徑: '8.0 m（連鎖磚鋪面）',
            生態強化內容: '4 段弧形花台、水生荷葉／蘆葦、3 組觀景椅、4 座景觀燈、踏石步道',
            排水銜接: 'A1-1 標註陰井(A) ×2 處、Ø30cm 水泥排水管銜接',
            座標參考: 'rx=' + cx.toFixed(1) + ', rz=' + cz.toFixed(1)
          }
        });
      })();

      // =======================================================================
      // 2. 南向立面深遮陽格柵與水平飾帶 (south-facade) — 依 A3-p9 立面語彙對齊主校舍
      // =======================================================================
      (function buildSouthFacade() {
        var g = makeSubGroup('south-facade', 'ArchMain_SouthFacade');
        var southEdgeZ = GRID_Z.B + 0.20; // 11.05m：位於既設馬賽克飾帶 (10.88m) 外側，零重疊

        // 2A. 仿抿石子／斬石子水平飾帶（A3-p9：「水平帶及牆頭收邊可採用抿石子或斬石子」）
        // 避開穿堂 (54..63) 1F 入口與 3F 斜向大露台 (42.3..66.5)
        var bandSegs2F = [[9.0, 53.5], [64.0, 72.0]];
        bandSegs2F.forEach(function (seg) {
          addBox(g, seg[1] - seg[0], 0.16, 0.10, (seg[0] + seg[1]) * 0.5, ELEV.F2 - 0.18, southEdgeZ, MAT.washedStone, false, true);
        });
        var bandSegs3F = [[9.0, 42.2], [66.6, 72.0]];
        bandSegs3F.forEach(function (seg) {
          addBox(g, seg[1] - seg[0], 0.16, 0.10, (seg[0] + seg[1]) * 0.5, ELEV.F3 - 0.18, southEdgeZ, MAT.washedStone, false, true);
        });

        // 2B. 走廊上方垂直深遮陽格柵鰭片（2F、3F 跨間 ②–⑦，避開 WF4 實體豎牆 X=13.5,22.5,31.5,40.5,49.5,67.5）
        function addLouverBay(x0, x1, yTop, dropH, count, zPos, mat) {
          // 上方水平收邊鋁框
          addBox(g, x1 - x0, 0.08, 0.22, (x0 + x1) * 0.5, yTop, zPos, MAT.trimRail, false, false);
          var span = x1 - x0;
          for (var i = 0; i < count; i++) {
            var fx = x0 + (i + 0.5) * (span / count);
            addBox(g, 0.055, dropH, 0.24, fx, yTop - dropH * 0.5, zPos, mat, true, false);
          }
        }

        // 2F 南向遮陽格柵（跨間 ②–③, ③–④, ④–⑤, ⑤–⑥, ⑥–⑦，避開 WF4 1.02m 豎牆中心）
        var bayPairs = [
          [9.5, 12.8], [14.2, 17.5],
          [18.5, 21.8], [23.2, 26.5],
          [27.5, 30.8], [32.2, 35.5],
          [36.5, 39.8], [41.2, 44.5],
          [45.5, 48.8], [50.2, 53.4],
          [64.2, 66.8], [68.2, 71.5]
        ];
        bayPairs.forEach(function (pair) {
          addLouverBay(pair[0], pair[1], ELEV.F3 - 0.24, 0.62, 6, 11.16, MAT.finBronze);
        });
        // 3F 西半段 ②–⑤ 深遮陽格柵（X=9..42，避開 3F 斜向大露台 X=42.3..66.5）
        bayPairs.slice(0, 8).forEach(function (pair) {
          if (pair[1] <= 42.0) {
            addLouverBay(pair[0], pair[1], ELEV.RF - 0.12, 0.58, 6, 11.16, MAT.finBronze);
          }
        });

        // 2C. 西側深遮陽大棚架下緣水平遮陽百葉（GRID_Z.A = 15.75，對齊 ②–⑤ 軸線柱間 X=9..36）
        // 西斜棚南緣底高約 13.75m，故百葉置於 y=13.05..13.55m，高於 3F 視線、無柱體衝突
        [[9.45, 17.55], [18.45, 26.55], [27.45, 35.55]].forEach(function (seg) {
          var len = seg[1] - seg[0];
          var mx = (seg[0] + seg[1]) * 0.5;
          // 三層水平遮陽葉片（A3-p9 深遮陽語彙）
          [13.08, 13.28, 13.48].forEach(function (ly) {
            var blade = addBox(g, len, 0.045, 0.36, mx, ly, GRID_Z.A, MAT.finTerracotta, true, false);
            blade.rotation.x = 0.28;
          });
          // 兩端垂直吊架（接棚架鋼樑）
          [-len * 0.42, 0, len * 0.42].forEach(function (dx) {
            addBox(g, 0.06, 0.72, 0.06, mx + dx, 13.38, GRID_Z.A, MAT.trimRail, false, false);
          });
        });

        // 2D. 軸線 ②–⑤ 柱腳暖色丁掛磚基座飾環（A3-p9：「外牆基座採用暖色丁掛磚」）
        [9, 18, 27, 36].forEach(function (cx) {
          addCyl(g, 0.36, 0.38, 1.05, 14, cx, 0.525, GRID_Z.A, MAT.finTerracotta, false);
          addCyl(g, 0.38, 0.38, 0.08, 14, cx, 1.09, GRID_Z.A, MAT.washedStone, false);
        });

        // 2E. 3F 南側走廊露台景觀花槽飾帶（貼欄杆內側，X=10.5..40.5，每間距一組）
        [11.2, 20.2, 29.2, 38.2].forEach(function (px) {
          addBox(g, 1.85, 0.28, 0.32, px, ELEV.F3 + 0.14, 10.60, MAT.washedStone, false, true);
          addBox(g, 1.72, 0.16, 0.22, px, ELEV.F3 + 0.30, 10.60, MAT.shrubMid, false, false);
        });

        registerMarker({
          id: 'arch-south-facade',
          subLayerId: 'south-facade',
          title: '南向立面深遮陽格柵與抿石子飾帶',
          category: '建築立面',
          rx: 22.5,
          y: ELEV.F3 + 1.2,
          rz: GRID_Z.A,
          year: '99-103',
          blueprintCode: 'A3-p9',
          blueprintPath: '',
          specs: {
            設計語彙: '先期規劃報告書 p.9 深遮陽節能原則（註：量體以竣工圖 A1-1~A1-3 直線 10 跨為準）',
            立面構件: '2F/3F 垂直鋁格柵遮陽鰭片、GRID_Z.A 水平深遮陽三葉百葉、仿抿石子水平飾帶',
            基座材質: '暖色丁掛磚色系柱腳飾環（軸線 ②–⑤）'
          }
        });
      })();

      // =======================================================================
      // 3. 待辦需求：屋頂防水評估參考（未施作）(roof-waterproof) — 114.12 需求評估資料
      //    註：CASE-E 實際結算驗收僅含教室 6 間及司令台粉刷，不含屋頂防水。
      // =======================================================================
      (function buildRoofWaterproof() {
        var g = makeSubGroup('roof-waterproof', 'ArchMain_RoofWaterproof');
        // index.html 主屋頂 RC 板頂高 = ELEV.RF + 0.24 = 12.84m，故防水層設於 12.865m 杜絕 z-fighting
        var yDeck = ELEV.RF + 0.265; // 12.865m

        // 依 屋頂防水評估圖說：總長 5433 cm (X=0..54.33)，面積 527 m²
        // (1) 西端全幅區 ①–②（967 cm），閃避屋頂檢修孔 X=8.48, Z=6.75
        addBox(g, 7.60, 0.03, 10.42, 4.05, yDeck, 5.42, MAT.wpMembrane, false, true);
        addBox(g, 1.55, 0.03, 5.85, 8.62, yDeck, 3.13, MAT.wpMembrane, false, true);
        addBox(g, 1.55, 0.03, 3.25, 8.62, yDeck, 9.02, MAT.wpMembrane, false, true);
        // 檢修孔防水收邊框（高起 0.14m，對應第 2 頁現況照片）
        addBox(g, 1.05, 0.16, 0.09, 8.48, yDeck + 0.08, 6.26, MAT.wpUpturn, false, true);
        addBox(g, 1.05, 0.16, 0.09, 8.48, yDeck + 0.08, 7.24, MAT.wpUpturn, false, true);
        addBox(g, 0.09, 0.16, 1.06, 8.00, yDeck + 0.08, 6.75, MAT.wpUpturn, false, true);
        addBox(g, 0.09, 0.16, 1.06, 8.96, yDeck + 0.08, 6.75, MAT.wpUpturn, false, true);

        // (2) 中西段北側露空條帶 ②–⑤（2662 cm，位於西斜棚架北緣 Z=5.95 以北）
        addBox(g, 26.62, 0.03, 5.60, 22.71, yDeck, 3.00, MAT.wpMembrane, false, true);
        // (3) 中段全幅區 ⑤–⑦（1867 cm，延伸至穿堂西側）
        addBox(g, 18.02, 0.03, 10.42, 45.03, yDeck, 5.42, MAT.wpMembrane, false, true);

        // 防水分區收邊縫線
        [9.42, 36.02, 54.04].forEach(function (sx) {
          var lenZ = sx > 9.0 && sx < 37.0 ? 5.65 : 10.44;
          var cz = sx > 9.0 && sx < 37.0 ? 3.00 : 5.42;
          addBox(g, 0.09, 0.04, lenZ, sx, yDeck + 0.015, cz, MAT.wpSeam, false, false);
        });

        // 女兒牆上翻捲高 30cm 防水收頭（002 詳圖標註：角隅處鋪貼聚酯纖織布＋上翻捲高 30cm）
        addBox(g, 53.95, 0.30, 0.08, 27.10, yDeck + 0.14, 0.15, MAT.wpUpturn, false, true); // 北側女兒牆
        addBox(g, 9.25, 0.30, 0.08, 4.78, yDeck + 0.14, 10.70, MAT.wpUpturn, false, true); // 南側西端
        addBox(g, 18.02, 0.30, 0.08, 45.03, yDeck + 0.14, 10.70, MAT.wpUpturn, false, true); // 南側中段
        addBox(g, 0.08, 0.30, 10.60, 0.20, yDeck + 0.14, 5.42, MAT.wpUpturn, false, true); // 西端女兒牆

        // 泄水坡向箭頭指示（對應平面圖北向 6 處、南向 3 處落水方向）
        function addDrainArrow(rx, rz, dirZ) {
          var arr = new THREE.Group();
          arr.position.set(gx(rx), yDeck + 0.032, gz(rz));
          var shaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 1.35), MAT.drainArrow);
          arr.add(shaft);
          var head = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.56, 3), MAT.drainArrow);
          head.rotation.x = dirZ < 0 ? -Math.PI / 2 : Math.PI / 2;
          head.position.z = dirZ * 0.85;
          head.scale.set(1.0, 1.0, 0.14);
          arr.add(head);
          g.add(arr);
        }
        // 北向排水箭頭（Z=1.6 -> 指向北側落水口）
        [4.5, 13.5, 22.5, 31.5, 40.5, 49.5].forEach(function (ax) {
          addDrainArrow(ax, 1.65, -1);
          // 北側女兒牆排水口（落水頭）
          addBox(g, 0.38, 0.18, 0.16, ax, yDeck + 0.09, 0.16, MAT.scupper, false, false);
        });
        // 南向排水箭頭（①–② 與 ⑤–⑦ 區域）
        [4.5, 41.0, 47.0, 51.5].forEach(function (ax) {
          addDrainArrow(ax, 9.15, 1);
          addBox(g, 0.38, 0.18, 0.16, ax, yDeck + 0.09, 10.68, MAT.scupper, false, false);
        });

        registerMarker({
          id: 'arch-roof-wp',
          subLayerId: 'roof-waterproof',
          title: '待辦需求：主校舍屋頂防水評估（未施作）',
          category: '待辦需求（未施作）',
          rx: 43.0,
          y: ELEV.RF + 0.9,
          rz: 5.4,
          year: '待辦需求',
          blueprintCode: 'REF-ROOF-WP',
          blueprintPath: '',
          specs: {
            執行狀態: '【待辦需求・尚未發包施作】依 114/12/04 現況照片與需求評估圖標示約 527 m²，僅供日後修繕規劃參考；CASE-E 實際結算驗收範圍僅為教室 6 間及司令台粉刷，不含屋頂防水。',
            評估範圍: '西端 967cm ＋ 北側條帶 2662cm ＋ 中段 1867cm（總長約 5433cm，評估約 527 m²）',
            建議工法: '素地清潔 → 底漆(第1道) → PU 單液中層(第2~3道) → 面層(第4~5道) → 1:3 水泥沙漿粉光',
            收邊參考: '角隅鋪貼聚酯纖織布，女兒牆上翻捲高 30 cm（已閃避西端 ①–② 屋頂檢修孔 X≈8.48, Z≈6.75）'
          }
        });
      })();

      // =======================================================================
      // 4. 1F 圖書館室內配置 (library-interior) — 依 CASE-K & A1-1
      //    空間：8-1 / 8-2 圖書室（③–⑤，X=18..36m，Z=0..7.85m，F1=+1.20m）
      //    避開 index.html 既設書架 (sx=[20.2..32.5], z=1.9) 與閱覽桌 (tx=[21.5..32.8], z=5.2)
      // =======================================================================
      (function buildLibraryInterior() {
        var g = makeSubGroup('library-interior', 'ArchMain_LibraryInterior');
        var yF = ELEV.F1;

        // 4A. 溫潤木紋地板飾面（高 0.025m 避開樓板 z-fighting）
        addBox(g, 17.55, 0.024, 7.35, 27.0, yF + 0.012, 3.92, MAT.libFloorWood, false, true);

        // 4B. 沿北牆／東牆／西牆高身木質書牆（對齊圖書館現況照片 p.3，避開南門 D16）
        function addBookWall(rx, rz, w, d, rows, alongX) {
          addBox(g, w, 1.92, d, rx, yF + 0.96, rz, MAT.libShelfWood, true, true);
          for (var r = 0; r < rows; r++) {
            var sy = yF + 0.36 + r * 0.36;
            var cnt = alongX ? Math.max(2, Math.floor(w / 0.52)) : Math.max(2, Math.floor(d / 0.52));
            for (var c = 0; c < cnt; c++) {
              var mat = MAT.bookColors[(r * 3 + c) % MAT.bookColors.length];
              if (alongX) {
                var bx = rx - w * 0.44 + (c / Math.max(1, cnt - 1)) * w * 0.88;
                addBox(g, 0.34, 0.24, 0.22, bx, sy, rz + (rz < 3.5 ? 0.14 : -0.14), mat, false, false);
              } else {
                var bz = rz - d * 0.44 + (c / Math.max(1, cnt - 1)) * d * 0.88;
                addBox(g, 0.22, 0.24, 0.34, rx + (rx < 27 ? 0.14 : -0.14), sy, bz, mat, false, false);
              }
            }
          }
        }
        // 北牆低中書牆（避開窗門高度感，沿內牆 X=19.2..34.8，分段避開軸線 ④ 柱）
        addBookWall(22.2, 0.46, 5.2, 0.36, 4, true);
        addBookWall(31.6, 0.46, 6.2, 0.36, 4, true);
        // 西牆書牆（X=18.36）與東牆展示書牆（X=35.62）
        addBookWall(18.36, 2.85, 0.36, 3.6, 4, false);
        addBookWall(35.62, 3.90, 0.36, 5.4, 4, false);

        // 4C. CASE-K 新增「造型沙發 × 2 組」（溫馨閱讀區，位於西側 ③–④ 跨間，避開既設書架與閱覽桌）
        function addModularSofaSet(cx, cz, rotY, seatMat) {
          var sg = new THREE.Group();
          sg.position.set(gx(cx), yF + 0.024, gz(cz));
          sg.rotation.y = rotY;
          // L 形模組底座與背靠
          var b1 = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.38, 0.72), seatMat);
          b1.position.set(0, 0.19, 0); b1.castShadow = true; sg.add(b1);
          var bk1 = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.38, 0.18), seatMat);
          bk1.position.set(0, 0.56, -0.27); bk1.castShadow = true; sg.add(bk1);
          var b2 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.38, 1.15), seatMat);
          b2.position.set(-0.59, 0.19, 0.935); b2.castShadow = true; sg.add(b2);
          var bk2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.38, 1.15), seatMat);
          bk2.position.set(-0.86, 0.56, 0.935); bk2.castShadow = true; sg.add(bk2);
          // 圓形小茶几
          var ct = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.38, 14), MAT.tableTop);
          ct.position.set(0.36, 0.19, 0.95); ct.castShadow = true; sg.add(ct);
          g.add(sg);
        }
        addModularSofaSet(20.1, 3.65, 0.15, MAT.sofaSage);
        addModularSofaSet(24.2, 3.72, -0.25, MAT.sofaCoral);

        // 4D. 借還書服務櫃台（位於入口 D16 東側，保留雙開門 X=18.3..20.1 暢通）
        addBox(g, 2.25, 0.92, 0.68, 22.0, yF + 0.48, 6.85, MAT.deskWhite, true, true);
        addBox(g, 2.35, 0.06, 0.78, 22.0, yF + 0.96, 6.85, MAT.tableTop, false, false);
        addBox(g, 0.46, 0.32, 0.05, 22.4, yF + 1.15, 6.82, MAT.monitorDark, false, false);

        // 4E. 新書展示架（中線區隔溫馨閱讀區與多元運用區，X=27.2, Z=3.85）
        addBox(g, 0.58, 1.15, 1.95, 27.2, yF + 0.59, 3.85, MAT.libShelfWood, true, true);
        addBox(g, 0.64, 0.05, 2.02, 27.2, yF + 1.18, 3.85, MAT.tableTop, false, false);

        // 4F. CASE-K 新增「折合桌 120×60cm × 3 張」與黃色塑鋼椅（配置於東側多元運用區，規格總數 36 張）
        [28.7, 31.2, 33.7].forEach(function (tx) {
          addBox(g, 1.20, 0.05, 0.60, tx, yF + 0.74, 6.55, MAT.tableTop, true, true);
          addBox(g, 0.05, 0.72, 0.52, tx - 0.50, yF + 0.38, 6.55, MAT.ironDark, false, false);
          addBox(g, 0.05, 0.72, 0.52, tx + 0.50, yF + 0.38, 6.55, MAT.ironDark, false, false);
          // 每桌兩側擺放黃色塑鋼椅（呼應現況照片黃色塑鋼椅語彙）
          [-0.32, 0.32].forEach(function (dx) {
            [-0.48, 0.48].forEach(function (dz) {
              addBox(g, 0.36, 0.05, 0.36, tx + dx, yF + 0.44, 6.55 + dz, MAT.chairYellow, false, false);
              addBox(g, 0.34, 0.30, 0.04, tx + dx, yF + 0.61, 6.55 + dz + (dz > 0 ? 0.16 : -0.16), MAT.chairYellow, false, false);
            });
          });
        });
        // 既設閱覽桌旁黃色塑鋼椅（TX=[21.5,24.8,29.2,32.8], Z=5.2，避開桌體 Z=4.70..5.70）
        [21.5, 24.8, 29.2, 32.8].forEach(function (tx) {
          [-0.45, 0.45].forEach(function (dx) {
            [-0.68, 0.68].forEach(function (dz) {
              addBox(g, 0.36, 0.05, 0.36, tx + dx, yF + 0.44, 5.2 + dz, MAT.chairYellow, false, false);
            });
          });
        });

        // 4G. CASE-K 新增「輕鋼架 LED 燈組 × 4 組」與「投射燈組 × 3 組」（吊掛於 y=F1+3.46=4.66m）
        [20.8, 24.8, 29.2, 33.2].forEach(function (lx) {
          addBox(g, 0.65, 0.05, 1.25, lx, yF + 3.46, 3.9, MAT.ledPanel, false, false);
        });
        [21.5, 27.0, 32.5].forEach(function (rx) {
          addBox(g, 3.4, 0.06, 0.08, rx, yF + 3.48, 1.25, MAT.spotBlack, false, false);
          [-1.1, 0, 1.1].forEach(function (dx) {
            addCyl(g, 0.06, 0.075, 0.16, 8, rx + dx, yF + 3.36, 1.25, MAT.spotBlack, false);
          });
        });

        registerMarker({
          id: 'arch-library-115',
          subLayerId: 'library-interior',
          title: '1F 圖書館設備與空間整修 (8-1 / 8-2)',
          category: '室內整修',
          rx: 27.0,
          y: yF + 2.2,
          rz: 3.9,
          year: '115',
          blueprintCode: 'CASE-K-LIB',
          blueprintPath: '',
          specs: {
            空間範圍: '主校舍 1F 軸線 ③–⑤（8-1 / 8-2 圖書室，合併 2 跨 18m × 7.85m）',
            整修設備: '造型沙發 ×2 組、輕鋼架 LED 燈組 ×4 組、投射燈組 ×3 組、折合桌 120×60cm ×3 張、塑鋼椅 ×36 張',
            空間分區: '西側溫馨閱讀區（沙發組）、中線新書展示架、東側多元運用與閱覽區'
          }
        });
      })();

      // =======================================================================
      // 5. 3F 專科教室群與東側廁所索引 (specialist-rooms)
      //    CASE-B 生科教室 + 資源／理化／資訊／藝術 + CASE-D 廁所標註
      //    註：index.html 已有 buildEastRenovatedRestroom，本層於廁所外緣僅設非重疊標記
      // =======================================================================
      (function buildSpecialistRooms() {
        var g = makeSubGroup('specialist-rooms', 'ArchMain_SpecialistRooms');
        var yF = ELEV.F3; // 8.80m

        // 5A. 2-5 資源班教室 (X=9.0..15.6m)
        var rug = addBox(g, 2.35, 0.025, 2.05, 12.6, yF + 0.015, 6.25, MAT.rugBlue, false, true);
        rug.receiveShadow = true;
        addCyl(g, 0.62, 0.62, 0.06, 14, 12.6, yF + 0.56, 6.25, MAT.tableTop, true);
        addCyl(g, 0.14, 0.22, 0.52, 10, 12.6, yF + 0.28, 6.25, MAT.ironDark, false);
        addBox(g, 0.45, 0.85, 2.20, 15.22, yF + 0.44, 3.85, MAT.rackWood, false, true);

        // 5B. 2-4 理化實驗室 (X=15.6..27.0m)
        // 示範實驗台水槽與排風設備飾件（貼儲藏室東側，避開既有實驗桌 X=[19.2,21.8,24.4]）
        addBox(g, 0.72, 0.90, 2.65, 17.65, yF + 0.45, 3.90, MAT.labTeal, true, true);
        addBox(g, 0.78, 0.06, 2.72, 17.65, yF + 0.92, 3.90, MAT.monitorDark, false, false);
        // 安全緊急沖淋／洗眼站（北側角落）
        addCyl(g, 0.04, 0.04, 2.15, 8, 17.95, yF + 1.08, 0.85, MAT.safetyYellow, false);
        addCyl(g, 0.18, 0.12, 0.08, 10, 17.95, yF + 2.18, 0.85, MAT.safetyYellow, false);
        // 上方懸吊實驗電源槽
        [19.2, 21.8, 24.4].forEach(function (lx) {
          addBox(g, 0.22, 0.10, 4.6, lx, yF + 2.85, 3.85, MAT.rackSteel, false, false);
        });

        // 5C. 2-3 生科教室 (X=27.0..36.0m) — 依 CASE-B 專科教室設計簡報
        // 訂製角鋼櫃 × 6 組（沿北牆 4 組 + 西牆 2 組，避開門窗通道）
        function addAngleSteelRack(rx, rz, w, d) {
          var rg = new THREE.Group();
          rg.position.set(gx(rx), yF, gz(rz));
          [[-w / 2 + 0.03, -d / 2 + 0.03], [w / 2 - 0.03, -d / 2 + 0.03], [-w / 2 + 0.03, d / 2 - 0.03], [w / 2 - 0.03, d / 2 - 0.03]].forEach(function (p) {
            var post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.92, 0.05), MAT.rackSteel);
            post.position.set(p[0], 0.96, p[1]);
            rg.add(post);
          });
          [0.25, 0.78, 1.32, 1.86].forEach(function (hy) {
            var shelf = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), MAT.rackWood);
            shelf.position.y = hy;
            shelf.castShadow = true;
            rg.add(shelf);
          });
          g.add(rg);
        }
        [28.5, 30.2, 32.8, 34.5].forEach(function (rx) { addAngleSteelRack(rx, 0.56, 1.25, 0.48); });
        [2.2, 5.5].forEach(function (rz) { addAngleSteelRack(27.55, rz, 0.48, 1.25); });

        // 上方懸吊機具電源捲線盤／軌槽（對應 CASE-B 線路工程，懸於既有工作桌上方）
        [29.8, 32.6, 34.6].forEach(function (wx) {
          addBox(g, 0.14, 0.10, 4.8, wx, yF + 2.75, 3.9, MAT.safetyYellow, false, false);
          addCyl(g, 0.14, 0.14, 0.12, 10, wx, yF + 2.55, 3.9, MAT.safetyRed, false);
        });
        // 緊急安全器材與緊急斷電盤（貼西牆南側入口內旁）
        addBox(g, 0.12, 0.72, 0.48, 27.22, yF + 1.48, 6.72, MAT.safetyRed, false, false);
        addBox(g, 0.14, 0.22, 0.24, 27.23, yF + 1.56, 6.72, MAT.safetyYellow, false, false);

        // 5D. 2-2 資訊教室 (X=36.0..45.0m)
        // 於既有電腦桌上方 (yF + 0.72m) 放置雙螢幕低多邊形設備，並於西北角設網路交換機機櫃
        [38.4, 40.2, 42.0, 43.9].forEach(function (dx) {
          [1.9, 3.9, 5.9].forEach(function (dz) {
            addBox(g, 0.08, 0.36, 0.56, dx + 0.14, yF + 0.92, dz, MAT.monitorDark, false, false);
            addBox(g, 0.03, 0.28, 0.48, dx + 0.10, yF + 0.92, dz, MAT.monitorScreen, false, false);
          });
        });
        addBox(g, 0.62, 1.85, 0.62, 36.52, yF + 0.925, 0.68, MAT.monitorDark, true, true);
        addBox(g, 0.04, 1.15, 0.42, 36.84, yF + 1.05, 0.68, MAT.monitorScreen, false, false);

        // 5E. 2-1 藝術教室 (X=45.0..54.0m)
        // 靠南窗木質畫架 × 4 座、東牆作品展示架
        [46.8, 48.6, 50.4, 52.2].forEach(function (ex) {
          var easel = new THREE.Group();
          easel.position.set(gx(ex), yF, gz(6.78));
          var lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.58, 0.05), MAT.rackWood);
          lLeg.position.set(-0.22, 0.78, 0); lLeg.rotation.z = -0.14; easel.add(lLeg);
          var rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.58, 0.05), MAT.rackWood);
          rLeg.position.set(0.22, 0.78, 0); rLeg.rotation.z = 0.14; easel.add(rLeg);
          var cv = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.03), MAT.canvasWhite);
          cv.position.set(0, 1.12, -0.05); cv.rotation.x = -0.12; easel.add(cv);
          g.add(easel);
        });
        addBox(g, 0.44, 1.75, 4.4, 53.55, yF + 0.875, 3.85, MAT.libShelfWood, true, true);

        // 註冊 3F 專科教室標記點
        var roomMarkers = [
          {
            id: 'arch-3f-resource',
            title: '3F 2-5 資源班教室',
            rx: 12.3, y: yF + 2.0, rz: 3.9,
            year: '99-103', blueprintCode: 'ARCH-A1-3',
            blueprintPath: '',
            specs: { 跨間範圍: '軸線 ②–③（X=9.0~15.6m，寬 6.60m）', 空間功能: '個別化教學與小組諮商角', 高程: '3FL +8.80m' }
          },
          {
            id: 'arch-3f-lab',
            title: '3F 2-4 生物理化實驗室',
            rx: 21.5, y: yF + 2.0, rz: 3.9,
            year: '99-103', blueprintCode: 'ARCH-A1-3',
            blueprintPath: '',
            specs: { 跨間範圍: '軸線 ③–④（X=15.6~27.0m，含雙儲藏室）', 配備重點: '實驗工作台、示範水槽、緊急沖淋洗眼站、懸吊電源槽', 高程: '3FL +8.80m' }
          },
          {
            id: 'arch-3f-maker',
            title: '3F 2-3 生科教室（CASE-B 整修）',
            rx: 31.5, y: yF + 2.0, rz: 3.9,
            year: '112', blueprintCode: 'CASE-B',
            blueprintPath: '',
            specs: { 跨間範圍: '軸線 ④–⑤（X=27.0~36.0m，原音樂教室改設）', 整修項目: '工作桌 ×6、訂製角鋼櫃 ×6 組、線路捲線盤、緊急安全器材與斷電盤', 高程: '3FL +8.80m' }
          },
          {
            id: 'arch-3f-it',
            title: '3F 2-2 資訊教室',
            rx: 40.5, y: yF + 2.0, rz: 3.9,
            year: '99-103', blueprintCode: 'ARCH-A1-3',
            blueprintPath: '',
            specs: { 跨間範圍: '軸線 ⑤–⑥（X=36.0~45.0m）', 配備重點: '電腦工作桌與網路機櫃、空調冷卻', 高程: '3FL +8.80m' }
          },
          {
            id: 'arch-3f-art',
            title: '3F 2-1 藝術教室',
            rx: 49.5, y: yF + 2.0, rz: 3.9,
            year: '99-103', blueprintCode: 'ARCH-A1-3',
            blueprintPath: '',
            specs: { 跨間範圍: '軸線 ⑥–⑦（X=45.0~54.0m，原美術教室）', 配備重點: '南向自然採光繪畫區、木質畫架、作品展示架', 高程: '3FL +8.80m' }
          }
        ];
        roomMarkers.forEach(function (rm) {
          registerMarker({
            id: rm.id, subLayerId: 'specialist-rooms', title: rm.title, category: '專科教室',
            rx: rm.rx, y: rm.y, rz: rm.rz, year: rm.year,
            blueprintCode: rm.blueprintCode, blueprintPath: rm.blueprintPath, specs: rm.specs
          });
        });

        // 5F. CASE-D 東側廁所整修工程 — 非重疊外部標註點（index.html 已含 buildEastRenovatedRestroom）
        [
          { id: 'arch-restroom-1f', title: '1F 20-4 東側荔枝廁所', y: ELEV.F1 + 1.8, label: '1F 荔枝主題廁所，銜接既有男女及無障礙隔間與馬槽式洗手台（詳見 B-09）' },
          { id: 'arch-restroom-2f', title: '2F 20-5 東側性別友善廁所', y: ELEV.F2 + 1.8, label: '2F 性別友善廁所規劃，含獨立高隱私隔間（210cm 隔板）與雙側通風採光' },
          { id: 'arch-restroom-3f', title: '3F 20-6 東側鳳梨廁所', y: ELEV.F3 + 1.8, label: '3F 鳳梨主題廁所，比照 1F 剖面 G-G 更新壁地磚與馬槽式洗手台' }
        ].forEach(function (rr) {
          registerMarker({
            id: rr.id,
            subLayerId: 'specialist-rooms',
            title: rr.title,
            category: '廁所整修',
            rx: 79.85, // 置於東外牆外 0.8m，絕不與既有廁所幾何重疊
            y: rr.y,
            rz: 4.1,
            year: '115',
            blueprintCode: 'CASE-D-CHG1',
            blueprintPath: '',
            specs: {
              位置範圍: '主校舍東側 軸線 ⑨–⑩（X=72.0~79.05m，Z=0~7.85m）',
              整修重點: rr.label,
              細部標準: '1:3 水泥砂漿打底、弧形修邊條收尾、新設馬槽洗手台、隔間搗擺 H=210cm（含 115.09.15 第一次變更設計 H-01／2F 牆面泥作粉光調整）',
              備註: '本層僅加註非重疊圖說索引，既有 3D 廁所隔間由主程式 buildEastRenovatedRestroom 建置'
            }
          });
        });
      })();

      return root;
    }
  });
})();

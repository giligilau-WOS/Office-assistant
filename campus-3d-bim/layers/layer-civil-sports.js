/* ============================================================================
 * 示範國中 3D Digital Twin — 戶外土木、運動與景觀工程圖層 (113–116)
 * File: layers/layer-civil-sports.js
 * Contract: classic <script> IIFE, NO ES modules, UTF-8 without BOM.
 * Sub-layers:
 *   1. stage-115          司令台整修 (CASE-H, 細部設計圖說 B-01..B-09)
 *   2. air-quality-115    空品淨化區 (CASE-I, 細部設計圖說（方案對照版） B-03/06/07/08)
 *   3. road-115           道路與地坪整修 (CASE-G, 細部設計圖說 B-01/02/03)
 *   4. court-track-115    籃球場防撞墊與跑道整修 (CASE-F, 工程需求規範與防撞墊圖說)
 *   5. golf-113           高爾夫球練習場 (CASE-C, 中央廚房 2F 屋頂平台)
 *   6. track-preview-116  跑道及周邊整建規劃預覽 (CASE-L, defaultVisible: false)
 * ============================================================================ */
(function () {
  'use strict';

  window.XIPU_3D_LAYERS = window.XIPU_3D_LAYERS || [];

  var LAYER_ID = 'civil-sports';

  var BLUEPRINTS = [
    {
      code: 'CASE-H',
      title: '115年示範國中司令台整修工程 細部設計圖 (0915版 B-01~B-09)',
      year: '115',
      path: ''
    },
    {
      code: 'CASE-I-1027',
      title: '115年示範國中操場空品淨化區工程 細部設計圖 (1027減作核定版 140m²)',
      year: '115',
      path: ''
    },
    {
      code: 'CASE-I-1005',
      title: '115年示範國中操場南側及北側空品淨化區工程 細部設計圖 (1005原規劃 北370/南243m²)',
      year: '115',
      path: ''
    },
    {
      code: 'CASE-G',
      title: '115年示範國中道路地坪整修工程 細部設計圖 (0930版 B-01~B-03)',
      year: '115',
      path: ''
    },
    {
      code: 'CASE-F-SPEC',
      title: '115年度示範國中籃球場及跑道整修工程 工程需求書',
      year: '115',
      path: ''
    },
    {
      code: 'CASE-F-PAD',
      title: '115年度示範國中籃球場及跑道整修工程 防撞墊送審資料',
      year: '115',
      path: ''
    },
    {
      code: 'CASE-C',
      title: '示範國中高爾夫球練習場設備採購 需求規範書 (決標契約版・中央廚房2F廣場)',
      year: '113',
      path: ''
    },
    {
      code: 'CASE-L',
      title: '116年示範國中跑道及周邊設施整建工程 施工需求及補充說明書 (v1初稿)',
      year: '116',
      path: ''
    }
  ];

  // Helper: create standard material with optional polygonOffset
  function mat(THREE, color, opts) {
    var o = Object.assign({ color: color, roughness: 0.72, metalness: 0.05 }, opts || {});
    return new THREE.MeshStandardMaterial(o);
  }

  function addBox(THREE, grp, w, h, d, x, y, z, material, cast) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = cast !== false;
    m.receiveShadow = true;
    grp.add(m);
    return m;
  }

  // Helper: small floating badge sprite (no external image needed)
  function makeLabelSprite(THREE, text, bg, fg, scaleW, scaleH) {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 96;
    var g = c.getContext('2d');
    g.fillStyle = bg || 'rgba(15,23,42,0.88)';
    g.beginPath();
    if (g.roundRect) {
      g.roundRect(8, 8, 240, 80, 18);
    } else {
      g.rect(8, 8, 240, 80);
    }
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.65)';
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = fg || '#ffffff';
    g.font = 'bold 38px "Microsoft JhengHei", "PingFang TC", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 128, 49);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(scaleW || 1.6, scaleH || 0.6, 1);
    return sp;
  }

  // Helper: scenic mural matching real CASE-H mural (佛光山大佛 on East/Left + 斜張橋 center + 舊鐵橋 on West/Right, ZERO text)
  function makeStageMuralTexture(THREE) {
    var c = document.createElement('canvas');
    c.width = 1024;
    c.height = 420;
    var g = c.getContext('2d');
    // Soft sky gradient
    var sky = g.createLinearGradient(0, 0, 0, 270);
    sky.addColorStop(0, '#4f9fd9');
    sky.addColorStop(0.58, '#9ad1f2');
    sky.addColorStop(1, '#e7f4fc');
    g.fillStyle = sky;
    g.fillRect(0, 0, 1024, 420);
    // Gentle clouds (no text, no oversized banner)
    g.fillStyle = 'rgba(255,255,255,0.78)';
    [[145, 76, 36], [182, 68, 28], [214, 78, 24], [610, 66, 34], [648, 60, 26], [855, 86, 30]].forEach(function (p) {
      g.beginPath(); g.arc(p[0], p[1], p[2], 0, Math.PI * 2); g.fill();
    });
    // Distant layered mountains
    g.fillStyle = '#89b79f';
    g.beginPath(); g.moveTo(0, 250);
    g.quadraticCurveTo(150, 138, 340, 205);
    g.quadraticCurveTo(540, 128, 745, 198);
    g.quadraticCurveTo(900, 148, 1024, 195);
    g.lineTo(1024, 420); g.lineTo(0, 420); g.closePath(); g.fill();
    // River water (高屏溪)
    var riv = g.createLinearGradient(0, 268, 0, 420);
    riv.addColorStop(0, '#6bb8de');
    riv.addColorStop(1, '#377fad');
    g.fillStyle = riv;
    g.fillRect(0, 274, 1024, 146);
    // Left lush hillside behind Fo Guang Shan Buddha (佛光山大佛山坡)
    g.fillStyle = '#5c9c4e';
    g.beginPath(); g.moveTo(0, 310);
    g.quadraticCurveTo(120, 200, 290, 245);
    g.quadraticCurveTo(360, 265, 420, 308);
    g.lineTo(0, 340); g.closePath(); g.fill();
    // Fo Guang Shan Memorial Hall pagodas & seated golden Buddha (East / Left side)
    // Tiered white/ivory main base terrace
    g.fillStyle = '#efe7d4';
    g.fillRect(105, 224, 152, 24);
    g.fillStyle = '#d4b884';
    g.fillRect(122, 206, 118, 18);
    g.fillStyle = '#c58f36';
    g.fillRect(138, 192, 86, 14);
    // Seated golden Buddha silhouette (lotus pedestal + torso + shoulders + head + ushnisha)
    g.fillStyle = '#d9a42a';
    g.beginPath(); g.ellipse(181, 186, 34, 12, 0, 0, Math.PI * 2); g.fill(); // lotus base
    g.beginPath(); g.moveTo(148, 182);
    g.quadraticCurveTo(150, 146, 165, 134);
    g.lineTo(197, 134);
    g.quadraticCurveTo(212, 146, 214, 182);
    g.closePath(); g.fill(); // torso & crossed knees
    g.beginPath(); g.arc(181, 117, 17, 0, Math.PI * 2); g.fill(); // head
    g.beginPath(); g.arc(181, 99, 7, 0, Math.PI * 2); g.fill(); // ushnisha
    g.fillStyle = '#f2c95a';
    g.beginPath(); g.arc(177, 114, 6, 0, Math.PI * 2); g.fill(); // subtle sunlight highlight
    // Flanking small pagodas along Buddha avenue
    [[74, 218], [94, 228], [268, 228], [288, 218]].forEach(function (pg) {
      g.fillStyle = '#e8dfc9';
      g.fillRect(pg[0] - 6, pg[1] + 6, 12, 22);
      g.fillStyle = '#c99335';
      g.beginPath(); g.moveTo(pg[0] - 9, pg[1] + 7); g.lineTo(pg[0], pg[1] - 4); g.lineTo(pg[0] + 9, pg[1] + 7); g.closePath(); g.fill();
    });
    // Center: Cable-stayed bridge (高屏溪斜張橋) crossing river
    g.fillStyle = '#e6ecf2';
    g.fillRect(280, 270, 410, 8);
    // Iconic slanted single white A-pylon
    g.strokeStyle = '#ffffff';
    g.lineWidth = 11;
    g.beginPath(); g.moveTo(492, 306); g.lineTo(468, 88); g.stroke();
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(466, 286); g.lineTo(468, 88); g.stroke();
    g.lineWidth = 2.6;
    g.strokeStyle = 'rgba(255,255,255,0.92)';
    for (var k = 0; k < 7; k++) {
      g.beginPath(); g.moveTo(470, 104 + k * 14); g.lineTo(315 + k * 23, 271); g.stroke();
      g.beginPath(); g.moveTo(472, 104 + k * 14); g.lineTo(665 - k * 24, 271); g.stroke();
    }
    // Right side (West): Kaoping Old Iron Bridge (高屏舊鐵橋) arched steel trusses
    g.fillStyle = '#536270';
    g.fillRect(635, 266, 385, 6);
    g.strokeStyle = '#5f6f7e';
    g.lineWidth = 4;
    for (var i = 0; i < 4; i++) {
      var bx = 640 + i * 94;
      g.beginPath();
      g.moveTo(bx, 269);
      g.quadraticCurveTo(bx + 47, 206, bx + 94, 269);
      g.stroke();
      // Vertical truss web members
      g.lineWidth = 2;
      for (var t = 1; t < 4; t++) {
        var tx = bx + t * 23.5;
        g.beginPath(); g.moveTo(tx, 268); g.lineTo(tx, 224 + Math.abs(t - 2) * 14); g.stroke();
      }
      g.lineWidth = 4;
      // Masonry pier
      g.fillStyle = '#9aa3ab';
      g.fillRect(bx - 4, 269, 9, 28);
    }
    // Foreground lush green riverbanks & golden-green meadow foliage
    g.fillStyle = '#4e9644';
    g.beginPath(); g.moveTo(0, 355);
    g.quadraticCurveTo(210, 304, 460, 356);
    g.quadraticCurveTo(735, 308, 1024, 344);
    g.lineTo(1024, 420); g.lineTo(0, 420); g.closePath(); g.fill();
    g.fillStyle = '#7db04c';
    g.beginPath(); g.moveTo(0, 386);
    g.quadraticCurveTo(280, 348, 560, 390);
    g.quadraticCurveTo(800, 356, 1024, 384);
    g.lineTo(1024, 420); g.lineTo(0, 420); g.closePath(); g.fill();
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Helper: air-quality purification interpretive sign canvas texture (CASE-I B-08)
  function makeAirQualitySignTexture(THREE) {
    var c = document.createElement('canvas');
    c.width = 1000;
    c.height = 600;
    var g = c.getContext('2d');
    g.fillStyle = '#f8faf5';
    g.fillRect(0, 0, 1000, 600);
    // Top green bar
    g.fillStyle = '#2d7a3e';
    g.fillRect(0, 0, 1000, 96);
    g.fillStyle = '#ffffff';
    g.font = 'bold 34px "Microsoft JhengHei", "PingFang TC", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('高雄市空氣污染防制基金－空氣品質淨化區設置計畫', 500, 48);
    // Left eco sprout graphic
    g.fillStyle = '#79b842';
    g.beginPath(); g.ellipse(150, 310, 64, 34, -0.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(225, 290, 56, 30, 0.45, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3c8c33'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(192, 470); g.quadraticCurveTo(188, 360, 195, 310); g.stroke();
    g.fillStyle = '#6b4c32';
    g.beginPath(); g.ellipse(192, 478, 120, 42, 0, 0, Math.PI * 2); g.fill();
    // Table of project specs (zero PII)
    var rows = [
      ['基地名稱', '公立示範國民中學'],
      ['補助單位', '高雄市政府環境保護局'],
      ['承辦單位', '公立示範國民中學'],
      ['補助項目', '噴灑設施、草皮 140m²'],
      ['基地面積', '140 平方公尺（北區核定）'],
      ['設置年度', '115 年度']
    ];
    g.textAlign = 'left';
    rows.forEach(function (r, idx) {
      var ry = 148 + idx * 68;
      g.fillStyle = idx % 2 === 0 ? '#e6f3dc' : '#f1f8eb';
      g.fillRect(355, ry, 600, 56);
      g.strokeStyle = '#7ab25a';
      g.lineWidth = 2;
      g.strokeRect(355, ry, 600, 56);
      g.fillStyle = '#1f5a2e';
      g.font = 'bold 26px "Microsoft JhengHei", "PingFang TC", sans-serif';
      g.fillText(r[0], 376, ry + 29);
      g.fillStyle = '#1e293b';
      g.font = '26px "Microsoft JhengHei", "PingFang TC", sans-serif';
      g.fillText(r[1], 545, ry + 29);
    });
    g.strokeStyle = '#2d7a3e';
    g.lineWidth = 8;
    g.strokeRect(4, 4, 992, 592);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Helper: translucent golf net mesh texture (≤2.5cm grid look)
  function makeGolfNetTexture(THREE) {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(22, 82, 58, 0.16)';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(18, 60, 42, 0.72)';
    g.lineWidth = 2;
    for (var i = 0; i <= 128; i += 16) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Helper: stadium shape (matching index.html track orientation: X horizontal, shape Y = -dz)
  function buildStadiumShape(THREE, sh, r) {
    var sp = new THREE.Shape();
    sp.moveTo(-sh, -r);
    sp.lineTo(sh, -r);
    sp.absarc(sh, 0, r, -Math.PI / 2, Math.PI / 2, false);
    sp.lineTo(-sh, r);
    sp.absarc(-sh, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
    return sp;
  }

  // Helper: single raised sculpted 3D character texture for horizontal curved roof fascia (transparent bg, ZERO black box)
  // Real photo B-04 p.9: viewed from north track looking south, right-to-left = 司 (West -X) -> 令 (Center) -> 臺 (East +X)
  function makeStageCharTexture(THREE, ch, fillColor, strokeColor) {
    var c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 160, 160);
    g.font = 'bold 118px "DFKai-SB", "BiauKai", "Microsoft JhengHei", serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 8;
    g.lineJoin = 'round';
    g.strokeStyle = strokeColor || '#1e293b';
    g.strokeText(ch, 80, 82);
    g.fillStyle = fillColor || '#f1f5f9';
    g.fillText(ch, 80, 82);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Helper: smooth symmetric wavy podium projection (B-09 p.14 real photo)
  // Returns north (+outward) projection in meters for dx ∈ [-3.96, +3.96]
  function stageWaveProj(dx) {
    var t = Math.abs(dx) / 3.96;
    if (t >= 1) return 0;
    var env = Math.cos(Math.PI * t * 0.5);
    return env * env * (0.88 - 0.22 * (1 - Math.cos(Math.PI * 2 * t)));
  }

  // Helper: horizontal roof canopy bulge (B-05 plan-view forward curve, dx ∈ [-2.5, +2.5], +0.68m north)
  function roofBowProj(dx) {
    if (Math.abs(dx) >= 2.5) return 0;
    return 0.68 * Math.cos((dx / 2.5) * Math.PI * 0.5);
  }

  // ==========================================================================
  // 1. STAGE-115 (CASE-H 司令台整修工程, B-04/B-05/B-08/B-09 第5輪實景精校版)
  // ==========================================================================
  function buildStage115(ctx) {
    var THREE = ctx.THREE, gx = ctx.gx, gz = ctx.gz, ST = ctx.SITE.stage;
    var grp = new THREE.Group();
    grp.name = 'CASE-H_Command_Stage';
    grp.userData = {
      stageStairs: 'recessed-north',
      hasFrontArcSteps: false,
      hasSideProtrudingStairs: false
    };

    // Hide the 6-line legacy placeholder stage cleanly
    if (typeof ctx.hideBaseStage === 'function') {
      ctx.hideBaseStage();
    }

    var cx = ST.cx, cz = ST.cz;
    var stageW = 11.0;        // B-09 ceiling 1100cm (x ∈ [cx-5.5, cx+5.5])
    var hallD = 5.45;         // B-09 ceiling 545cm
    var zBack = cz + 3.05;    // 79.15 (south rear wall)
    var zFront = zBack - hallD; // 73.70 (north front podium baseline)
    var zCenter = (zBack + zFront) * 0.5;
    var podiumH = 1.05;
    var roofY = 4.95;         // total soffit/slab base ~5.0m (CH550 total with fascia)
    var stairRun = 1.40;      // 4 treads × 0.35m = 1.40m (5th step = deck)
    var parapetH = 0.42;      // side yellow-tiled low parapet above deck

    var mYellowTile = mat(THREE, 0xd99e26, { roughness: 0.58, metalness: 0.08 });
    var mYellowDark = mat(THREE, 0xba8218, { roughness: 0.62 });
    var mBluePanel = mat(THREE, 0x2f709f, { roughness: 0.52, metalness: 0.08 });
    var mBlueFascia = mat(THREE, 0x8ab0cb, { roughness: 0.52, metalness: 0.08, emissive: 0x2a4860, emissiveIntensity: 0.16 });
    var mOffWhite = mat(THREE, 0xf2efe9, { roughness: 0.68 });
    var mTerrazzo = mat(THREE, 0xd9d5cc, { roughness: 0.55 });
    var mWaterproof = mat(THREE, 0xe8edf2, { roughness: 0.42, metalness: 0.05 });
    var mSteel = mat(THREE, 0xcbd5e1, { roughness: 0.35, metalness: 0.72 });
    var mFruitRed = mat(THREE, 0xc82838, { roughness: 0.48 });
    var mLeafGreen = mat(THREE, 0x2f8a3e, { roughness: 0.65 });
    var mWood = mat(THREE, 0x8b5a2b, { roughness: 0.65 });

    // (A) Solid Rear Podium Deck (flush width 11.0m behind recessed stairs: z ∈ [zFront+1.40, zBack])
    var rearDeckD = hallD - stairRun; // 4.05m
    addBox(THREE, grp, stageW, podiumH - 0.10, rearDeckD, gx(cx), (podiumH - 0.10) * 0.5, gz(zFront + stairRun + rearDeckD * 0.5), mYellowTile);
    addBox(THREE, grp, stageW + 0.02, 0.10, rearDeckD + 0.02, gx(cx), podiumH - 0.05, gz(zFront + stairRun + rearDeckD * 0.5), mTerrazzo);

    // (B) C2 — Two-Tier Continuous Wavy Podium Front Wall (dx ∈ [-3.96, +3.96], B-09 p.14 real photo)
    //     Lower tier (y=0..0.68m) recessed 0.18m; Upper overhanging yellow-tile band (y=0.68..1.02m) projects +0.18m;
    //     Top terrazzo deck (y=1.02..1.05m) + blue-gray mosaic curb lip (y=1.05..1.19m)
    var waveSegs = 40;
    function buildWaveShape(inset) {
      var sp = new THREE.Shape();
      // Shape X = dx (-3.96..+3.96), Shape Y = -(z - zFront) => north protrusion is +Y, south back is -stairRun
      sp.moveTo(-3.96, -stairRun);
      sp.lineTo(3.96, -stairRun);
      for (var wi = 0; wi <= waveSegs; wi++) {
        var dx = 3.96 - (wi / waveSegs) * 7.92;
        sp.lineTo(dx, stageWaveProj(dx) - inset);
      }
      sp.closePath();
      return sp;
    }
    // Lower recessed tier (y = 0 .. 0.68m, inset = 0.18m)
    var lowerWave = new THREE.Mesh(
      new THREE.ExtrudeGeometry(buildWaveShape(0.18), { depth: 0.68, bevelEnabled: false }),
      mYellowDark
    );
    lowerWave.rotation.x = -Math.PI / 2;
    lowerWave.position.set(gx(cx), 0, gz(zFront));
    lowerWave.castShadow = true;
    lowerWave.receiveShadow = true;
    grp.add(lowerWave);

    // Upper overhanging yellow-tile band (y = 0.68 .. 1.02m, inset = 0.0)
    var upperWave = new THREE.Mesh(
      new THREE.ExtrudeGeometry(buildWaveShape(0.0), { depth: 0.34, bevelEnabled: false }),
      mYellowTile
    );
    upperWave.rotation.x = -Math.PI / 2;
    upperWave.position.set(gx(cx), 0.68, gz(zFront));
    upperWave.castShadow = true;
    upperWave.receiveShadow = true;
    grp.add(upperWave);

    // Top terrazzo surface matching wavy upper band (y = 1.02 .. 1.05m; NO blue mosaic curb strip per B-09 p.14 photo)
    var topWave = new THREE.Mesh(
      new THREE.ExtrudeGeometry(buildWaveShape(0.0), { depth: 0.03, bevelEnabled: false }),
      mTerrazzo
    );
    topWave.rotation.x = -Math.PI / 2;
    topWave.position.set(gx(cx), 1.02, gz(zFront));
    topWave.receiveShadow = true;
    grp.add(topWave);

    // (C) Recessed North-Facing Terrazzo Stairs at East & West Ends (NO side protrusion, NO metal handrails)
    [-1, 1].forEach(function (side) {
      var cheekW = 0.26;
      var clearW = 1.02;
      var nTreads = 4; // 4 exposed terrazzo treads + 5th step = deck
      var treadD = stairRun / nTreads; // 0.35m
      var rise = podiumH / (nTreads + 1); // 0.21m

      // Inner vertical yellow-tiled cheek wall (dx = ±3.96 .. ±4.22, height = podiumH)
      addBox(THREE, grp, cheekW, podiumH, stairRun, gx(cx + side * 4.09), podiumH * 0.5, gz(zFront + stairRun * 0.5), mYellowTile);

      // 4 exposed terrazzo treads ascending north (-Z) -> south (+Z)
      var treadCx = cx + side * (4.22 + clearW * 0.5);
      for (var i = 0; i < nTreads; i++) {
        var h = (i + 1) * rise;
        var stMesh = addBox(THREE, grp, clearW, h, treadD + 0.01, gx(treadCx), h * 0.5, gz(zFront + (i + 0.5) * treadD), mTerrazzo);
        stMesh.userData.nonBlocking = true;
      }

      // Outer sloped yellow-tiled wing wall + side low parapet (flush at dx = ±5.50, thickness = 0.26m)
      var wg = new THREE.Shape();
      wg.moveTo(0, 0);
      wg.lineTo(hallD, 0);
      wg.lineTo(hallD, podiumH + parapetH);
      wg.lineTo(stairRun, podiumH + parapetH);
      wg.lineTo(0, parapetH);
      wg.closePath();
      var wMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(wg, { depth: 0.26, bevelEnabled: false }),
        mYellowTile
      );
      wMesh.rotation.y = -Math.PI / 2;
      wMesh.position.set(gx(side > 0 ? cx + 5.50 : cx - 5.24), 0, gz(zFront));
      wMesh.castShadow = true;
      wMesh.receiveShadow = true;
      grp.add(wMesh);
    });

    // (D) Rear Wall (exterior south: yellow ribs + 3 blue panels per B-05)
    var wallH = roofY - podiumH;
    var wallY = podiumH + wallH * 0.5;
    addBox(THREE, grp, stageW, wallH, 0.30, gx(cx), wallY, gz(zBack - 0.15), mOffWhite);
    addBox(THREE, grp, stageW + 0.06, 0.36, 0.14, gx(cx), podiumH + 0.18, gz(zBack + 0.04), mYellowTile);
    addBox(THREE, grp, stageW + 0.06, 0.36, 0.14, gx(cx), roofY - 0.18, gz(zBack + 0.04), mYellowTile);
    [-stageW * 0.5 + 0.25, -stageW * 0.165, stageW * 0.165, stageW * 0.5 - 0.25].forEach(function (dx) {
      addBox(THREE, grp, 0.52, wallH, 0.16, gx(cx + dx), wallY, gz(zBack + 0.05), mYellowTile);
    });
    [-stageW * 0.33, 0, stageW * 0.33].forEach(function (dx) {
      addBox(THREE, grp, 2.82, wallH - 0.72, 0.08, gx(cx + dx), wallY, gz(zBack + 0.02), mBluePanel, false);
    });

    // C4 — Two interior white rear pilasters aligned at dx = ±3.55m; framed mural strictly BETWEEN them (~6.3m, zero text)
    [-1, 1].forEach(function (side) {
      addBox(THREE, grp, 0.42, wallH, 0.14, gx(cx + side * 3.55), wallY, gz(zBack - 0.35), mOffWhite);
      // Short outer side return cheek walls + rear corner columns
      addBox(THREE, grp, 0.28, wallH, 1.15, gx(cx + side * (stageW * 0.5 - 0.14)), wallY, gz(zBack - 0.58), mOffWhite);
      addBox(THREE, grp, 0.44, wallH, 0.44, gx(cx + side * (stageW * 0.5 - 0.22)), wallY, gz(zBack - 0.22), mOffWhite);
    });
    var muralW = 6.30, muralH = wallH - 0.72;
    // Wooden/bronze perimeter frame around mural
    addBox(THREE, grp, muralW + 0.18, muralH + 0.18, 0.06, gx(cx), wallY + 0.04, gz(zBack - 0.32), mWood, false);
    var muralTex = makeStageMuralTexture(THREE);
    var mural = new THREE.Mesh(
      new THREE.PlaneGeometry(muralW, muralH),
      new THREE.MeshStandardMaterial({ map: muralTex, roughness: 0.65, metalness: 0.02 })
    );
    mural.position.set(gx(cx), wallY + 0.04, gz(zBack - 0.355));
    mural.rotation.y = Math.PI; // face north (-Z): left/East=Buddha, center=Cable-stayed, right/West=Old Iron Bridge
    grp.add(mural);

    // (E) C3 — Front Row White Columns (dx = ±3.55m): straight down to deck (NO plinth collar), INNER single concave curved haunch ONLY
    var colZ = zFront + 0.26;
    var haunchShape = new THREE.Shape();
    haunchShape.moveTo(0, 0);
    haunchShape.lineTo(0.85, 0);
    haunchShape.quadraticCurveTo(0.22, -0.18, 0, -0.78);
    haunchShape.closePath();
    var haunchGeo = new THREE.ExtrudeGeometry(haunchShape, { depth: 0.36, bevelEnabled: false, curveSegments: 16 });
    [-1, 1].forEach(function (side) {
      var colX = cx + side * 3.55;
      addBox(THREE, grp, 0.44, wallH, 0.44, gx(colX), wallY, gz(colZ), mOffWhite);
      // Single concave curved haunch on INNER side facing center (dx = 0); outer side stays vertical straight
      var haunch = new THREE.Mesh(haunchGeo, mOffWhite);
      haunch.position.set(gx(colX - side * 0.22), roofY, gz(colZ - 0.18));
      if (side > 0) haunch.scale.x = -1; // east col (+3.55): flare inward toward west (-X)
      grp.add(haunch);
    });


    // C5 — 1L1 waterproof electrical distribution panel on NORTH FACE of rear wall, EAST (viewer's left) of mural
    var panel1L1 = addBox(THREE, grp, 0.52, 0.68, 0.16, gx(cx + 4.25), podiumH + 1.45, gz(zBack - 0.38), mat(THREE, 0x94a3b8, { roughness: 0.35, metalness: 0.65 }));
    panel1L1.userData.stagePart = '1L1';

    // (F) Rear SE Corner Stainless Steel Caged Vertical Ladder (per p.3 bottom-left rear photo)
    {
      var ladX = cx + 4.35;
      var ladZ = zBack + 0.34;
      var ladY0 = 1.40;
      var ladY1 = roofY + 0.85;
      var ladH = ladY1 - ladY0;
      [-0.22, 0.22].forEach(function (dx) {
        var rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, ladH, 6), mSteel);
        rail.position.set(gx(ladX + dx), ladY0 + ladH * 0.5, gz(ladZ));
        grp.add(rail);
      });
      for (var ry = ladY0 + 0.20; ry <= ladY1 - 0.20; ry += 0.34) {
        var rung = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 6), mSteel);
        rung.rotation.z = Math.PI / 2;
        rung.position.set(gx(ladX), ry, gz(ladZ));
        grp.add(rung);
      }
      for (var hy = 2.65; hy <= 5.25; hy += 0.65) {
        var hoop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.018, 6, 16, Math.PI * 1.4), mSteel);
        hoop.rotation.x = Math.PI / 2;
        hoop.rotation.z = -Math.PI * 0.2;
        hoop.position.set(gx(ladX), hy, gz(ladZ + 0.26));
        grp.add(hoop);
      }
      [-0.30, 0, 0.30].forEach(function (dx) {
        var strap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 2.60, 5), mSteel);
        strap.position.set(gx(ladX + dx), 3.95, gz(ladZ + (dx === 0 ? 0.61 : 0.47)));
        grp.add(strap);
      });
    }

    // (G) C1 — Horizontal Plan-View Forward Curved Canopy Roof Slab + 64cm Blue-Gray Mosaic Fascia + White Top Edge (B-05)
    var rW = 11.6, rD = 6.45;
    var rCenterZ = zCenter - 0.28;
    var bowSegs = 28;
    function buildRoofOutlineShape(inset) {
      var hw = rW * 0.5 - inset;
      var hd = rD * 0.5 - inset;
      var sp = new THREE.Shape();
      // Shape X = dx, Shape Y = -(z - rCenterZ) => north is +Y
      sp.moveTo(-hw, -hd);
      sp.lineTo(hw, -hd);
      sp.lineTo(hw, hd);
      sp.lineTo(2.5, hd);
      for (var bi = 0; bi <= bowSegs; bi++) {
        var bdx = 2.5 - (bi / bowSegs) * 5.0;
        sp.lineTo(bdx, hd + roofBowProj(bdx));
      }
      sp.lineTo(-hw, hd);
      sp.closePath();
      return sp;
    }
    // Base PU waterproof roof slab (inset 0.10m inside fascia outer face to prevent z-fighting)
    var roofSlab = new THREE.Mesh(
      new THREE.ExtrudeGeometry(buildRoofOutlineShape(0.10), { depth: 0.26, bevelEnabled: false }),
      mWaterproof
    );
    roofSlab.rotation.x = -Math.PI / 2;
    roofSlab.position.set(gx(cx), roofY, gz(rCenterZ));
    roofSlab.castShadow = true;
    roofSlab.receiveShadow = true;
    grp.add(roofSlab);

    function buildRoofOutlinePath(inset) {
      var hw = rW * 0.5 - inset;
      var hd = rD * 0.5 - inset;
      var p = new THREE.Path();
      p.moveTo(-hw, -hd);
      p.lineTo(hw, -hd);
      p.lineTo(hw, hd);
      p.lineTo(2.5, hd);
      for (var pi = 0; pi <= bowSegs; pi++) {
        var pdx = 2.5 - (pi / bowSegs) * 5.0;
        p.lineTo(pdx, hd + roofBowProj(pdx));
      }
      p.lineTo(-hw, hd);
      p.closePath();
      return p;
    }
    // 64cm Blue-gray mosaic fascia ring hugging the horizontal forward curve (y = roofY - 0.10 .. roofY + 0.54)
    var fasciaRing = buildRoofOutlineShape(0.0);
    fasciaRing.holes.push(buildRoofOutlinePath(0.16));
    var fasciaMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(fasciaRing, { depth: 0.64, bevelEnabled: false }),
      mBlueFascia
    );
    fasciaMesh.rotation.x = -Math.PI / 2;
    fasciaMesh.position.set(gx(cx), roofY - 0.10, gz(rCenterZ));
    fasciaMesh.castShadow = true;
    grp.add(fasciaMesh);

    // White top perimeter beam capping cleanly ABOVE fascia top (y = roofY + 0.54 .. roofY + 0.70, zero overlap)
    var beamRing = buildRoofOutlineShape(0.0);
    beamRing.holes.push(buildRoofOutlinePath(0.22));
    var beamMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(beamRing, { depth: 0.16, bevelEnabled: false }),
      mOffWhite
    );
    beamMesh.rotation.x = -Math.PI / 2;
    beamMesh.position.set(gx(cx), roofY + 0.54, gz(rCenterZ));
    grp.add(beamMesh);

    // 3 × 6 = 18 Coffered grid parapet ribs kept strictly inside beamRing/fascia (per B-05!)
    var nCols = 6, nRows = 3;
    for (var ri = 0; ri <= nRows; ri++) {
      var rzRib = (rCenterZ - rD * 0.5 + 0.24) + (ri / nRows) * (rD - 0.48);
      addBox(THREE, grp, rW - 0.36, 0.28, 0.18, gx(cx), roofY + 0.40, gz(rzRib), mOffWhite);
    }
    for (var ci2 = 0; ci2 <= nCols; ci2++) {
      var rxLocal = -rW * 0.5 + 0.24 + (ci2 / nCols) * (rW - 0.48);
      var extBow = Math.max(0, roofBowProj(rxLocal) - 0.10);
      var ribLen = (rD - 0.36) + extBow;
      addBox(THREE, grp, 0.18, 0.28, ribLen, gx(cx + rxLocal), roofY + 0.40, gz(rCenterZ - extBow * 0.5), mOffWhite);
    }

    // C1 — 3D Sculpted Dark-Gray Transparent Characters on the light gray-blue curved front fascia (NO black backing box!)
    //      Matches B-04 p.9 real photo: light gray-blue fascia + solid charcoal-gray 3D letters (#232b36);
    //      from north track facing south, right-to-left reads 司令臺 (West -X='司', Center='令', East +X='臺')
    var stageChars = [
      { ch: '司', dx: -1.12 },
      { ch: '令', dx: 0.0 },
      { ch: '臺', dx: 1.12 }
    ];
    stageChars.forEach(function (item) {
      var backTex = makeStageCharTexture(THREE, item.ch, '#111827', '#0f172a');
      var frontTex = makeStageCharTexture(THREE, item.ch, '#232b36', '#94a3b8');
      var proj = roofBowProj(item.dx);
      var slope = (Math.abs(item.dx) < 2.5)
        ? -0.68 * (Math.PI / 5.0) * Math.sin((item.dx / 2.5) * Math.PI * 0.5)
        : 0;
      var nLen = Math.hypot(slope, 1);
      var nx = -slope / nLen, nz = -1 / nLen;
      var zChar = rCenterZ - rD * 0.5 - proj;
      var charGrp = new THREE.Group();
      charGrp.position.set(gx(cx + item.dx) + nx * 0.015, roofY + 0.22, gz(zChar) + nz * 0.015);
      charGrp.rotation.y = Math.atan2(nx, nz);
      // Stacked transparent planes give crisp 3D raised thickness with ZERO opaque square backing box
      var backMat = new THREE.MeshBasicMaterial({ map: backTex, transparent: true, alphaTest: 0.2, depthWrite: false });
      var frontMat = new THREE.MeshBasicMaterial({ map: frontTex, transparent: true, alphaTest: 0.2, depthWrite: false });
      var pGeo = new THREE.PlaneGeometry(0.56, 0.56);
      [0.0, 0.014, 0.028].forEach(function (dzOff, idx) {
        var pl = new THREE.Mesh(pGeo, idx < 2 ? backMat : frontMat);
        pl.position.z = dzOff;
        charGrp.add(pl);
      });
      grp.add(charGrp);
    });

    // 4 Hanging Dashu Red Lychee/Pineapple Lantern Sculptures along north eave (iconic photo landmark!)
    [-3.1, -1.05, 1.05, 3.1].forEach(function (dx) {
      var fx = gx(cx + dx), fz = gz(rCenterZ - rD * 0.5 + 0.36);
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 6), mSteel);
      stem.position.set(fx, roofY - 0.16, fz);
      grp.add(stem);
      var crown = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.20, 7), mLeafGreen);
      crown.position.set(fx, roofY - 0.32, fz);
      grp.add(crown);
      var body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mFruitRed);
      body.scale.set(1.0, 1.22, 1.0);
      body.position.set(fx, roofY - 0.56, fz);
      body.castShadow = true;
      grp.add(body);
    });

    // 4 Waterproof Round LED Ceiling Lights (E27 / 15W × 4 per B-08 / B-09)
    var mLed = mat(THREE, 0xfef9c3, { emissive: 0xfef08a, emissiveIntensity: 0.85, roughness: 0.2 });
    [-3.0, 3.0].forEach(function (dx) {
      [-1.1, 1.2].forEach(function (dz) {
        var lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 14), mLed);
        lamp.position.set(gx(cx + dx), roofY - 0.02, gz(zCenter + dz));
        grp.add(lamp);
      });
    });

    // Central wooden speaker lectern on deck
    addBox(THREE, grp, 0.68, 1.05, 0.48, gx(cx), podiumH + 0.525, gz(zFront + 0.35), mWood);
    var lTop = addBox(THREE, grp, 0.78, 0.06, 0.56, gx(cx), podiumH + 1.08, gz(zFront + 0.35), mWood);
    lTop.rotation.x = 0.26;

    ctx.registerMarker({
      id: 'mk-case-h-stage',
      subLayerId: 'stage-115',
      title: '司令台整修工程',
      category: '土木與運動',
      rx: cx,
      y: roofY + 1.5,
      rz: zCenter,
      year: '115',
      blueprintCode: 'CASE-H',
      blueprintPath: BLUEPRINTS[0].path,
      specs: '11.0m × 5.45m（含前挑 0.55m 與水平中央前凸弧版約 0.68m），頂板 CH550 四道防水工序（由下而上：矽酸質防水材 0.2 kg/m² → 1:3 水泥砂漿粉光 → 單液型 PU 防水材 2 道［1.0、1.5 kg/m²］→ 防水面漆，依 B-05 詳圖及驗收明細），屋面為 3×6 格子梁。第 5–6 輪實景精校：水平向前凸弧形簷版搭配 64cm 淺灰藍色馬賽克簷帶與無底框深灰色（#232b36）立體浮雕字（依 B-04 實照右起西→東讀作「司令臺」：西 -X＝司、中＝令、東 +X＝臺）；台座分上下兩段波浪平面（下段 y=0～0.68m 內縮 0.18m、上段黃磚帶 y=0.68～1.02m 外挑 0.18m，直上灰色磨石子台面，無前側踏階與藍色邊條）；東西兩端內凹朝北直上磨石子樓梯（4 踏＋台面、外側斜矮牆延伸側護牆、無金屬扶手）；前排白柱退縮至 dx=±3.55m（直落台面無柱礎圈、內側單邊弧形托肩）；壁畫收斂於兩後柱間（寬 6.3m 附框：佛光山大佛／斜張橋／舊鐵橋，無文字）；1L1 防水盤位於後牆壁畫東側；背牆東南角設不鏽鋼護籠爬梯、後牆藍黃瓷磚背牆、E27/15W 防水吸頂燈 ×4 及前簷 4 座水果意象吊飾。'
    });

    return grp;
  }

  // ==========================================================================
  // 2. AIR-QUALITY-115 (CASE-I 空品淨化區, 1027 140m² + 1005 減作前規劃對照)
  // ==========================================================================
  function buildAirQuality115(ctx) {
    var THREE = ctx.THREE, gx = ctx.gx, gz = ctx.gz, T = ctx.SITE.track, KIT = ctx.KIT;
    var grp = new THREE.Group();
    grp.name = 'CASE-I_Air_Quality_Purification';

    var mCurb = mat(THREE, 0xb8bdb6, { roughness: 0.8 });
    var mTurfBuilt = mat(THREE, 0x4b943a, { roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    var mTurfPlanned = mat(THREE, 0x72b65e, { roughness: 0.9, transparent: true, opacity: 0.34, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    var mPipe = mat(THREE, 0x0ea5e9, { roughness: 0.45, metalness: 0.15 });
    var mMetal = mat(THREE, 0x1e293b, { roughness: 0.4, metalness: 0.65 });
    var mMist = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false });
    var mShrub = mat(THREE, 0x2f7d32, { roughness: 0.85 });

    // Helper: create trimmed polygon for North zone outside track curve
    // Track west arc center = (T.cx - T.straightHalf, T.cz) = (-14.7, 46.5), outerR = 23.3
    var arcCx = T.cx - T.straightHalf; // -14.7
    var arcCz = T.cz;                  // 46.5
    var clearanceR = T.outerR + 0.9;   // 24.2

    // (A) 1027 Final Built North Zone (140 m², 15.45m × 10.53m trimmed to track outer curve)
    var nx0 = -48.5, nx1 = -33.05; // 15.45m
    var nz0 = 23.2, nz1 = 33.73;   // 10.53m
    var nShape = new THREE.Shape();
    // Shape X = rx, Shape Y = -rz
    nShape.moveTo(nx0, -nz0);
    nShape.lineTo(nx1, -nz0);
    // Trace track outer clearance arc where it cuts SE corner of the rectangle
    var ptsArc = [];
    for (var rz = nz0; rz <= nz1 + 0.01; rz += 0.5) {
      var dz = rz - arcCz;
      if (Math.abs(dz) < clearanceR) {
        var xArc = arcCx - Math.sqrt(clearanceR * clearanceR - dz * dz);
        if (xArc < nx1) {
          ptsArc.push([Math.max(nx0 + 2, xArc), Math.min(nz1, rz)]);
        }
      }
    }
    if (ptsArc.length > 0) {
      ptsArc.forEach(function (pt) { nShape.lineTo(pt[0], -pt[1]); });
      nShape.lineTo(nx0, -nz1);
    } else {
      nShape.lineTo(nx1, -nz1);
      nShape.lineTo(nx0, -nz1);
    }
    nShape.closePath();

    var nMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(nShape, { depth: 0.07, bevelEnabled: false }), mTurfBuilt);
    nMesh.rotation.x = -Math.PI / 2;
    nMesh.position.set(ctx.gx(0), 0.015, ctx.gz(0));
    nMesh.receiveShadow = true;
    grp.add(nMesh);

    // Crisp concrete curb edging around 140m² built zone
    var nOutline = nShape.getPoints(36).map(function (p) { return new THREE.Vector3(gx(p.x), 0.11, gz(-p.y)); });
    nOutline.push(nOutline[0]);
    grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(nOutline), new THREE.LineBasicMaterial({ color: 0xe2e8f0 })));
    // Raised curb blocks along west & north straight edges
    addBox(THREE, grp, 0.20, 0.14, nz1 - nz0, gx(nx0), 0.07, gz((nz0 + nz1) * 0.5), mCurb);
    addBox(THREE, grp, nx1 - nx0, 0.14, 0.20, gx((nx0 + nx1) * 0.5), 0.07, gz(nz0), mCurb);

    // 4 × 360° Irrigation Sprinklers (B-06: 7.60m E-W × 6.78m N-S, radius 5.0m)
    var sprinklers = [
      [nx0 + 3.55, nz0 + 2.1],
      [nx0 + 11.15, nz0 + 2.1],
      [nx0 + 3.55, nz0 + 8.88],
      [nx0 + 11.15, nz0 + 8.88]
    ];
    sprinklers.forEach(function (sp) {
      var head = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.16, 10), mMetal);
      head.position.set(gx(sp[0]), 0.12, gz(sp[1]));
      grp.add(head);
      var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 8), mPipe);
      cap.position.set(gx(sp[0]), 0.21, gz(sp[1]));
      grp.add(cap);
      var ring = new THREE.Mesh(new THREE.RingGeometry(4.82, 5.0, 32), mMist);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(gx(sp[0]), 0.11, gz(sp[1]));
      grp.add(ring);
    });

    // 3/4" PVC Irrigation Main Pipe linking Central Kitchen 1HP Booster Pump (B-07) to North Zone
    var pumpRx = KIT.x + 2.0, pumpRz = KIT.z + 24.5; // just south of kitchen RO line
    addBox(THREE, grp, 1.50, 0.10, 1.00, gx(pumpRx), 0.05, gz(pumpRz), mCurb); // 10cm concrete pad
    addBox(THREE, grp, 0.55, 0.42, 0.36, gx(pumpRx - 0.15), 0.31, gz(pumpRz), mat(THREE, 0x0284c7, { roughness: 0.4, metalness: 0.4 })); // 1HP pump
    addBox(THREE, grp, 0.22, 0.30, 0.14, gx(pumpRx + 0.40), 0.35, gz(pumpRz), mMetal); // DC timer controller
    var pipePath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(gx(pumpRx), 0.10, gz(pumpRz)),
      new THREE.Vector3(gx(nx0 + 2.0), 0.10, gz(pumpRz + 2.0)),
      new THREE.Vector3(gx(nx0 + 2.0), 0.10, gz(nz0 + 2.1)),
      new THREE.Vector3(gx(nx0 + 3.55), 0.10, gz(nz0 + 2.1)),
      new THREE.Vector3(gx(nx0 + 11.15), 0.10, gz(nz0 + 2.1))
    ]);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(pipePath, 24, 0.055, 6, false), mPipe));
    // Branch pipe south to lower sprinklers
    var pipePath2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(gx(nx0 + 3.55), 0.10, gz(nz0 + 2.1)),
      new THREE.Vector3(gx(nx0 + 3.55), 0.10, gz(nz0 + 8.88)),
      new THREE.Vector3(gx(nx0 + 11.15), 0.10, gz(nz0 + 8.88))
    ]);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(pipePath2, 12, 0.045, 6, false), mPipe));

    // Low ornamental shrubs along west curb (clear of sprinkler centers)
    [24.8, 27.6, 30.8, 32.8].forEach(function (sz, i) {
      var bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (i % 2) * 0.12, 0), mShrub);
      bush.position.set(gx(nx0 + 0.85), 0.36, gz(sz));
      bush.castShadow = true;
      grp.add(bush);
    });

    // B-08 Interpretive Signage Board (1000×600mm panel, 1200mm twin galvanized poles, total H=1350mm)
    var sgX = nx0 + 1.1, sgZ = nz1 - 0.65;
    [-0.25, 0.25].forEach(function (dx) {
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 8), mMetal);
      pole.position.set(gx(sgX + dx), 0.675, gz(sgZ));
      pole.castShadow = true;
      grp.add(pole);
    });
    var signTex = makeAirQualitySignTexture(THREE);
    var signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.00, 0.60, 0.04),
      [
        mMetal, mMetal, mMetal, mMetal,
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }),
        mMetal
      ]
    );
    signBoard.position.set(gx(sgX), 1.05, gz(sgZ));
    signBoard.rotation.y = Math.PI * 0.18;
    signBoard.castShadow = true;
    grp.add(signBoard);

    // (B) Original 1005 Pre-Reduction Planned Zones (translucent dashed footprints for comparison)
    //     North extension (approx +230m² to reach 370m² total)
    var nExtShape = new THREE.Shape();
    nExtShape.moveTo(nx0, -nz1);
    var extEndZ = 48.0;
    for (var rz2 = nz1; rz2 <= extEndZ; rz2 += 0.8) {
      var dz2 = rz2 - arcCz;
      if (Math.abs(dz2) < clearanceR) {
        var xa2 = arcCx - Math.sqrt(clearanceR * clearanceR - dz2 * dz2);
        nExtShape.lineTo(Math.max(nx0 + 1.2, xa2), -rz2);
      } else {
        nExtShape.lineTo(nx0 + 1.2, -rz2);
      }
    }
    nExtShape.lineTo(nx0, -extEndZ);
    nExtShape.closePath();
    var nExtMesh = new THREE.Mesh(new THREE.ShapeGeometry(nExtShape), mTurfPlanned);
    nExtMesh.rotation.x = -Math.PI / 2;
    nExtMesh.position.set(gx(0), 0.052, gz(0));
    grp.add(nExtMesh);
    var nExtLine = nExtShape.getPoints(28).map(function (p) { return new THREE.Vector3(gx(p.x), 0.085, gz(-p.y)); });
    nExtLine.push(nExtLine[0]);
    var dashMat = new THREE.LineDashedMaterial({ color: 0x86efac, dashSize: 0.8, gapSize: 0.5 });
    var lNE = new THREE.Line(new THREE.BufferGeometry().setFromPoints(nExtLine), dashMat);
    lNE.computeLineDistances();
    grp.add(lNE);

    //     South Zone (1005 B-03 original 243 m²: 25.8m × 9.4m approx, west of stage & south of 100m sprint)
    var sx0 = -28.0, sx1 = -2.2; // 25.8m
    var sz0 = 71.2, sz1 = 80.6;  // 9.4m (~242.5m²)
    addBox(THREE, grp, sx1 - sx0, 0.04, sz1 - sz0, gx((sx0 + sx1) * 0.5), 0.038, gz((sz0 + sz1) * 0.5), mTurfPlanned, false);
    var sRect = [
      new THREE.Vector3(gx(sx0), 0.085, gz(sz0)),
      new THREE.Vector3(gx(sx1), 0.085, gz(sz0)),
      new THREE.Vector3(gx(sx1), 0.085, gz(sz1)),
      new THREE.Vector3(gx(sx0), 0.085, gz(sz1)),
      new THREE.Vector3(gx(sx0), 0.085, gz(sz0))
    ];
    var lS = new THREE.Line(new THREE.BufferGeometry().setFromPoints(sRect), dashMat);
    lS.computeLineDistances();
    grp.add(lS);

    // Register markers (both North built 140m² and South 1005 planned/reduced)
    ctx.registerMarker({
      id: 'mk-case-i-north',
      subLayerId: 'air-quality-115',
      title: '空品淨化區－北區施作',
      category: '土木與運動',
      rx: (nx0 + nx1) * 0.5 - 1.0,
      y: 2.0,
      rz: (nz0 + nz1) * 0.5,
      year: '115',
      blueprintCode: 'CASE-I-1027',
      blueprintPath: BLUEPRINTS[1].path,
      specs: '115.10.27 減作核定版：北區假儉草皮 140m²（15.45m×10.53m 依跑道弧線裁切）。含 4 處 360° 噴灑頭（半徑 5m、間距 7.60×6.78m）、3/4" PVC 主幹管銜接中央廚房 1HP 加壓馬達（RO 廢水＋地下水切換＋DC 定時器）及 B-08 空品告示牌（1000×600mm）。'
    });
    ctx.registerMarker({
      id: 'mk-case-i-south',
      subLayerId: 'air-quality-115',
      title: '空品淨化區－南區原規劃對照 (1005版)',
      category: '土木與運動',
      rx: (sx0 + sx1) * 0.5,
      y: 1.5,
      rz: (sz0 + sz1) * 0.5,
      year: '115',
      blueprintCode: 'CASE-I-1005',
      blueprintPath: BLUEPRINTS[2].path,
      specs: '115.10.05 原規劃含北區 370m² 及南區 243m²（司令台西側、100m 直道南緣）；嗣依減作申請（1027 版）縮小為北區 140m²。本虛線範圍係保留原規劃邊界供校方後續綠化評估參考。'
    });

    return grp;
  }

  // ==========================================================================
  // 3. ROAD-115 (CASE-G 道路地坪整修工程, B-02 黑板樹移除 + B-03 AC 凹陷修補 A~F)
  // ==========================================================================
  function buildRoad115(ctx) {
    var THREE = ctx.THREE, gx = ctx.gx, gz = ctx.gz, KIT = ctx.KIT, PN = ctx.SITE.parkingNE;
    var grp = new THREE.Group();
    grp.name = 'CASE-G_Road_Pavement_Repair';

    var mConcrete140 = mat(THREE, 0xc7c3ba, {
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    var mEdgeAmber = mat(THREE, 0xf59e0b, { roughness: 0.6 });
    var mMortarPit = mat(THREE, 0xa8a29e, { roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    var mWarnStrip = mat(THREE, 0xea580c, { roughness: 0.6 });

    // B-03: Central Kitchen AC Pavement Settlement Repair (Patches A–F, 140-grade concrete + welded wire mesh)
    var patches = [
      { id: 'A', rx: KIT.x - 3.2, rz: KIT.z + 21.5, w: 3.00, d: 3.30, area: '9.9 m²', note: '既有AC道路凹陷（含點焊鋼絲網）' },
      { id: 'B', rx: KIT.x - 3.8, rz: KIT.z + 12.6, w: 2.50, d: 3.00, area: '7.5 m²', note: '原樹穴回填整平＋140混凝土' },
      { id: 'C', rx: KIT.x - 3.6, rz: KIT.z + 6.4,  w: 2.10, d: 2.60, area: '5.46 m²', note: '原樹穴回填整平＋140混凝土' },
      { id: 'D', rx: KIT.x - 2.6, rz: KIT.z + 1.0,  w: 2.20, d: 2.60, area: '5.72 m²', note: '原樹穴回填整平＋140混凝土' },
      { id: 'E', rx: KIT.x + 2.4, rz: KIT.z - 2.2,  w: 2.20, d: 1.50, area: '3.3 m²', note: '原樹穴回填整平＋140混凝土' },
      { id: 'F', rx: KIT.x + 6.2, rz: KIT.z - 2.2,  w: 2.20, d: 1.50, area: '3.3 m²', note: '原樹穴回填整平＋140混凝土' }
    ];
    patches.forEach(function (p) {
      addBox(THREE, grp, p.w, 0.05, p.d, gx(p.rx), 0.058, gz(p.rz), mConcrete140, false);
      // Amber perimeter border frame (elevated slightly to avoid z-fighting)
      var framePts = [
        new THREE.Vector3(gx(p.rx - p.w * 0.5), 0.092, gz(p.rz - p.d * 0.5)),
        new THREE.Vector3(gx(p.rx + p.w * 0.5), 0.092, gz(p.rz - p.d * 0.5)),
        new THREE.Vector3(gx(p.rx + p.w * 0.5), 0.092, gz(p.rz + p.d * 0.5)),
        new THREE.Vector3(gx(p.rx - p.w * 0.5), 0.092, gz(p.rz + p.d * 0.5)),
        new THREE.Vector3(gx(p.rx - p.w * 0.5), 0.092, gz(p.rz - p.d * 0.5))
      ];
      grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(framePts), new THREE.LineBasicMaterial({ color: 0xf59e0b })));
      var badge = makeLabelSprite(THREE, p.id + ' ' + p.area, 'rgba(217,119,6,0.9)', '#fff', 1.45, 0.52);
      badge.position.set(gx(p.rx), 0.62, gz(p.rz));
      grp.add(badge);
    });

    // B-02: NE Parking Lot West Edge — Blackboard Tree (黑板樹) Removal & Mortar Pit Infill (16.63m × 3.94m)
    var b2W = 3.94, b2L = 16.63;
    var b2Cx = PN.x0 - 3.2; // 95.8 (west margin of NE parking lot)
    var b2Cz = PN.z0 + 25.0; // 25.0 (along parking strip north of entry plaza)
    addBox(THREE, grp, b2W, 0.048, b2L, gx(b2Cx), 0.056, gz(b2Cz), mConcrete140, false);
    // Orange curb warning strips along east & west edges
    addBox(THREE, grp, 0.16, 0.075, b2L, gx(b2Cx - b2W * 0.5), 0.055, gz(b2Cz), mEdgeAmber, false);
    addBox(THREE, grp, 0.16, 0.075, b2L, gx(b2Cx + b2W * 0.5), 0.055, gz(b2Cz), mEdgeAmber, false);
    // 5 circular cement-mortar tree pit infills along removed tree row
    for (var ti = 0; ti < 5; ti++) {
      var tz = (b2Cz - b2L * 0.5) + 2.1 + ti * 3.1;
      var pit = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 16), mMortarPit);
      pit.position.set(gx(b2Cx + 0.6), 0.065, gz(tz));
      grp.add(pit);
      var ring = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.78, 16), mWarnStrip);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(gx(b2Cx + 0.6), 0.10, gz(tz));
      grp.add(ring);
    }

    // B-01 Engineering notice board (120×75cm) near NE parking repair strip
    var nbX = b2Cx - 0.8, nbZ = b2Cz - b2L * 0.5 - 0.8;
    addBox(THREE, grp, 0.08, 1.4, 0.08, gx(nbX - 0.45), 0.7, gz(nbZ), mat(THREE, 0x475569));
    addBox(THREE, grp, 0.08, 1.4, 0.08, gx(nbX + 0.45), 0.7, gz(nbZ), mat(THREE, 0x475569));
    addBox(THREE, grp, 1.20, 0.75, 0.05, gx(nbX), 1.35, gz(nbZ), mat(THREE, 0x16a34a, { roughness: 0.5 }));

    ctx.registerMarker({
      id: 'mk-case-g-kitchen',
      subLayerId: 'road-115',
      title: '中央廚房 AC 地面凹陷修補 A~F',
      category: '土木與運動',
      rx: KIT.x - 1.5,
      y: 2.2,
      rz: KIT.z + 8.0,
      year: '115',
      blueprintCode: 'CASE-G',
      blueprintPath: BLUEPRINTS[3].path,
      specs: '細部設計圖 B-03：A區 9.9m²（道路凹陷）、B區 7.5m²、C區 5.46m²、D區 5.72m²、E區 3.3m²、F區 3.3m²，合計約 35.18m²。採既有AC刨除、回填原土、鋪設點焊鋼絲網及澆置 140 混凝土表面刷毛。'
    });
    ctx.registerMarker({
      id: 'mk-case-g-trees',
      subLayerId: 'road-115',
      title: '東北停車場黑板樹移除與地坪整平',
      category: '土木與運動',
      rx: b2Cx,
      y: 2.2,
      rz: b2Cz,
      year: '115',
      blueprintCode: 'CASE-G',
      blueprintPath: BLUEPRINTS[3].path,
      specs: '細部設計圖 B-02：長 16.63m × 寬 3.94m（含 2.20m 步道與 2.32m 樹穴帶）。既有黑板樹移除清運、緣石拆除及樹穴水泥砂漿填補整平；另含 B-01 工程告示牌（120×75cm）。'
    });

    return grp;
  }

  // ==========================================================================
  // 4. COURT-TRACK-115 (CASE-F 籃球場防撞墊與跑道整修)
  // ==========================================================================
  function buildCourtTrack115(ctx) {
    var THREE = ctx.THREE, gx = ctx.gx, gz = ctx.gz;
    var CO = ctx.SITE.courtOpen, CC = ctx.SITE.courtCovered;
    var grp = new THREE.Group();
    grp.name = 'CASE-F_Court_And_Track_Repair';

    var mPadBlue = mat(THREE, 0x1d4ed8, { roughness: 0.42, metalness: 0.05 });
    var mPadYellow = mat(THREE, 0xfacc15, { roughness: 0.45 });
    var mResurfHi = mat(THREE, 0x0ea5e9, { roughness: 0.5, transparent: true, opacity: 0.82, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    var mTrackPatch = mat(THREE, 0xef4444, { roughness: 0.72, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });

    // Resurfaced acrylic耐磨地坪 3-coat perimeter highlight ribbons (total 965 m² across 2 courts)
    [
      { x0: CO.x0 - 0.15, x1: CO.x1 + 0.15, z0: CO.z0 - 0.15, z1: CO.z1 + 0.15, y: 0.105 },
      { x0: CC.cx - 11.4, x1: CC.cx + 11.4, z0: CC.cz - 7.75, z1: CC.cz + 7.75, y: 0.125 }
    ].forEach(function (c) {
      var w = c.x1 - c.x0, d = c.z1 - c.z0, rcx = (c.x0 + c.x1) * 0.5, rcz = (c.z0 + c.z1) * 0.5;
      addBox(THREE, grp, w, 0.02, 0.22, gx(rcx), c.y, gz(c.z0), mResurfHi, false);
      addBox(THREE, grp, w, 0.02, 0.22, gx(rcx), c.y, gz(c.z1), mResurfHi, false);
      addBox(THREE, grp, 0.22, 0.02, d, gx(c.x0), c.y, gz(rcz), mResurfHi, false);
      addBox(THREE, grp, 0.22, 0.02, d, gx(c.x1), c.y, gz(rcz), mResurfHi, false);
    });

    // 籃球柱防撞墊 × 3 座 (165 cm × 20 cm 厚) — 2 at open court + 1 at covered court west post
    var hoopPosts = [
      [CO.x0 - 0.5, CO.cz],
      [CO.x1 + 0.12, CO.cz],
      [CC.cx - 11.75, CC.cz]
    ];
    hoopPosts.forEach(function (hp) {
      // Thick 20cm wrap pad around 0.16m steel post -> 0.56m × 1.65m × 0.56m
      addBox(THREE, grp, 0.56, 1.65, 0.56, gx(hp[0]), 0.12 + 0.825, gz(hp[1]), mPadBlue);
      // High-visibility yellow top/bottom safety bands
      addBox(THREE, grp, 0.58, 0.12, 0.58, gx(hp[0]), 0.30, gz(hp[1]), mPadYellow, false);
      addBox(THREE, grp, 0.58, 0.12, 0.58, gx(hp[0]), 1.62, gz(hp[1]), mPadYellow, false);
    });

    // 結構柱防撞墊 × 8 座 (130 cm × 100 cm × 30 cm 厚) on 風雨球場 columns
    // index.html has 6 main steel columns (3 pairs); add 6 full wrap collars + 2 side-guard corner cushions (= 8 total)
    var ccColXs = [CC.cx - CC.w * 0.5 + 1.0, CC.cx, CC.cx + CC.w * 0.5 - 1.0];
    var ccColZs = [CC.cz - CC.d * 0.5 + 0.8, CC.cz + CC.d * 0.5 - 0.8];
    ccColXs.forEach(function (px) {
      ccColZs.forEach(function (pz) {
        addBox(THREE, grp, 1.06, 1.30, 1.06, gx(px), 0.14 + 0.65, gz(pz), mPadBlue);
        addBox(THREE, grp, 1.08, 0.12, 1.08, gx(px), 0.35, gz(pz), mPadYellow, false);
        addBox(THREE, grp, 1.08, 0.12, 1.08, gx(px), 1.30, gz(pz), mPadYellow, false);
      });
    });
    // Remaining 2 structural pad markers at covered court east/west mid-bays per quantity = 8
    [CC.cx - CC.w * 0.5 + 1.0, CC.cx + CC.w * 0.5 - 1.0].forEach(function (px) {
      addBox(THREE, grp, 0.32, 1.30, 1.00, gx(px), 0.14 + 0.65, gz(CC.cz), mPadBlue);
      addBox(THREE, grp, 0.34, 0.12, 1.02, gx(px), 1.30, gz(CC.cz), mPadYellow, false);
    });

    // Targeted track heave/crack repair patches (total ~10 m², 10mm synthetic rubber, SE straight/curve per red star!)
    var trackPatches = [
      { rx: 28.0, rz: 66.0, w: 2.2, d: 1.2 },
      { rx: 36.2, rz: 64.2, w: 2.0, d: 1.3 },
      { rx: 43.8, rz: 59.5, w: 1.9, d: 1.3 },
      { rx: 48.8, rz: 53.0, w: 1.8, d: 1.2 }
    ];
    trackPatches.forEach(function (tp, idx) {
      var m = addBox(THREE, grp, tp.w, 0.032, tp.d, gx(tp.rx), 0.068, gz(tp.rz), mTrackPatch, false);
      if (idx >= 2) m.rotation.y = (idx - 1) * 0.42;
      var lb = makeLabelSprite(THREE, '跑道修補', 'rgba(220,38,38,0.88)', '#fff', 1.3, 0.46);
      if (idx === 1) {
        lb.position.set(gx(tp.rx), 0.9, gz(tp.rz));
        grp.add(lb);
      }
    });

    ctx.registerMarker({
      id: 'mk-case-f-court',
      subLayerId: 'court-track-115',
      title: '籃球場防撞墊與壓克力鋪面整修',
      category: '土木與運動',
      rx: (CO.cx + CC.cx) * 0.5,
      y: 4.5,
      rz: CO.cz,
      year: '115',
      blueprintCode: 'CASE-F-SPEC',
      blueprintPath: BLUEPRINTS[4].path,
      specs: '依 工程需求規範書 與 防撞墊詳圖：既有球場地坪研磨與裂縫批補＋水性壓克力耐磨面層 3 道（965m²、標準畫線 2 座）；結構柱防撞墊更新 8 座（130×100×30cm 厚）；籃球柱防撞墊更新 3 座（165×20cm 厚）。註：案夾內 他校參考細設圖 圖框為他校（他校）誤植／參考檔，本模型已排除未採用。'
    });
    ctx.registerMarker({
      id: 'mk-case-f-track',
      subLayerId: 'court-track-115',
      title: '操場跑道局部突起修補 10m²',
      category: '土木與運動',
      rx: 38.0,
      y: 1.8,
      rz: 63.0,
      year: '115',
      blueprintCode: 'CASE-F-SPEC',
      blueprintPath: BLUEPRINTS[4].path,
      specs: '操場東南側直道與彎道交接處局部突起龜裂打除清理並新設 10mm 合成橡膠跑道材（合計 10m²，色澤銜接舊有跑道）。'
    });

    return grp;
  }

  // ==========================================================================
  // 5. GOLF-113 (CASE-C 高爾夫球練習場 — 中央廚房 2F 屋頂平台)
  // ==========================================================================
  function buildGolf113(ctx) {
    var THREE = ctx.THREE, gx = ctx.gx, gz = ctx.gz, KIT = ctx.KIT;
    var grp = new THREE.Group();
    grp.name = 'CASE-C_Golf_Practice_Kitchen2F';

    var K = function (lx, lz) { return [gx(KIT.x + lx), gz(KIT.z + lz)]; };
    var yDeck = 5.02; // just above Kitchen 2F flat roof slab (+4.90~5.00), clears kMainSolar underside (+8.25~9.15)

    var mFrame = mat(THREE, 0x334155, { roughness: 0.45, metalness: 0.65 });
    var mWinch = mat(THREE, 0xfacc15, { roughness: 0.4, metalness: 0.3 });
    var mTurfMain = mat(THREE, 0x2e803a, { roughness: 0.92 });
    var mTurfRough = mat(THREE, 0x1f622a, { roughness: 0.96 });
    var mTurfGreen = mat(THREE, 0x43a84f, { roughness: 0.85 });
    var mHitMat = mat(THREE, 0x14532d, { roughness: 0.82 });
    var mDeckEdge = mat(THREE, 0x7c5331, { roughness: 0.72 });
    var mTarget = mat(THREE, 0xf8fafc, { roughness: 0.75 });
    var mBullseye = mat(THREE, 0xdc2626, { roughness: 0.6 });
    var mFlag = mat(THREE, 0xe11d48, { roughness: 0.55, side: THREE.DoubleSide });
    var mPole = mat(THREE, 0xf8fafc, { roughness: 0.35, metalness: 0.25 });

    var netTex = makeGolfNetTexture(THREE);
    var mNet = new THREE.MeshStandardMaterial({
      map: netTex,
      transparent: true,
      opacity: 0.78,
      roughness: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    // (1) Driving Cage (揮桿練習場): lx = 1.8..11.4 (9.6m throw), lz = 6.2..13.8 (7.6m wide = 3 bays), H = 2.90m
    var cx0 = 1.8, cx1 = 11.4, cz0 = 6.2, cz1 = 13.8, cH = 2.90;
    var cw = cx1 - cx0, cd = cz1 - cz0, cMidX = (cx0 + cx1) * 0.5, cMidZ = (cz0 + cz1) * 0.5;
    var cp = K(cMidX, cMidZ);

    // Base synthetic turf floor inside cage
    addBox(THREE, grp, cw, 0.05, cd, cp[0], yDeck + 0.025, cp[1], mTurfMain);

    // Steel cage perimeter posts (2×3 bays)
    [cx0, (cx0 + cx1) * 0.5, cx1].forEach(function (px) {
      [cz0, cz1].forEach(function (pz) {
        var pt = K(px, pz);
        addBox(THREE, grp, 0.08, cH, 0.08, pt[0], yDeck + cH * 0.5, pt[1], mFrame);
      });
    });
    // Top horizontal steel rails & intermediate bay divider top beams
    addBox(THREE, grp, cw + 0.08, 0.08, 0.08, cp[0], yDeck + cH, K(cMidX, cz0)[1], mFrame);
    addBox(THREE, grp, cw + 0.08, 0.08, 0.08, cp[0], yDeck + cH, K(cMidX, cz1)[1], mFrame);
    [cx0, (cx0 + cx1) * 0.5, cx1].forEach(function (px) {
      var pt = K(px, cMidZ);
      addBox(THREE, grp, 0.08, 0.08, cd + 0.08, pt[0], yDeck + cH, pt[1], mFrame);
    });

    // Golf netting walls (≤2.5cm mesh): north, south, west target wall, and roof canopy
    var netW = new THREE.Mesh(new THREE.PlaneGeometry(cw, cH), mNet);
    netW.position.set(cp[0], yDeck + cH * 0.5, K(cMidX, cz0)[1]);
    grp.add(netW);
    var netS = new THREE.Mesh(new THREE.PlaneGeometry(cw, cH), mNet);
    netS.position.set(cp[0], yDeck + cH * 0.5, K(cMidX, cz1)[1]);
    grp.add(netS);
    var netBack = new THREE.Mesh(new THREE.PlaneGeometry(cd, cH), mNet);
    netBack.rotation.y = Math.PI / 2;
    netBack.position.set(K(cx0, cMidZ)[0], yDeck + cH * 0.5, cp[1]);
    grp.add(netBack);
    var netTop = new THREE.Mesh(new THREE.PlaneGeometry(cw, cd), mNet);
    netTop.rotation.x = Math.PI / 2;
    netTop.position.set(cp[0], yDeck + cH - 0.02, cp[1]);
    grp.add(netTop);

    // Anti-typhoon retractable hoist drums (可升降抗颱控制裝置) at west & east top beams
    [cx0 + 0.4, cx1 - 0.4].forEach(function (px) {
      [cz0 + 0.2, cz1 - 0.2].forEach(function (pz) {
        var pt = K(px, pz);
        var drum = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.24, 10), mWinch);
        drum.rotation.x = Math.PI / 2;
        drum.position.set(pt[0], yDeck + cH + 0.08, pt[1]);
        grp.add(drum);
      });
    });

    // 3 Target bullseye curtains hung near west end (lx = 2.25)
    var bayD = cd / 3;
    for (var b = 0; b < 3; b++) {
      var bz = cz0 + bayD * (b + 0.5);
      var tp = K(cx0 + 0.45, bz);
      addBox(THREE, grp, 0.05, 1.95, 1.80, tp[0], yDeck + 1.35, tp[1], mTarget, false);
      var bull = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 18), mBullseye);
      bull.rotation.z = Math.PI / 2;
      bull.position.set(tp[0] + 0.02, yDeck + 1.35, tp[1]);
      grp.add(bull);

      // Hitting mat + rubber tee base at east bay entrance (lx = 9.95)
      var mp = K(cx1 - 1.45, bz);
      addBox(THREE, grp, 1.45, 0.05, 1.45, mp[0], yDeck + 0.075, mp[1], mHitMat, false);
      var tee = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.09, 8), mWinch);
      tee.position.set(mp[0] - 0.35, yDeck + 0.13, mp[1]);
      grp.add(tee);

      // Divider net rails between bays
      if (b > 0) {
        var dp = K(cx1 - 1.5, cz0 + bayD * b);
        addBox(THREE, grp, 2.4, 1.25, 0.04, dp[0], yDeck + 0.65, dp[1], mNet, false);
      }
    }

    // (2) Raised Putting Green (推桿練習道): lx = 12.6..19.6 (7.0m), lz = 7.6..15.4 (7.8m), 2 cups + flagsticks
    var gx0 = 12.6, gx1 = 19.6, gz0 = 7.6, gz1 = 15.4;
    var gw = gx1 - gx0, gd = gz1 - gz0, gMid = K((gx0 + gx1) * 0.5, (gz0 + gz1) * 0.5);
    var pShape = new THREE.Shape();
    var rxR = gw * 0.5, ryR = gd * 0.5;
    pShape.absellipse(0, 0, rxR, ryR, 0, Math.PI * 2, false);
    // Timber raised deck base (+0.12m)
    var pBase = new THREE.Mesh(new THREE.ExtrudeGeometry(pShape, { depth: 0.12, bevelEnabled: false, curveSegments: 28 }), mDeckEdge);
    pBase.rotation.x = -Math.PI / 2;
    pBase.position.set(gMid[0], yDeck, gMid[1]);
    pBase.castShadow = true;
    grp.add(pBase);
    // Rough long-grass border collar
    var pRough = new THREE.Mesh(new THREE.ExtrudeGeometry(pShape, { depth: 0.04, bevelEnabled: false, curveSegments: 28 }), mTurfRough);
    pRough.rotation.x = -Math.PI / 2;
    pRough.scale.set(0.96, 0.96, 1);
    pRough.position.set(gMid[0], yDeck + 0.12, gMid[1]);
    grp.add(pRough);
    // Smooth putting green inner surface
    var pGreen = new THREE.Mesh(new THREE.ExtrudeGeometry(pShape, { depth: 0.03, bevelEnabled: false, curveSegments: 28 }), mTurfGreen);
    pGreen.rotation.x = -Math.PI / 2;
    pGreen.scale.set(0.76, 0.78, 1);
    pGreen.position.set(gMid[0], yDeck + 0.16, gMid[1]);
    grp.add(pGreen);

    // 2 Stainless cup holes & red pennant flagsticks
    [[14.7, 9.8], [17.4, 13.0]].forEach(function (hole, idx) {
      var hp = K(hole[0], hole[1]);
      var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 16), mat(THREE, 0x0f172a));
      cup.position.set(hp[0], yDeck + 0.212, hp[1]);
      grp.add(cup);
      var fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.38, 8), mPole);
      fPole.position.set(hp[0], yDeck + 0.88, hp[1]);
      fPole.castShadow = true;
      grp.add(fPole);
      var fShape = new THREE.Shape();
      fShape.moveTo(0, 0);
      fShape.lineTo(0.42, -0.13);
      fShape.lineTo(0, -0.26);
      fShape.closePath();
      var flag = new THREE.Mesh(new THREE.ShapeGeometry(fShape), mFlag);
      flag.position.set(hp[0] + 0.01, yDeck + 1.54, hp[1]);
      grp.add(flag);
    });

    ctx.registerMarker({
      id: 'mk-case-c-golf',
      subLayerId: 'golf-113',
      title: '高爾夫球練習場',
      category: '土木與運動',
      rx: KIT.x + 10.6,
      y: yDeck + 3.6,
      rz: KIT.z + 10.4,
      year: '113',
      blueprintCode: 'CASE-C',
      blueprintPath: BLUEPRINTS[6].path,
      specs: '設於中央廚房 2F 屋頂平台（太陽光電棚架下方挑高空間）。含揮桿練習場（3 打擊位、≤2.5cm 網目防護網及可升降抗颱控制裝置）與架高推桿練習道（擬真人造長草包邊、2 組洞杯與旗桿）。'
    });

    return grp;
  }

  // ==========================================================================
  // 6. TRACK-PREVIEW-116 (CASE-L 跑道及周邊設施整建工程規劃預覽, default OFF)
  // ==========================================================================
  function buildTrackPreview116(ctx) {
    var THREE = ctx.THREE, gx = ctx.gx, gz = ctx.gz;
    var T = ctx.SITE.track, SP = ctx.SITE.sprint;
    var grp = new THREE.Group();
    grp.name = 'CASE-L_Track_Preview';

    // Translucent cyan-blue preview overlay for proposed 13mm full-PU 6-lane resurfacing
    var outer = buildStadiumShape(THREE, T.straightHalf, T.outerR);
    var inner = buildStadiumShape(THREE, T.straightHalf, T.innerR);
    outer.holes.push(inner);
    var mPreviewPU = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3
    });
    var puMesh = new THREE.Mesh(new THREE.ShapeGeometry(outer, 48), mPreviewPU);
    puMesh.rotation.x = -Math.PI / 2;
    puMesh.position.set(gx(T.cx), 0.088, gz(T.cz));
    grp.add(puMesh);

    // Inner drainage channel rebuild + accessible anti-slip grating ring (教育部核定工項)
    var drainPts = buildStadiumShape(THREE, T.straightHalf, T.innerR - 0.35).getPoints(72).map(function (p) {
      return new THREE.Vector3(gx(T.cx + p.x), 0.125, gz(T.cz - p.y));
    });
    drainPts.push(drainPts[0]);
    var drainLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(drainPts),
      new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 1.0, gapSize: 0.45 })
    );
    drainLine.computeLineDistances();
    grp.add(drainLine);

    // Outer curb repair boundary (~330m) in warm amber dashed line
    var curbPts = buildStadiumShape(THREE, T.straightHalf, T.outerR + 0.25).getPoints(72).map(function (p) {
      return new THREE.Vector3(gx(T.cx + p.x), 0.12, gz(T.cz - p.y));
    });
    curbPts.push(curbPts[0]);
    var curbLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curbPts),
      new THREE.LineDashedMaterial({ color: 0xfbbf24, dashSize: 1.2, gapSize: 0.6 })
    );
    curbLine.computeLineDistances();
    grp.add(curbLine);

    // 8 Existing Catch Basins (陰井) retained & cleaned around inner drain
    var mBasin = mat(THREE, 0x0e7490, { roughness: 0.4, metalness: 0.55 });
    var basinCoords = [
      [T.cx - 10.5, T.cz - T.innerR + 0.45],
      [T.cx + 10.5, T.cz - T.innerR + 0.45],
      [T.cx - 10.5, T.cz + T.innerR - 0.45],
      [T.cx + 10.5, T.cz + T.innerR - 0.45],
      [T.cx - T.straightHalf - (T.innerR - 0.45) * 0.72, T.cz - 9.0],
      [T.cx - T.straightHalf - (T.innerR - 0.45) * 0.72, T.cz + 9.0],
      [T.cx + T.straightHalf + (T.innerR - 0.45) * 0.72, T.cz - 9.0],
      [T.cx + T.straightHalf + (T.innerR - 0.45) * 0.72, T.cz + 9.0]
    ];
    basinCoords.forEach(function (bc) {
      addBox(THREE, grp, 0.85, 0.14, 0.85, gx(bc[0]), 0.14, gz(bc[1]), mBasin, false);
    });

    // Central grass protection zone (中央草皮保護區 ~2,230m²) subtle green outline
    var turfShape = buildStadiumShape(THREE, T.straightHalf, T.innerR - 1.0);
    var mProtect = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.16, depthWrite: false });
    var protMesh = new THREE.Mesh(new THREE.ShapeGeometry(turfShape, 36), mProtect);
    protMesh.rotation.x = -Math.PI / 2;
    protMesh.position.set(gx(T.cx), 0.082, gz(T.cz));
    grp.add(protMesh);

    // Translucent planning safety fence envelope (~320m)
    var fencePts = buildStadiumShape(THREE, T.straightHalf, T.outerR + 1.4).getPoints(72).map(function (p) {
      return new THREE.Vector3(gx(T.cx + p.x), 1.65, gz(T.cz - p.y));
    });
    fencePts.push(fencePts[0]);
    grp.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(fencePts),
      new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.55 })
    ));

    // Sprint 100m straight preview ribbon
    addBox(THREE, grp, SP.x1 - SP.x0, 0.02, SP.z1 - SP.z0, gx((SP.x0 + SP.x1) * 0.5), 0.082, gz((SP.z0 + SP.z1) * 0.5), mPreviewPU, false);

    ctx.registerMarker({
      id: 'mk-case-l-track',
      subLayerId: 'track-preview-116',
      title: '116年跑道及周邊整建規劃預覽',
      category: '土木與運動',
      rx: T.cx,
      y: 3.2,
      rz: T.cz,
      year: '116',
      blueprintCode: 'CASE-L',
      blueprintPath: BLUEPRINTS[7].path,
      specs: '教育部核定運動操場及周邊設施整建計畫（目前由 CASE-J 辦理細部設計中，尚未上網招標；預覽圖層僅供校內工程介面討論）。範圍：既有跑道刨除（約 2,200m²、預設 6 道）＋AC 3cm 刨除與 4cm 新料＋≥13mm 全密式 PU、內排水溝面重作與無障礙防滑溝蓋、8 處陰井保留清理、約 330m 外緣石局部修補、中央草皮 2,230m² 保護復舊。（外排水溝未獲核定不予納列）'
    });

    return grp;
  }

  // ==========================================================================
  // REGISTER PLUGIN
  // ==========================================================================
  window.XIPU_3D_LAYERS.push({
    id: LAYER_ID,
    title: '戶外土木、運動與景觀工程 (113–116)',
    category: '土木與運動',
    defaultVisible: true,
    subLayers: [
      { id: 'stage-115', title: '司令台整修', defaultVisible: true },
      { id: 'air-quality-115', title: '空品淨化區', defaultVisible: true },
      { id: 'road-115', title: '道路與地坪整修', defaultVisible: true },
      { id: 'court-track-115', title: '籃球場防撞墊與跑道整修', defaultVisible: true },
      { id: 'golf-113', title: '高爾夫球練習場', defaultVisible: true },
      { id: 'track-preview-116', title: '跑道及周邊整建規劃預覽', defaultVisible: false }
    ],
    blueprints: BLUEPRINTS,
    build: function (ctx) {
      var root = new ctx.THREE.Group();
      root.name = 'Layer_Civil_Sports_113_116';

      var sgStage = buildStage115(ctx);
      var sgAir = buildAirQuality115(ctx);
      var sgRoad = buildRoad115(ctx);
      var sgCourt = buildCourtTrack115(ctx);
      var sgGolf = buildGolf113(ctx);
      var sgTrack116 = buildTrackPreview116(ctx);

      root.add(sgStage, sgAir, sgRoad, sgCourt, sgGolf, sgTrack116);
      root.userData.subGroups = {
        'stage-115': sgStage,
        'air-quality-115': sgAir,
        'road-115': sgRoad,
        'court-track-115': sgCourt,
        'golf-113': sgGolf,
        'track-preview-116': sgTrack116
      };

      return root;
    }
  });
})();

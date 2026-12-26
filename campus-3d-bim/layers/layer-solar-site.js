/* ============================================================================
 * 示範國中 3D Digital Twin — Layer Plugin: solar-site
 * 太陽光電、央廚機設、雜項與地籍使照
 *
 * Classic <script> IIFE (NO ES modules, UTF-8 without BOM, zero PII).
 * Complements existing index.html geometry without duplicating/z-fighting
 * existing roof solar (287 panels / 106.19 kW kitchen, 32 panels / 11.84 kW
 * terrace, 48 panels / 17.76 kW east annex, main roof & covered court PV).
 * ============================================================================ */
(function () {
  'use strict';

  window.XIPU_3D_LAYERS = window.XIPU_3D_LAYERS || [];

  const BLUEPRINTS = [
    {
      code: 'PV-P1',
      title: '屋頂型第一期租賃契約及第1次續約（主校舍＋風雨球場 190.12 kWp）',
      year: '光電與使照 105/115',
      path: ''
    },
    {
      code: 'PV-P2-A1',
      title: '屋頂型第二期太陽光電設計圖與結構計算書（135.79 kWp / 367 片）',
      year: '光電與使照 112',
      path: ''
    },
    {
      code: 'CK-A0-3',
      title: '中央廚房 CK-A0-3 面積計算表、全區配置圖、綠化與保水檢討',
      year: '光電與使照 110/111',
      path: ''
    },
    {
      code: 'CK-A1-1',
      title: '中央廚房 CK-A1-1 壹層、屋頂平面圖、單線圖、面積計算式',
      year: '110',
      path: ''
    },
    {
      code: 'CK-A5-4',
      title: '中央廚房 CK-A5-4 污水處理設施詳圖、SUS 304 油脂截留槽詳圖',
      year: '110',
      path: ''
    },
    {
      code: 'UP-102',
      title: '主校舍使用執照 102年主校舍使用執照',
      year: '光電與使照 102',
      path: ''
    },
    {
      code: 'UP-103',
      title: '風雨球場與守衛室使用執照 103年風雨球場與警衛室使用執照',
      year: '光電與使照 103',
      path: ''
    },
    {
      code: 'UP-111',
      title: '中央廚房使用執照 111年中央廚房使用執照',
      year: '光電與使照 111',
      path: ''
    },
    {
      code: 'CAD-102',
      title: '校區基地段地籍圖與土地標示（主基地與鄰接地號）',
      year: '光電與使照 102',
      path: ''
    },
    {
      code: 'SITE-103A',
      title: '車棚位置標註圖（103.10 北側學生與教職員車棚）',
      year: '103',
      path: ''
    },
    {
      code: 'SITE-103B',
      title: '風雨球場與警衛室位置圖及基本資料',
      year: '103',
      path: ''
    }
  ];

  function createCanvasLabel(THREE, text, bgColor, fgColor, borderColor, w, h, fontSize) {
    const c = document.createElement('canvas');
    c.width = w || 256;
    c.height = h || 64;
    const ctx2d = c.getContext('2d');
    ctx2d.fillStyle = bgColor || 'rgba(15, 23, 42, 0.90)';
    ctx2d.fillRect(0, 0, c.width, c.height);
    if (borderColor) {
      ctx2d.strokeStyle = borderColor;
      ctx2d.lineWidth = 4;
      ctx2d.strokeRect(2, 2, c.width - 4, c.height - 4);
    }
    ctx2d.fillStyle = fgColor || '#f8fafc';
    ctx2d.font = 'bold ' + (fontSize || 28) + 'px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    ctx2d.textAlign = 'center';
    ctx2d.textBaseline = 'middle';
    ctx2d.fillText(text, c.width / 2, c.height / 2 + 1);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function addBox(parent, THREE, w, h, d, x, y, z, mat, castShadow) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = !!castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addPipeSegment(parent, THREE, p0, p1, radius, mat) {
    const v0 = new THREE.Vector3(p0[0], p0[1], p0[2]);
    const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
    const dir = new THREE.Vector3().subVectors(v1, v0);
    const len = dir.length();
    if (len < 0.01) return null;
    const geom = new THREE.CylinderGeometry(radius, radius, len, 12);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(v0).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(mesh);
    return mesh;
  }

  function buildPolyOutline(THREE, gx, gz, pts, y, color, opacity) {
    const verts = pts.map(([rx, rz]) => new THREE.Vector3(gx(rx), y, gz(rz)));
    if (verts.length > 2) verts.push(verts[0].clone());
    const geom = new THREE.BufferGeometry().setFromPoints(verts);
    const mat = new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: opacity });
    return new THREE.Line(geom, mat);
  }

  function buildPolyFill(THREE, gx, gz, pts, y, color, opacity) {
    const shape = new THREE.Shape();
    pts.forEach(([rx, rz], idx) => {
      // Three.js Shape rotated by -PI/2 around X maps (x, y) -> (x, 0, -y)
      const sx = gx(rx);
      const sy = -gz(rz);
      if (idx === 0) shape.moveTo(sx, sy);
      else shape.lineTo(sx, sy);
    });
    shape.closePath();
    const geom = new THREE.ShapeGeometry(shape);
    geom.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: opacity,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.y = y;
    return mesh;
  }

  window.XIPU_3D_LAYERS.push({
    id: 'solar-site',
    title: '太陽光電、央廚機設、雜項與地籍使照',
    category: '光電與法規',
    defaultVisible: true,
    subLayers: [
      { id: 'solar-pv', title: '三期太陽光電系統 (變流器/檢修道/匯流箱/球場桁架)', defaultVisible: true },
      { id: 'bike-shed-103', title: '車棚與警衛室補強 (103.10 雜項使照)', defaultVisible: true },
      { id: 'kitchen-utilities', title: '央廚地下截油槽與污水池 (CK-A5-4 / CK-A0-3)', defaultVisible: true },
      { id: 'cadastral-permits', title: '地籍界線與使照標註 overlay', defaultVisible: false }
    ],
    blueprints: BLUEPRINTS,

    build(ctx) {
      const { THREE, gx, gz, ELEV, SITE, KIT, registerMarker } = ctx;
      const root = new THREE.Group();
      root.name = 'Layer_SolarSite';

      const grpSolar = new THREE.Group();
      grpSolar.name = 'SubLayer_SolarPV';

      const grpBike = new THREE.Group();
      grpBike.name = 'SubLayer_BikeShed103';

      const grpKitchenUtil = new THREE.Group();
      grpKitchenUtil.name = 'SubLayer_KitchenUtilities';

      const grpCadastral = new THREE.Group();
      grpCadastral.name = 'SubLayer_CadastralPermits';

      root.add(grpSolar, grpBike, grpKitchenUtil, grpCadastral);
      root.userData.subGroups = {
        'solar-pv': grpSolar,
        'bike-shed-103': grpBike,
        'kitchen-utilities': grpKitchenUtil,
        'cadastral-permits': grpCadastral
      };

      // Shared materials
      const matGalv = new THREE.MeshStandardMaterial({ color: 0xbec7d2, roughness: 0.42, metalness: 0.65 });
      const matDarkSteel = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.62 });
      const matBurgundySteel = new THREE.MeshStandardMaterial({ color: 0x7b2d4b, roughness: 0.46, metalness: 0.48 });
      const matSafetyYellow = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.50, metalness: 0.25 });
      const matInverter = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38, metalness: 0.45 });
      const matInverterLed = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.7 });
      const matCombiner = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.45, metalness: 0.35 });
      const matConduit = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45, metalness: 0.50 });
      const matConc = new THREE.MeshStandardMaterial({ color: 0xb8b5ad, roughness: 0.88, metalness: 0.04 });
      const matWhiteTrim = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55, metalness: 0.18 });
      const matPolycarb = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.58 });
      const matLedWarm = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfef08a, emissiveIntensity: 0.85 });
      const matAsphaltStripe = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.82 });
      const matRackSteel = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.7 });

      // Underground / utility materials
      const matPitGlass = new THREE.MeshStandardMaterial({ color: 0x0f172a, transparent: true, opacity: 0.28, roughness: 0.8, depthWrite: false });
      const matFrp = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.72, roughness: 0.38, metalness: 0.12 });
      const matFrpRib = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.42, metalness: 0.15 });
      const matManhole = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.55 });
      const matManholeRing = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5, metalness: 0.65 });
      const matSus304 = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.85 });
      const matSusGlass = new THREE.MeshStandardMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.42, roughness: 0.22, metalness: 0.6, depthWrite: false });
      const matGreaseWater = new THREE.MeshStandardMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.62, roughness: 0.25 });
      const matSewageWater = new THREE.MeshStandardMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.55, roughness: 0.25 });
      const matDrainPipe = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.40, metalness: 0.25 });
      const matVentPipe = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.55 });

      const CC = SITE.courtCovered;
      const AX = SITE.annex;
      const BSZ = SITE.bikeShedZ;

      function addInverterCabinet(parent, rx, yBase, rz, rotY, labelCode) {
        const g = new THREE.Group();
        g.position.set(gx(rx), yBase, gz(rz));
        g.rotation.y = rotY || 0;
        addBox(g, THREE, 0.72, 0.14, 0.44, 0, 0.07, 0, matConc, false);
        addBox(g, THREE, 0.58, 0.84, 0.30, 0, 0.56, 0, matInverter, true);
        addBox(g, THREE, 0.52, 0.16, 0.04, 0, 0.82, 0.16, matDarkSteel, false);
        addBox(g, THREE, 0.08, 0.04, 0.04, -0.14, 0.82, 0.175, matInverterLed, false);
        // Sunshade hood
        const hood = addBox(g, THREE, 0.78, 0.05, 0.48, 0, 1.03, 0.06, matGalv, true);
        hood.rotation.x = 0.12;
        if (labelCode) {
          const tex = createCanvasLabel(THREE, labelCode, '#0f172a', '#fbbf24', '#f59e0b', 192, 48, 24);
          const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.115), new THREE.MeshBasicMaterial({ map: tex }));
          sign.position.set(0, 0.58, 0.156);
          g.add(sign);
        }
        parent.add(g);
        return g;
      }

      function addCombinerBox(parent, rx, yBase, rz) {
        const g = new THREE.Group();
        g.position.set(gx(rx), yBase, gz(rz));
        addBox(g, THREE, 0.08, 0.95, 0.08, 0, 0.475, 0, matDarkSteel, false);
        addBox(g, THREE, 0.42, 0.46, 0.22, 0, 0.92, 0.06, matCombiner, true);
        addBox(g, THREE, 0.34, 0.08, 0.04, 0, 1.04, 0.17, matDarkSteel, false);
        parent.add(g);
      }

      // =====================================================================
      // 1. Sub-layer: solar-pv (Phase 1 & 2 details + Covered Court truss)
      //    Complements existing panels in index.html without overlap!
      // =====================================================================
      {
        const yRF = ELEV.RF;
        // 1A. Main building Phase 1 flat-roof catwalk walkways (y = RF + 0.18, clearing slab)
        const walkwayY = yRF + 0.18;
        // West, Center, East north-south & east-west service grating walkways
        addBox(grpSolar, THREE, 6.2, 0.05, 0.55, gx(3.9), walkwayY, gz(9.35), matGalv, false);
        addBox(grpSolar, THREE, 0.55, 0.05, 9.2, gx(7.15), walkwayY, gz(5.0), matGalv, false);
        addBox(grpSolar, THREE, 13.6, 0.05, 0.55, gx(45.1), walkwayY, gz(9.35), matGalv, false);
        addBox(grpSolar, THREE, 0.55, 0.05, 9.2, gx(38.0), walkwayY, gz(5.0), matGalv, false);
        addBox(grpSolar, THREE, 0.55, 0.05, 9.2, gx(52.05), walkwayY, gz(5.0), matGalv, false);
        addBox(grpSolar, THREE, 6.6, 0.05, 0.55, gx(68.4), walkwayY, gz(9.35), matGalv, false);
        addBox(grpSolar, THREE, 0.55, 0.05, 9.2, gx(64.8), walkwayY, gz(5.0), matGalv, false);
        // Connecting east-west spine walkway along north parapet clearance (rz = 0.25)
        addBox(grpSolar, THREE, 66.0, 0.04, 0.42, gx(39.6), walkwayY, gz(0.25), matGalv, false);

        // Safety yellow edge curbs & corner stanchions along flat-roof walkways
        [[3.9, 9.64, 6.2], [45.1, 9.64, 13.6], [68.4, 9.64, 6.6]].forEach(([cx, cz, len]) => {
          addBox(grpSolar, THREE, len, 0.06, 0.06, gx(cx), walkwayY + 0.04, gz(cz), matSafetyYellow, false);
        });

        // Main roof DC combiner boxes (匯流箱) & conduit runs
        addCombinerBox(grpSolar, 7.15, yRF, 2.5);
        addCombinerBox(grpSolar, 38.0, yRF, 2.5);
        addCombinerBox(grpSolar, 52.05, yRF, 2.5);
        addCombinerBox(grpSolar, 64.8, yRF, 2.5);

        // Main roof Phase 1 Inverter Bank (open west-south flat roof bay rx=1.8..6.2, rz=10.8 — clears mep-bim RF water towers at rx=73..78.5!)
        addInverterCabinet(grpSolar, 2.0, yRF, 10.8, 0, 'INV-1A');
        addInverterCabinet(grpSolar, 3.4, yRF, 10.8, 0, 'INV-1B');
        addInverterCabinet(grpSolar, 4.8, yRF, 10.8, 0, 'INV-1C');
        // Rooftop AC Disconnect Panel
        addBox(grpSolar, THREE, 0.56, 0.72, 0.36, gx(6.0), yRF + 0.56, gz(10.8), matDarkSteel, true);
        addBox(grpSolar, THREE, 0.10, 0.16, 0.06, gx(6.0), yRF + 0.62, gz(10.99), matSafetyYellow, false);

        // EMT conduit trunk from West/Center/East arrays -> Inverter Bank
        addPipeSegment(grpSolar, THREE, [gx(7.15), yRF + 0.32, gz(0.35)], [gx(64.8), yRF + 0.32, gz(0.35)], 0.045, matConduit);
        addPipeSegment(grpSolar, THREE, [gx(7.15), yRF + 0.32, gz(0.35)], [gx(7.15), yRF + 0.32, gz(9.35)], 0.045, matConduit);
        addPipeSegment(grpSolar, THREE, [gx(7.15), yRF + 0.32, gz(9.35)], [gx(2.0), yRF + 0.32, gz(9.35)], 0.045, matConduit);
        addPipeSegment(grpSolar, THREE, [gx(2.0), yRF + 0.32, gz(9.35)], [gx(2.0), yRF + 0.32, gz(10.8)], 0.040, matConduit);
        addPipeSegment(grpSolar, THREE, [gx(2.0), yRF + 0.32, gz(10.8)], [gx(6.0), yRF + 0.32, gz(10.8)], 0.040, matConduit);
        [7.15, 38.0, 52.05, 64.8].forEach((rx) => {
          addPipeSegment(grpSolar, THREE, [gx(rx), yRF + 0.32, gz(0.35)], [gx(rx), yRF + 0.32, gz(2.5)], 0.035, matConduit);
        });

        // 1B. Main building 3F Diagonal Terrace Phase 2 (11.84 kWp / 32 panels) inverter & conduit
        addInverterCabinet(grpSolar, 43.3, ELEV.F3, 10.62, 0, 'INV-2T');
        addPipeSegment(grpSolar, THREE, [gx(43.3), ELEV.F3 + 1.0, gz(10.62)], [gx(43.3), ELEV.F3 + 3.15, gz(10.62)], 0.035, matConduit);

        // 1C. Central Kitchen Phase 2 (106.19 kWp / 287 panels) inverter station + vertical riser conduits
        const kInvBaseX = KIT.x + 17.5;
        const kInvBaseZ = KIT.z - 0.55;
        addInverterCabinet(grpSolar, kInvBaseX, 0.08, kInvBaseZ, Math.PI, 'INV-2K1');
        addInverterCabinet(grpSolar, kInvBaseX + 1.05, 0.08, kInvBaseZ, Math.PI, 'INV-2K2');
        addInverterCabinet(grpSolar, kInvBaseX + 2.10, 0.08, kInvBaseZ, Math.PI, 'INV-2K3');
        // Concrete apron pad beneath kitchen inverter bank
        addBox(grpSolar, THREE, 3.6, 0.10, 0.95, gx(kInvBaseX + 1.05), 0.05, gz(kInvBaseZ), matConc, false);
        // Horizontal collector & vertical riser conduits up to kitchen Phase 2 roof array
        addPipeSegment(grpSolar, THREE, [gx(kInvBaseX), 1.12, gz(kInvBaseZ + 0.15)], [gx(kInvBaseX + 2.1), 1.12, gz(kInvBaseZ + 0.15)], 0.04, matConduit);
        addPipeSegment(grpSolar, THREE, [gx(kInvBaseX + 2.1), 1.12, gz(kInvBaseZ + 0.15)], [gx(kInvBaseX + 2.1), 8.25, gz(kInvBaseZ + 0.15)], 0.048, matConduit);
        // DC combiner box on kitchen north roof edge
        addCombinerBox(grpSolar, kInvBaseX + 2.1, 4.92, KIT.z + 0.65);

        // 1D. East Annex / Guardhouse Phase 2 (17.76 kWp / 48 panels) inverter + caged roof ladder
        addInverterCabinet(grpSolar, AX.x0 + 0.55, 1.35, AX.z0 - 0.30, Math.PI, 'INV-2G');
        addPipeSegment(grpSolar, THREE, [gx(AX.x0 + 0.55), 2.32, gz(AX.z0 - 0.18)], [gx(AX.x0 + 0.55), 4.05, gz(AX.z0 - 0.18)], 0.032, matConduit);
        // Vertical galvanized access ladder with safety hoop rings on north annex wall
        const ladX = AX.x0 + 4.35;
        const ladZ = AX.z0 - 0.22;
        addBox(grpSolar, THREE, 0.05, 3.85, 0.05, gx(ladX - 0.22), 1.925, gz(ladZ), matGalv, false);
        addBox(grpSolar, THREE, 0.05, 3.85, 0.05, gx(ladX + 0.22), 1.925, gz(ladZ), matGalv, false);
        for (let ry = 0.4; ry <= 3.7; ry += 0.35) {
          addBox(grpSolar, THREE, 0.46, 0.035, 0.035, gx(ladX), ry, gz(ladZ), matGalv, false);
        }
        [2.2, 2.9, 3.6].forEach((hy) => {
          const hoop = new THREE.Mesh(
            new THREE.TorusGeometry(0.36, 0.025, 6, 16, Math.PI),
            matSafetyYellow
          );
          hoop.rotation.x = Math.PI / 2;
          hoop.rotation.z = Math.PI;
          hoop.position.set(gx(ladX), hy, gz(ladZ - 0.08));
          grpSolar.add(hoop);
        });

        // 1E. Covered Court (103.4, 風雨球場) Real-Photo Burgundy Steel Portal Truss & Solar Rack Upgrades
        //     Matches 風雨球場.JPG maroon/burgundy H-beam portal frames + RC footing plinths!
        const colXs = [CC.cx - CC.w / 2 + 1.0, CC.cx, CC.cx + CC.w / 2 - 1.0];
        const colZs = [CC.cz - CC.d / 2 + 0.8, CC.cz + CC.d / 2 - 0.8];
        // Concrete footing plinth collars wrapping the 6 main steel columns
        colXs.forEach((cx) => {
          colZs.forEach((cz) => {
            addBox(grpSolar, THREE, 0.92, 0.92, 0.92, gx(cx), 0.46, gz(cz), matConc, true);
            // Sloped bevel cap
            addBox(grpSolar, THREE, 0.98, 0.12, 0.98, gx(cx), 0.96, gz(cz), matWhiteTrim, false);
            // Burgundy H-beam steel sleeve cladding wrapping existing 0.45m column
            addBox(grpSolar, THREE, 0.50, 7.25, 0.50, gx(cx), 4.65, gz(cz), matBurgundySteel, false);
            // Eave knee brace / gusset angled toward court center
            const zDir = cz < CC.cz ? 1 : -1;
            const knee = addBox(grpSolar, THREE, 0.18, 0.24, 2.25, gx(cx), 7.52, gz(cz + zDir * 0.95), matBurgundySteel, false);
            knee.rotation.x = zDir * 0.62;
          });
        });
        // 5 Transverse Burgundy Portal Frame Rafters + Arch Ridge Ribs beneath existing roof deck (y=8.37)
        const ribCount = 5;
        for (let i = 0; i < ribCount; i++) {
          const rx = CC.cx - CC.w / 2 + 1.0 + i * ((CC.w - 2.0) / (ribCount - 1));
          // Slightly arched dual rafters meeting at court center
          [-1, 1].forEach((side) => {
            const raft = addBox(grpSolar, THREE, 0.26, 0.34, CC.d * 0.5 + 0.4, gx(rx), 8.20, gz(CC.cz + side * (CC.d * 0.25)), matBurgundySteel, true);
            raft.rotation.x = side * 0.018;
          });
          // Tie cord strut
          addBox(grpSolar, THREE, 0.16, 0.18, CC.d - 2.2, gx(rx), 8.05, gz(CC.cz), matBurgundySteel, false);
        }
        // Longitudinal steel purlins under roof deck + overhanging eave fascia trim in burgundy
        [-8.2, -4.1, 0, 4.1, 8.2].forEach((dz) => {
          addBox(grpSolar, THREE, CC.w + 0.4, 0.16, 0.14, gx(CC.cx), 8.28, gz(CC.cz + dz), matDarkSteel, false);
        });
        addBox(grpSolar, THREE, CC.w + 0.24, 0.50, 0.14, gx(CC.cx), 8.58, gz(CC.cz - CC.d / 2 - 0.08), matBurgundySteel, false);
        addBox(grpSolar, THREE, CC.w + 0.24, 0.50, 0.14, gx(CC.cx), 8.58, gz(CC.cz + CC.d / 2 + 0.08), matBurgundySteel, false);
        // 8 Suspended LED High-Bay Court Lights
        [-9.2, -3.1, 3.1, 9.2].forEach((dx) => {
          [-5.2, 5.2].forEach((dz) => {
            addBox(grpSolar, THREE, 0.72, 0.10, 0.40, gx(CC.cx + dx), 7.94, gz(CC.cz + dz), matDarkSteel, false);
            addBox(grpSolar, THREE, 0.62, 0.04, 0.30, gx(CC.cx + dx), 7.88, gz(CC.cz + dz), matLedWarm, false);
          });
        });
        // Solar rack catwalk strips & side inverter cabinets on East edge of Covered Court
        addBox(grpSolar, THREE, CC.w - 3.6, 0.04, 0.34, gx(CC.cx), 8.87, gz(CC.cz - CC.d / 2 + 0.85), matGalv, false);
        addBox(grpSolar, THREE, CC.w - 3.6, 0.04, 0.34, gx(CC.cx), 8.87, gz(CC.cz + CC.d / 2 - 0.85), matGalv, false);
        addInverterCabinet(grpSolar, CC.cx + CC.w / 2 - 0.38, 1.05, CC.cz - CC.d / 2 + 0.8, Math.PI / 2, 'INV-1C1');
        addInverterCabinet(grpSolar, CC.cx + CC.w / 2 - 0.38, 1.05, CC.cz + CC.d / 2 - 0.8, Math.PI / 2, 'INV-1C2');
        addPipeSegment(grpSolar, THREE, [gx(CC.cx + CC.w / 2 - 0.38), 2.05, gz(CC.cz - CC.d / 2 + 0.8)], [gx(CC.cx + CC.w / 2 - 0.38), 8.85, gz(CC.cz - CC.d / 2 + 0.8)], 0.04, matConduit);
        addPipeSegment(grpSolar, THREE, [gx(CC.cx + CC.w / 2 - 0.38), 2.05, gz(CC.cz + CC.d / 2 - 0.8)], [gx(CC.cx + CC.w / 2 - 0.38), 8.85, gz(CC.cz + CC.d / 2 - 0.8)], 0.04, matConduit);
      }

      // =====================================================================
      // 2. Sub-layer: bike-shed-103 (103.10 Bike Shed + Guardhouse Refinements)
      //    Per 附屬車棚配置圖, 風雨球場與警衛室配置圖, and 103年風雨球場與警衛室使用執照
      // =====================================================================
      {
        const bx0 = SITE.bikeShed[0][0];
        const bx1 = SITE.bikeShed[0][1];
        const bcx = (bx0 + bx1) / 2;
        const blen = bx1 - bx0;

        // Valance fascia trim proud of existing roof slab (y = 2.67..2.83)
        addBox(grpBike, THREE, blen + 0.16, 0.24, 0.08, gx(bcx), 2.75, gz(BSZ + 1.79), matWhiteTrim, false);
        addBox(grpBike, THREE, blen + 0.16, 0.24, 0.08, gx(bcx), 2.75, gz(BSZ - 1.79), matGalv, false);
        // Translucent front weather valance lip
        const lip = addBox(grpBike, THREE, blen, 0.06, 0.45, gx(bcx), 2.62, gz(BSZ + 1.98), matPolycarb, false);
        lip.rotation.x = 0.32;

        // Rear steel columns + transverse angled cantilever ribs every 3.0m
        for (let px = bx0 + 0.5; px <= bx1 - 0.4; px += 6.0) {
          addBox(grpBike, THREE, 0.14, 2.64, 0.14, gx(px), 1.32, gz(BSZ - 1.32), matDarkSteel, true);
          // Concrete base collar
          addBox(grpBike, THREE, 0.30, 0.18, 0.30, gx(px), 0.09, gz(BSZ - 1.32), matConc, false);
          // Rear rainwater downspout
          addPipeSegment(grpBike, THREE, [gx(px + 0.12), 0.08, gz(BSZ - 1.46)], [gx(px + 0.12), 2.68, gz(BSZ - 1.46)], 0.038, matGalv);
        }
        for (let rx = bx0 + 1.0; rx <= bx1 - 0.8; rx += 3.0) {
          const rib = addBox(grpBike, THREE, 0.09, 0.16, 3.35, gx(rx), 2.58, gz(BSZ), matDarkSteel, false);
          rib.rotation.x = 0.035;
        }
        // Under-canopy longitudinal security LED strips
        for (let lx = bx0 + 4.0; lx <= bx1 - 4.0; lx += 8.0) {
          addBox(grpBike, THREE, 1.4, 0.05, 0.12, gx(lx), 2.62, gz(BSZ + 0.4), matLedWarm, false);
        }
        // Painted bicycle/scooter parking stall lines (y = 0.072, above existing 0.065 asphalt)
        for (let sx = bx0 + 2.0; sx <= bx1 - 2.0; sx += 2.0) {
          addBox(grpBike, THREE, 0.06, 0.012, 2.55, gx(sx), 0.072, gz(BSZ + 0.10), matAsphaltStripe, false);
        }
        // Galvanized U-shaped wheel parking racks (selected bays)
        for (let bx = bx0 + 3.0; bx <= bx1 - 3.0; bx += 6.0) {
          [-0.9, 0.0, 0.9].forEach((dx) => {
            addBox(grpBike, THREE, 0.045, 0.52, 0.045, gx(bx + dx), 0.30, gz(BSZ - 0.85), matRackSteel, false);
            addBox(grpBike, THREE, 0.045, 0.52, 0.045, gx(bx + dx), 0.30, gz(BSZ - 0.35), matRackSteel, false);
            addBox(grpBike, THREE, 0.045, 0.045, 0.55, gx(bx + dx), 0.56, gz(BSZ - 0.60), matRackSteel, false);
          });
        }

        // Guardhouse / East Annex (103.4, 使照 65.31 ㎡) Architectural Details
        const aw = AX.x1 - AX.x0;
        const ad = AX.z1 - AX.z0;
        const acx = (AX.x0 + AX.x1) / 2;
        const acz = (AX.z0 + AX.z1) / 2;
        const bayD = ad / 4;
        const roomNames = ['17-1 檔案室', '4-1 體育器材室', '22-1 備勤室', '14-1 警衛室'];
        for (let i = 0; i < 4; i++) {
          const rz0 = AX.z0 + i * bayD;
          const doorCz = rz0 + 0.85;
          // Glass rain canopy awning over each west entry door
          const awn = addBox(grpBike, THREE, 0.95, 0.045, 1.38, gx(AX.x0 - 0.48), 2.52, gz(doorCz), matPolycarb, false);
          awn.rotation.z = 0.08;
          addBox(grpBike, THREE, 0.92, 0.06, 0.06, gx(AX.x0 - 0.46), 2.46, gz(doorCz - 0.62), matDarkSteel, false);
          addBox(grpBike, THREE, 0.92, 0.06, 0.06, gx(AX.x0 - 0.46), 2.46, gz(doorCz + 0.62), matDarkSteel, false);
          // Crisp room nameplate plaque (zero PII)
          const pTex = createCanvasLabel(THREE, roomNames[i], '#1e293b', '#e2e8f0', '#64748b', 256, 64, 30);
          const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.23), new THREE.MeshBasicMaterial({ map: pTex }));
          plaque.rotation.y = -Math.PI / 2;
          plaque.position.set(gx(AX.x0 - 0.025), 2.02, gz(rz0 + 2.35));
          grpBike.add(plaque);
        }
        // Annex parapet flashing trim & corner downspouts
        addBox(grpBike, THREE, aw + 0.48, 0.06, 0.08, gx(acx), 3.63, gz(AX.z0 - 0.22), matGalv, false);
        addBox(grpBike, THREE, aw + 0.48, 0.06, 0.08, gx(acx), 3.63, gz(AX.z1 + 0.22), matGalv, false);
        addPipeSegment(grpBike, THREE, [gx(AX.x0 - 0.08), 0.12, gz(AX.z0 - 0.08)], [gx(AX.x0 - 0.08), 3.45, gz(AX.z0 - 0.08)], 0.042, matGalv);
        addPipeSegment(grpBike, THREE, [gx(AX.x0 - 0.08), 0.12, gz(AX.z1 + 0.08)], [gx(AX.x0 - 0.08), 3.45, gz(AX.z1 + 0.08)], 0.042, matGalv);
        // Guardhouse north exterior AC condenser bracket
        addBox(grpBike, THREE, 0.78, 0.56, 0.32, gx(AX.x0 + 1.85), 2.25, gz(AX.z0 - 0.22), matWhiteTrim, true);
        addBox(grpBike, THREE, 0.42, 0.42, 0.04, gx(AX.x0 + 1.68), 2.25, gz(AX.z0 - 0.39), matDarkSteel, false);
      }

      // =====================================================================
      // 3. Sub-layer: kitchen-utilities (CK-A5-4 / CK-A0-3 Underground Cutaway)
      //    FRP Sewage Treatment Tank (10.01 CMD, D=250xL=554cm, 4x50cm manholes)
      //    SUS 304 Grease Interceptor (800L, 1850x975x903mm)
      // =====================================================================
      {
        const ku = (lx, lz) => [gx(KIT.x + lx), gz(KIT.z + lz)];

        // 3A. Precast FRP Sewage Treatment Tank (預鑄式 FRP 污水處理槽, 預建污字第0847-02號)
        //     Located outside NE east wall of KIT (clearing A08 3x5T water tanks at lx=21.2..25.0)
        const [stX, stZ] = ku(29.35, 2.75);
        const stLen = 5.54;
        const stRad = 1.25; // D=250cm
        // Semi-translucent excavation cutaway pit frame
        addBox(grpKitchenUtil, THREE, stLen + 0.9, 0.06, stRad * 2 + 0.9, stX, 0.04, stZ, matPitGlass, false);
        const pitCurbPts = [
          [KIT.x + 29.35 - 3.22, KIT.z + 2.75 - 1.70],
          [KIT.x + 29.35 + 3.22, KIT.z + 2.75 - 1.70],
          [KIT.x + 29.35 + 3.22, KIT.z + 2.75 + 1.70],
          [KIT.x + 29.35 - 3.22, KIT.z + 2.75 + 1.70]
        ];
        grpKitchenUtil.add(buildPolyOutline(THREE, gx, gz, pitCurbPts, 0.09, 0x38bdf8, 0.92));

        // Underground FRP cylinder tank (buried center at y = -1.42 so top crown is -0.17 below GL)
        const tankMesh = new THREE.Mesh(new THREE.CylinderGeometry(stRad, stRad, stLen, 24), matFrp);
        tankMesh.rotation.z = Math.PI / 2;
        tankMesh.position.set(stX, -1.42, stZ);
        grpKitchenUtil.add(tankMesh);
        // End hemispherical caps
        [-stLen / 2, stLen / 2].forEach((dx) => {
          const cap = new THREE.Mesh(new THREE.SphereGeometry(stRad, 18, 12), matFrp);
          cap.scale.set(0.32, 1.0, 1.0);
          cap.position.set(stX + dx, -1.42, stZ);
          grpKitchenUtil.add(cap);
        });
        // Structural reinforcing rings (加勁環箍)
        [-2.0, -0.7, 0.7, 2.0].forEach((dx) => {
          const rib = new THREE.Mesh(new THREE.TorusGeometry(stRad + 0.04, 0.06, 8, 24), matFrpRib);
          rib.rotation.y = Math.PI / 2;
          rib.position.set(stX + dx, -1.42, stZ);
          grpKitchenUtil.add(rib);
        });
        // Translucent internal wastewater volume indicator
        const innerWater = new THREE.Mesh(new THREE.CylinderGeometry(stRad * 0.88, stRad * 0.88, stLen * 0.92, 16, 1, false, 0, Math.PI), matSewageWater);
        innerWater.rotation.z = Math.PI / 2;
        innerWater.rotation.x = Math.PI / 2;
        innerWater.position.set(stX, -1.52, stZ);
        grpKitchenUtil.add(innerWater);
        // 4 x 50cm circular manhole risers & lids flush at GL (y = 0.08)
        [-2.05, -0.75, 0.55, 1.95].forEach((dx) => {
          const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.36, 16), matFrpRib);
          riser.position.set(stX + dx, -0.10, stZ);
          grpKitchenUtil.add(riser);
          const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 18), matManholeRing);
          ring.position.set(stX + dx, 0.075, stZ);
          grpKitchenUtil.add(ring);
          const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.075, 18), matManhole);
          lid.position.set(stX + dx, 0.085, stZ);
          grpKitchenUtil.add(lid);
        });
        // Air blower & dosing cabinet next to tank
        const [blX, blZ] = ku(29.35, 0.55);
        addBox(grpKitchenUtil, THREE, 1.15, 0.14, 0.65, blX, 0.07, blZ, matConc, false);
        addBox(grpKitchenUtil, THREE, 0.92, 0.95, 0.48, blX, 0.615, blZ, matSus304, true);
        addBox(grpKitchenUtil, THREE, 0.32, 0.14, 0.04, blX - 0.18, 0.86, blZ + 0.25, matDarkSteel, false);
        // Biogas vent riser pipe (沼氣排氣管接至屋頂排放)
        addPipeSegment(grpKitchenUtil, THREE, [stX + 1.5, -0.25, stZ - 0.95], [stX + 1.5, 0.45, stZ - 0.95], 0.055, matVentPipe);
        addPipeSegment(grpKitchenUtil, THREE, [stX + 1.5, 0.45, stZ - 0.95], [stX - 4.1, 0.45, stZ - 0.95], 0.055, matVentPipe);
        addPipeSegment(grpKitchenUtil, THREE, [stX - 4.1, 0.45, stZ - 0.95], [stX - 4.1, 5.65, stZ - 0.95], 0.055, matVentPipe);
        // Subtle floating site sign beside blower cabinet
        const stTex = createCanvasLabel(THREE, 'FRP污水槽 10.01CMD', '#0c4a6e', '#e0f2fe', '#38bdf8', 320, 64, 26);
        const stSign = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.37), new THREE.MeshBasicMaterial({ map: stTex, side: THREE.DoubleSide }));
        stSign.position.set(blX, 1.38, blZ);
        grpKitchenUtil.add(stSign);

        // 3B. SUS 304 800L Grease Interceptor (油脂截留槽, 1850x975x903mm)
        const [gtX, gtZ] = ku(26.35, 5.65);
        const gtW = 1.85, gtH = 0.903, gtD = 0.975;
        // Cutaway rim border flush at GL
        const gtRimPts = [
          [KIT.x + 26.35 - 1.25, KIT.z + 5.65 - 0.80],
          [KIT.x + 26.35 + 1.25, KIT.z + 5.65 - 0.80],
          [KIT.x + 26.35 + 1.25, KIT.z + 5.65 + 0.80],
          [KIT.x + 26.35 - 1.25, KIT.z + 5.65 + 0.80]
        ];
        grpKitchenUtil.add(buildPolyOutline(THREE, gx, gz, gtRimPts, 0.09, 0xf59e0b, 0.95));
        addBox(grpKitchenUtil, THREE, gtW + 0.55, 0.05, gtD + 0.55, gtX, 0.035, gtZ, matPitGlass, false);
        // Semi-translucent stainless steel body buried below GL (-0.98 to -0.08)
        addBox(grpKitchenUtil, THREE, gtW, gtH, gtD, gtX, -0.53, gtZ, matSusGlass, false);
        // Amber grease layer & internal SUS 304 baffle plates (A movable x2, B fixed x1) + strainer
        addBox(grpKitchenUtil, THREE, gtW - 0.08, 0.58, gtD - 0.08, gtX, -0.64, gtZ, matGreaseWater, false);
        addBox(grpKitchenUtil, THREE, 0.24, 0.52, gtD - 0.14, gtX - 0.68, -0.45, gtZ, matSus304, false); // Strainer
        addBox(grpKitchenUtil, THREE, 0.04, 0.66, gtD - 0.12, gtX - 0.15, -0.44, gtZ, matSus304, false); // Baffle A1
        addBox(grpKitchenUtil, THREE, 0.04, 0.66, gtD - 0.12, gtX + 0.32, -0.44, gtZ, matSus304, false); // Baffle A2
        addBox(grpKitchenUtil, THREE, 0.04, 0.45, gtD - 0.12, gtX - 0.35, -0.72, gtZ, matDarkSteel, false); // Fixed baffle B
        // Diamond-plate top cover frame (1930x1055x50mm, semi-translucent center window to inspect baffles)
        addBox(grpKitchenUtil, THREE, 1.93, 0.05, 0.14, gtX, 0.075, gtZ - 0.455, matSus304, false);
        addBox(grpKitchenUtil, THREE, 1.93, 0.05, 0.14, gtX, 0.075, gtZ + 0.455, matSus304, false);
        addBox(grpKitchenUtil, THREE, 0.16, 0.05, 1.055, gtX - 0.885, 0.075, gtZ, matSus304, false);
        addBox(grpKitchenUtil, THREE, 0.16, 0.05, 1.055, gtX + 0.885, 0.075, gtZ, matSus304, false);

        const gtTex = createCanvasLabel(THREE, '油脂截留槽 800L', '#78350f', '#fef3c7', '#f59e0b', 288, 56, 26);
        const gtSign = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.30), new THREE.MeshBasicMaterial({ map: gtTex, side: THREE.DoubleSide }));
        gtSign.position.set(gtX, 0.72, gtZ);
        grpKitchenUtil.add(gtSign);

        // 3C. Underground Piping Network (6" 150mm & 4" 100mm) + Discharge Manholes -> 污水排水暗管
        const [inX, inZ] = ku(25.0, 5.65);
        addPipeSegment(grpKitchenUtil, THREE, [inX, -0.45, inZ], [gtX - 0.92, -0.45, gtZ], 0.075, matGreaseWater); // Kitchen outlet -> grease trap
        const [mh1X, mh1Z] = ku(28.05, 5.65);
        addPipeSegment(grpKitchenUtil, THREE, [gtX + 0.92, -0.48, gtZ], [mh1X, -0.48, mh1Z], 0.075, matDrainPipe);
        addPipeSegment(grpKitchenUtil, THREE, [mh1X, -0.48, mh1Z], [stX - 1.55, -0.58, stZ + 0.95], 0.075, matDrainPipe);
        // Treated effluent discharge pipe heading east to 「污水排水暗管」
        const [mh2X, mh2Z] = ku(34.5, 2.75);
        const [mh3X, mh3Z] = ku(40.8, 2.75);
        addPipeSegment(grpKitchenUtil, THREE, [stX + 2.75, -0.72, stZ], [mh2X, -0.72, mh2Z], 0.065, matDrainPipe);
        addPipeSegment(grpKitchenUtil, THREE, [mh2X, -0.72, mh2Z], [mh3X, -0.72, mh3Z], 0.065, matDrainPipe);
        addPipeSegment(grpKitchenUtil, THREE, [mh3X, -0.72, mh3Z], [mh3X, -0.72, mh3Z + 8.5], 0.065, matDrainPipe);
        // Surface inspection manhole covers along discharge run
        [[mh1X, mh1Z], [mh2X, mh2Z], [mh3X, mh3Z]].forEach(([mx, mz]) => {
          const r = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16), matManholeRing);
          r.position.set(mx, 0.065, mz);
          grpKitchenUtil.add(r);
          const l = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.078, 16), matManhole);
          l.position.set(mx, 0.074, mz);
          grpKitchenUtil.add(l);
        });
      }

      // =====================================================================
      // 4. Sub-layer: cadastral-permits (DEFAULT HIDDEN)
      //    Boundary polygons & translucent permit footprints per 地籍配置圖,
      //    CK-A0-3, (102)01897, (103)02527, and (111)01853.
      // =====================================================================
      {
        // Campus Main Lot approximate cadastral boundary (校區基地段主基地地號, 18,496.95 ㎡)
        const lotMain = [
          [-56.0, -17.5], [122.8, -14.8], [122.8, 49.5], [121.5, 96.5],
          [16.0, 98.2], [-22.0, 95.5], [-63.5, 75.5], [-60.5, 36.0], [-56.0, -17.5]
        ];
        grpCadastral.add(buildPolyOutline(THREE, gx, gz, lotMain, 0.32, 0x10b981, 0.95));
        grpCadastral.add(buildPolyOutline(THREE, gx, gz, lotMain, 1.35, 0x34d399, 0.55));
        // Main Lot subtle translucent tint
        grpCadastral.add(buildPolyFill(THREE, gx, gz, lotMain, 0.14, 0x10b981, 0.05));

        // Adjacent road widening / reference parcels from 地籍配置圖 (east strip, SE arc)
        const lotEast = [[123.1, -13.0], [124.8, -13.0], [124.8, 38.0], [123.1, 38.0]];
        grpCadastral.add(buildPolyFill(THREE, gx, gz, lotEast, 0.16, 0xfbbf24, 0.24));
        grpCadastral.add(buildPolyOutline(THREE, gx, gz, lotEast, 0.24, 0xf59e0b, 0.9));

        const lotSouth = [[68.0, 96.8], [98.0, 96.0], [120.5, 94.5], [118.0, 98.8], [66.5, 99.6]];
        grpCadastral.add(buildPolyFill(THREE, gx, gz, lotSouth, 0.16, 0x84cc16, 0.22));
        grpCadastral.add(buildPolyOutline(THREE, gx, gz, lotSouth, 0.24, 0xa3e635, 0.85));

        // Permit Footprint 1: 102年主校舍使用執照 — Main Building (D4, 3,215.85 ㎡)
        const p102 = [[-1.0, -1.0], [83.7, -1.0], [83.7, 17.0], [-1.0, 17.0]];
        grpCadastral.add(buildPolyFill(THREE, gx, gz, p102, 0.20, 0x38bdf8, 0.18));
        grpCadastral.add(buildPolyOutline(THREE, gx, gz, p102, 0.36, 0x38bdf8, 0.95));
        grpCadastral.add(buildPolyOutline(THREE, gx, gz, p102, ELEV.RF + 0.45, 0x38bdf8, 0.70));

        // Permit Footprint 2: 103年風雨球場與警衛室使用執照 — Covered Court (460.80 ㎡) + Guardhouse/Annex (65.31 ㎡)
        const p103Court = [
          [CC.cx - CC.w / 2 - 0.5, CC.cz - CC.d / 2 - 0.5],
          [CC.cx + CC.w / 2 + 0.5, CC.cz - CC.d / 2 - 0.5],
          [CC.cx + CC.w / 2 + 0.5, CC.cz + CC.d / 2 + 0.5],
          [CC.cx - CC.w / 2 - 0.5, CC.cz + CC.d / 2 + 0.5]
        ];
        grpCadastral.add(buildPolyFill(THREE, gx, gz, p103Court, 0.22, 0xf43f5e, 0.20));
        grpCadastral.add(buildPolyOutline(THREE, gx, gz, p103Court, 0.38, 0xf43f5e, 0.95));

        const p103Guard = [[AX.x0 - 0.5, AX.z0 - 0.5], [AX.x1 + 0.5, AX.z0 - 0.5], [AX.x1 + 0.5, AX.z1 + 0.5], [AX.x0 - 0.5, AX.z1 + 0.5]];
        grpCadastral.add(buildPolyFill(THREE, gx, gz, p103Guard, 0.22, 0xf43f5e, 0.22));
        grpCadastral.add(buildPolyOutline(THREE, gx, gz, p103Guard, 0.38, 0xf43f5e, 0.95));

        // Permit Footprint 3: 111年中央廚房使用執照 — Central Kitchen (B3, 761.29 ㎡)
        const p111Kit = [
          [KIT.x - 1.0, KIT.z - 1.0],
          [KIT.x + 26.2, KIT.z - 1.0],
          [KIT.x + 26.2, KIT.z + 15.8],
          [KIT.x + 31.5, KIT.z + 15.8],
          [KIT.x + 31.5, KIT.z + 24.4],
          [KIT.x - 1.0, KIT.z + 24.4]
        ];
        grpCadastral.add(buildPolyFill(THREE, gx, gz, p111Kit, 0.22, 0xf59e0b, 0.20));
        grpCadastral.add(buildPolyOutline(THREE, gx, gz, p111Kit, 0.38, 0xf59e0b, 0.95));

        // Corner survey monument stakes around Main Lot
        lotMain.slice(0, -1).forEach(([rx, rz]) => {
          const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.5, 8), matSafetyYellow);
          stake.position.set(gx(rx), 0.75, gz(rz));
          grpCadastral.add(stake);
        });
      }

      // =====================================================================
      // 5. Register clickable 3D blueprint markers (ZERO PII)
      // =====================================================================
      if (typeof registerMarker === 'function') {
        const markers = [
          {
            id: 'solar-phase1',
            subLayerId: 'solar-pv',
            title: '屋頂型第 1 期太陽光電（主校舍＋風雨球場）',
            category: '光電',
            rx: 3.4, y: ELEV.RF + 0.8, rz: 10.8,
            year: '光電與使照 105/115',
            blueprintCode: 'PV-P1',
            blueprintPath: BLUEPRINTS[0].path,
            specs: {
              設置標的: 'D4 國中教室屋頂 (970.31㎡) ＋ D4 風雨球場屋頂 (460.80㎡)',
              裝置容量: '合計 190.12 kWp（原約未細分單棟片數）',
              租賃期間: '原約 105.04.27～115.03.26；第 1 次續約 115.03.27～125.02.26 (119 個月)',
              售電回饋率: '依公有房舍屋頂設置太陽光電標租規範',
              併網電壓: '臺電三相四線 220V/380V'
            }
          },
          {
            id: 'solar-phase2-kitchen',
            subLayerId: 'solar-pv',
            title: '屋頂型第 2 期光電 — 中央廚房',
            category: '光電',
            rx: KIT.x + 18.5, y: 9.8, rz: KIT.z + 11.5,
            year: '光電與使照 112',
            blueprintCode: 'PV-P2-A1(2)',
            blueprintPath: BLUEPRINTS[1].path,
            specs: {
              模組規格: '單晶 370W (TSEC TS60-AMH-370 H1) × 287 片',
              裝置容量: '106.19 kWp（二期全案合計 135.79 kWp / 367 片）',
              投影與步道: '水平投影 522.83㎡；維修步道 30.57㎡ (5.85% < 30% OK)',
              結構型式: 'H 型鋼 300×150、C 型鋼 150×65 雙斜人字棚架'
            }
          },
          {
            id: 'solar-phase2-terrace',
            subLayerId: 'solar-pv',
            title: '屋頂型第 2 期光電 — 主校舍 3F 露臺',
            category: '光電',
            rx: 53.0, y: ELEV.F3 + 3.4, rz: 13.0,
            year: '光電與使照 112',
            blueprintCode: 'PV-P2-A1(3)',
            blueprintPath: BLUEPRINTS[1].path,
            specs: {
              模組規格: '單晶 370W × 32 片',
              裝置容量: '11.84 kWp',
              投影與步道: '水平投影 58.29㎡；維修步道 17.43㎡ (29.90% < 30% OK)',
              結構型式: 'H 型鋼 200×100、高側 +360cm／低側 +261.8cm'
            }
          },
          {
            id: 'solar-phase2-guard',
            subLayerId: 'solar-pv',
            title: '屋頂型第 2 期光電 — 守衛室／附屬建物',
            category: '光電',
            rx: 117.7, y: 6.5, rz: 30.8,
            year: '光電與使照 112',
            blueprintCode: 'PV-P2-A1(4)',
            blueprintPath: BLUEPRINTS[1].path,
            specs: {
              模組規格: '單晶 370W × 48 片',
              裝置容量: '17.76 kWp',
              投影與步道: '水平投影 87.44㎡；維修步道 5.13㎡ (5.87% < 30% OK)',
              結構型式: '8.53° 雙斜棚架（方型鋼 125×100）'
            }
          },
          {
            id: 'kitchen-sewage-tank',
            subLayerId: 'kitchen-utilities',
            title: '央廚預鑄式 FRP 污水處理槽',
            category: '機設',
            rx: KIT.x + 29.35, y: 0.4, rz: KIT.z + 2.75,
            year: '111',
            blueprintCode: 'CK-A5-4 / CK-A1-1',
            blueprintPath: BLUEPRINTS[4].path,
            specs: {
              槽體規格: '預鑄式 FRP 加勁環箍，直徑 D=250cm × 長 L1=554cm（1 座）',
              處理水量: '40 人份 / 10.01 CMD',
              認可字號: '預建污字第 0847-02 號（甲類放流標準）',
              檢修配置: '50cm 人孔蓋 × 4 座、鼓風機／藥劑筒、沼氣排氣管至屋頂'
            }
          },
          {
            id: 'kitchen-grease-trap',
            subLayerId: 'kitchen-utilities',
            title: '央廚 SUS 304 油脂截留槽',
            category: '機設',
            rx: KIT.x + 26.35, y: 0.3, rz: KIT.z + 5.65,
            year: '111',
            blueprintCode: 'CK-A5-4',
            blueprintPath: BLUEPRINTS[4].path,
            specs: {
              實容量: '800 公升（管導流入型，符合 CNS 試驗法）',
              尺寸: 'A1=1850mm × B1=975mm × H1=903mm',
              上蓋規格: 'SUS 304 2.0t 花紋上蓋 1930×1055×50mm',
              內構: '可動式濾槽、可動式整流板 A×2、固定式整流板 B×1、進出 6"(150mm)'
            }
          },
          {
            id: 'bike-shed-103',
            subLayerId: 'bike-shed-103',
            title: '學生與教職員車棚（北側）',
            category: '雜項',
            rx: 41.0, y: 2.95, rz: BSZ,
            year: '103',
            blueprintCode: 'SITE-103A',
            blueprintPath: BLUEPRINTS[9].path,
            specs: {
              建置年月: '103.10（依 115 年校區配置圖）',
              範圍: '主校舍北側（rx=9.0～73.0m，長約 64m）',
              構件補強: '前後鋼柱、斜肋梁、前緣半透明遮雨板、照明燈條與停車槽架'
            }
          },
          {
            id: 'permit-102-main',
            subLayerId: 'cadastral-permits',
            title: '主校舍使用執照 (102)01897 號',
            category: '使照',
            rx: 41.0, y: ELEV.RF + 0.5, rz: 15.2,
            year: '光電與使照 102',
            blueprintCode: '102年主校舍使用執照',
            blueprintPath: BLUEPRINTS[5].path,
            specs: {
              用途規模: 'D4 國中教室，地上 3 層 1 幢 1 棟 1 戶',
              總樓地板面積: '3,215.85 ㎡（建築高度 15.31m）',
              建照號碼: '(101)高市工建築字第 00116 號',
              '發照／竣工': '102.08.22 發照／102.08.18 竣工',
              地號: '校區基地段主基地地號等 1 筆'
            }
          },
          {
            id: 'permit-103-misc',
            subLayerId: 'cadastral-permits',
            title: '風雨球場／守衛室使用執照 (103)02527 號',
            category: '使照',
            rx: CC.cx, y: 9.2, rz: CC.cz,
            year: '光電與使照 103',
            blueprintCode: '103年風雨球場與警衛室使用執照',
            blueprintPath: BLUEPRINTS[6].path,
            specs: {
              用途規模: '地上 1 層 2 幢 2 棟（守衛室 65.31㎡＋風雨球場 460.80㎡）',
              總樓地板面積: '526.11 ㎡（球場高度 9.0m、守衛室 3.0m）',
              雜項工程: 'RC 圍牆長 16.2m × 高 2.4m',
              建照號碼: '(102)高市工建築字第 03528 號（103.09.29 發照）',
              備註: '附屬建物及雜項工作物使照'
            }
          },
          {
            id: 'permit-111-kitchen',
            subLayerId: 'cadastral-permits',
            title: '中央廚房使用執照 (111)01853 號',
            category: '使照',
            rx: KIT.x + 12.0, y: 5.4, rz: KIT.z + 12.0,
            year: '光電與使照 111',
            blueprintCode: '111年中央廚房使用執照',
            blueprintPath: BLUEPRINTS[7].path,
            specs: {
              用途規模: 'B3 廚房，地上 1 層 1 幢 1 棟 1 戶',
              面積高度: '總樓地板 761.29 ㎡、建築面積 698.81 ㎡、高度 4.9m',
              累計建蔽容積: '建蔽率 13.65% / 容積率 24.35%（法定空地 7,295.06㎡）',
              雜項工程: '擋土圍牆平均高度 H=0.95m',
              '建照／發照': '(111)00070 號／111.10.18 發照（111.09.27 竣工）'
            }
          },
          {
            id: 'cadastral-main',
            subLayerId: 'cadastral-permits',
            title: '地籍標示 — 校區基地段主基地地號',
            category: '地籍',
            rx: 112.0, y: 0.4, rz: 45.3,
            year: '光電與使照 102',
            blueprintCode: 'CAD-102',
            blueprintPath: BLUEPRINTS[8].path,
            specs: {
              主要基地: '校區基地段主基地地號（特定農業區／特定目的事業用地）',
              基地總面積: '18,496.95 ㎡（退縮地 259.29㎡；102 年原載 479.96㎡）',
              鄰接參考地號: '東側鄰接地號（東側交通用地 54.30㎡）、南側鄰接地號（南側 1,280.00㎡）',
              複丈日期: '民國 102 年 2 月 21 日（參考界線，以實地鑑界為準）'
            }
          }
        ];
        markers.forEach((m) => registerMarker(m));
      }

      return root;
    }
  });
})();

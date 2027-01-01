// Comet Launcher — หน้าตัวละคร 3D (โหลดก่อน renderer.js)
// ทำงานแยกจากส่วนอื่น: ถ้าเครื่องไม่รองรับ WebGL หรือมีอะไรพัง ส่วนอื่นของรันเชอร์ยังใช้ได้ตามปกติ
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const api = window.comet || {};
  const toast = (t) => { try { (window.cometToast || console.log)(t); } catch (e) { /* ignore */ } };
  const Stage = { ok: false, setActive() {}, show() {}, drawFaces() {}, reloadSkin() {}, setLite() {} };
  window.CometStage = Stage;

  const WORLDS = [
    { no: '01', lab: 'IN THE CROWD', giant: 'ALONE', name: 'CROWD', pose: 'crowd', look: false, amb: .26, keyI: .5, title: 'Lost In\nThe Crowd', desc: 'คนทั้งสถานีเดินผ่านไป มีแค่คุณที่ยังยืนอยู่ตรงนั้น', acc: '#aab8d6', acc2: '#e2e8f4', bg: ['#232938', '#0a0c11'], cam: { p: [.05, 1.05, 6.4], l: [0, .72, 0] } },
    { no: '02', lab: 'CAMERA SHY', giant: 'SHY', name: 'SHY', pose: 'shy', look: false, title: 'Camera\nShy', desc: 'กล้องมาเมื่อไหร่ มือก็ยกขึ้นมาบังหน้าเมื่อนั้น', acc: '#c9d3e6', acc2: '#8fb8ff', bg: ['#2a3040', '#0c0f17'], cam: { p: [1.0, 1.05, 6.6], l: [-.1, .7, 0] } },
    { no: '03', lab: 'THE THRONE', giant: 'THRONE', name: 'THRONE', pose: 'throne', look: true, title: 'The\nThrone', desc: 'นั่งบนบัลลังก์ ไขว่ห้าง แล้วรอดูว่าใครจะกล้าเข้ามา', acc: '#ffcf6b', acc2: '#ff6b6b', bg: ['#3d2a08', '#140c02'], cam: { p: [1.2, .5, 7.2], l: [0, .15, 0] } },
    { no: '04', lab: 'COFFEE BREAK', giant: 'COFFEE', name: 'COFFEE', pose: 'coffee', look: false, title: 'Coffee\nBreak', desc: 'กาแฟหนึ่งแก้ว กับความเงียบก่อนออกไปลุยต่อ', acc: '#d9a27a', acc2: '#ffe1a8', bg: ['#3a2418', '#120a06'], cam: { p: [-1.0, .95, 7.0], l: [.25, .7, 0] } },
    { no: '05', lab: 'SPOTLIGHT', giant: 'FOCUS', name: 'SPOTLIGHT', pose: 'focus', look: true, title: 'In The\nSpotlight', desc: 'แสงส่องลงมาที่คุณคนเดียว ขยับเมาส์แล้วเขาจะมองตาม', acc: '#e8edf5', acc2: '#9fb4d6', bg: ['#2b2f36', '#0b0c0f'], dark: true, cam: { p: [.35, 1.15, 4.7], l: [0, .85, 0] } }
  ];
  /* ท่าทาง — ตำแหน่งมือ/เท้าเป็นพิกเซลสกิน (ตัวสูง 32) ใช้ IK หาศอก/เข่าเอง · x+ = ซ้ายของตัวละคร, z+ = ด้านหน้า */
  const legsStand = () => ({ rF: [-2, 0, .3], rFp: [0, 0, 1], lF: [2, 0, -.3], lFp: [0, 0, 1] });
  const armsHang = (t) => ({ rH: [-6.1, 12.2 + Math.sin(t * 1.3) * .15, .4 + Math.sin(t * 1.05) * .4], rHp: [0, 0, -1], lH: [6.1, 12.2 + Math.sin(t * 1.3) * .15, .4 - Math.sin(t * 1.05) * .4], lHp: [0, 0, -1] });
  const POSES = {
    crowd: (t) => Object.assign(legsStand(t), armsHang(t), { yaw: 0, lean: .06, sy: 0, bob: Math.sin(t * 1.3) * .005, hx: .32 + Math.sin(t * .9) * .02, hy: -.12, hz: .07 }),
    shy: (t) => Object.assign(legsStand(t), { yaw: .18, lean: .04, sy: 0, bob: Math.sin(t * 2) * .008, rH: [-.4, 25.3, 5.4], rHp: [-.3, -1, .1], lH: [1.2, 29.2 + Math.sin(t * 1.4) * .15, 4.7], lHp: [1, 1.2, -.3], hx: .14, hy: -.18, hz: .18 }),
    throne: (t) => ({ yaw: -.28, lean: -.1, sy: -6, bob: Math.sin(t * 1.5) * .006, lF: [1.4, 6, 9.6], lFp: [0, 1, .4], rF: [4.8, 9.6 + Math.sin(t * 1.1) * .35, 8.6], rFp: [0, 1, .3], rH: [-11, 26.6 + Math.sin(t * 1.7) * .3, 4.2], rHp: [0, -1, -.4], lH: [4.4, 28.4, 2.8], lHp: [.6, -1, -.2], hx: .06, hy: .15, hz: -.18 }),
    coffee: (t) => Object.assign(legsStand(t), { yaw: .16, lean: 0, sy: 0, bob: Math.sin(t * 2) * .008, rH: [-.3, 24.5, 5.5], rHp: [-.2, -1, 0], lH: [8.4, 26.6 + Math.sin(t * 1.2) * .2, 6.2], lHp: [.7, -1, -.4], hx: .1, hy: .14, hz: -.05 }),
    focus: (t) => Object.assign(legsStand(t), armsHang(t), { yaw: -.22, lean: 0, sy: 0, bob: Math.sin(t * 1.4) * .005, hx: -.04, hy: .2, hz: .16 })
  };
  function mixPose(a, b, e) {
    if (!a || e >= 1) return b;
    const o = {};
    for (const k in b) {
      if (!(k in a)) o[k] = b[k];
      else o[k] = Array.isArray(b[k]) ? b[k].map((v, i) => a[k][i] + (v - a[k][i]) * e) : a[k] + (b[k] - a[k]) * e;
    }
    return o;
  }
  const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  let lite = false;
  try { lite = localStorage.getItem('comet.lite') === '1'; } catch (e) { /* ignore */ }

  function init() {
    if (!window.THREE) throw new Error('three.js ไม่ได้โหลด');
    const stageEl = $('stage');
    const canvas = $('gl');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(33, 1, .1, 100);
    camera.position.set(.05, 1.05, 6.4);
    const amb = new THREE.AmbientLight(0xffffff, .4); scene.add(amb);
    const key = new THREE.DirectionalLight(0xffffff, .78); key.position.set(3, 5, 6); scene.add(key);
    const rim = new THREE.PointLight(0x2fe6ff, 2.2, 16); rim.position.set(-3.2, 1.2, -2); scene.add(rim);
    const rim2 = new THREE.PointLight(0xf4c462, 1.0, 16); rim2.position.set(3, -1.2, 2.4); scene.add(rim2);

    /* ---- พื้นหลังแต่ละท่า / ตัวหนังสือใหญ่ / รูปย่อ ---- */
    WORLDS.forEach((w, i) => {
      const b = document.createElement('div'); b.className = 'bgw' + (i ? '' : ' on');
      b.style.background = `radial-gradient(ellipse 62% 90% at 70% 48%, ${hexA(w.acc, .42)} 0%, ${w.bg[0]} 38%, ${w.bg[1]} 78%)`; $('bgs').appendChild(b);
      const g = document.createElement('span'); g.textContent = w.giant; g.className = i ? '' : 'on';
      g.style.fontSize = `${Math.min(25, 104 / w.giant.length)}cqw`; g.style.backgroundImage = `linear-gradient(180deg, ${hexA(w.acc, .42)} 0%, ${hexA(w.acc, .06)} 70%)`;
      g.style.webkitTextStroke = `1.5px ${hexA(w.acc, .38)}`; $('giant').appendChild(g);
      const t = document.createElement('button'); t.type = 'button'; t.className = 'h-th' + (i ? '' : ' on');
      t.innerHTML = `<canvas width="330" height="385"></canvas><span class="ps-t"><small></small><b></b></span>`;
      t.querySelector('small').textContent = w.lab; t.querySelector('b').textContent = w.title; t.setAttribute('aria-label', `ท่า ${w.name}`);
      t.onclick = () => { go(i); $('tab-home').scrollTo({ top: 0, behavior: lite ? 'auto' : 'smooth' }); }; $('thumbs').appendChild(t);
      $('dots').appendChild(document.createElement('i'));
    });
    let mode = 'hero', viewX = 0;
    function drawRings() {
      const r = stageEl.getBoundingClientRect(), cx = r.width / 2 + viewX, cy = r.height * .56, s = $('rings');
      s.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
      s.innerHTML = [150, 230, 320, 420, 530].map(v => v * clamp(r.height / 640, .5, 1)).map((R, k) => `<circle cx="${cx}" cy="${cy}" r="${R}" stroke-width="1" ${k === 4 ? 'stroke-dasharray="3 7"' : ''}/>`).join('');
      colorRings();
    }
    function colorRings() { const w = WORLDS[cur]; document.querySelectorAll('#rings circle').forEach((c, k) => c.setAttribute('stroke', hexA(w.acc, [.22, .15, .1, .07, .12][k]))); }

    /* ---- ถาดวงกลม ---- */
    const platter = new THREE.Group(); scene.add(platter);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.05, .12, 96), new THREE.MeshStandardMaterial({ color: 0x07090f, metalness: .75, roughness: .32 })); disc.position.y = -1.62; platter.add(disc);
    const rimMat = new THREE.MeshBasicMaterial({ color: 0x2fe6ff });
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(2.0, .016, 8, 160), rimMat); rimRing.rotation.x = Math.PI / 2; rimRing.position.y = -1.555; platter.add(rimRing);
    const tickG = new THREE.Group(); platter.add(tickG);
    for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; const t = new THREE.Mesh(new THREE.BoxGeometry(.012, .006, i % 6 ? .06 : .14), rimMat); t.position.set(Math.cos(a) * 1.78, -1.555, Math.sin(a) * 1.78); t.rotation.y = -a; tickG.add(t); }
    const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: glowTex, color: 0x2fe6ff, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = -1.54; platter.add(pool);

    /* ===== ตัวละคร Minecraft (สกินจริง + แขนขางอได้ + หัวหันตามเมาส์) ===== */
    const SKIN0 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAABx0lEQVR4Xu3aPUvDQBgH8JxkEOnkR5AOQaWIOElx7CAOTsHBQRcHB3ESdHBwUPADuOrgIJ2dHEtxEpGipYhTkeLkKN0qiSSQgPf0uDw0d/f/QaFvSXr/e+FpEtFtXo48ia3Tpuxj7+4slH5OmQ+PBPUdTlOcOzcBAjChlzghAM50TYAATOglTqIWrEjrAG6d3hPqgEnyxzn4f9UeVSWaQFClsC4qJCOmQHXz0Ntrr6VZRM+j92yAEaDSi6/tt/hhk7EWwcRifcGmtsdEYz2U1gGd58dMo2vLq5nX3feviYbycL6ROX7j5D7z+vOjJa0zlKaAjRCAjb2qglwE83OeMj0zm37l9voifr69e5y+N/z5pnahJD/nVTk/AhCA6pCxDbkGFOXl6m9tCHaKXQN0sQYQLX5Rw6PH0n65Gp5gCyDp8bI2nC0AUxrOFkDZezyPbQoUpXdT1dpVpd6Sbu/n/+2p8itzmU2KrvT6g0D1Jylxvg4AAAAAAAAAAPdo36PHfX+B7vV/ivNnhBAANURsx35aXPX+gjzd6/8U50cAAqCGiO0QgO09TEEAVEK2cz4A9kKIwn39n6IdgO79Bf3BAfUbWTk/BX4BZI1sBqxWE64AAAAASUVORK5CYII=';
    const skinCanvas = document.createElement('canvas'); skinCanvas.width = skinCanvas.height = 64;
    const skinTex = new THREE.CanvasTexture(skinCanvas); skinTex.magFilter = THREE.NearestFilter; skinTex.minFilter = THREE.NearestFilter; skinTex.generateMipmaps = false;
    let charWorld = null, charModel = null, slim = false;
    function uvBox(geo, u, v, w, h, d, y0 = 0, hs = h) {
      const T = 64, f = (x1, y1, x2, y2) => [[x1 / T, 1 - y2 / T], [x2 / T, 1 - y2 / T], [x2 / T, 1 - y1 / T], [x1 / T, 1 - y1 / T]], a = v + d + y0, b = a + hs;
      const top = f(u + d, v, u + w + d, v + d), bot = f(u + w + d, v, u + w * 2 + d, v + d), left = f(u, a, u + d, b), front = f(u + d, a, u + w + d, b), right = f(u + w + d, a, u + w + d * 2, b), back = f(u + w + d * 2, a, u + w * 2 + d * 2, b);
      const o = [];
      [[right[3], right[2], right[0], right[1]], [left[3], left[2], left[0], left[1]], [top[3], top[2], top[0], top[1]], [bot[0], bot[1], bot[3], bot[2]], [front[3], front[2], front[0], front[1]], [back[3], back[2], back[0], back[1]]]
        .forEach(q => q.forEach(p => o.push(p[0], p[1])));
      geo.attributes.uv.array.set(o); geo.attributes.uv.needsUpdate = true;
    }
    function part(w, h, d, u, v, inf, mat, y0 = 0, hs = h) { const g = new THREE.BoxGeometry(w + inf * 2, hs + inf * 2, d + inf * 2); uvBox(g, u, v, w, h, d, y0, hs); return new THREE.Mesh(g, mat); }
    const matB = new THREE.MeshLambertMaterial({ map: skinTex });
    const matO = new THREE.MeshLambertMaterial({ map: skinTex, transparent: true, alphaTest: .12, side: THREE.DoubleSide });
    function disposeTree(o) { o.traverse(n => { if (n.geometry) n.geometry.dispose(); }); }
    function buildChar(isSlim) {
      const root = new THREE.Group(), upper = new THREE.Group(); upper.position.y = 12; root.add(upper);
      const B = matB, O = matO;
      const head = new THREE.Group(); head.position.set(0, 12, 0); head.rotation.order = 'YXZ';
      const h1 = part(8, 8, 8, 0, 0, 0, B), h2 = part(8, 8, 8, 32, 0, .5, O); h1.userData.v = 'HEAD'; h2.userData.v = 'HAT'; h1.position.y = h2.position.y = 4; head.add(h1, h2);
      const body = new THREE.Group(); body.position.set(0, 6, 0); const b1 = part(8, 12, 4, 16, 16, 0, B), b2 = part(8, 12, 4, 16, 32, .25, O); b1.userData.v = 'BODY'; b2.userData.v = 'JACKET'; body.add(b1, b2);
      const aw = isSlim ? 3 : 4, rigs = [];
      const limb = (x, y, ub, vb, uo, vo, w, top, n1, n2, parent) => {
        const g = new THREE.Group(); g.position.set(x, y, 0);
        const seg = (y0) => { const a = part(w, 12, 4, ub, vb, 0, B, y0, 6), b = part(w, 12, 4, uo, vo, .25, O, y0, 6); a.userData.v = n1; b.userData.v = n2; return [a, b]; };
        const [a1, b1] = seg(0); a1.position.y = b1.position.y = top - 3; g.add(a1, b1);
        const j = new THREE.Group(); j.position.y = top - 6; g.add(j); const [a2, b2] = seg(6); a2.position.y = b2.position.y = -3; j.add(a2, b2);
        const rg = new THREE.Group(); rg.position.copy(g.position); parent.add(g, rg); rigs.push(rg); return [g, j];
      };
      const [rArm, rFore] = limb(-(4 + aw / 2), 10, 40, 16, 40, 32, aw, 2, 'RIGHT_ARM', 'RIGHT_SLEEVE', upper);
      const [lArm, lFore] = limb(4 + aw / 2, 10, 32, 48, 48, 48, aw, 2, 'LEFT_ARM', 'LEFT_SLEEVE', upper);
      const [rLeg, rShin] = limb(-2, 12, 0, 16, 0, 32, 4, 0, 'RIGHT_LEG', 'RIGHT_PANTS', root);
      const [lLeg, lShin] = limb(2, 12, 16, 48, 0, 48, 4, 0, 'LEFT_LEG', 'LEFT_PANTS', root);
      upper.add(head, body);
      root.userData = { upper, head, body, rArm, lArm, rLeg, lLeg, rFore, lFore, rShin, lShin, rig: { rArm: rigs[0], lArm: rigs[1], rLeg: rigs[2], lLeg: rigs[3] },
        piv: { head: [0, 24, 0], body: [0, 18, 0], rArm: [-(4 + aw / 2), 22, 0], lArm: [4 + aw / 2, 22, 0], rLeg: [-2, 12, 0], lLeg: [2, 12, 0] } };
      root.scale.setScalar(.1); root.position.y = -1.56;
      return root;
    }
    charWorld = new THREE.Group(); charModel = buildChar(slim); charWorld.add(charModel);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x8fb8ff, transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(4.2, 4.2, 1); halo.position.set(0, .4, -1.2); charWorld.add(halo);

    function setSlim(v) {
      slim = !!v; $('slimTg').classList.toggle('on', slim);
      const r = charModel.rotation.y; charWorld.remove(charModel); disposeTree(charModel);
      charModel = buildChar(slim); charModel.rotation.y = r; charWorld.add(charModel);
      if (poseNow) applyPose(poseNow);
      attachFigura(); attachMug();
    }
    // ใส่รูปสกินลงตัวละคร คืนค่า true ถ้าเป็นแขนเล็ก (ดูจากพิกเซลโปร่งใส)
    function applySkinImage(img) {
      const w = img.naturalWidth, h = img.naturalHeight;
      if (w < 64 || w % 64 || (h !== w && h !== w / 2)) throw new Error(`ขนาดไฟล์ไม่ใช่สกิน Minecraft (${w}×${h})`);
      const s = w / 64, x = skinCanvas.getContext('2d');
      skinCanvas.width = skinCanvas.height = w; x.imageSmoothingEnabled = false; x.clearRect(0, 0, w, w); x.drawImage(img, 0, 0);
      if (h === w / 2) { // สกินแบบเก่า 64×32: สร้างแขน/ขาซ้ายจากขวา
        const m = (sx, sy, dx, dy) => { x.save(); x.translate((dx + 16) * s, dy * s); x.scale(-1, 1); x.drawImage(skinCanvas, sx * s, sy * s, 16 * s, 16 * s, 0, 0, 16 * s, 16 * s); x.restore(); };
        m(0, 16, 16, 48); m(40, 16, 32, 48);
      }
      const a = x.getImageData(54 * s, 20 * s, 2 * s, 12 * s).data; let op = false;
      for (let i = 3; i < a.length; i += 4) if (a[i] > 0) { op = true; break; }
      skinTex.needsUpdate = true;
      return !op;
    }
    function loadImage(url) {
      return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('เปิดไฟล์รูปไม่ได้')); im.src = url; });
    }

    /* ===== Figura (.bbmodel ใน .zip หรือโฟลเดอร์) ===== */
    let figura = null, figRel = null;
    const FIG_KEYS = [['Head', 'head'], ['Body', 'body'], ['RightArm', 'rArm'], ['LeftArm', 'lArm'], ['RightLeg', 'rLeg'], ['LeftLeg', 'lLeg'], ['Cape', 'body'], ['LeftElytra', 'body'], ['RightElytra', 'body']];
    const FIG_SKIP = /^(World|Hud|Gui|Camera|Skull|☠|Portrait|Arrow|Item|Trident|LeftItemPivot|RightItemPivot|HelmetItemPivot|LeftSpyglass|RightSpyglass|LeftParrot|RightParrot|Firstperson|FirstPerson|Fp|Hidden|Ghost)/i;
    const FIG_BLANK = new THREE.MeshBasicMaterial({ visible: false });
    const d2r = (a) => (a || [0, 0, 0]).map(v => v * Math.PI / 180);
    function figTextures(model, pngs) {
      const res = model.resolution || { width: 16, height: 16 };
      return Promise.all((model.textures || []).map(t => new Promise(r => {
        const src = t.source && String(t.source).startsWith('data:image/') ? t.source : (pngs[String(t.name || '').toLowerCase()] || null);
        if (!src) { r(null); return; }
        const im = new Image();
        im.onload = () => {
          const tx = new THREE.Texture(im); tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; tx.needsUpdate = true;
          r({ mat: new THREE.MeshLambertMaterial({ map: tx, transparent: true, alphaTest: .05, side: THREE.DoubleSide }), uw: t.uv_width || res.width, uh: t.uv_height || res.height });
        };
        im.onerror = () => r(null); im.src = src;
      })));
    }
    const BB_FACE = ['east', 'west', 'up', 'down', 'south', 'north'];
    function figCube(e, texs) {
      const f = e.from, t = e.to, inf = e.inflate || 0, o = e.origin || [0, 0, 0];
      const g = new THREE.BoxGeometry(Math.max(Math.abs(t[0] - f[0]) + inf * 2, .001), Math.max(Math.abs(t[1] - f[1]) + inf * 2, .001), Math.max(Math.abs(t[2] - f[2]) + inf * 2, .001));
      const uv = g.attributes.uv, mats = [];
      BB_FACE.forEach((fn, i) => {
        const fc = e.faces && e.faces[fn], tx = fc && typeof fc.texture === 'number' ? texs[fc.texture] : null;
        if (!fc || !tx || !fc.uv) { mats.push(FIG_BLANK); return; }
        mats.push(tx.mat);
        const [u1, v1, u2, v2] = fc.uv; let a = [[u1, v1], [u2, v1], [u1, v2], [u2, v2]];
        for (let r = 0; r < ((fc.rotation || 0) / 90 | 0); r++) a = [a[2], a[0], a[3], a[1]];
        a.forEach((p, k) => uv.setXY(i * 4 + k, p[0] / tx.uw, 1 - p[1] / tx.uh));
      });
      uv.needsUpdate = true;
      const m = new THREE.Mesh(g, mats);
      m.position.set((f[0] + t[0]) / 2 - o[0], (f[1] + t[1]) / 2 - o[1], (f[2] + t[2]) / 2 - o[2]);
      return m;
    }
    function sortQuad(vs, V) {
      const P = vs.map(k => new THREE.Vector3(...V[k])), c = P.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(.25);
      const n = new THREE.Vector3().subVectors(P[1], P[0]).cross(new THREE.Vector3().subVectors(P[2], P[0]));
      if (n.lengthSq() < 1e-12) n.subVectors(P[1], P[0]).cross(new THREE.Vector3().subVectors(P[3], P[0]));
      n.normalize();
      const ax = new THREE.Vector3().subVectors(P[0], c).normalize(), ay = new THREE.Vector3().crossVectors(n, ax);
      return vs.map((k, i) => { const d = P[i].clone().sub(c); return { k, a: Math.atan2(d.dot(ay), d.dot(ax)) }; }).sort((a, b) => a.a - b.a).map(o => o.k);
    }
    function figMesh(e, texs) {
      const by = new Map(), grp = new THREE.Group();
      for (const fk in e.faces) {
        const fc = e.faces[fk], tx = typeof fc.texture === 'number' ? texs[fc.texture] : null;
        if (!tx || !fc.vertices || fc.vertices.length < 3) continue;
        const vs = fc.vertices.length === 4 ? sortQuad(fc.vertices, e.vertices) : fc.vertices.slice(0, 3);
        let a = by.get(tx); if (!a) { a = { p: [], u: [] }; by.set(tx, a); }
        (vs.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]).forEach(j => { const k = vs[j], uv = (fc.uv && fc.uv[k]) || [0, 0]; a.p.push(...e.vertices[k]); a.u.push(uv[0] / tx.uw, 1 - uv[1] / tx.uh); });
      }
      by.forEach((a, tx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(a.u, 2)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, tx.mat)); });
      return grp;
    }
    function figParse(model, texs, hidden) {
      const groups = {}, elems = {}, out = [];
      (model.groups || []).forEach(g => { groups[g.uuid] = g; }); (model.elements || []).forEach(e => { elems[e.uuid] = e; });
      const elemObj = (e) => {
        if (e.visibility === false || e.export === false) return null;
        const piv = new THREE.Group(), r = d2r(e.rotation); piv.rotation.set(r[0], r[1], r[2], 'ZYX');
        piv.add(e.type === 'mesh' ? figMesh(e, texs) : figCube(e, texs)); return piv;
      };
      const build = (node, parentOrigin, target) => {
        if (typeof node === 'string') {
          const e = elems[node]; if (!e || (e.type && e.type !== 'cube' && e.type !== 'mesh')) return;
          const o = elemObj(e); if (!o) return; const eo = e.origin || [0, 0, 0];
          o.position.set(eo[0] - parentOrigin[0], eo[1] - parentOrigin[1], eo[2] - parentOrigin[2]); target.add(o); return;
        }
        const g = Object.assign({}, groups[node.uuid] || {}, node.name ? node : {}), name = g.name || '';
        if (g.visibility === false || g.export === false || FIG_SKIP.test(name) || (hidden && hidden.has(name))) return;
        const go = new THREE.Group(), r = d2r(g.rotation), og = g.origin || [0, 0, 0]; go.rotation.set(r[0], r[1], r[2], 'ZYX');
        const k = FIG_KEYS.find(x => name.toLowerCase().startsWith(x[0].toLowerCase()));
        if (k) { go.position.set(...og); out.push({ bone: k[1], obj: go }); }
        else { go.position.set(og[0] - parentOrigin[0], og[1] - parentOrigin[1], og[2] - parentOrigin[2]); target.add(go); }
        (node.children || []).forEach(c => build(c, og, go));
      };
      const root = new THREE.Group(); (model.outliner || []).forEach(n => build(n, [0, 0, 0], root)); out.push({ bone: null, obj: root });
      return out;
    }
    function attachFigura() {
      if (!charModel) return;
      const c = charModel.userData;
      charModel.traverse(o => {
        if (!o.isMesh || !o.userData.v) return;
        const v = o.userData.v, layer = /SLEEVE|HAT|JACKET|PANTS/.test(v) ? 'OUTER_LAYER' : 'INNER_LAYER';
        o.visible = !(figura && (figura.hideAll || figura.hide.has(v) || figura.hide.has('ALL') || figura.hide.has('PLAYER') || figura.hide.has(layer)));
      });
      (c.figWraps || []).forEach(w => w.parent && w.parent.remove(w)); c.figWraps = [];
      if (!figura) return;
      figura.parts.forEach(p => {
        const bone = p.bone ? ((c.rig && c.rig[p.bone]) || c[p.bone]) : charModel, w = new THREE.Group(); w.rotation.y = Math.PI;
        if (p.bone) w.position.set(...c.piv[p.bone]).negate();
        w.add(p.obj); bone.add(w); c.figWraps.push(w);
      });
    }
    // entries: [{ name, text(): Promise<string>, base64(): Promise<string> }]
    async function buildFigura(entries, fallbackName) {
      const models = [], lua = [], pngs = {}; let name = fallbackName || 'Figura';
      for (const en of entries) {
        const base = en.name.split('/').pop().toLowerCase();
        if (base.endsWith('.bbmodel')) models.push(JSON.parse(await en.text()));
        else if (base.endsWith('.lua')) lua.push(await en.text());
        else if (base === 'avatar.json') { try { name = JSON.parse(await en.text()).name || name; } catch (e) { /* ignore */ } }
        else if (base.endsWith('.png')) pngs[base] = 'data:image/png;base64,' + await en.base64();
      }
      if (!models.length) throw new Error('ไม่พบไฟล์ .bbmodel ในอวาตาร์นี้');
      const hide = new Set(), hiddenParts = new Set();
      lua.forEach(s => {
        for (const m of s.matchAll(/vanilla_model\.([A-Z_]+)\s*:\s*setVisible\(\s*false\s*\)/g)) hide.add(m[1]);
        // ส่วนโมเดลที่สคริปต์ซ่อนไว้ เช่น models.model.Skull:setVisible(false)
        for (const m of s.matchAll(/models(?:\.[\w]+|\[\s*["'][^"']+["']\s*\])*\.([\w]+)\s*:\s*setVisible\(\s*false\s*\)/g)) hiddenParts.add(m[1]);
      });
      const parts = [];
      for (const m of models) { const texs = await figTextures(m, pngs); parts.push(...figParse(m, texs, hiddenParts)); }
      return { name, parts, hide, hideAll: $('vanTg').classList.contains('on'), count: models.length };
    }
    const u8 = (d) => (d instanceof Uint8Array ? d : new Uint8Array(d));
    const b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
    async function entriesFromZip(data) {
      if (!window.JSZip) throw new Error('เปิดไฟล์ .zip ไม่ได้');
      const z = await JSZip.loadAsync(u8(data));
      return Object.keys(z.files).filter(p => !z.files[p].dir).map(p => ({ name: p, text: () => z.files[p].async('string'), base64: () => z.files[p].async('base64') }));
    }
    function entriesFromFiles(files) {
      return files.map(f => ({ name: f.name, text: async () => new TextDecoder().decode(u8(f.data)), base64: async () => b64(u8(f.data)) }));
    }
    function setFigura(f, rel) {
      figura = f; figRel = rel || null; attachFigura(); renderFigSlot(); thumbsSoon();
    }
    function renderFigSlot() {
      const slot = $('figSlot'); slot.replaceChildren();
      if (!figura) { const n = document.createElement('span'); n.className = 'none'; n.textContent = 'ไม่ได้ใช้'; slot.append(n); return; }
      const ch = document.createElement('span'); ch.className = 'chip';
      const b = document.createElement('b'); b.textContent = '✦ ' + figura.name + (figura.count > 1 ? ` · ${figura.count} โมเดล` : '');
      const x = document.createElement('i'); x.textContent = '✕'; x.title = 'ถอดอวาตาร์';
      x.onclick = () => chooseFigura(null);
      ch.append(b, x); slot.append(ch);
    }
    async function loadFiguraRel(rel) {
      if (!api.figura) return null;
      const r = await api.figura.read(rel);
      if (!r || !r.ok) throw new Error((r && r.message) || 'เปิดอวาตาร์ไม่ได้');
      const fallback = rel.split(/[\\/]/).pop().replace(/\.zip$/i, '');
      return buildFigura(r.kind === 'zip' ? await entriesFromZip(r.data) : entriesFromFiles(r.files), fallback);
    }
    let figBusy = false;
    async function chooseFigura(rel) {
      if (figBusy) return; figBusy = true; closeFigMenu();
      try {
        if (!rel) {
          setFigura(null, null);
          if (api.figura) await api.figura.bind(null);
          toast('ถอดอวาตาร์ Figura แล้ว');
          return;
        }
        toast('กำลังโหลดอวาตาร์...');
        const f = await loadFiguraRel(rel);
        setFigura(f, rel);
        const b = api.figura ? await api.figura.bind(rel) : { ok: false };
        toast(b && b.ok ? `ใส่อวาตาร์ ${f.name} แล้ว ✓ เข้าเกมแล้วใช้ตัวนี้` : `แสดงอวาตาร์ ${f.name} แล้ว${b && b.message ? ' · ' + b.message : ''}`);
      } catch (e) { toast('โหลด Figura ไม่ได้: ' + (e.message || e)); }
      finally { figBusy = false; }
    }

    /* ---- ฝั่งสกิน ---- */
    let skinName = '', skinSource = 'guest';
    function renderSkinSlot() {
      const slot = $('skinSlot'); slot.replaceChildren();
      const ch = document.createElement('span'); ch.className = 'chip solo';
      const b = document.createElement('b'); b.textContent = skinSource === 'guest' ? 'สกินตัวอย่าง' : (skinSource === 'account' ? '✓ สกินบัญชี Minecraft' : '✓ ' + skinName);
      ch.append(b); slot.append(ch);
      if (skinSource === 'guest') { const n = document.createElement('span'); n.className = 'none'; n.textContent = 'ลากสกินของคุณมาวาง'; slot.append(' ', n); }
    }
    async function useSkinFile(file) {
      if (!file || !/\.png$/i.test(file.name || '')) { toast('ใช้ได้เฉพาะไฟล์สกิน .png'); return; }
      const url = URL.createObjectURL(file);
      try {
        const img = await loadImage(url);
        const isSlim = applySkinImage(img);
        setSlim(isSlim);
        skinName = file.name.replace(/\.png$/i, '').slice(0, 40); skinSource = 'file'; renderSkinSlot(); thumbsSoon();
        if (!api.skin) return;
        const r = await api.skin.set(new Uint8Array(await file.arrayBuffer()), skinName, isSlim);
        if (r && r.ok) {
          toast(`ใส่สกินแล้ว ✓ ${isSlim ? 'แขนเล็ก' : 'แขนปกติ'} · เข้าเกมครั้งหน้าเป็นสกินนี้`);
          if (figRel && api.figura) api.figura.bind(figRel);
        } else toast((r && r.message) || 'บันทึกสกินไม่สำเร็จ');
      } catch (e) { toast(e.message || String(e)); }
      finally { URL.revokeObjectURL(url); }
    }
    async function useFiles(list) {
      const files = [...(list || [])]; if (!files.length) return;
      const zip = files.find(f => /\.zip$/i.test(f.name));
      const bb = files.filter(f => /\.bbmodel$/i.test(f.name));
      if (zip) {
        try {
          const data = new Uint8Array(await zip.arrayBuffer());
          if (api.figura) {
            const r = await api.figura.import(zip.name, data);
            if (!r || !r.ok) { toast((r && r.message) || 'นำเข้าอวาตาร์ไม่ได้'); return; }
            await chooseFigura(r.rel);
          } else setFigura(await buildFigura(await entriesFromZip(data), zip.name.replace(/\.zip$/i, '')), null);
        } catch (e) { toast('โหลด Figura ไม่ได้: ' + (e.message || e)); }
        return;
      }
      if (bb.length) { // .bbmodel อย่างเดียว: ดูตัวอย่างได้ แต่ในเกมต้องใช้เป็นโฟลเดอร์/zip
        try {
          const f = await buildFigura(await Promise.all(bb.map(async b => ({ name: b.name, data: new Uint8Array(await b.arrayBuffer()) }))).then(entriesFromFiles), bb[0].name.replace(/\.bbmodel$/i, ''));
          setFigura(f, null); toast('แสดงโมเดลตัวอย่างแล้ว · ถ้าจะใช้ในเกม ลากไฟล์อวาตาร์ .zip แทน');
        } catch (e) { toast('โหลดโมเดลไม่ได้: ' + (e.message || e)); }
        return;
      }
      useSkinFile(files[0]);
    }
    async function reloadSkin() {
      let r = null;
      try { r = api.skin ? await api.skin.get() : null; } catch (e) { r = null; }
      try {
        if (r && r.ok && r.dataUrl) {
          const isSlim = applySkinImage(await loadImage(r.dataUrl));
          setSlim(typeof r.slim === 'boolean' ? r.slim : isSlim);
          skinSource = r.source === 'account' ? 'account' : 'file'; skinName = r.name || '';
        } else {
          setSlim(applySkinImage(await loadImage(SKIN0))); skinSource = 'guest';
        }
      } catch (e) {
        setSlim(applySkinImage(await loadImage(SKIN0))); skinSource = 'guest';
      }
      renderSkinSlot();
      if (r && r.figura) { try { setFigura(await loadFiguraRel(r.figura), r.figura); } catch (e) { setFigura(null, null); } }
      else renderFigSlot();
      thumbsSoon();
    }

    /* ---- เมนูเลือกอวาตาร์ Figura ---- */
    function closeFigMenu() { $('figMenu').hidden = true; }
    async function openFigMenu() {
      const m = $('figMenu');
      if (!m.hidden) { closeFigMenu(); return; }
      m.replaceChildren(); m.hidden = false;
      const item = (text, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'fm-it' + (cls ? ' ' + cls : ''); b.textContent = text; b.onclick = fn; m.append(b); return b; };
      item('＋ นำเข้าไฟล์อวาตาร์ (.zip) จากเครื่อง', 'add', () => { closeFigMenu(); $('figFile').click(); });
      item('ไม่ใช้ Figura', figRel || figura ? '' : 'on', () => chooseFigura(null));
      const hint = document.createElement('div'); hint.className = 'fm-h'; hint.textContent = 'กำลังอ่านโฟลเดอร์ figura/avatars...'; m.append(hint);
      let list = [];
      try { const r = api.figura ? await api.figura.list() : null; list = (r && r.avatars) || []; } catch (e) { list = []; }
      hint.textContent = list.length ? `อวาตาร์ในเครื่อง (${list.length})` : 'ยังไม่มีอวาตาร์ในโฟลเดอร์ figura/avatars';
      list.forEach(a => item(a.name, a.rel === figRel ? 'on' : '', () => chooseFigura(a.rel)));
    }
    document.addEventListener('pointerdown', (e) => { const m = $('figMenu'); if (!m.hidden && !m.contains(e.target) && e.target !== $('pickFig') && !$('pickFig').contains(e.target)) closeFigMenu(); });

    /* ===== พร็อพประกอบท่า ===== */
    const holder = new THREE.Group(); scene.add(holder); holder.add(charWorld);
    const propRoot = new THREE.Group(); charWorld.add(propRoot); const props = [];
    function addProp(obj, world, parent) { obj.userData.w = world; obj.userData.s = 0; obj.scale.setScalar(.001); obj.visible = false; (parent || propRoot).add(obj); props.push(obj); return obj; }
    const sciMat = (c) => new THREE.MeshStandardMaterial({ color: c, metalness: .7, roughness: .38 });
    const edges = (mesh, col, op) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op })); l.position.copy(mesh.position); return l; };
    { /* บัลลังก์ */
      const g = new THREE.Group(), m = sciMat(0x1a1206), gold = new THREE.MeshStandardMaterial({ color: 0xffcf6b, metalness: .9, roughness: .25, emissive: 0x3a2600 });
      const red = new THREE.MeshStandardMaterial({ color: 0x6b1020, roughness: .8 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, .4, 1.15), m); seat.position.set(0, .2, 0);
      const cush = new THREE.Mesh(new THREE.BoxGeometry(1.5, .08, 1.0), red); cush.position.set(0, .43, .03);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.9, .18), m); back.position.set(0, 1.45, -.62);
      const bk2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.3, .04), red); bk2.position.set(0, 1.45, -.52);
      const crest = new THREE.Mesh(new THREE.ConeGeometry(.22, .4, 4), gold); crest.position.set(0, 3.1, -.62); crest.rotation.y = Math.PI / 4;
      g.add(seat, cush, back, bk2, crest, edges(seat, 0xffcf6b, .7), edges(back, 0xffcf6b, .7));
      [-1, 1].forEach(s => {
        const a = new THREE.Mesh(new THREE.BoxGeometry(.2, .72, 1.15), m); a.position.set(s * .95, .36, 0);
        const top = new THREE.Mesh(new THREE.BoxGeometry(.26, .07, 1.22), gold); top.position.set(s * .95, .75, .02);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), gold); knob.position.set(s * .95, .82, .6);
        const post = new THREE.Mesh(new THREE.BoxGeometry(.24, 3.05, .24), gold); post.position.set(s * .86, 1.52, -.62);
        g.add(a, top, knob, post);
      });
      g.position.set(0, -1.56, -.05); addProp(g, 2);
    }
    let mug = null;
    function makeMug() {
      const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: .5 });
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.55, 3.8, 20), w);
      const cof = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), new THREE.MeshLambertMaterial({ color: 0x3b2212 })); cof.rotation.x = -Math.PI / 2; cof.position.y = 1.6;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.68, .6, 20), new THREE.MeshStandardMaterial({ color: 0xd9a27a })); band.position.y = -.4;
      const h = new THREE.Mesh(new THREE.TorusGeometry(.95, .28, 8, 16, Math.PI), w); h.rotation.z = -Math.PI / 2; h.position.x = 1.6;
      g.add(cup, cof, band, h); return g;
    }
    function attachMug() {
      if (mug && mug.parent) mug.parent.remove(mug);
      const i = props.indexOf(mug); if (i >= 0) props.splice(i, 1);
      mug = makeMug(); mug.position.set(.4, -7.2, 1.4); addProp(mug, 3, charModel.userData.lFore);
    }
    attachMug();
    const bubble = (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d');
      x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(128, 70, 110, 56, 0, 0, Math.PI * 2); x.fill(); x.beginPath(); x.moveTo(60, 110); x.lineTo(30, 150); x.lineTo(95, 118); x.fill();
      x.fillStyle = '#1a1d26'; [88, 128, 168].forEach(cx => { x.beginPath(); x.ellipse(cx, 70, 11, 9, 0, 0, Math.PI * 2); x.fill(); });
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false })); s.scale.set(.62, .39, 1); return s;
    })();
    bubble.position.set(1.0, 1.82, .2); addProp(bubble, 3);
    const beam = (() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 8; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 128, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.3, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(.7, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 8);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, 6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
      m.position.set(.05, 1.2, .9); m.rotation.z = -.72; scene.add(m); return m;
    })();
    { /* ฝูงคนรอบตัว (ท่า CROWD) */
      const mannequin = (col, op) => {
        const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: col, transparent: op < 1, opacity: op });
        const bx = (w, h, d, x, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, 0); g.add(b); return b; };
        bx(8, 8, 8, 0, 28); bx(8, 12, 4, 0, 18); bx(4, 12, 4, -6, 18); bx(4, 12, 4, 6, 18); bx(4, 12, 4, -2, 6); bx(4, 12, 4, 2, 6); g.scale.setScalar(.1); return g;
      };
      const g = new THREE.Group();
      [[-1.35, 0, .35, Math.PI / 2, 0x3a4152, 1, 1.0, .12], [.95, 0, -2.4, Math.PI, 0x3a4050, 1, .82, 0], [-.55, 0, -3.6, Math.PI + .2, 0x2d3240, 1, .9, 0],
        [-1.9, 0, -1.6, .6, 0x343a4a, 1, 1, 0], [1.5, -.25, 2.6, -Math.PI / 2 + .25, 0x161a22, .95, 1.08, -.08]]
        .forEach(([x, y, z, r, c, o, s, hx]) => { const n = mannequin(c, o); n.position.set(x, -1.56 + y, z); n.rotation.y = r; n.scale.multiplyScalar(s); n.children[0].rotation.x = hx; g.add(n); });
      addProp(g, 0);
    }
    const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
    function updateProps(dt, instant) {
      const W = WORLDS[cur]; propRoot.rotation.y = charModel.rotation.y;
      props.forEach(o => {
        const on = o.userData.w === cur, k = instant ? 1 : Math.min(1, dt * 5);
        o.userData.s += ((on ? 1 : 0) - o.userData.s) * k; const s = Math.max(.001, o.userData.s);
        o.visible = o.userData.s > .01;
        if (o.isSprite) o.scale.set(.62 * s, .39 * s, 1); else o.scale.setScalar(s);
      });
      if (mug && mug.parent) { mug.parent.getWorldQuaternion(_qa); charModel.getWorldQuaternion(_qb); mug.quaternion.copy(_qa.invert().multiply(_qb)); }
      const k = instant ? 1 : Math.min(1, dt * 3);
      beam.material.opacity += ((W.dark ? .26 : 0) - beam.material.opacity) * k; beam.visible = beam.material.opacity > .01;
      amb.intensity += ((W.amb != null ? W.amb : W.dark ? .24 : .4) - amb.intensity) * k;
      key.intensity += ((W.keyI != null ? W.keyI : W.dark ? .55 : .78) - key.intensity) * k;
      bubble.position.y = 1.82 + Math.sin(T * 2) * .03;
    }

    /* ---- IK แขนขา ---- */
    const _X = new THREE.Vector3(1, 0, 0), _down = new THREE.Vector3(0, -1, 0), _qi = new THREE.Quaternion(), _S = new THREE.Vector3(), _T = new THREE.Vector3(), _P = new THREE.Vector3();
    function ik2(up, lo, S, Tg, pole, L1, L2, rig) {
      const D = Tg.clone().sub(S); let d = D.length(); d = Math.min(Math.max(d, Math.abs(L1 - L2) + .05), L1 + L2 - .02); const n = D.normalize();
      if (rig) rig.quaternion.setFromUnitVectors(_down, n);
      const p = pole.clone().addScaledVector(n, -pole.dot(n)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
      const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
      const u = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(p, Math.sin(a)).normalize();
      const E = S.clone().addScaledVector(u, L1), w = S.clone().addScaledVector(n, d).sub(E).normalize();
      up.quaternion.setFromUnitVectors(_down, u); _qi.copy(up.quaternion).invert(); lo.quaternion.setFromUnitVectors(_down, w.applyQuaternion(_qi));
    }
    let poseNow = null, poseFrom = null;
    function applyPose(p) {
      const c = charModel.userData; poseNow = p;
      charModel.rotation.y = p.yaw; charModel.position.y = -1.56 + p.bob + p.sy * .1; c.upper.rotation.x = p.lean;
      const arm = (k, f, H, P) => { _S.set(...c.piv[k]); _S.y -= 12; _T.set(H[0], H[1] - 12, H[2]); if (p.hw) _T.applyAxisAngle(_X, -p.lean); ik2(c[k], c[f], _S, _T, _P.set(...P), 4, 6, c.rig[k]); };
      const leg = (k, f, F, P) => { _S.set(...c.piv[k]); _T.set(...F); ik2(c[k], c[f], _S, _T, _P.set(...P), 6, 6, c.rig[k]); };
      arm('rArm', 'rFore', p.rH, p.rHp); arm('lArm', 'lFore', p.lH, p.lHp); leg('rLeg', 'rShin', p.rF, p.rFp); leg('lLeg', 'lShin', p.lF, p.lFp);
    }

    /* ---- หัวหันตามเมาส์ ---- */
    const mouseNDC = new THREE.Vector2(); let mouseIn = false;
    const ray = new THREE.Raycaster(), headW = new THREE.Vector3(), camDir = new THREE.Vector3(), tgt = new THREE.Vector3(), plane = new THREE.Plane();
    function updateHead(dt) {
      const c = charModel.userData, pz = poseNow || { hx: 0, hy: 0, hz: 0 };
      c.head.getWorldPosition(headW); headW.y += .4;
      if (mouseIn) {
        camDir.copy(camera.position).sub(headW).normalize(); plane.setFromNormalAndCoplanarPoint(camDir, headW.clone().addScaledVector(camDir, 2.4));
        ray.setFromCamera(mouseNDC, camera); if (!ray.ray.intersectPlane(plane, tgt)) tgt.copy(camera.position);
      } else tgt.copy(camera.position);
      charModel.updateMatrixWorld(); const loc = charModel.worldToLocal(tgt.clone()); loc.y -= 28;
      const lk = WORLDS[cur].look;
      const yaw = lk ? clamp(Math.atan2(loc.x, loc.z), -1.05, 1.05) : pz.hy, pitch = lk ? clamp(-Math.atan2(loc.y, Math.hypot(loc.x, loc.z)), -.6, .6) : pz.hx, k = Math.min(1, dt * (lk ? 8 : 4));
      c.head.rotation.z += (pz.hz - c.head.rotation.z) * k;
      c.head.rotation.y += (yaw - c.head.rotation.y) * k; c.head.rotation.x += (pitch - c.head.rotation.x) * k; c.body.rotation.y = c.head.rotation.y * .16;
    }

    /* ---- สลับท่า ---- */
    let cur = 0, trans = 1, autoRot = true, dragging = false, lx = 0, vel = 0, rotY = 0, rotX = 0;
    let textTimer = 0;
    function setText(instant) {
      const w = WORLDS[cur], ids = ['hNo', 'hTtl', 'hDsc'];
      const put = () => { $('hNo').dataset.n = w.no; $('hLab').textContent = w.lab; $('hTtl').textContent = w.title; $('hDsc').textContent = w.desc; ids.forEach(id => $(id).classList.remove('out')); };
      clearTimeout(textTimer);
      if (instant) { put(); return; }
      ids.forEach(id => $(id).classList.add('out')); textTimer = setTimeout(put, 260);
    }
    function applyTheme() {
      const w = WORLDS[cur], r = document.documentElement.style;
      r.setProperty('--acc', w.acc); r.setProperty('--acc2', w.acc2);
      document.querySelectorAll('.bgw').forEach((b, i) => b.classList.toggle('on', i === cur));
      document.querySelectorAll('#giant span').forEach((s, i) => s.classList.toggle('on', i === cur));
      document.querySelectorAll('.h-th').forEach((s, i) => s.classList.toggle('on', i === cur));
      document.querySelectorAll('#dots i').forEach((s, i) => s.classList.toggle('on', i === cur));
      $('cname').textContent = w.title.replace('\n', ' '); $('cnum').textContent = `${w.no} / ${String(WORLDS.length).padStart(2, '0')}`; colorRings();
    }
    function go(n) {
      n = (n + WORLDS.length) % WORLDS.length; if (n === cur) return;
      vel = 0; poseFrom = poseNow; cur = n; trans = 0; setText(); applyTheme(); wake();
      try { localStorage.setItem('comet.pose', String(cur)); } catch (e) { /* ignore */ }
    }
    try { const p = parseInt(localStorage.getItem('comet.pose'), 10); if (p >= 0 && p < WORLDS.length) cur = p; } catch (e) { /* ignore */ }
    $('prevPose').onclick = () => go(cur - 1); $('nextPose').onclick = () => go(cur + 1);
    const homeOn = () => mode !== null && document.body.dataset.mode !== 'admin' && !document.querySelector('dialog[open]') && $('pick').hidden;
    let wheelLock = 0;
    $('tab-char').addEventListener('wheel', (e) => {
      if (!homeOn() || e.target.closest('.char-copy')) return;
      const now = performance.now(); if (now < wheelLock) return; wheelLock = now + 850; go(cur + (e.deltaY > 0 ? 1 : -1));
    }, { passive: true });
    document.addEventListener('keydown', (e) => {
      if (!homeOn() || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
      if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1);
    });
    canvas.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; canvas.classList.add('drag'); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } wake(); });
    canvas.addEventListener('pointermove', (e) => { if (!dragging) return; const dx = e.clientX - lx; lx = e.clientX; vel = dx * .006; rotY += dx * .008; });
    window.addEventListener('pointerup', () => { dragging = false; canvas.classList.remove('drag'); });
    window.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); if (!r.width) return; mouseNDC.set(clamp((e.clientX - r.left - viewX) / r.width * 2 - 1, -2.5, 2.5), clamp(-((e.clientY - r.top) / r.height * 2 - 1), -2.5, 2.5)); mouseIn = true; });
    document.addEventListener('pointerleave', () => { mouseIn = false; });
    $('autoRot').onclick = () => { autoRot = !autoRot; $('autoRot').classList.toggle('on', autoRot); };

    /* ---- ลากไฟล์มาวาง ---- */
    let dragDepth = 0;
    const isFileDrag = (e) => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
    document.addEventListener('dragenter', (e) => { if (!homeOn() || !isFileDrag(e)) return; dragDepth++; $('skinDrop').classList.add('on'); });
    document.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('skinDrop').classList.remove('on'); } });
    document.addEventListener('drop', (e) => {
      dragDepth = 0; $('skinDrop').classList.remove('on');
      if (!homeOn() || !isFileDrag(e)) return;
      e.preventDefault(); useFiles(e.dataTransfer.files);
    });
    $('pickSkin').onclick = () => $('skinFile').click();
    $('skinFile').onchange = (e) => { useSkinFile(e.target.files[0]); e.target.value = ''; };
    $('pickFig').onclick = () => openFigMenu();
    $('figFile').onchange = (e) => { useFiles(e.target.files); e.target.value = ''; };
    $('vanTg').onclick = () => { $('vanTg').classList.toggle('on'); if (figura) { figura.hideAll = $('vanTg').classList.contains('on'); attachFigura(); thumbsSoon(); } };
    $('slimTg').onclick = async () => {
      setSlim(!slim); thumbsSoon(); toast(slim ? 'แขนเล็ก (Slim)' : 'แขนปกติ (Classic)');
      if (api.skin && skinSource === 'file') api.skin.setModel(slim);
    };

    /* ---- รูปย่อแต่ละท่า (เรนเดอร์ครั้งเดียว ใช้ตัวเรนเดอร์ร่วม) ---- */
    let thumbR = null, thumbTimer = 0;
    const SHOT = { crowd: [[.05, .95, 8.4], [0, .62, 0]], shy: [[1.0, 1.05, 5.9], [-.05, .95, 0]], throne: [[1.4, .6, 9.2], [0, .25, 0]], coffee: [[-1.0, .95, 6.6], [.1, .85, 0]], focus: [[.35, 1.15, 5.0], [0, 1.0, 0]] };
    function renderThumbs() {
      const cur0 = cur, keepPose = poseNow, c = charModel.userData, hr = [c.head.rotation.x, c.head.rotation.y, c.head.rotation.z], keepRot = holder.rotation.y, keepRx = holder.rotation.x;
      try {
        if (!thumbR) thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        platter.visible = false;
        const shot = (cv, i, P, L, fov, shift) => {
          if (!cv) return; const w = cv.width, h = cv.height, W = WORLDS[i], p = POSES[W.pose](.42), x = cv.getContext('2d');
          thumbR.setSize(w, h, false); const tc = new THREE.PerspectiveCamera(fov, w / h, .1, 100); tc.position.set(...P); tc.lookAt(...L);
          if (shift) { tc.setViewOffset(w, h, w * shift, 0, w, h); tc.updateProjectionMatrix(); }
          applyPose(p); cur = i; updateProps(0, true); c.head.rotation.set(p.hx, p.hy, p.hz); rim.color.set(W.acc); rim2.color.set(W.acc2); holder.rotation.set(0, 0, 0); thumbR.render(scene, tc);
          const g = x.createRadialGradient(w * (.5 - (shift || 0)), h * .42, 0, w * (.5 - (shift || 0)), h * .42, Math.max(w, h) * .75); g.addColorStop(0, hexA(W.acc, .34)); g.addColorStop(.42, W.bg[0]); g.addColorStop(1, W.bg[1]);
          x.fillStyle = g; x.fillRect(0, 0, w, h); x.drawImage(thumbR.domElement, 0, 0);
        };
        const cvs = document.querySelectorAll('.h-th canvas');
        WORLDS.forEach((w, i) => shot(cvs[i], i, SHOT[w.pose][0], SHOT[w.pose][1], 33));
        shot($('shot-face'), 4, [.9, 1.35, 3.9], [.02, .98, 0], 33);
        shot($('shot-wide'), cur0, [WORLDS[cur0].cam.p[0], 1.1, 4.6], [0, .95, 0], 33, -.24);
      } catch (e) { console.warn('thumbs', e); }
      cur = cur0; updateProps(0, true); platter.visible = true; holder.rotation.set(keepRx, keepRot, 0);
      if (keepPose) applyPose(keepPose); c.head.rotation.set(hr[0], hr[1], hr[2]);
      drawFaces(); wake();
    }
    // หน้าตัวละครจากสกินที่ใส่อยู่ (แถบล่าง + บัญชี)
    function drawFaces() {
      const s = skinCanvas.width / 64;
      document.querySelectorAll('canvas[data-face]').forEach((cv) => { const x = cv.getContext('2d'), n = cv.width; x.imageSmoothingEnabled = false; x.clearRect(0, 0, n, n); x.drawImage(skinCanvas, 8 * s, 8 * s, 8 * s, 8 * s, 0, 0, n, n); x.drawImage(skinCanvas, 40 * s, 8 * s, 8 * s, 8 * s, 0, 0, n, n); });
      $('tall-skin').textContent = skinSource === 'file' ? skinName : skinSource === 'account' ? 'สกินบัญชี' : 'ใส่สกินของคุณ';
      $('tall-fig').textContent = figura ? `Figura · ${figura.name}` : 'เปลี่ยนสกินและอวาตาร์';
    }
    function thumbsSoon() { clearTimeout(thumbTimer); thumbTimer = setTimeout(renderThumbs, 60); }

    /* ---- กล้อง / วนเฟรม ---- */
    const camT = new THREE.Vector3(), lookT = new THREE.Vector3(), lookC = new THREE.Vector3(...WORLDS[cur].cam.l);
    camera.position.set(...WORLDS[cur].cam.p);
    function resize() {
      const r = stageEl.getBoundingClientRect(); if (!r.width || !r.height) return;
      renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height;
      viewX = mode === 'hero' ? r.width * .21 : r.width * .14; camera.setViewOffset(r.width, r.height, -viewX, r.height * .02, r.width, r.height); camera.updateProjectionMatrix(); drawRings(); wake();
    }
    new ResizeObserver(resize).observe(stageEl);
    const cA = new THREE.Color(), cB = new THREE.Color();
    let last = performance.now(), T = 0, active = true, raf = 0, stillFrames = 0;
    let focused = document.hasFocus(), lastDraw = 0;
    window.addEventListener('focus', () => { focused = true; wake(); });
    window.addEventListener('blur', () => { focused = false; });
    function frame(now) {
      raf = 0;
      // จำกัดเฟรม: 60fps ตอนใช้งาน, 30fps ตอนหน้าต่างไม่ได้โฟกัส (จอ 120/144Hz ไม่ต้องวาดถี่เกินจำเป็น)
      const minGap = focused ? 15.5 : 32;
      if (now - lastDraw < minGap) { if (active && !document.hidden) raf = requestAnimationFrame(frame); return; }
      lastDraw = now;
      const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
      if (trans < 1) trans = Math.min(1, trans + dt * 1.1);
      const pt = POSES[WORLDS[cur].pose](lite ? .42 : T);
      applyPose(trans < 1 && poseFrom ? mixPose(poseFrom, pt, ease(trans)) : pt);
      if (trans >= 1) poseFrom = null;
      updateProps(dt, false);
      { const cp = WORLDS[cur].cam; camT.set(...cp.p); lookT.set(...cp.l); if (mode === 'hero') { camT.sub(lookT).multiplyScalar(.80); lookT.y += .30; camT.add(lookT); } const kc = Math.min(1, dt * 2.4); camera.position.lerp(camT, kc); lookC.lerp(lookT, kc); camera.lookAt(lookC); }
      if (!dragging) { rotY += vel; vel *= .9; const tg = autoRot && !lite && !WORLDS[cur].look ? Math.sin(T * .5) * .18 : 0; rotY += (tg - rotY) * Math.min(1, dt * 1.4); rotX *= .9; }
      holder.rotation.y = rotY; holder.rotation.x = rotX; holder.position.y = lite ? .04 : Math.sin(T * 1.1) * .03 + .04;
      updateHead(dt);
      if (!lite) tickG.rotation.y -= dt * .08;
      cA.set(WORLDS[cur].acc); rim.color.lerp(cA, .05); rimMat.color.lerp(cA, .05); pool.material.color.lerp(cA, .05);
      cB.set(WORLDS[cur].acc2); rim2.color.lerp(cB, .05);
      renderer.render(scene, camera);
      // โหมดประหยัด: หยุดวาดเมื่อทุกอย่างนิ่งแล้ว (ขยับเมาส์/ลาก/เปลี่ยนท่า = วาดต่อ)
      if (lite && trans >= 1 && !dragging && Math.abs(vel) < 1e-4 && Math.abs(rotY) < 1e-3) { if (++stillFrames > 45) return; } else stillFrames = 0;
      if (active && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function wake() { stillFrames = 0; if (!raf && active && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    window.addEventListener('pointermove', () => { if (lite) wake(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); active = false; document.body.classList.add('no-gl'); });

    Stage.show = (where) => {
      mode = where; const slot = where && $(where === 'hero' ? 'slot-hero' : 'slot-char');
      if (slot && stageEl.parentNode !== slot) slot.append(stageEl);
      stageEl.classList.toggle('in-hero', where === 'hero'); Stage.setActive(!!where);
    };
    Stage.drawFaces = drawFaces;
    Stage.setActive = (on) => { active = !!on; if (active) { resize(); wake(); } };
    Stage.reloadSkin = reloadSkin;
    Stage.setLite = (on) => { lite = !!on; try { localStorage.setItem('comet.lite', lite ? '1' : '0'); } catch (e) { /* ignore */ } wake(); };
    Stage.isLite = () => lite;
    Stage.ok = true;

    setText(true); applyTheme(); $('autoRot').classList.toggle('on', autoRot);
    applyPose(POSES[WORLDS[cur].pose](0)); updateProps(0, true);
    Stage.show('hero');
    reloadSkin(); thumbsSoon();
  }

  try { init(); document.body.classList.add('has-stage'); }
  catch (e) {
    console.error('stage init failed', e); document.body.classList.add('no-gl'); Stage.ok = false;
    try { $('hLab').textContent = 'COMET MC'; $('hTtl').textContent = 'ผจญภัยไร้ขีดจำกัด\nใต้แสงแห่งดาวหาง'; $('hDsc').textContent = 'กดเข้าเล่นเกม รันเชอร์จะโหลดมอดทั้งหมดให้อัตโนมัติ'; } catch (x) { /* ignore */ }
  }
})();

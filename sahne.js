// Açılış vitrini: kaydırdıkça hizmetler arasında geçer.
// Yazılar 3D'den bağımsız çalışır; 3D yüklenemezse sayfa eksiksiz kalır.
(function () {
  const kok = document.currentScript.src, en = document.documentElement.lang === 'en';
  const hero = document.querySelector('.hero'), mount = document.querySelector('.sahne');
  const slides = [...document.querySelectorAll('.slide')], tabs = [...document.querySelectorAll('.tabs button')];
  const no = document.querySelector('.no'), N = slides.length;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;

  const span = () => hero.offsetHeight - innerHeight;
  function read() {
    const p = Math.min(1, Math.max(0, (scrollY - hero.offsetTop) / span()));
    const i = Math.round(p * (N - 1));
    document.body.classList.toggle('scrolled', scrollY > hero.offsetTop + span() + innerHeight * 0.6);
    if (i === index) return;
    index = i;
    slides.forEach((s, k) => s.classList.toggle('on', k === i));
    tabs.forEach((t, k) => k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
    no.textContent = '0' + (i + 1);
  }
  function go(i) {
    i = Math.min(N - 1, Math.max(0, i));
    scrollTo({ top: hero.offsetTop + span() * i / (N - 1), behavior: still ? 'auto' : 'smooth' });
  }
  addEventListener('scroll', read, { passive: true });
  addEventListener('resize', read);
  tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));
  // Sağa-sola kaydırma: yazıların üstünden de çalışsın diye tüm ekranı dinler.
  let bas = null;
  const ekran = document.querySelector('.ekran');
  ekran.addEventListener('pointerdown', (e) => { bas = e.isPrimary && e.button === 0 ? [e.clientX, e.clientY] : null; });
  addEventListener('pointerup', (e) => {
    if (!bas) return;
    const dx = e.clientX - bas[0], dy = e.clientY - bas[1];
    bas = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) go(index + (dx < 0 ? 1 : -1));
  });
  addEventListener('pointercancel', () => { bas = null; });
  ekran.addEventListener('dragstart', (e) => e.preventDefault());
  read();

  async function kur() {
    const T = await import('three');
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
    const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');

    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.75 : 2));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const world = new T.Scene();
    world.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
    world.environmentIntensity = 0.8;
    const camera = new T.PerspectiveCamera(30, 1, 0.1, 80);
    const sun = new T.DirectionalLight(0xffffff, 2.4);
    sun.position.set(-4, 7, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(innerWidth < 760 ? 1024 : 2048);
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, far: 30 });
    world.add(sun);
    const rim = new T.DirectionalLight(0x4c9bff, 3); rim.position.set(6, 3, -5); world.add(rim);

    // Ortak yardımcılar
    const canvasTex = (w, h, draw, color) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c);
      t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
      if (color) t.colorSpace = T.SRGBColorSpace;
      return t;
    };
    const brushed = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) {
        const v = 130 + Math.random() * 110 | 0;
        g.fillStyle = `rgba(${v},${v},${v},.35)`;
        g.fillRect(Math.random() * w - 80, Math.random() * h, 60 + Math.random() * 300, 1);
      }
    });
    const weave = canvasTex(128, 128, (g) => {
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
        const v = ((x + y) % 2 ? 150 : 100) + Math.random() * 60 | 0;
        g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 2, y * 2, 2, 2);
      }
    });
    const M = (o) => new T.MeshStandardMaterial(o), P = (o) => new T.MeshPhysicalMaterial(o);
    const steel = M({ color: 0xc9ced6, metalness: 1, roughness: 0.38, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.25 });
    const chrome = M({ color: 0xf2f4f7, metalness: 1, roughness: 0.12 });
    const dark = M({ color: 0x15181d, metalness: 0.2, roughness: 0.6 });
    const rubber = M({ color: 0x0b0c0e, roughness: 0.85 });
    const navy = P({ color: 0x0f3160, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
    const white = P({ color: 0xf3f5f9, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });
    const red = P({ color: 0xd9262f, roughness: 0.35, clearcoat: 0.6 });
    const mesh = (parent, geo, mat, x = 0, y = 0, z = 0) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const box = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 4, r);
    const cyl = (r, l, r2 = r) => new T.CylinderGeometry(r, r2, l, 48);
    const face = (m) => { m.rotation.x = Math.PI / 2; return m; };
    const lay = (m) => { m.rotation.z = Math.PI / 2; return m; };
    const badges = []; let logoMap = null;
    const badge = (parent, w, x, y, z) => {
      const put = (map) => { mesh(parent, new T.PlaneGeometry(w, w * 240 / 177), M({ map, transparent: true, roughness: 0.4 }), x, y, z).castShadow = false; };
      logoMap ? put(logoMap) : badges.push(put);
    };
    // (u,v) ızgarasından yüzey üretir
    const surface = (nu, nv, fn) => {
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...fn(i / nu, j / nv)); uv.push(i / nu, j / nv); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i, b = a + nu + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    const table = (rows) => (t) => {
      let i = 1; while (i < rows.length - 1 && rows[i][0] < t) i++;
      const [a, p] = rows[i - 1], [b, q] = rows[i];
      let k = Math.min(1, Math.max(0, (t - a) / (b - a))); k = k * k * (3 - 2 * k) * 0.5 + k * 0.5;
      return p + (q - p) * k;
    };

    /* Kuru temizleme makinesi */
    function makine() {
      const G = new T.Group(), add = (g, m, x, y, z, p = G) => mesh(p, g, m, x, y, z);
      const W = 1.3, H = 1.95, DY = -0.22;
      // Su damlası kaplaması: renk ve kabartma aynı damlalardan çizilir
      const drops = Array.from({ length: 420 }, (_, i) => {
        const r = i < 34 ? 26 + Math.random() * 26 : i < 130 ? 10 + Math.random() * 14 : 2 + Math.random() * 7;
        return { x: Math.random() * 1024, y: Math.random() * 1536, r, s: 0.7 + Math.random() * 0.8, a: Math.random() * 3, p: [Math.random() * 6, Math.random() * 6] };
      });
      const blob = (g, d, k = 1, dx = 0, dy = 0) => {
        g.save(); g.translate(d.x + dx, d.y + dy); g.rotate(d.a); g.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = i / 40 * Math.PI * 2, q = d.r * k * (1 + (d.r > 9 ? Math.sin(a * 2 + d.p[0]) * 0.16 + Math.sin(a * 3 + d.p[1]) * 0.13 : 0));
          g.lineTo(Math.cos(a) * q * d.s, Math.sin(a) * q);
        }
        g.closePath(); g.restore();
      };
      const skin = canvasTex(1024, 1536, (g, w, h) => {
        const b = g.createLinearGradient(0, 0, w, h);
        b.addColorStop(0, '#0a56cf'); b.addColorStop(0.55, '#0646b4'); b.addColorStop(1, '#2b86ea');
        g.fillStyle = b; g.fillRect(0, 0, w, h);
        for (const d of drops) {
          g.fillStyle = 'rgba(2,8,60,.75)'; blob(g, d, 1.02, -d.r * 0.14, -d.r * 0.1); g.fill();
          const f = g.createLinearGradient(d.x - d.r, d.y - d.r, d.x + d.r, d.y + d.r);
          f.addColorStop(0, '#06348f'); f.addColorStop(0.55, '#1f78e6'); f.addColorStop(1, '#a9c9ff');
          g.fillStyle = f; blob(g, d); g.fill();
          if (d.r > 6) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(d.x - d.r * 0.25, d.y - d.r * 0.4, d.r * 0.16, d.r * 0.09, -0.6, 0, 7); g.fill(); }
        }
      }, true);
      const relief = canvasTex(1024, 1536, (g, w, h) => {
        g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
        for (const d of drops) for (let k = 1; k > 0; k -= 0.12) { const v = Math.sqrt(1 - k * k) * 235 + 20 | 0; g.fillStyle = `rgb(${v},${v},${v})`; blob(g, d, k); g.fill(); }
      });
      for (const t of [skin, relief]) { t.repeat.set(1 / (2 * W), 1 / (2 * H)); t.offset.set(0.5, 0.5); }
      const vinyl = P({ map: skin, bumpMap: relief, bumpScale: 3, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });
      const side = P({ color: 0x083a86, roughness: 0.35, clearcoat: 0.7 });
      const gloss = P({ color: 0x08090b, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, side: T.DoubleSide });
      const recess = P({ color: 0x0a4fa8, roughness: 0.4, clearcoat: 0.6 });
      const slab = (y0, y1, z, cut) => {
        const R = 0.05, s = new T.Shape();
        s.moveTo(-W + R, y0); s.lineTo(W - R, y0); s.quadraticCurveTo(W, y0, W, y0 + R);
        s.lineTo(W, y1 - R); s.quadraticCurveTo(W, y1, W - R, y1); s.lineTo(-W + R, y1);
        s.quadraticCurveTo(-W, y1, -W, y1 - R); s.lineTo(-W, y0 + R); s.quadraticCurveTo(-W, y0, -W + R, y0);
        if (cut) s.holes.push(cut);
        return add(new T.ExtrudeGeometry(s, { depth: z + 0.92, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3, curveSegments: 48 }), [vinyl, side], 0, 0, -0.92);
      };
      // Kapağın etrafındaki fıçı biçimli girinti
      const barrel = (P2, k) => {
        const p = new P2(), q = (a, b, c, d) => p.quadraticCurveTo(a * k, DY + b * k, c * k, DY + d * k);
        p.moveTo(-1.08 * k, DY - 0.5 * k); p.lineTo(-1.08 * k, DY + 0.5 * k);
        q(-1.07, 0.64, -0.93, 0.71); q(0, 1.2, 0.93, 0.71); q(1.07, 0.64, 1.08, 0.5);
        p.lineTo(1.08 * k, DY - 0.5 * k); q(1.07, -0.64, 0.93, -0.71); q(0, -1.2, -0.93, -0.71); q(-1.07, -0.64, -1.08, -0.5);
        return p;
      };
      slab(-1.42, 1.02, 0.9, barrel(T.Path, 1));
      slab(1.05, H, 0.98);
      slab(-1.8, -1.45, 0.9);
      add(box(2.5, 0.2, 1.75, 0.02), dark, 0, -1.87, -0.02);
      const plate = barrel(T.Shape, 1.01), eye = new T.Path();
      eye.absarc(0, DY, 0.7, 0, Math.PI * 2, true); plate.holes.push(eye);
      add(new T.ExtrudeGeometry(plate, { depth: 0.03, bevelEnabled: false, curveSegments: 48 }), recess, 0, 0, 0.8);
      const edge = barrel(T.Path, 1).getPoints(40).map((p) => new T.Vector3(p.x, p.y, 0.92)); edge.pop();
      add(new T.TubeGeometry(new T.CatmullRomCurve3(edge, true), 300, 0.032, 12, true), rubber);
      // Siyah, derin kapak
      face(add(new T.LatheGeometry([[0.86, 0], [0.86, 0.26], [0.84, 0.3], [0.8, 0.315], [0.73, 0.315], [0.7, 0.3], [0.68, 0.2], [0.65, 0.185], [0.63, 0.1], [0.6, 0.085], [0.575, 0.02], [0.575, -0.05]].map(p => new T.Vector2(p[0], p[1])), 96), gloss, 0, DY, 0.82));
      add(new T.TorusGeometry(0.575, 0.02, 14, 96), chrome, 0, DY, 0.84);
      const glass = add(new T.CircleGeometry(0.58, 64), P({ color: 0xbfd8f0, transparent: true, opacity: 0.13, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.5, depthWrite: false }), 0, DY, 0.85);
      glass.castShadow = glass.receiveShadow = false;
      for (const y of [-0.32, 0.32]) { add(cyl(0.05, 0.2), chrome, -0.9, DY + y, 0.95); add(box(0.14, 0.09, 0.1, 0.02), dark, -0.82, DY + y, 0.96); }
      add(cyl(0.02, 0.36), chrome, -0.93, DY + 0.3, 0.88);
      // Kilit kolu
      add(box(0.2, 0.2, 0.28, 0.03), chrome, 0.98, DY - 0.06, 1.0);
      add(box(0.13, 0.13, 0.04, 0.015), dark, 0.98, DY - 0.06, 1.14);
      lay(add(cyl(0.045, 0.42), chrome, 0.72, DY - 0.08, 1.2)).rotation.z += 0.08;
      lay(add(cyl(0.075, 0.13), steel, 0.6, DY - 0.09, 1.2)).rotation.z += 0.08;
      lay(add(new T.CapsuleGeometry(0.06, 0.3, 10, 24), gloss, 0.36, DY - 0.11, 1.2)).rotation.z += 0.08;
      // Üst panel: dokunmatik ekran, düğmeler, logo
      const screen = canvasTex(640, 420, (g, w, h) => {
        g.fillStyle = '#dfe9f5'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#0f3f8f'; g.fillRect(0, 0, w, 74);
        g.fillStyle = '#fff'; g.font = '700 38px Arial'; g.fillText(en ? 'DRY CLEANING' : 'KURU TEMİZLEME', 26, 51);
        g.fillStyle = '#0f3f8f'; g.font = '700 32px Arial'; g.fillText(en ? 'Program running' : 'Program çalışıyor', 26, 140);
        g.fillStyle = '#b8c9de'; g.fillRect(26, 172, 588, 30); g.fillStyle = '#1f6fe0'; g.fillRect(26, 172, 370, 30);
        (en ? ['Wash', 'Spin', 'Dry'] : ['Yıkama', 'Sıkma', 'Kurutma']).forEach((s, i) => { g.fillStyle = i ? '#fff' : '#1f6fe0'; g.fillRect(26 + i * 200, 260, 188, 110); g.fillStyle = i ? '#0f3f8f' : '#fff'; g.font = '700 32px Arial'; g.fillText(s, 48 + i * 200, 326); });
      }, true);
      add(box(1.02, 0.76, 0.04, 0.015), gloss, -0.66, 1.5, 1.01);
      add(box(0.76, 0.54, 0.04, 0.02), dark, -0.62, 1.5, 1.035);
      add(new T.PlaneGeometry(0.64, 0.42), M({ color: 0, emissive: 0xffffff, emissiveMap: screen, emissiveIntensity: 0.8, roughness: 0.15 }), -0.62, 1.51, 1.057).castShadow = false;
      [[1.75, 0x0d2b1c], [1.53, 0x5a0c14]].forEach(([y, color]) => {
        face(add(cyl(0.062, 0.05), chrome, 0.02, y, 1.01)); face(add(cyl(0.046, 0.06), P({ color, roughness: 0.15, clearcoat: 1 }), 0.02, y, 1.02));
      });
      face(add(cyl(0.085, 0.03), M({ color: 0xe8b81f, roughness: 0.5 }), 0.02, 1.29, 1.01));
      face(add(cyl(0.068, 0.1), red, 0.02, 1.29, 1.05));
      badge(G, 0.48, 0.72, 1.5, 1.006);
      face(add(cyl(0.105, 0.06), chrome, -0.55, 0.86, 0.93)); face(add(cyl(0.07, 0.07), gloss, -0.55, 0.86, 0.935));
      // Alt tutamak çubuğu ve gözlem camları
      lay(add(cyl(0.036, 2.2), gloss, 0, -1.3, 1.08));
      for (const x of [-1.1, 1.1]) { face(add(cyl(0.055, 0.2), gloss, x, -1.3, 1.0)); }
      for (const x of [-0.88, 0.88]) {
        add(new T.TorusGeometry(0.135, 0.026, 14, 48), gloss, x, -1.625, 0.93);
        add(new T.CircleGeometry(0.135, 40), P({ color: 0x33474f, metalness: 0.3, roughness: 0.05, clearcoat: 1 }), x, -1.625, 0.92);
        add(box(0.03, 0.2, 0.01, 0.004), chrome, x + 0.03, -1.625, 0.93);
      }
      const holes = canvasTex(64, 64, (g) => {
        g.fillStyle = '#d5dae0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#14181f';
        for (const c of [16, 48]) { g.beginPath(); g.arc(c, c, 8, 0, 7); g.fill(); }
      }, true);
      const t1 = holes.clone(), t2 = holes.clone(); t1.repeat.set(34, 9); t2.repeat.set(11, 11);
      const drum = new T.Group(); drum.position.set(0, DY, -0.2); G.add(drum);
      face(add(new T.CylinderGeometry(0.83, 0.83, 1.4, 96, 1, true), M({ map: t1, metalness: 0.75, roughness: 0.35, side: T.BackSide }), 0, 0, 0.28, drum)).castShadow = false;
      add(new T.CircleGeometry(0.83, 64), M({ map: t2, metalness: 0.75, roughness: 0.4 }), 0, 0, -0.42, drum);
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI * 2 / 3;
        add(box(0.13, 0.16, 1.3, 0.05), steel, Math.cos(a) * 0.76, Math.sin(a) * 0.76, 0.28, drum).rotation.z = a;
      }
      const lamp = new T.PointLight(0xe8f2ff, 3.5, 3); lamp.position.set(0, DY + 0.4, 0.6); lamp.intensity = 1.8; G.add(lamp);
      const clothes = [0xffffff, 0x9dbfe8, 0xf4f1ea, 0x1d3f73, 0xffffff, 0xc92f38, 0xdfe7f2, 0x6f93c4].map((color, i) => {
        const g = new T.SphereGeometry(0.27, 60, 40), p = g.attributes.position, v = new T.Vector3();
        for (let k = 0; k < p.count; k++) {
          v.fromBufferAttribute(p, k);
          const n = v.clone().multiplyScalar(11), q = i * 2.3;
          v.multiplyScalar(1 + Math.sin(n.x * 1.3 + Math.sin(n.y * 1.7 + q) * 1.6 + q) * 0.13
            + Math.sin(n.y * 2.6 + Math.sin(n.z * 2.1 - q) * 1.4) * 0.08 + Math.sin(n.z * 4.7 + n.x * 3.1 + q) * 0.035);
          p.setXYZ(k, v.x * 1.25, v.y * 0.8, v.z);
        }
        g.computeVertexNormals();
        const m = add(g, P({ color, roughness: 0.95, sheen: 0.5 }));
        m.userData = { phase: i * 0.382 % 1, r: 0.44 + (i % 3) * 0.05, z: -0.05 + (i * 0.37 % 1) * 0.7, spin: 0.6 + (i % 4) * 0.25 };
        return m;
      });
      const D = Math.PI / 180, C = 2.3;
      G.userData.update = (t) => {
        drum.rotation.z = t * 135 * D / (C * 0.6);
        for (const m of clothes) {
          const u = m.userData, k = (t / C + u.phase) % 1;
          let x, y;
          if (k < 0.6) { const a = (-100 + 135 * k / 0.6) * D; x = Math.cos(a) * u.r; y = Math.sin(a) * u.r; }
          else {
            const f = (k - 0.6) / 0.4, x0 = Math.cos(35 * D) * u.r, y0 = Math.sin(35 * D) * u.r, y1 = Math.sin(-100 * D) * u.r;
            x = x0 + (Math.cos(-100 * D) * u.r - x0) * f; y = y0 + 0.3 * f + (y1 - y0 - 0.3) * f * f;
          }
          m.position.set(x, DY + y, u.z - 0.2);
          m.rotation.set(t * u.spin * 0.6 + u.phase * 6, u.phase * 9, t * u.spin + u.phase * 5);
        }
      };
      return G;
    }

    /* Ütü masası */
    function utu() {
      const G = new T.Group(), add = (g, m, x, y, z, p = G) => mesh(p, g, m, x, y, z);
      const grey = P({ color: 0xd6dbdd, roughness: 0.45, clearcoat: 0.4 }), blue = P({ color: 0x1583b8, roughness: 0.4, clearcoat: 0.5 });
      const cw = weave.clone(); cw.repeat.set(9, 9);
      const cover = P({ color: 0x0d3f9e, roughness: 0.95, sheen: 0.7, sheenColor: new T.Color(0x6fa4ff), bumpMap: cw, bumpScale: 0.5 });
      // Kumanda dolabı
      add(box(1.3, 1.85, 1.1, 0.03), grey, 1.15, -0.72, 0);
      add(box(0.02, 1.7, 0.95, 0.008), blue, 1.805, -0.72, 0);
      add(box(1.34, 0.05, 1.14, 0.015), steel, 1.15, 0.23, 0);
      add(box(1.34, 0.2, 0.03, 0.01), steel, 1.15, 0.34, -0.55);
      add(box(0.03, 0.12, 1.14, 0.01), steel, 1.81, 0.3, 0);
      add(box(0.92, 0.58, 0.03, 0.01), blue, 1.06, -0.78, 0.555);
      for (const [x, m, w] of [[0.76, white, 0.08], [0.95, red, 0.09], [1.12, white, 0.07]]) { add(box(w + 0.03, 0.15, 0.02, 0.008), dark, x, -0.74, 0.575); add(box(w, 0.1, 0.03, 0.01), m, x, -0.74, 0.585); }
      const led = (color, y) => add(new T.SphereGeometry(0.03, 20, 14), M({ color, emissive: color, emissiveIntensity: 1.2 }), 1.36, y, 0.575);
      led(0x18b85a, -0.64); led(0xe5343d, -0.84);
      const dial = canvasTex(128, 128, (g) => {
        g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#111'; g.lineWidth = 5;
        for (let i = 0; i <= 10; i++) { const a = 2.4 + i * 0.45; g.beginPath(); g.moveTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40); g.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54); g.stroke(); }
      }, true);
      for (const x of [0.95, 1.25]) {
        face(add(cyl(0.13, 0.07), chrome, x, -0.28, 0.57));
        add(new T.CircleGeometry(0.108, 40), M({ map: dial, roughness: 0.3 }), x, -0.28, 0.607);
        add(box(0.012, 0.085, 0.006, 0.002), red, x + 0.015, -0.255, 0.612).rotation.z = -0.6;
      }
      badge(G, 0.26, 1.6, -0.26, 0.556);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) add(box(0.014, 0.13, 0.01, 0.004), dark, 0.76 + k * 0.36 + i * 0.035, -1.38, 0.553);
      for (const x of [0.65, 1.65]) for (const z of [-0.4, 0.4]) { face(add(cyl(0.09, 0.06), rubber, x, -1.75, z)); }
      // Alt dolap, raf ve pedal
      add(box(2.65, 0.07, 1.05, 0.02), grey, -0.8, -0.62, 0.08);
      add(box(1.45, 0.98, 0.85, 0.02), grey, -0.2, -1.15, 0);
      add(box(0.82, 0.86, 0.03, 0.012), blue, -0.48, -1.13, 0.435);
      add(box(0.48, 0.86, 0.03, 0.012), blue, 0.24, -1.13, 0.435);
      add(cyl(0.02, 0.26), dark, -0.16, -1.13, 0.49);
      for (let i = 0; i < 6; i++) add(box(0.3, 0.016, 0.01, 0.004), dark, 0.24, -1.42 + i * 0.045, 0.452);
      add(box(2.0, 0.13, 0.28, 0.02), blue, -0.1, -1.68, 0.5);
      // Ütü tablası: ucu yuvarlak, kılıflı
      const board = (x0, x1, w0, w1, h, mat, y, z, r) => {
        const s = new T.Shape();
        s.moveTo(x1, -w1); s.lineTo(x1, w1); s.bezierCurveTo(x0 + (x1 - x0) * 0.45, w1, x0 + w0 * 0.9, w0 * 1.15, x0 + w0 * 0.25, w0 * 0.75);
        s.quadraticCurveTo(x0, w0 * 0.45, x0, 0); s.quadraticCurveTo(x0, -w0 * 0.45, x0 + w0 * 0.25, -w0 * 0.75);
        s.bezierCurveTo(x0 + w0 * 0.9, -w0 * 1.15, x0 + (x1 - x0) * 0.45, -w1, x1, -w1);
        const m = add(new T.ExtrudeGeometry(s, { depth: h, bevelSize: r, bevelThickness: r, bevelSegments: 6, curveSegments: 40 }), mat, 0, y, z);
        m.rotation.x = -Math.PI / 2;
        return m;
      };
      board(-2.1, 0.4, 0.3, 0.52, 0.05, cover, 0.3, 0, 0.05);
      board(-2.06, 0.42, 0.29, 0.52, 0.03, white, 0.22, 0, 0.02);
      const arm = new T.Shape(); arm.moveTo(0.52, -0.42); arm.lineTo(0.52, 0.2); arm.lineTo(-1.25, 0.2); arm.lineTo(-1.25, 0.12);
      add(new T.ExtrudeGeometry(arm, { depth: 0.4, bevelSize: 0.01, bevelThickness: 0.01 }), grey, 0, 0, -0.2);
      // Kol tahtası
      add(cyl(0.05, 0.4), chrome, 0.35, 0.45, -0.42);
      add(box(0.95, 0.12, 0.13, 0.02), grey, -0.08, 0.66, -0.42);
      add(cyl(0.05, 0.2), chrome, -0.5, 0.74, -0.42);
      board(-1.8, -0.3, 0.15, 0.19, 0.03, cover, 0.86, -0.42, 0.04);
      // Buharlı ütü
      const iron = new T.Group(); G.add(iron);
      const foot = (k, h, mat, y, b) => {
        const s = new T.Shape(); s.moveTo(-0.42 * k, 0); s.quadraticCurveTo(-0.15 * k, 0.2 * k, 0.32 * k, 0.17 * k); s.lineTo(0.32 * k, -0.17 * k); s.quadraticCurveTo(-0.15 * k, -0.2 * k, -0.42 * k, 0);
        add(new T.ExtrudeGeometry(s, { depth: h, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 30 }), mat, 0, y, 0, iron).rotation.x = -Math.PI / 2;
      };
      foot(1, 0.03, chrome, 0.01, 0.012); foot(0.88, 0.09, chrome, 0.06, 0.03); foot(0.62, 0.05, blue, 0.18, 0.02);
      for (const x of [-0.13, 0.2]) add(cyl(0.028, 0.26), dark, x, 0.32, 0, iron);
      lay(add(new T.CapsuleGeometry(0.055, 0.34, 10, 24), red, 0.02, 0.46, 0, iron));
      add(box(0.12, 0.3, 0.13, 0.03), dark, 0.25, 0.36, 0, iron);
      add(box(0.13, 0.09, 0.11, 0.03), dark, -0.22, 0.45, 0, iron);
      // Hortum askısı ve örgülü hortum
      const V = (a) => a.map((p) => new T.Vector3(...p));
      add(new T.TubeGeometry(new T.CatmullRomCurve3(V([[1.55, 0.25, -0.3], [1.55, 0.8, -0.3], [1.42, 1.5, -0.28], [1.1, 2.02, -0.2], [0.85, 2.1, -0.12]])), 60, 0.014, 10), chrome);
      add(cyl(0.035, 0.22), chrome, 1.55, 0.36, -0.3);
      const braid = canvasTex(64, 64, (g) => {
        g.fillStyle = '#15161a'; g.fillRect(0, 0, 64, 64); g.lineWidth = 9;
        for (const [c, o] of [['#b3202a', 0], ['#d9dce2', 32]]) { g.strokeStyle = c; for (const q of [-64, 0, 64]) { g.beginPath(); g.moveTo(q + o, 0); g.lineTo(q + o + 64, 64); g.stroke(); } }
      }, true);
      braid.repeat.set(36, 1);
      const hose = add(new T.BufferGeometry(), M({ map: braid, roughness: 0.85 }), 0, 0, 0);
      const bend = (x) => {
        hose.geometry.dispose();
        hose.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(V([[x + 0.27, 0.8, 0.1], [x + 0.36, 1.05, 0.08], [x * 0.4 + 0.1, 1.45, 0], [0.45, 1.95, -0.08], [0.85, 2.13, -0.12], [1.15, 1.85, -0.22], [1.25, 1.2, -0.3], [1.2, 0.6, -0.32], [1.2, 0.22, -0.32]])), 90, 0.036, 10);
      };
      // Buhar
      const puff = canvasTex(128, 128, (g) => {
        const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        r.addColorStop(0, 'rgba(255,255,255,.75)'); r.addColorStop(0.5, 'rgba(255,255,255,.25)'); r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r; g.fillRect(0, 0, 128, 128);
      }, true);
      const steam = Array.from({ length: 16 }, (_, i) => {
        const s = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false })); s.userData.p = i / 16; G.add(s); return s;
      });
      G.position.y = -0.1; G.userData.tilt = 0.17;
      G.userData.update = (t) => {
        const x = -1.15 + Math.sin(t * 0.9) * 0.38;
        iron.position.set(x, 0.41, 0.08); iron.rotation.y = Math.cos(t * 0.9) * 0.08;
        bend(x);
        for (const s of steam) {
          const k = (t * 0.32 + s.userData.p) % 1, n = s.userData.p * 40;
          s.position.set(x - 0.25 + Math.sin(n) * 0.28 + Math.sin(t + n) * 0.08 * k, 0.46 + k * 0.95, 0.15 + Math.cos(n) * 0.2);
          s.scale.setScalar(0.16 + k * 0.5); s.material.opacity = Math.sin(k * Math.PI) * 0.42;
        }
      };
      return G;
    }

    /* Dikiş makinesi */
    function dikis() {
      const G = new T.Group(), add = (g, m, x, y, z, p = G) => mesh(p, g, m, x, y, z);
      const cast = P({ color: 0xeef0f1, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 });
      const grey = P({ color: 0x7d858d, roughness: 0.35, clearcoat: 0.6 }), knob = M({ color: 0x70777f, roughness: 0.55 });
      const blue = P({ color: 0x0f74cf, roughness: 0.4, clearcoat: 0.6 });
      // Köşeleri yuvarlatılmış çokgenden gövde
      const solid = (pts, depth, mat, r = 0.06) => {
        const s = new T.Shape(), n = pts.length, V = pts.map((p) => new T.Vector2(...p));
        V.forEach((p, i) => {
          const a = V[(i + n - 1) % n], b = V[(i + 1) % n];
          const k = (q) => p.clone().add(q.clone().sub(p).setLength(Math.min(r, q.distanceTo(p) * 0.45)));
          const u = k(a), w = k(b);
          i ? s.lineTo(u.x, u.y) : s.moveTo(u.x, u.y);
          s.quadraticCurveTo(p.x, p.y, w.x, w.y);
        });
        s.closePath();
        return add(new T.ExtrudeGeometry(s, { depth: depth - 0.08, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 5, curveSegments: 12 }), mat, 0, 0, -depth / 2 + 0.04);
      };
      solid([[-1.7, 0.74], [-1.66, 0.2], [-1.44, -0.16], [-1.2, -0.16], [-0.98, 0.18], [0.1, 0.12], [0.18, -0.46], [0.36, -0.62], [1.12, -0.62], [1.2, 0.8]], 0.74, cast, 0.09);
      solid([[1.2, 0.83], [1.16, -0.62], [1.56, -0.6], [1.7, 0.5], [1.6, 0.74]], 0.8, grey, 0.08);
      // Tabla, masa ve cetvel
      add(box(3.1, 0.07, 1.15, 0.03), cast, -0.25, -0.67, 0.02);
      const cw = canvasTex(256, 256, (g) => {
        g.fillStyle = '#c9ccca'; g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 900; i++) { const v = 170 + Math.random() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; const a = Math.random() * 256, b = Math.random() * 256; i % 2 ? g.fillRect(a, b, 60, 1) : g.fillRect(a, b, 1, 60); }
      }, true);
      cw.repeat.set(3, 2);
      add(box(3.9, 0.13, 2.1, 0.04), M({ map: cw, roughness: 0.6 }), 0, -0.77, 0.15);
      const ruler = canvasTex(1536, 96, (g) => {
        g.strokeStyle = g.fillStyle = '#1c6fc0'; g.lineWidth = 3; g.font = '600 34px Arial'; g.textAlign = 'center';
        for (let i = 0; i <= 120; i++) { const x = 12 + i * 12.6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, i % 10 ? (i % 5 ? 20 : 30) : 44); g.stroke(); if (i % 10 === 0 && i) g.fillText(i / 10 + 15, x, 82); }
      }, true);
      const strip = add(new T.PlaneGeometry(2.6, 0.16), M({ map: ruler, transparent: true, roughness: 0.7 }), -0.55, -0.703, 1.05);
      strip.rotation.x = -Math.PI / 2; strip.castShadow = false;
      // Mavi kumanda paneli
      const keys = canvasTex(768, 360, (g, w, h) => {
        g.fillStyle = '#0f74cf'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#0a1430'; g.fillRect(196, 34, 360, 150);
        g.fillStyle = '#7cc4ff'; g.font = '600 52px Arial'; g.fillText('P 03', 224, 96); g.fillText('3.5 mm', 224, 160);
        g.textAlign = 'center'; g.font = '600 32px Arial';
        const key = (x, y, t, kw = 58) => { g.fillStyle = '#f5f8fc'; g.beginPath(); g.roundRect(x, y, kw, 50, 9); g.fill(); g.fillStyle = '#23344c'; g.fillText(t, x + kw / 2, y + 37); };
        key(28, 34, '+  −', 140); key(28, 112, 'Z', 64); key(104, 112, 'N', 64);
        ['M', '↓', '↑', '○', '≡', 'V'].forEach((t, i) => key(576 + (i % 3) * 62, 34 + (i / 3 | 0) * 78, t, 52));
        for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) key(28 + i * 65.5, 206 + r * 70, i > 1 && i < 6 ? (r ? '−' : '+') : ['P', 'S', '×', '/', '=', '·'][(i + r) % 6], 54);
      }, true);
      const panel = new T.Group(); panel.position.set(0.68, 0.39, 0.385); panel.rotation.z = -0.02; G.add(panel);
      add(box(1.0, 0.48, 0.05, 0.022), blue, 0, 0, 0, panel);
      add(new T.PlaneGeometry(0.94, 0.43), M({ map: keys, roughness: 0.35 }), 0, 0, 0.027, panel).castShadow = false;
      badge(G, 0.3, -0.45, 0.46, 0.376);
      add(box(0.36, 0.14, 0.012, 0.005), steel, 0.74, -0.24, 0.373);
      face(add(cyl(0.1, 0.03), cast, 0.72, -0.46, 0.375)); face(add(cyl(0.072, 0.04), P({ color: 0x4a1a20, roughness: 0.08, clearcoat: 1 }), 0.72, -0.46, 0.378));
      // Gergi düğmeleri, tutamak ve tuşlar
      for (const [x, y, r] of [[-1.34, 0.5, 0.07], [-1.33, 0.05, 0.1]]) {
        face(add(cyl(r, 0.03), chrome, x, y, 0.4)); face(add(cyl(r * 0.85, 0.02), chrome, x, y, 0.44));
        face(add(cyl(r * 0.62, 0.13), knob, x, y, 0.5));
      }
      add(new T.TubeGeometry(new T.CatmullRomCurve3([[-1.5, 0.76, 0.36], [-1.6, 0.74, 0.46], [-1.63, 0.5, 0.48], [-1.61, 0.26, 0.47], [-1.5, 0.16, 0.37]].map(p => new T.Vector3(...p))), 50, 0.032, 12), knob);
      add(box(0.03, 0.42, 0.02, 0.008), dark, -1.5, 0.47, 0.372);
      for (let i = 0; i < 4; i++) { const k = add(box(0.16, 0.075, 0.05, 0.012), dark, -1.0 - i * 0.052, 0.1 - i * 0.082, 0.385); k.rotation.z = -0.1; }
      // Üstteki parçalar
      add(cyl(0.035, 0.16), knob, -1.5, 0.86, 0); add(cyl(0.065, 0.04), knob, -1.5, 0.94, 0);
      for (const [x, z, r] of [[-1.25, 0.1, 0.05], [-0.15, 0.1, 0.05], [0.72, 0, 0.13]]) add(cyl(r, 0.03), dark, x, 0.815, z);
      add(cyl(0.17, 0.025), chrome, -0.4, 0.82, 0); add(cyl(0.03, 0.12), chrome, -0.4, 0.87, 0);
      add(cyl(0.02, 0.2), chrome, 1.0, 0.9, 0.05); add(cyl(0.075, 0.02), chrome, 1.0, 0.9, 0.05); add(cyl(0.045, 0.07), knob, 1.0, 1.0, 0.05);
      // İplik ayağı ve kırmızı bobin
      add(cyl(0.022, 2.0), chrome, 0.55, 0.28, -0.72); add(cyl(0.2, 0.025), dark, 0.55, 1.12, -0.72);
      add(cyl(0.1, 0.46, 0.15), red, 0.55, 1.37, -0.72);
      for (let i = 0; i < 11; i++) face(add(new T.TorusGeometry(0.147 - i * 0.0043, 0.014, 8, 36), red, 0.55, 1.17 + i * 0.04, -0.72)).rotation.x = Math.PI / 2;
      add(new T.TubeGeometry(new T.CatmullRomCurve3([[0.55, 1.6, -0.72], [0.85, 1.35, -0.3], [1.0, 0.95, 0.12], [0.2, 0.9, 0.2], [-1.0, 0.88, 0.2], [-1.3, 0.8, 0.4], [-1.36, 0.5, 0.47], [-1.4, 0.05, 0.47], [-1.36, -0.2, 0.3], [-1.32, -0.42, 0.04]].map(p => new T.Vector3(...p))), 160, 0.008, 6), red);
      // İğne ve baskı ayağı
      const bar = new T.Group(); G.add(bar);
      mesh(bar, cyl(0.035, 0.32), chrome, -1.32, -0.24, 0); mesh(bar, cyl(0.055, 0.08), chrome, -1.32, -0.38, 0);
      mesh(bar, cyl(0.014, 0.24, 0.004), chrome, -1.32, -0.52, 0);
      add(cyl(0.028, 0.44), chrome, -1.4, -0.36, -0.08); add(box(0.09, 0.09, 0.12, 0.02), chrome, -1.38, -0.53, -0.04);
      for (const x of [-1.37, -1.27]) add(box(0.045, 0.02, 0.26, 0.008), chrome, x, -0.585, 0.04);
      add(box(0.4, 0.012, 0.5, 0.004), steel, -1.32, -0.632, 0);
      // Dikilen kumaş
      const bump = weave.clone(); bump.repeat.set(8, 9);
      add(surface(70, 60, (u, v) => {
        const x = -1.72 + u * 1.25, z = -0.45 + v * 1.35, ayak = Math.min(1, Math.hypot(x + 1.32, z) * 1.6), kenar = Math.max(0, z - 0.55);
        return [x, -0.612 + (Math.sin(x * 6 + z * 3) * 0.018 + 0.018) * ayak - Math.min(0.075, kenar * 0.5), z];
      }), P({ color: 0x2f6fc0, roughness: 0.9, bumpMap: bump, bumpScale: 0.6, sheen: 0.6, side: T.DoubleSide }));
      for (let i = 0; i < 9; i++) add(box(0.012, 0.01, 0.035, 0.004), white, -1.32, -0.6, -0.1 - i * 0.04);
      // Volan
      const wheel = lay(add(cyl(0.27, 0.14), knob, 1.76, 0.36, 0));
      lay(add(cyl(0.22, 0.2), grey, 1.76, 0.36, 0));
      const nub = lay(add(cyl(0.028, 0.03), dark, 1.87, 0.5, 0));
      G.position.y = -0.28; G.userData.tilt = 0.1;
      G.userData.update = (t) => {
        const a = t * 9;
        bar.position.y = Math.sin(a) * 0.05 + 0.02;
        wheel.rotation.x = a;
        nub.position.set(1.87, 0.36 + Math.cos(a) * 0.15, Math.sin(a) * 0.15);
      };
      return G;
    }

    /* Ayakkabı */
    function ayakkabi() {
      const w = table([[0, 0.02], [0.02, 0.2], [0.07, 0.35], [0.16, 0.42], [0.32, 0.4], [0.45, 0.42], [0.6, 0.52], [0.72, 0.56], [0.84, 0.5], [0.92, 0.38], [0.97, 0.22], [1, 0.02]]);
      const h = table([[0, 1.18], [0.05, 1.24], [0.18, 1.16], [0.32, 1.2], [0.38, 1.16], [0.48, 0.92], [0.58, 0.72], [0.7, 0.58], [0.82, 0.52], [0.92, 0.42], [0.97, 0.32], [1, 0.16]]);
      const lift = table([[0, 0.3], [0.28, 0.28], [0.5, 0.08], [0.62, 0], [0.8, 0.01], [1, 0.12]]);
      const X = (t) => -1.75 + t * 3.5;
      const sec = (t, a, k = 1) => {
        const c = Math.cos(a), s = Math.sin(a), top = 1 - 0.32 * Math.max(0, 1 - t / 0.5) * s;
        return [X(t), lift(t) + h(t) * Math.pow(s, 0.75) * k, Math.sign(c) * Math.pow(Math.abs(c), 0.72) * w(t) * top * k];
      };
      const leather = P({ color: 0x6a2f16, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12, side: T.DoubleSide });
      const capMat = P({ color: 0x4a1d0d, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06, side: T.DoubleSide });
      const soleMat = M({ color: 0x1b1310, roughness: 0.55 }), inner = M({ color: 0x2a160d, roughness: 0.9, side: T.DoubleSide });
      const lace = M({ color: 0x24110a, roughness: 0.8 });
      const one = new T.Group(), add = (g, m, x, y, z) => mesh(one, g, m, x, y, z);
      // Bilek açıklığı bırakılarak iki yandan örülen gövde
      const open = (t) => t > 0.035 && t < 0.36 ? 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.1975) / 0.1625, 2))) : 0;
      for (const q of [0, 1]) {
        add(surface(110, 40, (t, v) => { const a = v * (Math.PI / 2 - open(t)); return sec(t, q ? Math.PI - a : a); }), leather);
        add(surface(60, 30, (u, v) => { const t = 0.02 + u * 0.36, a = v * (Math.PI / 2 - open(t)); return sec(t, q ? Math.PI - a : a, 0.965); }), inner);
      }
      add(surface(40, 40, (u, v) => sec(0.77 + u * 0.23, v * Math.PI, 1.012)), capMat);
      add(surface(30, 40, (u, v) => { const t = u * 0.13; const e = Math.PI / 2 - open(t); return sec(t, v < 0.5 ? v * 1.3 * e : Math.PI - (1 - v) * 1.3 * e, 1.008); }), capMat);
      // Ağız biyesi ve burun dikişi
      const rimPts = [];
      for (let i = 0; i <= 60; i++) { const t = 0.036 + 0.323 * (1 - Math.cos(Math.PI * i / 60)) / 2; rimPts.push(new T.Vector3(...sec(t, Math.PI / 2 - open(t)))); }
      for (let i = 59; i > 0; i--) { const p = rimPts[i]; rimPts.push(new T.Vector3(p.x, p.y, -p.z)); }
      add(new T.TubeGeometry(new T.CatmullRomCurve3(rimPts, true), 200, 0.022, 10, true), capMat);
      const line = (t, k) => add(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => new T.Vector3(...sec(t, 0.06 + i / 39 * (Math.PI - 0.12), k)))), 90, 0.009, 8), lace);
      line(0.768, 1.015); line(0.755, 1.005);
      // Bağcıklar
      for (let i = 0; i < 5; i++) {
        const t = 0.385 + i * 0.042, pts = [];
        for (let k = 0; k <= 12; k++) pts.push(new T.Vector3(...sec(t + (k / 12 - 0.5) * 0.012, 0.98 + k / 12 * (Math.PI - 1.96), 1.035)));
        add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.026, 8), lace);
        for (const p of [pts[0], pts[12]]) add(new T.SphereGeometry(0.032, 16, 12), chrome, p.x, p.y, p.z);
      }
      // Taban ve topuk
      const slab = (t0, t1, grow, y0, y1, mat) => add(surface(100, 32, (u, v) => {
        const t = t0 + u * (t1 - t0), a = v * Math.PI * 2, end = Math.min(1, Math.sqrt(Math.max(0, Math.min(u, 1 - u)) * 14));
        const pw = (n) => Math.sign(n) * Math.pow(Math.abs(n), 0.25);
        const ym = (y0(t) + y1(t)) / 2, yh = (y1(t) - y0(t)) / 2;
        if (t1 < 1 && u === 1) return [X(t), ym, 0];
        return [X(t) + (t < 0.5 ? -1 : 1) * grow * (t0 === 0 && u < 0.1 || t1 === 1 && u > 0.9 ? 1 : 0) * Math.abs(u - (u < 0.5 ? 0.1 : 0.9)) * 10, ym - pw(Math.sin(a)) * yh, pw(Math.cos(a)) * (w(t) + grow * end)];
      }), mat);
      const sm = soleMat; sm.side = T.DoubleSide;
      slab(0, 1, 0.05, (t) => lift(t) - 0.09, (t) => lift(t) + 0.03, sm);
      slab(0, 0.27, 0.03, () => -0.09, (t) => lift(t) - 0.08, sm);
      const G = new T.Group();
      one.position.set(0.1, -0.75, 0.5);
      const two = one.clone(); two.position.set(-0.35, -0.75, -0.75); two.rotation.y = 0.12;
      G.add(one, two);
      G.userData.tilt = 0.12;
      return G;
    }

    /* Perde */
    function perde() {
      const G = new T.Group(), add = (g, m, x, y, z) => mesh(G, g, m, x, y, z);
      lay(add(cyl(0.055, 3.9), chrome, 0, 1.7, 0));
      for (const x of [-2, 2]) add(new T.SphereGeometry(0.13, 32, 24), chrome, x, 1.7, 0);
      const cw = weave.clone(); cw.repeat.set(26, 40);
      const velvet = P({ color: 0x174a90, roughness: 0.85, sheen: 1, sheenColor: new T.Color(0x7fb2ff), sheenRoughness: 0.45, bumpMap: cw, bumpScale: 0.4, side: T.DoubleSide });
      const wide = table([[0, 1.25], [0.3, 1.1], [0.58, 0.5], [0.66, 0.5], [0.85, 0.85], [1, 0.98]]);
      for (const q of [-1, 1]) {
        add(surface(220, 60, (u, v) => {
          const wd = wide(v), pull = (1.25 - wd) * 0.42;
          return [q * (1.88 - pull * 0.35 - u * wd), 1.62 - v * 3.35, Math.sin(u * Math.PI * 15) * (0.1 - (1.25 - wd) * 0.05) + Math.sin(u * 5 + v * 4) * 0.03 + 0.05];
        }), velvet);
        const tie = add(new T.TorusGeometry(0.28, 0.045, 16, 60), red, q * 1.53, -0.45, 0.05);
        tie.rotation.x = Math.PI / 2; tie.scale.set(1, 0.62, 1.6);
        for (let i = 0; i < 8; i++) { const r = add(new T.TorusGeometry(0.085, 0.014, 10, 32), chrome, q * (1.83 - i * 0.165), 1.69, 0); r.rotation.y = Math.PI / 2; }
      }
      const sheer = add(surface(220, 20, (u, v) => [-1.5 + u * 3, 1.62 - v * 3.3, Math.sin(u * Math.PI * 44) * 0.045 - 0.32]), P({ color: 0xffffff, transparent: true, opacity: 0.62, roughness: 0.9, side: T.DoubleSide, emissive: 0x9cc4ff, emissiveIntensity: 0.18, depthWrite: false }));
      sheer.castShadow = false;
      // Stor perde: boru, düz kumaş, alt çıta ve boncuklu zincir
      const SW = 2.5, sy = 1.48, sz = -0.13;
      const boru = lay(add(cyl(0.085, SW + 0.06), M({ color: 0xe6dcc8, roughness: 0.9 }), 0, sy, sz));
      for (const x of [-1, 1]) add(box(0.05, 0.24, 0.2, 0.02), white, x * (SW / 2 + 0.06), sy, sz);
      const sw = weave.clone(); sw.repeat.set(40, 30);
      const stor = new T.Group(); stor.position.set(0, sy, sz + 0.08); G.add(stor);
      const kumas = mesh(stor, new T.PlaneGeometry(SW, 1), P({ color: 0xe6dcc8, roughness: 0.95, bumpMap: sw, bumpScale: 0.5, side: T.DoubleSide }), 0, -0.5, 0);
      const cita = mesh(stor, box(SW, 0.07, 0.045, 0.02), white, 0, -1, 0);
      const zincir = new T.InstancedMesh(new T.SphereGeometry(0.014, 10, 8), chrome, 90), bo = new T.Object3D();
      for (let i = 0; i < 90; i++) { bo.position.set(0.66 + (i < 45 ? 0 : 0.07), 1.44 - (i % 45) * 0.05, 0.02); bo.updateMatrix(); zincir.setMatrixAt(i, bo.matrix); }
      G.add(zincir);
      const base = sheer.geometry.attributes.position.array.slice();
      G.userData.update = (t) => {
        const boy = 1.55 + Math.sin(t * 0.5) * 0.4; // stor yavaşça inip kalkar
        kumas.scale.y = boy; kumas.position.y = -boy / 2; cita.position.y = -boy; boru.rotation.x = -boy / 0.085;
        const p = sheer.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) { const v = (1.62 - base[i * 3 + 1]) / 3.3; p.setZ(i, base[i * 3 + 2] + Math.sin(t * 1.4 + base[i * 3] * 2 + v * 2) * 0.09 * v * v); }
        p.needsUpdate = true;
      };
      G.position.y = 0.05;
      return G;
    }

    /* Halı */
    function hali() {
      const tex = canvasTex(1664, 1024, (g, w, h) => {
        const N = '#171c36', K = '#8f1a21', B = '#3d0f17', C = '#d9c39c', P1 = '#c4676a', G1 = '#5d6b52', cx = w / 2, cy = h / 2;
        let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const rect = (m, c) => { g.fillStyle = c; g.fillRect(m, m, w - 2 * m, h - 2 * m); };
        const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
        const leaf = (x, y, a, l, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -l * 0.34, l, 0); g.quadraticCurveTo(l * 0.5, l * 0.34, 0, 0); g.fill(); g.restore(); };
        const flower = (x, y, r, a, b, n = 8) => {
          for (let i = 0; i < n; i++) { const q = i / n * Math.PI * 2; dot(x + Math.cos(q) * r * 0.66, y + Math.sin(q) * r * 0.66, r * 0.36, a); }
          dot(x, y, r * 0.55, b); dot(x, y, r * 0.24, C);
        };
        const vine = (x, y, a, s, c) => {
          g.strokeStyle = c; g.lineWidth = 3; g.beginPath();
          for (let i = 0; i <= 26; i++) { const q = i / 26 * 4.4, r = s * (1 - i / 32); g.lineTo(x + Math.cos(a + q) * r, y + Math.sin(a + q) * r); }
          g.stroke();
          for (let i = 0; i < 5; i++) { const q = a + i * 0.8, r = s * (1 - i / 7); leaf(x + Math.cos(q) * r, y + Math.sin(q) * r, q + 0.7, s * 0.42, i % 2 ? G1 : c); }
        };
        // Dilimli (loblu) kenarlı şekil
        const lobe = (rx, ry, n, amp, c, line) => {
          g.beginPath();
          for (let i = 0; i <= 360; i++) { const q = i / 180 * Math.PI, k = 1 - amp + amp * Math.abs(Math.cos(q * n / 2)) ** 0.7; g.lineTo(cx + Math.cos(q) * rx * k, cy + Math.sin(q) * ry * k); }
          g.closePath(); g.fillStyle = c; g.fill();
          if (line) { g.strokeStyle = line; g.lineWidth = 7; g.stroke(); }
        };
        const mirror = (f) => { for (const a of [1, -1]) for (const b of [1, -1]) { g.save(); g.translate(cx, cy); g.scale(a, b); g.translate(-cx, -cy); f(); g.restore(); } };
        // Bordürler
        rect(0, B); rect(14, C); rect(20, B); rect(52, C); rect(57, N); rect(150, C); rect(155, K); rect(182, C); rect(187, N);
        const along = (m, step, f) => {
          const nx = Math.round((w - 2 * m) / step), ny = Math.round((h - 2 * m) / step);
          for (let i = 0; i <= nx; i++) for (const y of [m, h - m]) f(m + i * (w - 2 * m) / nx, y, i, 0);
          for (let i = 1; i < ny; i++) for (const x of [m, w - m]) f(x, m + i * (h - 2 * m) / ny, i, Math.PI / 2);
        };
        along(36, 32, (x, y, i) => flower(x, y, 11, i % 2 ? P1 : C, K, 6));
        along(103, 52, (x, y, i, a) => { for (const q of [0.6, -0.6, 2.5, -2.5]) leaf(x, y, a + q, 40, i % 2 ? G1 : C); });
        along(103, 104, (x, y) => flower(x, y, 34, C, K, 10));
        along(168.5, 26, (x, y, i) => dot(x, y, 7, i % 2 ? C : N));
        // Zemin: lacivert köşeler, ortada kırmızı alan
        g.save(); g.beginPath(); g.rect(190, 190, w - 380, h - 380); g.clip();
        const kose = Array.from({ length: 46 }, () => [190 + rnd() * 300, 190 + rnd() * 190, rnd() * 6, 13 + rnd() * 15]);
        mirror(() => kose.forEach(([x, y, a, s], i) => i % 3 ? vine(x, y, a, s, i % 2 ? C : P1) : flower(x, y, s * 0.8, i % 2 ? P1 : C, K)));
        g.restore();
        lobe(632, 316, 16, 0.12, C); lobe(624, 309, 16, 0.12, B); lobe(612, 300, 16, 0.12, K, '#b9474b');
        const alan = [];
        while (alan.length < 74) { const x = rnd() * 560, y = rnd() * 255; if ((x / 545) ** 2 + (y / 245) ** 2 < 0.9 && (x / 275) ** 2 + (y / 185) ** 2 > 1) alan.push([cx + x, cy + y, rnd() * 6, 14 + rnd() * 15]); }
        mirror(() => alan.forEach(([x, y, a, s], i) => i % 3 ? vine(x, y, a, s, i % 2 ? N : C) : flower(x, y, s * 0.85, i % 2 ? C : P1, N)));
        // Göbek ve iki uçtaki salbekler
        for (const q of [-1, 1]) {
          leaf(cx + q * 205, cy, q > 0 ? 0 : Math.PI, 190, C); leaf(cx + q * 212, cy, q > 0 ? 0 : Math.PI, 160, N);
          flower(cx + q * 285, cy, 24, P1, K); flower(cx + q * 392, cy, 19, C, K, 6);
          for (const p of [-0.8, 0.8]) leaf(cx + q * 392, cy, (q > 0 ? 0 : Math.PI) + p, 42, C);
        }
        lobe(258, 178, 12, 0.2, C, N); lobe(236, 160, 12, 0.2, N); 
        for (let i = 0; i < 12; i++) { const q = i / 12 * Math.PI * 2; vine(cx + Math.cos(q) * 168, cy + Math.sin(q) * 112, q, 21, i % 2 ? C : P1); }
        lobe(142, 98, 8, 0.2, C); lobe(130, 88, 8, 0.2, K);
        for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2; flower(cx + Math.cos(q) * 84, cy + Math.sin(q) * 56, 15, C, N, 6); }
        flower(cx, cy, 42, C, N, 12); flower(cx, cy, 21, P1, K);
        // Yün dokusu ve hafif yaşanmışlık
        for (let i = 0; i < 90000; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(255,235,205,.08)' : 'rgba(10,0,8,.15)'; g.fillRect(rnd() * w, rnd() * h, 3, 2); }
        for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,220,190' : '0,0,20'},.04)`; g.fillRect(rnd() * w, 0, 4 + rnd() * 22, h); }
      }, true);
      const G = new T.Group(), rug = new T.Group(); G.add(rug);
      const FLAT = 3.0, R = 0.27, TURNS = 1.15, X0 = -2.0, ARC = 2 * Math.PI * R * TURNS * 0.72, L = FLAT + ARC;
      const at = (s, off) => {
        if (s < FLAT) return [X0 + s, off + Math.sin(s * 3) * 0.012];
        const f = (s - FLAT) / ARC, a = -Math.PI / 2 + f * TURNS * Math.PI * 2, r = R * (1 - f * 0.62) - off;
        return [X0 + FLAT + Math.cos(a) * r, R + Math.sin(a) * r];
      };
      const cw = weave.clone(); cw.repeat.set(60, 34);
      const pile = P({ map: tex, color: 0x94817c, roughness: 1, sheen: 0.1, bumpMap: cw, bumpScale: 1.2, side: T.DoubleSide });
      const back = M({ color: 0xcdbd9d, roughness: 1, bumpMap: cw, bumpScale: 1.5, side: T.DoubleSide });
      const Z = 1.35, sheet = (off, mat) => mesh(rug, surface(260, 20, (u, v) => { const [x, y] = at(u * L, off); return [x, y, Z - v * Z * 2]; }), mat);
      sheet(0.05, pile); sheet(0, back);
      for (const z of [-Z, Z]) mesh(rug, surface(260, 1, (u, v) => { const [x, y] = at(u * L, v * 0.05); return [x, y, z]; }), M({ color: 0x5a1620, roughness: 1, side: T.DoubleSide }));
      const fr = new T.InstancedMesh(cyl(0.012, 0.2), M({ color: 0xefe6d2, roughness: 1 }), 70), o = new T.Object3D();
      for (let i = 0; i < 70; i++) { o.position.set(X0 - 0.09, 0.02, -Z + 0.02 + i * (2 * Z - 0.04) / 69); o.rotation.set((i * 7 % 5 - 2) * 0.07, 0, Math.PI / 2); o.updateMatrix(); fr.setMatrixAt(i, o.matrix); }
      fr.castShadow = true; rug.add(fr);
      rug.position.set(0.36, -0.1, 0);
      G.userData.tilt = 0.86;
      return G;
    }

    // Modeller tek tek kurulur; sayfa hiçbir anda uzun süre takılmaz
    const yapim = [makine, utu, dikis, ayakkabi, perde, hali], items = [], holders = [];
    const ekle = (i) => {
      const h = new T.Group();
      items[i] = yapim[i](); h.add(items[i]); world.add(h); holders[i] = h;
    };
    const nefes = () => new Promise((ok) => setTimeout(ok, 30));
    await nefes();
    ekle(index);
    await nefes();
    const scales = [0.9, 0.9, 0.98, 1.05, 1, 0.98];
    new T.TextureLoader().load(new URL('logo.png', kok).href, (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; logoMap = t; badges.forEach((f) => f(t)); }, undefined, () => {});

    /* Arka plan: dev kazan kapağı ve sabun köpükleri */
    const back = new T.Group(); back.position.z = -6; world.add(back);
    const dots = canvasTex(64, 64, (g) => {
      g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4a4a4a';
      for (const c of [16, 48]) { g.beginPath(); g.arc(c, c, 9, 0, 7); g.fill(); }
    }, true);
    dots.repeat.set(17, 17);
    const plate = mesh(back, new T.CircleGeometry(5, 96), M({ color: 0x173d73, map: dots, metalness: 0.7, roughness: 0.5 }), 0, 0, -0.6);
    plate.castShadow = false;
    const hoop = chrome.clone(); hoop.side = T.DoubleSide; hoop.roughness = 0.18; hoop.color.set(0x9fb6d8);
    const big = face(mesh(back, new T.LatheGeometry([[4.6, -0.6], [4.6, 0.2], [4.72, 0.42], [4.95, 0.5], [5.3, 0.5], [5.5, 0.36], [5.6, 0]].map(p => new T.Vector2(p[0], p[1])), 160), hoop));
    big.castShadow = false;
    const foam = new T.InstancedMesh(new T.SphereGeometry(1, 24, 16), P({ color: 0xffffff, transparent: true, opacity: 0.2, roughness: 0, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, envMapIntensity: 2.5, depthWrite: false }), 46);
    const bubbles = Array.from({ length: 46 }, () => ({ x: (Math.random() - 0.5) * 15, y: Math.random() * 12, z: -4 + Math.random() * 6, r: 0.04 + Math.random() ** 3 * 0.26, v: 0.15 + Math.random() * 0.3, p: Math.random() * 6 }));
    foam.frustumCulled = false; world.add(foam);

    const el = renderer.domElement, dummy = new T.Object3D();
    let viewH = 7, shift = 0.9;
    const fit = () => {
      const w = mount.clientWidth, h = mount.clientHeight, a = w / h;
      viewH = Math.max(6.9, 4.7 / a);
      const z = viewH / 2 / Math.tan(Math.PI / 12);
      shift = viewH * (a < 0.8 ? 0.11 : 0.125);
      camera.position.set(0, 1.1 + shift * 0.0, z); camera.lookAt(0, 0, 0);
      camera.aspect = a; camera.updateProjectionMatrix(); renderer.setSize(w, h);
      back.position.y = shift * 1.4;
    };
    fit();

    let cur = index, time = 1, px = 0, py = 0, tx = 0, ty = 0, intro = still ? 1 : 0;
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; } });
    function draw(dt) {
      time += dt;
      const k = still ? 1 : 1 - Math.exp(-dt * 4.2);
      cur += (index - cur) * k; px += (tx - px) * k; py += (ty - py) * k;
      intro = Math.min(1, intro + dt * 0.7);
      const rise = Math.pow(1 - intro, 3);
      holders.forEach((h, i) => {
        const d = i - cur, a = Math.abs(d), near = Math.min(1, a);
        h.visible = a < 2.7;
        if (!h.visible) return;
        const idle = still ? 0 : 1, g = items[i];
        h.position.set(d * 3.55 + Math.sign(d) * near * 0.35, shift - a * a * 0.12 - near * 0.15 + Math.sin(time * 0.9 + i) * 0.06 * idle - rise * (7 + i), -near * 2.3 - Math.max(0, a - 1) * 1.3);
        h.rotation.set((g.userData.tilt || 0) + py * 0.18 * (1 - near) * idle, -0.38 * (1 - near) - d * 0.32 + (Math.sin(time * 0.45) * 0.16 + px * 0.6) * (1 - near) * idle, -d * 0.1);
        h.scale.setScalar(scales[i] * (1 - near * 0.12));
        if (g.userData.update && (a < 1.4 || dt === 0)) g.userData.update(still ? 1 : time);
      });
      back.rotation.z = -cur * 0.5 - time * 0.03 * (still ? 0 : 1);
      bubbles.forEach((b, i) => {
        const y = (b.y + (still ? 0 : time * b.v)) % 12 - 6;
        dummy.position.set(b.x + Math.sin(time * 0.6 + b.p) * 0.25 - cur * 0.35, y, b.z); dummy.scale.setScalar(b.r); dummy.updateMatrix(); foam.setMatrixAt(i, dummy.matrix);
      });
      foam.instanceMatrix.needsUpdate = true;
      renderer.render(world, camera);
    }
    draw(0);
    mount.appendChild(el); mount.classList.add('hazir');
    let running = false;
    new ResizeObserver(() => { fit(); if (!running) draw(0); }).observe(mount);
    (async () => {
      const sira = yapim.map((_, i) => i).filter((i) => !items[i]).sort((x, y) => Math.abs(x - index) - Math.abs(y - index));
      for (const i of sira) { await nefes(); ekle(i); if (still) draw(0.001); }
    })();
    if (still) { addEventListener('scroll', () => draw(0.001), { passive: true }); return; }
    let then = 0;
    const loop = (now) => { draw(then ? Math.min(0.1, (now - then) / 1000) : 0); then = now; };
    // Ekranda görünmüyorken durur, pil harcamaz
    new IntersectionObserver(([e]) => { then = 0; running = e.isIntersecting; renderer.setAnimationLoop(running ? loop : null); }).observe(mount);
  }
  const basla = () => kur().catch((e) => console.warn('3D sahne yüklenemedi, sayfa yazılarla çalışıyor.', e));
  document.readyState === 'complete' ? basla() : addEventListener('load', basla);
})();

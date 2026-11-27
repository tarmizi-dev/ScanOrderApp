/* Engine 3D Viewer — builds an engine out of CSS 3D boxes & cylinders
   and lets the user rotate / zoom / explode / inspect it. */
(() => {
  const scene = document.getElementById('scene');
  const viewport = document.getElementById('viewport');

  /* ---------------- Component catalogue ---------------- */
  const COMPONENTS = {
    block:      { name: 'Engine Block',      color: '#7d8794', text: 'The cast core of the engine. It houses the four cylinders, pistons and crankshaft.' },
    head:       { name: 'Cylinder Head',     color: '#a3adb8', text: 'Seals the top of the cylinders and holds the valves, camshafts and combustion chambers.' },
    cover:      { name: 'Valve Cover',       color: '#c8322a', text: 'Protects the valvetrain and keeps oil inside the cylinder head.' },
    coils:      { name: 'Ignition Coils',    color: '#2b2f36', text: 'Transform 12 V into the high voltage that fires each spark plug.' },
    pan:        { name: 'Oil Pan',           color: '#4b525c', text: 'The reservoir at the bottom of the engine that stores lubricating oil.' },
    intake:     { name: 'Intake Manifold',   color: '#3a3f47', text: 'Distributes incoming air evenly to each of the four cylinders.' },
    exhaust:    { name: 'Exhaust Manifold',  color: '#b0703a', text: 'Collects hot exhaust gases from the cylinders and routes them to the exhaust system.' },
    timing:     { name: 'Timing System',     color: '#585f6a', text: 'Cover and cam pulleys that keep the camshafts in sync with the crankshaft.' },
    pulley:     { name: 'Crank Pulley',      color: '#30343a', text: 'Drives the accessory belt that powers the alternator and other accessories.' },
    flywheel:   { name: 'Flywheel',          color: '#8e969f', text: 'A heavy disc that smooths out power pulses and connects to the clutch.' },
    alternator: { name: 'Alternator',        color: '#b9bec5', text: 'Generates electricity to charge the battery and run the electrical system.' },
    filter:     { name: 'Oil Filter',        color: '#2c6fd1', text: 'Removes contaminants from the engine oil as it circulates.' },
  };

  /* ---------------- Primitive builders ---------------- */
  const SHADE = { front: 0, back: .38, right: .2, left: .2, top: -.12, bottom: .5 };
  const parts = [];

  function makeFace(w, h, transform, color, cls, shade) {
    const f = document.createElement('div');
    f.className = 'face ' + (cls || '');
    f.style.width = w + 'px';
    f.style.height = h + 'px';
    f.style.left = -w / 2 + 'px';
    f.style.top = -h / 2 + 'px';
    f.style.transform = transform;
    f.style.setProperty('--c', color);
    f.style.setProperty('--dk', Math.max(shade, 0).toFixed(3));
    f.style.setProperty('--lt', Math.max(-shade, 0).toFixed(3));
    return f;
  }

  function addPart(id, el, pos, explode) {
    el.classList.add('part');
    el.dataset.part = id;
    scene.appendChild(el);
    parts.push({ id, el, pos, explode: explode || [0, 0, 0] });
  }

  // Box centred at pos, sized w (x) × h (y) × d (z)
  function box(id, [w, h, d], pos, explode, opts = {}) {
    const color = opts.color || COMPONENTS[id].color;
    const el = document.createElement('div');
    const faces = [
      ['front',  w, h, `translateZ(${d / 2}px)`],
      ['back',   w, h, `rotateY(180deg) translateZ(${d / 2}px)`],
      ['right',  d, h, `rotateY(90deg) translateZ(${w / 2}px)`],
      ['left',   d, h, `rotateY(-90deg) translateZ(${w / 2}px)`],
      ['top',    w, d, `rotateX(90deg) translateZ(${h / 2}px)`],
      ['bottom', w, d, `rotateX(-90deg) translateZ(${h / 2}px)`],
    ];
    for (const [name, fw, fh, t] of faces) {
      const extra = (opts.fins && (name === 'top' || name === 'front' || name === 'back')) ? 'fins' : '';
      el.appendChild(makeFace(fw, fh, t, color, extra, SHADE[name]));
    }
    addPart(id, el, pos, explode);
  }

  // Cylinder of radius r and length len, along axis 'x' | 'y' | 'z'
  function cylinder(id, r, len, axis, pos, explode, opts = {}) {
    const color = opts.color || COMPONENTS[id].color;
    const seg = opts.segments || 18;
    const el = document.createElement('div');
    const ax = document.createElement('div');
    ax.className = 'axis';
    ax.style.transform = axis === 'x' ? 'rotateZ(90deg)' : axis === 'z' ? 'rotateX(90deg)' : 'none';

    const slatW = 2 * r * Math.tan(Math.PI / seg) + 1;
    for (let i = 0; i < seg; i++) {
      const a = (360 / seg) * i;
      const shade = 0.05 + 0.32 * (1 - Math.cos(((a - 30) * Math.PI) / 180)) / 2;
      ax.appendChild(makeFace(slatW, len, `rotateY(${a}deg) translateZ(${r}px)`, color, 'slat', shade));
    }
    const capCls = 'cap' + (opts.hub ? ' hub' : '');
    ax.appendChild(makeFace(r * 2, r * 2, `rotateX(90deg) translateZ(${len / 2}px)`, color, capCls, -0.08));
    ax.appendChild(makeFace(r * 2, r * 2, `rotateX(-90deg) translateZ(${len / 2}px)`, color, capCls, 0.3));
    el.appendChild(ax);
    addPart(id, el, pos, explode);
  }

  /* ---------------- Build the engine ----------------
     Axes: x = engine length (front → back), y = down, z = toward viewer.
     Units are px. */
  const cylX = [-135, -45, 45, 135];

  box('block', [360, 200, 200], [0, 0, 0]);
  box('head',  [370, 70, 210], [0, -135, 0], [0, -70, 0]);
  box('cover', [350, 40, 150], [0, -190, 0], [0, -140, 0], { fins: true });
  cylX.forEach(x => cylinder('coils', 13, 34, 'y', [x, -227, 0], [0, -200, 0], { segments: 12 }));
  box('pan',   [330, 70, 180], [0, 135, 0], [0, 90, 0]);

  // Intake: plenum + runners on the back (−z) side
  cylinder('intake', 30, 330, 'x', [0, -150, -175], [0, -20, -120]);
  cylX.forEach(x => box('intake', [44, 30, 70], [x, -140, -128], [0, -20, -120]));

  // Exhaust: header pipes + collector on the front (+z) side
  cylX.forEach(x => cylinder('exhaust', 14, 70, 'z', [x, -125, 140], [0, 0, 110], { segments: 12 }));
  cylinder('exhaust', 18, 300, 'x', [0, -115, 182], [0, 0, 110], { segments: 14 });

  // Timing system at the front (−x)
  box('timing', [22, 250, 190], [-191, -40, 0], [-70, 0, 0]);
  cylinder('timing', 40, 12, 'x', [-208, -140, -48], [-120, -40, 0], { hub: true });
  cylinder('timing', 40, 12, 'x', [-208, -140, 48],  [-120, -40, 0], { hub: true });

  cylinder('pulley',   52, 26, 'x', [-215, 60, 0], [-130, 0, 0], { hub: true });
  cylinder('flywheel', 110, 20, 'x', [190, 50, 0],  [110, 0, 0], { hub: true, segments: 24 });
  cylinder('alternator', 40, 80, 'x', [-110, 40, -140], [0, 0, -100], { hub: true });
  cylinder('filter', 26, 56, 'z', [80, 55, 128], [0, 0, 90], { segments: 14 });

  const shadow = document.createElement('div');
  shadow.className = 'shadow';
  scene.appendChild(shadow);

  /* ---------------- State & rendering ---------------- */
  const VIEWS = {
    iso:   { pitch: -22, yaw: -35 },
    front: { pitch: 0,   yaw: 0 },
    side:  { pitch: 0,   yaw: -90 },
    top:   { pitch: -89, yaw: 0 },
  };
  const state = { pitch: -22, yaw: -35, zoom: 1, exploded: false, fit: 1, auto: true, vx: 0, vy: 0, selected: null };

  function fitScale() {
    const w = viewport.clientWidth, h = viewport.clientHeight;
    return Math.min(1, w / 760, h / 620);
  }

  function renderScene() {
    const s = fitScale() * state.zoom * state.fit;
    scene.style.transform = `scale3d(${s},${s},${s}) rotateX(${state.pitch}deg) rotateY(${state.yaw}deg)`;
    pitchIn.value = Math.round(state.pitch);
    yawIn.value = Math.round(wrap(state.yaw));
    pitchOut.textContent = Math.round(state.pitch) + '°';
    yawOut.textContent = Math.round(wrap(state.yaw)) + '°';
  }

  function renderParts() {
    const t = state.exploded ? 1 : 0;
    for (const p of parts) {
      const [x, y, z] = p.pos, [dx, dy, dz] = p.explode;
      p.el.style.transform = `translate3d(${x + dx * t}px, ${y + dy * t}px, ${z + dz * t}px)`;
    }
  }

  const wrap = a => ((a + 180) % 360 + 360) % 360 - 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------------- Controls ---------------- */
  const pitchIn = document.getElementById('pitch');
  const yawIn = document.getElementById('yaw');
  const pitchOut = document.getElementById('pitchOut');
  const yawOut = document.getElementById('yawOut');
  const autoBtn = document.getElementById('autoBtn');
  const explodeBtn = document.getElementById('explodeBtn');
  const viewBtns = document.querySelectorAll('[data-view]');

  function setAuto(on) { state.auto = on; autoBtn.setAttribute('aria-pressed', on); }
  function clearViewBtns() { viewBtns.forEach(b => b.classList.remove('active')); }

  // Smoothly animate to a view
  let tween = null;
  function goTo(target) {
    setAuto(false);
    const from = { pitch: state.pitch, yaw: state.yaw };
    const dyaw = wrap(target.yaw - state.yaw);
    const start = performance.now(), dur = 600;
    tween = now => {
      const k = Math.min(1, (now - start) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      state.pitch = from.pitch + (target.pitch - from.pitch) * e;
      state.yaw = from.yaw + dyaw * e;
      if (k === 1) tween = null;
    };
  }

  viewBtns.forEach(btn => btn.addEventListener('click', () => {
    clearViewBtns(); btn.classList.add('active');
    goTo(VIEWS[btn.dataset.view]);
  }));

  pitchIn.addEventListener('input', () => { setAuto(false); tween = null; clearViewBtns(); state.pitch = +pitchIn.value; });
  yawIn.addEventListener('input', () => { setAuto(false); tween = null; clearViewBtns(); state.yaw = +yawIn.value; });

  autoBtn.addEventListener('click', () => setAuto(!state.auto));
  explodeBtn.addEventListener('click', () => {
    state.exploded = !state.exploded;
    explodeBtn.setAttribute('aria-pressed', state.exploded);
    renderParts();
  });
  document.getElementById('resetBtn').addEventListener('click', () => {
    state.zoom = 1; state.exploded = false;
    explodeBtn.setAttribute('aria-pressed', false);
    renderParts(); select(null);
    clearViewBtns(); viewBtns[0].classList.add('active');
    goTo(VIEWS.iso);
  });

  const setZoom = z => { state.zoom = clamp(z, 0.5, 2.2); };
  document.getElementById('zoomIn').addEventListener('click', () => setZoom(state.zoom * 1.15));
  document.getElementById('zoomOut').addEventListener('click', () => setZoom(state.zoom / 1.15));
  viewport.addEventListener('wheel', e => { e.preventDefault(); setZoom(state.zoom * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });

  /* ---------------- Drag to rotate (mouse + touch + pinch) ---------------- */
  const pointers = new Map();
  let downTarget = null, moved = 0, pinchDist = 0;

  viewport.addEventListener('pointerdown', e => {
    viewport.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { downTarget = e.target; moved = 0; }
    if (pointers.size === 2) pinchDist = distance();
    setAuto(false); tween = null; clearViewBtns();
    state.vx = state.vy = 0;
    viewport.classList.add('dragging');
  });

  viewport.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 2) {
      const d = distance();
      if (pinchDist) setZoom(state.zoom * d / pinchDist);
      pinchDist = d; moved += 10;
      return;
    }
    moved += Math.abs(dx) + Math.abs(dy);
    state.yaw += dx * 0.4;
    state.pitch = clamp(state.pitch - dy * 0.4, -89, 89);
    state.vx = dx * 0.4; state.vy = -dy * 0.4;
  });

  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchDist = 0;
    if (pointers.size === 0) {
      viewport.classList.remove('dragging');
      if (moved < 5 && downTarget) {
        const part = downTarget.closest('.part');
        select(part ? part.dataset.part : null);
      }
    }
  }
  viewport.addEventListener('pointerup', endPointer);
  viewport.addEventListener('pointercancel', endPointer);

  function distance() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  viewport.addEventListener('keydown', e => {
    const step = e.shiftKey ? 15 : 5;
    const k = { ArrowLeft: [0, -step], ArrowRight: [0, step], ArrowUp: [step, 0], ArrowDown: [-step, 0] }[e.key];
    if (!k) return;
    e.preventDefault(); setAuto(false); tween = null; clearViewBtns();
    state.pitch = clamp(state.pitch + k[0], -89, 89);
    state.yaw += k[1];
  });

  /* ---------------- Selection / component list ---------------- */
  const list = document.getElementById('compList');
  const infoTitle = document.getElementById('infoTitle');
  const infoText = document.getElementById('infoText');

  Object.entries(COMPONENTS).forEach(([id, c]) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.dataset.comp = id;
    b.innerHTML = `<span class="swatch" style="background:${c.color}"></span>${c.name}`;
    b.addEventListener('click', () => {
      select(state.selected === id ? null : id);
      viewport.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    b.addEventListener('mouseenter', () => highlight(id));
    b.addEventListener('mouseleave', () => highlight(state.selected));
    li.appendChild(b);
    list.appendChild(li);
  });

  function highlight(id) {
    parts.forEach(p => p.el.classList.toggle('hl', p.id === id));
  }

  function select(id) {
    state.selected = id;
    highlight(id);
    list.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.comp === id));
    if (id) { infoTitle.textContent = COMPONENTS[id].name; infoText.textContent = COMPONENTS[id].text; }
    else { infoTitle.textContent = 'Select a component'; infoText.textContent = 'Click a part on the model or in the list below to learn what it does.'; }
  }

  /* ---------------- Animation loop ---------------- */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) setAuto(false);

  function loop(now) {
    state.fit += ((state.exploded ? 0.72 : 1) - state.fit) * 0.08;
    if (tween) tween(now);
    else if (pointers.size === 0) {
      // inertia after drag
      if (Math.abs(state.vx) > 0.01 || Math.abs(state.vy) > 0.01) {
        state.yaw += state.vx;
        state.pitch = clamp(state.pitch + state.vy, -89, 89);
        state.vx *= 0.92; state.vy *= 0.92;
      } else if (state.auto) {
        state.yaw += 0.25;
      }
    }
    renderScene();
    requestAnimationFrame(loop);
  }

  renderParts();
  window.addEventListener('resize', renderScene);
  requestAnimationFrame(loop);
})();

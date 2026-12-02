export function buildInterests(THREE, mat) {
  const ACCENT = 0xff8a1f, DEEP = 0xd45a00, INK = 0x232020, PAPER = 0xece3d6, GREEN = 0x2f9e5b, RED = 0xd8452e;
  const outline = { outline: true };

  function centerAndScale(group, target = 2.4) {
    const box = new THREE.Box3().setFromObject(group);
    const center = box.getCenter(new THREE.Vector3());
    group.children.forEach(c => c.position.sub(center));
    const size = box.getSize(new THREE.Vector3());
    const s = target / Math.max(size.x, size.y, size.z);
    group.scale.setScalar(s);
  }

  // 1. gear
  const gearGroup = new THREE.Group();
  const shape = new THREE.Shape();
  const teeth = 10, outer = 1.2, root = 0.95, toothW = 0.32;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
    const a3 = ((i + 1) / teeth) * Math.PI * 2;
    const cos = Math.cos, sin = Math.sin;
    if (i === 0) shape.moveTo(cos(a) * root, sin(a) * root);
    shape.lineTo(cos(a) * outer, sin(a) * outer);
    shape.lineTo(cos(a2) * outer, sin(a2) * outer);
    shape.lineTo(cos(a2) * root, sin(a2) * root);
    shape.lineTo(cos(a3) * root, sin(a3) * root);
  }
  shape.holes.push(new THREE.Path().absarc(0, 0, 0.35, 0, Math.PI * 2, true));
  const gearGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: false });
  const gear = new THREE.Mesh(gearGeo, mat(ACCENT)); gear.userData = outline;
  gear.rotation.x = -Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.55, 16), mat(INK)); hub.userData = outline;
  hub.rotation.x = -Math.PI / 2;
  gearGroup.add(gear, hub);
  centerAndScale(gearGroup);

  // 2. f1
  const f1Group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 0.4), mat(ACCENT)); body.userData = outline;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 8), mat(ACCENT)); nose.userData = outline;
  nose.rotation.z = -Math.PI / 2; nose.position.set(1.2, 0, 0);
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.3), mat(INK)); cockpit.userData = outline;
  cockpit.position.set(0, 0.5, 0);
  const fWing = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.0, 0.05), mat(INK)); fWing.userData = outline;
  fWing.position.set(1.65, -0.1, 0);
  const rWing = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 1.0), mat(INK)); rWing.userData = outline;
  rWing.position.set(-0.9, 0.65, 0);
  const post1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), mat(INK)); post1.userData = outline;
  post1.position.set(-0.9, 0.4, -0.45);
  const post2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), mat(INK)); post2.userData = outline;
  post2.position.set(-0.9, 0.4, 0.45);
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.28, 12);
  const wheelMat = mat(INK);
  [-0.6, 0.6].forEach(x => [-0.4, 0.4].forEach(z => {
    const w = new THREE.Mesh(wheelGeo, wheelMat); w.userData = outline;
    w.rotation.x = Math.PI / 2; w.position.set(x, -0.3, z);
    f1Group.add(w);
  }));
  f1Group.add(body, nose, cockpit, fWing, rWing, post1, post2);
  centerAndScale(f1Group);

  // 3. chart
  const chartGroup = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 1.0), mat(PAPER)); base.userData = outline;
  chartGroup.add(base);
  const heights = [0.6, 0.8, 1.0, 1.2, 1.4];
  heights.forEach((h, i) => {
    const color = i % 2 === 0 ? GREEN : RED;
    const x = -0.8 + i * 0.4;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, 0.3), mat(color)); body.userData = outline;
    body.position.set(x, 0.05 + h / 2, 0);
    const wickH = h + 0.4;
    const wick = new THREE.Mesh(new THREE.BoxGeometry(0.07, wickH, 0.07), mat(color)); wick.userData = outline;
    wick.position.set(x, 0.05 + wickH / 2, 0);
    chartGroup.add(body, wick);
  });
  centerAndScale(chartGroup);

  // 4. chip
  const chipGroup = new THREE.Group();
  const baseChip = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 1.6), mat(INK)); baseChip.userData = outline;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.8), mat(PAPER)); top.userData = outline;
  top.position.set(0, 0.19, 0);
  chipGroup.add(baseChip, top);
  const pinGeo = new THREE.BoxGeometry(0.1, 0.1, 0.5);
  const pinMat = mat(ACCENT);
  for (let side = 0; side < 4; side++) {
    const angle = side * Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const offset = -0.6 + i * 0.4;
      const pin = new THREE.Mesh(pinGeo, pinMat); pin.userData = outline;
      if (side % 2 === 0) {
        pin.rotation.z = Math.PI / 2;
        pin.position.set(Math.cos(angle) * 0.85, 0, offset);
      } else {
        pin.position.set(offset, 0, Math.sin(angle) * 0.85);
      }
      chipGroup.add(pin);
    }
  }
  centerAndScale(chipGroup);

  // 5. code
  const codeGroup = new THREE.Group();
  const barGeo = (w, h) => new THREE.BoxGeometry(w, h, 0.35);
  const barMat = mat(DEEP);
  function makeAngleBar(len, angle, cx, cy) {
    const m = new THREE.Mesh(barGeo(len, 0.2), barMat); m.userData = outline;
    m.rotation.z = angle;
    m.position.set(cx, cy, 0);
    return m;
  }
  const cos35 = Math.cos(35 * Math.PI / 180);
  const sin35 = Math.sin(35 * Math.PI / 180);
  const half = 0.5 * cos35;
  const voff = 0.5 * sin35;
  codeGroup.add(makeAngleBar(1.0, 35 * Math.PI / 180, -1.2 + half, voff));
  codeGroup.add(makeAngleBar(1.0, -35 * Math.PI / 180, -1.2 + half, -voff));
  codeGroup.add(makeAngleBar(1.414, 45 * Math.PI / 180, 0, 0));
  codeGroup.add(makeAngleBar(1.0, 145 * Math.PI / 180, 1.2 - half, voff));
  codeGroup.add(makeAngleBar(1.0, -145 * Math.PI / 180, 1.2 - half, -voff));
  centerAndScale(codeGroup);

  // 6. film
  const filmGroup = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 0.2), mat(INK)); board.userData = outline;
  filmGroup.add(board);
  const clapperGroup = new THREE.Group();
  const clapper = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 0.2), mat(INK)); clapper.userData = outline;
  clapper.position.set(0, 0.16, 0);
  clapperGroup.add(clapper);
  const stripeGeo = new THREE.BoxGeometry(0.12, 0.5, 0.22);
  const stripeMat = mat(PAPER);
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(stripeGeo, stripeMat); s.userData = outline;
    s.rotation.z = -Math.PI / 4;
    s.position.set(-0.6 + i * 0.45, 0, 0);
    clapperGroup.add(s);
  }
  clapperGroup.position.set(0, 0.81, 0);
  clapperGroup.rotation.z = -18 * Math.PI / 180;
  filmGroup.add(clapperGroup);
  const boardStripe = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.22), mat(ACCENT)); boardStripe.userData = outline;
  boardStripe.position.set(0, -0.3, 0);
  filmGroup.add(boardStripe);
  centerAndScale(filmGroup);

  return [
    { key: 'gear', label: 'engineering', object: gearGroup },
    { key: 'f1', label: 'F1 aero', object: f1Group },
    { key: 'chart', label: 'trading', object: chartGroup },
    { key: 'chip', label: 'AI', object: chipGroup },
    { key: 'code', label: 'code', object: codeGroup },
    { key: 'film', label: 'motion', object: filmGroup }
  ];
}
export const __interests = true;
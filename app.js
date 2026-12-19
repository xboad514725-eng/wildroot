import * as THREE from 'three';

const canvas = document.getElementById('scene');
const stage = document.getElementById('stage');
const track = document.getElementById('track');
const meter = document.getElementById('meter');
const beats = Array.from(document.querySelectorAll('.beat'));

const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

/* ---------- environment ---------- */
function makeEnv(){
  const c = document.createElement('canvas'); c.width = 32; c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0,0,0,128);
  grd.addColorStop(0,'#fffdf6'); grd.addColorStop(.45,'#f0e8d8'); grd.addColorStop(.75,'#cdc3ae'); grd.addColorStop(1,'#8e8574');
  g.fillStyle = grd; g.fillRect(0,0,32,128);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromEquirectangular(tex).texture;
  pm.dispose(); tex.dispose();
  return env;
}
scene.environment = makeEnv();

/* ---------- lights ---------- */
const hemi = new THREE.HemisphereLight(0xfff6e6, 0xd8cdb8, 1.15);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff2df, 2.4);
key.position.set(2.8, 5.4, 3.6);
key.castShadow = true;
key.shadow.mapSize.set(1024,1024);
key.shadow.camera.near = 0.5; key.shadow.camera.far = 22;
key.shadow.camera.left = -5; key.shadow.camera.right = 5;
key.shadow.camera.top = 6; key.shadow.camera.bottom = -2;
key.shadow.radius = 5; key.shadow.bias = -0.0009;
scene.add(key);
const rim = new THREE.DirectionalLight(0xd8e6d6, 1.5);
rim.position.set(-3.6, 2.4, -3.2);
scene.add(rim);
const fill = new THREE.DirectionalLight(0xffe9cf, 0.55);
fill.position.set(-1.5, 1.2, 4.5);
scene.add(fill);

/* ---------- ground + shadow ---------- */
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60,60), new THREE.ShadowMaterial({color:0x3a3226, opacity:0.20}));
ground.rotation.x = -Math.PI/2;
ground.receiveShadow = true;
scene.add(ground);

/* ---------- jar ---------- */
function labelTexture(cfg){
  const W = 1024, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#f7f2e6'; g.fillRect(0,0,W,H);
  g.strokeStyle = 'rgba(27,36,29,.22)'; g.lineWidth = 2;
  for (let k=0;k<1;k++){
    const cw = W, cx = cw/2;
    g.strokeRect(24, 20, cw-48, 472);
    g.fillStyle = cfg.ink;
    g.textAlign = 'center';
    g.font = '500 22px "IBM Plex Mono", monospace';
    g.fillText('W I L D R O O T', cx, 128);
    g.font = '400 86px Georgia, serif';
    g.fillText(cfg.name, cx, 262);
    g.font = '400 26px "IBM Plex Mono", monospace';
    g.fillText(cfg.sub, cx, 306);
    g.strokeStyle = 'rgba(27,36,29,.35)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(cx-120, 340); g.lineTo(cx+120, 340); g.stroke();
    g.font = '400 22px "IBM Plex Mono", monospace';
    g.fillText('60 ml · SMALL BATCH', cx, 384);
    g.font = '400 13px "IBM Plex Mono", monospace';
    g.fillText('NO. ' + cfg.batch, cx, 424);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const JARS = [
  {name:'CALENDULA', sub:'SALVE', batch:'014', body:'#e8dcc0', cap:'#3a2a1f', ink:'#2f5d43'},
  {name:'NETTLE', sub:'BALM', batch:'021', body:'#dde2ce', cap:'#4a3a28', ink:'#2f5d43'},
  {name:'ROSE CLAY', sub:'MASK', batch:'009', body:'#e6cabb', cap:'#3a2a1f', ink:'#7a3a2c'}
];

function makeJar(cfg){
  const g = new THREE.Group();
  const R = 0.44;
  const pts = [
    [0.001,0],[R*0.82,0],[R*0.98,0.045],[R,0.10],[R,0.60],[R*0.985,0.66],
    [R*0.80,0.735],[R*0.58,0.80],[R*0.555,0.86],[R*0.575,0.925],[R*0.60,0.945]
  ].map(p=>new THREE.Vector2(p[0],p[1]));
  const bodyGeo = new THREE.LatheGeometry(pts, 96);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: cfg.body, roughness: 0.42, metalness: 0.0,
    clearcoat: 0.45, clearcoatRoughness: 0.42, envMapIntensity: 0.85,
    side: THREE.DoubleSide
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  // label band
  const labelGeo = new THREE.CylinderGeometry(R*1.002, R*1.002, 0.335, 96, 1, true);
  const labelMat = new THREE.MeshStandardMaterial({map: labelTexture(cfg), roughness: 0.85, metalness: 0});
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.position.y = 0.315;
  g.add(label);

  // cap
  const capMat = new THREE.MeshStandardMaterial({color: cfg.cap, roughness: 0.62, metalness: 0.08, envMapIntensity: 0.6});
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(R*0.60, R*0.60, 0.14, 64), capMat);
  cap.position.y = 1.005;
  cap.castShadow = true;
  g.add(cap);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(R*0.585, R*0.605, 0.02, 64), capMat);
  capTop.position.y = 1.08;
  g.add(capTop);
  return g;
}

const group = new THREE.Group();
scene.add(group);
const jars = JARS.map((cfg,i)=>{
  const j = makeJar(cfg);
  j.position.x = (i-1)*1.14;
  group.add(j);
  return j;
});
const refl = jars.map(j=>{
  const m = j.clone(true);
  m.traverse(o=>{ if(o.isMesh){ o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.14; o.material.depthWrite = false; o.castShadow = false; o.receiveShadow = false; } });
  m.scale.set(1,-1,1);
  group.add(m);
  return m;
});

/* ---------- layout ---------- */
let portrait = false, camZ = 6.3;
function layout(){
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w/h;
  portrait = (w/h) < 0.9;
  camera.fov = portrait ? 40 : 30;
  camera.updateProjectionMatrix();
  camZ = portrait ? 8.2 : 6.35;
  group.position.x = portrait ? 0 : 0.62;
  group.position.y = portrait ? -0.05 : 0;
}
window.addEventListener('resize', layout);
layout();

/* ---------- scroll ---------- */
function progress(){
  const r = track.getBoundingClientRect();
  const span = track.offsetHeight - window.innerHeight;
  return Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
}

function update(p){
  const spread = (portrait ? 0.80 : 1.14) + p * 0.62;
  for (let i=0;i<jars.length;i++){
    const j = jars[i];
    j.position.x = (i-1)*spread;
    j.position.z = Math.cos(p*Math.PI*2 + i*2.1) * 0.16;
    j.position.y = Math.sin(p*Math.PI*2 + i*1.7) * 0.05;
    j.rotation.y = p*Math.PI*1.85 + i*0.55;
    j.rotation.z = Math.sin(p*Math.PI*2 + i) * 0.035;
    j.rotation.x = Math.sin(p*3.1 + i) * 0.03;
    const m = refl[i];
    m.position.set(j.position.x, -j.position.y - 0.002, j.position.z);
    m.rotation.set(-j.rotation.x, j.rotation.y, -j.rotation.z);
  }
  camera.position.set(0, 0.98 + p*0.20, camZ - p*0.62);
  camera.lookAt(0, 0.60, 0);
  for (const b of beats){
    const from = parseFloat(b.dataset.from), to = parseFloat(b.dataset.to);
    b.classList.toggle('is-on', p >= from && p < to);
  }
  meter.style.width = (p*100).toFixed(1) + '%';
}

const clock = new THREE.Clock();
let last = -1;
function loop(){
  const p = progress();
  if (Math.abs(p-last) > 0.0001){ update(p); last = p; }
  const t = clock.getElapsedTime();
  group.position.y = (portrait ? -0.05 : 0) + Math.sin(t*0.55)*0.012;
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
update(progress());
loop();

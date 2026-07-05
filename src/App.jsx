import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ChevronLeft, ChevronDown, ChevronRight, Bell, Wifi, Battery, Radio, LogOut,
  LayoutDashboard, Grid3x3, FileText, Wrench, Car, Lightbulb, Trash2, Droplets,
  Zap, Wind, ShieldCheck, MapPin, User, ShieldQuestion, Plus, Send, CheckCircle2,
  Clock, AlertTriangle, Download, Menu, X,
} from 'lucide-react';
import * as THREE from 'three';

/* ---------------------------------------------------------------------- */
/*  Design tokens                                                          */
/* ---------------------------------------------------------------------- */
const C = {
  bg: '#070B12', card: '#0F1621', cardAlt: '#0C121C', border: 'rgba(255,255,255,0.07)',
  mint: '#2DD4BF', mintDim: 'rgba(45,212,191,0.14)',
  amber: '#F5B94D', amberDim: 'rgba(245,185,77,0.14)',
  red: '#F0615B', redDim: 'rgba(240,97,91,0.14)',
  text: '#F2F6F8', sub: '#8A96A3', muted: '#5B6672',
};
const sans = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif";
const mono = "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace";
const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&display=swap');`;
const STATUS_COLOR = { Healthy: C.mint, Warning: C.amber, Critical: C.red };
const STATUS_DIM = { Healthy: C.mintDim, Warning: C.amberDim, Critical: C.redDim };

/* ---------------------------------------------------------------------- */
/*  Mock data — locations (subdivisions) & modules                        */
/* ---------------------------------------------------------------------- */
const ZONES = [
  { id: 'Z-07', name: 'Downtown Hub', supervisor: 'Alicia Ferreira', type: 'Mixed-Use', aqi: 58, traffic: 62, energy: 78, water: 81, sensors: 97, status: 'Healthy' },
  { id: 'Z-12', name: 'Riverside District', supervisor: 'Marcus Bennett', type: 'Residential', aqi: 41, traffic: 34, energy: 55, water: 88, sensors: 99, status: 'Healthy' },
  { id: 'Z-03', name: 'North Industrial', supervisor: 'Priya Sharma', type: 'Industrial', aqi: 112, traffic: 48, energy: 91, water: 64, sensors: 92, status: 'Critical' },
  { id: 'Z-19', name: 'Eastside Commons', supervisor: 'Yusuf Adeyemi', type: 'Commercial', aqi: 73, traffic: 81, energy: 69, water: 76, sensors: 88, status: 'Warning' },
  { id: 'Z-24', name: 'Airport Corridor', supervisor: 'Chloe Nakamura', type: 'Transit', aqi: 66, traffic: 89, energy: 72, water: 79, sensors: 95, status: 'Warning' },
  { id: 'Z-31', name: 'South Terminal', supervisor: 'Dev Kapoor', type: 'Residential', aqi: 37, traffic: 28, energy: 49, water: 92, sensors: 100, status: 'Healthy' },
];

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function statusFromPct(pct, warnAt = 70, critAt = 90) { return pct > critAt ? 'Critical' : pct > warnAt ? 'Warning' : 'Healthy'; }

const MODULES = [
  {
    key: 'traffic', name: 'Traffic', icon: Car, unit: 'index',
    derive: (z) => {
      const congestion = z.traffic;
      return {
        status: statusFromPct(congestion, 65, 85),
        stats: [
          { label: 'Congestion Index', value: congestion },
          { label: 'Avg. Speed', value: Math.max(10, Math.round(60 - congestion * 0.4)), unit: 'km/h' },
          { label: 'Incidents Today', value: Math.round(congestion / 20) },
        ],
      };
    },
  },
  {
    key: 'lighting', name: 'Street Lighting', icon: Lightbulb, unit: '%',
    derive: (z) => {
      const active = clamp(90 + (z.sensors - 90) * 0.6, 70, 100);
      const faults = z.status === 'Critical' ? 5 : z.status === 'Warning' ? 2 : 0;
      return {
        status: faults > 3 ? 'Critical' : faults > 0 ? 'Warning' : 'Healthy',
        stats: [
          { label: 'Poles Active', value: Math.round(active), unit: '%' },
          { label: 'Energy Use', value: Math.round(200 + z.energy * 2.4), unit: 'kWh' },
          { label: 'Faults Reported', value: faults },
        ],
      };
    },
  },
  {
    key: 'waste', name: 'Waste Management', icon: Trash2, unit: '%',
    derive: (z) => {
      const fill = clamp(45 + (100 - z.sensors) * 0.9, 20, 98);
      return {
        status: statusFromPct(fill, 70, 88),
        stats: [
          { label: 'Avg. Bin Fill', value: Math.round(fill), unit: '%' },
          { label: 'Overflowing Bins', value: Math.round((100 - z.sensors) / 12) },
          { label: 'Next Collection', value: 'Tomorrow, 6 AM' },
        ],
      };
    },
  },
  {
    key: 'water', name: 'Water Management', icon: Droplets, unit: '%',
    derive: (z) => ({
      status: z.water < 65 ? 'Critical' : z.water < 78 ? 'Warning' : 'Healthy',
      stats: [
        { label: 'Reservoir Level', value: z.water, unit: '%' },
        { label: 'Line Pressure', value: Math.round(40 + z.water * 0.3), unit: 'psi' },
        { label: 'Leaks Detected', value: z.water < 70 ? 2 : 0 },
      ],
    }),
  },
  {
    key: 'energy', name: 'Energy Grid', icon: Zap, unit: '%',
    derive: (z) => ({
      status: statusFromPct(z.energy, 75, 90),
      stats: [
        { label: 'Grid Load', value: z.energy, unit: '%' },
        { label: 'Peak Demand', value: (10 + z.energy * 0.2).toFixed(1), unit: 'MW' },
        { label: 'Outages Today', value: z.energy > 85 ? 1 : 0 },
      ],
    }),
  },
  {
    key: 'air', name: 'Air Quality', icon: Wind, unit: 'AQI',
    derive: (z) => ({
      status: z.aqi > 100 ? 'Critical' : z.aqi > 70 ? 'Warning' : 'Healthy',
      stats: [
        { label: 'AQI', value: z.aqi },
        { label: 'PM2.5', value: Math.round(z.aqi * 0.6), unit: 'µg/m³' },
        { label: 'PM10', value: Math.round(z.aqi * 0.9), unit: 'µg/m³' },
      ],
    }),
  },
  {
    key: 'security', name: 'Public Security', icon: ShieldCheck, unit: '%',
    derive: (z) => ({
      status: z.sensors < 85 ? 'Warning' : 'Healthy',
      stats: [
        { label: 'Cameras Online', value: z.sensors, unit: '%' },
        { label: 'Incidents Flagged', value: Math.round((100 - z.sensors) / 8) },
        { label: 'Avg. Response', value: (4 + (100 - z.sensors) / 10).toFixed(1), unit: 'min' },
      ],
    }),
  },
  {
    key: 'parking', name: 'Smart Parking', icon: MapPin, unit: '%',
    derive: (z) => {
      const occ = clamp(Math.round(35 + z.traffic * 0.55), 20, 98);
      return {
        status: statusFromPct(occ, 80, 92),
        stats: [
          { label: 'Occupancy', value: occ, unit: '%' },
          { label: 'Available Bays', value: Math.round((100 - occ) * 2) },
          { label: 'Avg. Duration', value: 35, unit: 'min' },
        ],
      };
    },
  },
];

/* ---------------------------------------------------------------------- */
/*  Seeded mock report / maintenance history                              */
/* ---------------------------------------------------------------------- */
const SEED_REPORTS = [
  { id: 1, module: 'water', zone: 'Z-12', by: 'Admin', date: '2 days ago', title: 'Monthly reservoir performance report', status: 'Ready' },
  { id: 2, module: 'traffic', zone: 'Z-19', by: 'Admin', date: '5 days ago', title: 'Congestion trend analysis — Eastside', status: 'Ready' },
  { id: 3, module: 'air', zone: 'Z-03', by: 'Admin', date: '1 week ago', title: 'Air quality compliance summary', status: 'Ready' },
];
const SEED_MY_REPORTS = [
  { id: 1, module: 'waste', zone: 'Z-07', title: 'Bin overflowing near 5th & Main', status: 'Resolved', date: '3 days ago' },
  { id: 2, module: 'lighting', zone: 'Z-07', title: 'Streetlight flickering on Oak Ave', status: 'In Progress', date: '1 day ago' },
];
const SEED_MAINTENANCE = [
  { id: 1, module: 'water', zone: 'Z-03', issue: 'Pressure valve replacement', tech: 'J. Ortiz', status: 'Scheduled', date: 'Thu, 10 AM' },
  { id: 2, module: 'lighting', zone: 'Z-19', issue: 'Pole #4471 ballast repair', tech: 'S. Kim', status: 'In Progress', date: 'Today' },
  { id: 3, module: 'traffic', zone: 'Z-24', issue: 'Signal controller firmware update', tech: 'R. Patel', status: 'Completed', date: 'Yesterday' },
];
const SEED_UPDATES = [
  { id: 1, title: 'Scheduled water maintenance in Riverside District', body: 'Expect brief pressure drops Thursday 9–11 AM while we replace a pressure valve.', time: '2 hr ago' },
  { id: 2, title: 'New feature: real-time parking availability', body: 'You can now see live open bays near you in the Parking module.', time: '1 day ago' },
  { id: 3, title: 'Air quality advisory — North Industrial', body: 'PM2.5 levels are elevated. Sensitive groups should limit outdoor activity.', time: '2 days ago' },
];

/* ---------------------------------------------------------------------- */
/*  Fake in-app status bar                                                 */
/* ---------------------------------------------------------------------- */
function StatusBar() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setTime(new Date()), 30000); return () => clearInterval(id); }, []);
  const hh = String(time.getHours()).padStart(2, '0'), mm = String(time.getMinutes()).padStart(2, '0');
  return (
    <div className="flex items-center justify-between px-5 pt-3 pb-2" style={{ fontFamily: sans }}>
      <span style={{ color: C.text, fontSize: 13, fontWeight: 600 }}>{hh}:{mm}</span>
      <div className="flex items-center gap-2">
        <div className="flex items-end gap-0.5" style={{ height: 9 }}>
          {[3, 5, 7, 9].map((h, i) => <span key={i} style={{ width: 2.5, height: h, background: C.text, opacity: 0.9, borderRadius: 1 }} />)}
        </div>
        <Wifi size={13} color={C.text} />
        <div className="flex items-center gap-1"><Battery size={15} color={C.text} /><span style={{ color: C.text, fontSize: 11, fontFamily: mono }}>20%</span></div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Generic UI atoms                                                       */
/* ---------------------------------------------------------------------- */
function IconButton({ icon: Icon, onClick, badge }) {
  return (
    <button onClick={onClick} className="relative w-10 h-10 rounded-full flex items-center justify-center" style={{ background: C.card, border: `1px solid ${C.border}` }}>
      <Icon size={18} color={C.text} />
      {badge && <span style={{ position: 'absolute', top: 6, right: 7, width: 6, height: 6, borderRadius: 999, background: C.red }} />}
    </button>
  );
}
function Pill({ children, color = C.mint, dim = C.mintDim, onClick, active }) {
  return (
    <button onClick={onClick} className="px-3.5 py-1.5 rounded-full transition-transform" style={{ fontFamily: sans, fontSize: 12.5, fontWeight: 700, color, background: dim, border: active ? `1px solid ${color}` : '1px solid transparent', transform: active ? 'scale(1.03)' : 'scale(1)' }}>
      {children}
    </button>
  );
}
function Card({ children, style = {} }) {
  return <div className="rounded-2xl p-5" style={{ background: C.cardAlt, border: `1px solid ${C.border}`, ...style }}>{children}</div>;
}
function SectionLabel({ children }) {
  return <div style={{ fontFamily: sans, fontSize: 11.5, fontWeight: 700, color: C.sub, letterSpacing: '0.06em', marginBottom: 10 }}>{children.toUpperCase()}</div>;
}
function StatusBadge({ status }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ background: STATUS_DIM[status], fontFamily: sans, fontSize: 11, fontWeight: 700, color: STATUS_COLOR[status] }}>
      <span style={{ width: 6, height: 6, borderRadius: 999, background: STATUS_COLOR[status] }} />{status}
    </span>
  );
}

/* ---------------------------------------------------------------------- */
/*  3D module-specific digital twins (vanilla three.js)                   */
/* ---------------------------------------------------------------------- */
function makeRadialTexture(inner, outer, size = 256) {
  const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner); grad.addColorStop(1, outer);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas); tex.needsUpdate = true; return tex;
}

function buildModuleGroup(kind, statusHex) {
  const group = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x0b1017, roughness: 0.45, metalness: 0.5 });
  const accent = new THREE.MeshBasicMaterial({ color: statusHex });
  const glowTex = makeRadialTexture('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)');
  const tickers = [];
  const disposables = [];

  function glowSprite(size, x, y, z) {
    const mat = new THREE.SpriteMaterial({ map: glowTex, color: statusHex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(size, size, 1); sp.position.set(x, y, z);
    return sp;
  }

  if (kind === 'traffic') {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x11161d, roughness: 0.9 });
    const roadA = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 0.6), roadMat);
    const roadB = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 2.6), roadMat);
    group.add(roadA, roadB);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 10), dark);
    pole.position.set(0.5, 0.55, 0.5); group.add(pole);
    const colors = [0xf0615b, 0xf5b94d, statusHex];
    colors.forEach((c, i) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), new THREE.MeshBasicMaterial({ color: c }));
      s.position.set(0.5, 0.95 - i * 0.18, 0.5); group.add(s);
    });
    group.add(glowSprite(0.5, 0.5, 0.77, 0.5));
    [[-0.7, 0.06, -0.15], [0.3, 0.06, 0.2]].forEach(([x, y, z]) => {
      const car = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.16), dark);
      car.position.set(x, y, z); group.add(car);
    });
  }

  if (kind === 'lighting') {
    [-0.8, 0, 0.8].forEach((x, i) => {
      const h = 0.9 + (i % 2) * 0.15;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 10), dark);
      pole.position.set(x, h / 2, 0); group.add(pole);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), accent);
      head.position.set(x, h + 0.05, 0); group.add(head);
      const sp = glowSprite(0.55, x, h + 0.05, 0);
      group.add(sp); tickers.push((el) => { sp.material.opacity = 0.6 + Math.sin(el * 2 + i) * 0.3; });
    });
  }

  if (kind === 'waste') {
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.75, 20), dark);
    bin.position.y = 0.375; group.add(bin);
    const fillGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.01, 20);
    const fill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: statusHex }));
    fill.position.y = 0.08; group.add(fill);
    tickers.push((el) => { fill.scale.y = 30 + Math.sin(el * 0.6) * 2; fill.position.y = 0.1 + fill.scale.y * 0.0002; });
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.05, 20), dark);
    lid.position.y = 0.77; group.add(lid);
  }

  if (kind === 'water') {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.95, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x0b1017, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }));
    tank.position.y = 0.475; group.add(tank);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.6, 24), new THREE.MeshBasicMaterial({ color: statusHex, transparent: true, opacity: 0.75 }));
    water.position.y = 0.3; group.add(water);
    tickers.push((el) => { water.position.y = 0.3 + Math.sin(el * 1.2) * 0.01; });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 24), dark);
    cap.position.y = 0.98; group.add(cap);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), dark);
    pipe.rotation.z = Math.PI / 2; pipe.position.set(0.7, 0.15, 0); group.add(pipe);
  }

  if (kind === 'energy') {
    [-0.75, 0.75].forEach((x) => {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), dark);
      tower.position.set(x, 0.55, 0); group.add(tower);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.05), dark);
      arm.position.set(x, 1.0, 0); group.add(arm);
    });
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.75, 1.0, 0), new THREE.Vector3(0, 0.7, 0), new THREE.Vector3(0.75, 1.0, 0));
    const pts = curve.getPoints(24);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: statusHex }));
    group.add(line); disposables.push(lineGeo);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), accent);
    group.add(spark);
    tickers.push((el) => { const t = (Math.sin(el * 1.4) + 1) / 2; const p = curve.getPoint(t); spark.position.copy(p); });
  }

  if (kind === 'air') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 10), dark);
    pole.position.y = 0.425; group.add(pole);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), dark);
    head.position.y = 0.9; group.add(head);
    const fan = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.015, 0.05), accent);
    fan.position.y = 0.95; group.add(fan);
    tickers.push((el) => { fan.rotation.y = el * 4; });
    const particles = new THREE.Group();
    for (let i = 0; i < 14; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), accent);
      const ang = (i / 14) * Math.PI * 2, r = 0.35 + (i % 3) * 0.08;
      p.position.set(Math.cos(ang) * r, 0.5 + Math.sin(i) * 0.3, Math.sin(ang) * r);
      particles.add(p);
    }
    group.add(particles);
    tickers.push((el) => { particles.rotation.y = el * 0.3; });
  }

  if (kind === 'security') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 10), dark);
    pole.position.y = 0.45; group.add(pole);
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.14), dark);
    cam.position.set(0, 0.92, 0); group.add(cam);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), accent);
    lens.rotation.z = Math.PI / 2; lens.position.set(0.14, 0.92, 0); group.add(lens);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 16, 1, true), new THREE.MeshBasicMaterial({ color: statusHex, transparent: true, opacity: 0.14, side: THREE.DoubleSide }));
    cone.rotation.z = -Math.PI / 2.4; cone.position.set(0.55, 0.65, 0); group.add(cone);
    tickers.push((el) => { const sweep = Math.sin(el * 0.8) * 0.4; group.children[group.children.length - 1].rotation.z = -Math.PI / 2.4 + sweep; });
  }

  if (kind === 'parking') {
    const lot = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshStandardMaterial({ color: 0x0d1219, roughness: 0.9 }));
    lot.rotation.x = -Math.PI / 2; lot.position.y = 0.002; group.add(lot);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x3a4652 });
    for (let i = -2; i <= 2; i++) {
      const bay = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 1.1), lineMat);
      bay.rotation.x = -Math.PI / 2; bay.position.set(i * 0.35, 0.005, 0); group.add(bay);
    }
    [[-0.52, 0.06, 0.25, statusHex], [0.18, 0.06, -0.2, 0x2f3a44]].forEach(([x, y, z, c]) => {
      const car = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.5), new THREE.MeshBasicMaterial({ color: c }));
      car.position.set(x, y, z); group.add(car);
    });
  }

  return { group, tickers, disposables };
}

function ModuleTwin3D({ moduleKey, statusColor }) {
  const mountRef = useRef(null);
  useEffect(() => {
    const mount = mountRef.current; if (!mount) return;
    const width = mount.clientWidth, height = mount.clientHeight;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(2.6, 2.1, 2.8); camera.lookAt(0, 0.4, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height); renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0x2a3b4a, 1.1));
    const key = new THREE.PointLight(0x2dd4bf, 2.0, 12); key.position.set(0, 3, 1.5); scene.add(key);
    const rim = new THREE.PointLight(0x1c7293, 1.1, 14); rim.position.set(-2.5, 1.2, -2); scene.add(rim);

    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), new THREE.MeshBasicMaterial({ map: makeRadialTexture('rgba(45,212,191,0.10)', 'rgba(7,11,18,0)'), transparent: true }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = -0.02; scene.add(disc);
    const grid = new THREE.GridHelper(4.6, 20, 0x1c7293, 0x14202b);
    grid.material.transparent = true; grid.material.opacity = 0.3; scene.add(grid);

    const statusHex = parseInt(statusColor.replace('#', '0x'));
    const { group, tickers, disposables } = buildModuleGroup(moduleKey, statusHex);
    scene.add(group);

    let raf; const start = performance.now();
    const animate = (t) => {
      const el = (t - start) / 1000;
      group.rotation.y = el * 0.25;
      tickers.forEach((fn) => fn(el));
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    const onResize = () => { if (!mount) return; const w = mount.clientWidth, h = mount.clientHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); };
    const ro = new ResizeObserver(onResize); ro.observe(mount);

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); mount.removeChild(renderer.domElement);
      disposables.forEach((g) => g.dispose());
      group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      renderer.dispose();
    };
  }, [moduleKey, statusColor]);
  return <div ref={mountRef} style={{ width: '100%', height: '100%' }} />;
}

/* ---------------------------------------------------------------------- */
/*  Login screen                                                           */
/* ---------------------------------------------------------------------- */
function LoginScreen({ onLogin }) {
  const [role, setRole] = useState('user');
  return (
    <div className="px-6 pt-10 pb-8" style={{ minHeight: '100vh' }}>
      <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5" style={{ background: C.mintDim }}>
        <span style={{ fontFamily: mono, fontWeight: 700, color: C.mint, fontSize: 20 }}>SC</span>
      </div>
      <div style={{ fontFamily: sans, fontSize: 24, fontWeight: 800, color: C.text }}>Synergy Smart City</div>
      <div style={{ fontFamily: sans, fontSize: 13, color: C.sub, marginTop: 4, marginBottom: 32 }}>Sign in to manage or follow your city, zone by zone.</div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        {[{ k: 'user', t: 'Citizen', d: 'Report issues, follow updates' }, { k: 'admin', t: 'Administrator', d: 'Full operational control' }].map((r) => (
          <button key={r.k} onClick={() => setRole(r.k)} className="text-left p-4 rounded-2xl" style={{ background: role === r.k ? C.mintDim : C.card, border: `1px solid ${role === r.k ? C.mint : C.border}` }}>
            <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 14.5, color: role === r.k ? C.mint : C.text }}>{r.t}</div>
            <div style={{ fontFamily: sans, fontSize: 11, color: C.sub, marginTop: 3 }}>{r.d}</div>
          </button>
        ))}
      </div>

      <div className="space-y-3 mb-2">
        <div>
          <div style={{ fontFamily: sans, fontSize: 11.5, color: C.sub, marginBottom: 6 }}>Email</div>
          <div className="px-4 py-3 rounded-xl" style={{ background: C.card, border: `1px solid ${C.border}`, fontFamily: sans, fontSize: 13.5, color: C.text }}>
            {role === 'admin' ? 'admin@synergysmartcity.gov' : 'resident@synergysmartcity.gov'}
          </div>
        </div>
        <div>
          <div style={{ fontFamily: sans, fontSize: 11.5, color: C.sub, marginBottom: 6 }}>Password</div>
          <div className="px-4 py-3 rounded-xl" style={{ background: C.card, border: `1px solid ${C.border}`, fontFamily: sans, fontSize: 13.5, color: C.text, letterSpacing: 3 }}>••••••••</div>
        </div>
      </div>

      <button onClick={() => onLogin(role)} className="w-full py-3.5 rounded-xl mt-5" style={{ background: C.mint, fontFamily: sans, fontWeight: 700, fontSize: 14.5, color: '#04211D' }}>
        Sign In as {role === 'admin' ? 'Administrator' : 'Citizen'}
      </button>
      <div style={{ fontFamily: sans, fontSize: 11.5, color: C.muted, textAlign: 'center', marginTop: 14 }}>Demo environment — no real credentials required</div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Location (subdivision) picker                                          */
/* ---------------------------------------------------------------------- */
function LocationPicker({ role, onSelect, onBack }) {
  return (
    <div style={{ minHeight: '100vh' }}>
      <div className="flex items-center gap-3 px-5 py-3">
        <IconButton icon={ChevronLeft} onClick={onBack} />
        <div>
          <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 18, color: C.text }}>Choose Your Location</div>
          <div style={{ fontFamily: sans, fontSize: 12, color: C.sub }}>Select a subdivision to view live city data</div>
        </div>
      </div>
      <div className="px-5 pb-8 space-y-3">
        {ZONES.map((z) => (
          <button key={z.id} onClick={() => onSelect(z)} className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-left" style={{ background: C.card, border: `1px solid ${C.border}` }}>
            <div className="flex items-center gap-3 min-w-0">
              <span style={{ width: 9, height: 9, borderRadius: 999, background: STATUS_COLOR[z.status], flexShrink: 0 }} />
              <div className="min-w-0">
                <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 14.5, color: C.text }}>{z.id} · {z.name}</div>
                <div style={{ fontFamily: sans, fontSize: 12, color: C.sub }}>{z.type} · {z.supervisor}</div>
              </div>
            </div>
            <ChevronRight size={18} color={C.sub} />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Module detail screen                                                   */
/* ---------------------------------------------------------------------- */
function ModuleDetail({ mod, zone, role, onBack, myReports, addMyReport, maintenance, addMaintenance }) {
  const { status, stats } = mod.derive(zone);
  const [form, setForm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [mForm, setMForm] = useState('');
  const [showMForm, setShowMForm] = useState(false);

  const myModuleReports = myReports.filter((r) => r.module === mod.key);
  const modMaintenance = maintenance.filter((m) => m.module === mod.key);

  return (
    <div style={{ minHeight: '100vh' }}>
      <div className="flex items-center gap-3 px-5 py-3">
        <IconButton icon={ChevronLeft} onClick={onBack} />
        <div>
          <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 17, color: C.text }}>{mod.name}</div>
          <div style={{ fontFamily: sans, fontSize: 12, color: C.sub }}>{zone.id} · {zone.name}</div>
        </div>
      </div>

      <div className="px-5 pb-10 space-y-4">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2"><Radio size={15} color={C.mint} /><span style={{ fontFamily: sans, fontWeight: 700, fontSize: 14, color: C.text }}>Live Digital Twin</span></div>
            <StatusBadge status={status} />
          </div>
          <div className="relative rounded-xl overflow-hidden" style={{ height: 220, background: 'radial-gradient(ellipse at center, rgba(28,114,147,0.15), #060a10 70%)' }}>
            <ModuleTwin3D moduleKey={mod.key} statusColor={STATUS_COLOR[status]} />
          </div>
        </Card>

        <Card>
          <SectionLabel>Live Stats</SectionLabel>
          <div className="grid grid-cols-3 gap-3">
            {stats.map((s) => (
              <div key={s.label}>
                <div style={{ fontFamily: sans, fontSize: 11, color: C.sub, marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontFamily: mono, fontSize: 16, fontWeight: 600, color: C.text }}>{s.value}{s.unit && <span style={{ fontFamily: sans, fontSize: 10.5, color: C.muted, marginLeft: 2 }}>{s.unit}</span>}</div>
              </div>
            ))}
          </div>
        </Card>

        {role === 'admin' ? (
          <>
            <Card>
              <div className="flex items-center justify-between mb-3">
                <SectionLabel>Maintenance</SectionLabel>
                <button onClick={() => setShowMForm((v) => !v)} className="flex items-center gap-1 px-2.5 py-1 rounded-full" style={{ background: C.mintDim, color: C.mint, fontFamily: sans, fontSize: 11, fontWeight: 700 }}><Plus size={12} />Log Ticket</button>
              </div>
              {showMForm && (
                <div className="mb-3 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)' }}>
                  <textarea value={mForm} onChange={(e) => setMForm(e.target.value)} placeholder="Describe the maintenance issue…" className="w-full bg-transparent outline-none resize-none" rows={2} style={{ fontFamily: sans, fontSize: 12.5, color: C.text }} />
                  <button onClick={() => { if (mForm.trim()) { addMaintenance(mod.key, zone.id, mForm.trim()); setMForm(''); setShowMForm(false); } }} className="mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg" style={{ background: C.mint, color: '#04211D', fontFamily: sans, fontSize: 12, fontWeight: 700 }}><Send size={12} />Submit</button>
                </div>
              )}
              <div className="space-y-2.5">
                {modMaintenance.length === 0 && <div style={{ fontFamily: sans, fontSize: 12.5, color: C.sub }}>No maintenance tickets logged for this module.</div>}
                {modMaintenance.map((m) => (
                  <div key={m.id} className="flex items-center justify-between pb-2.5" style={{ borderBottom: `1px solid ${C.border}` }}>
                    <div className="min-w-0">
                      <div style={{ fontFamily: sans, fontSize: 12.5, color: C.text, fontWeight: 600 }}>{m.issue}</div>
                      <div style={{ fontFamily: sans, fontSize: 11, color: C.sub }}>{m.tech} · {m.date}</div>
                    </div>
                    <MaintPill status={m.status} />
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 13.5, color: C.text }}>Generate Report</div>
                  <div style={{ fontFamily: sans, fontSize: 11.5, color: C.sub, marginTop: 2 }}>Create a snapshot report for {mod.name} in {zone.name}</div>
                </div>
                <button className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg" style={{ background: C.mint, color: '#04211D', fontFamily: sans, fontSize: 12, fontWeight: 700 }}><FileText size={13} />Generate</button>
              </div>
            </Card>
          </>
        ) : (
          <>
            <Card>
              <div className="flex items-center justify-between mb-3">
                <SectionLabel>Report an Issue</SectionLabel>
                <button onClick={() => setShowForm((v) => !v)} className="flex items-center gap-1 px-2.5 py-1 rounded-full" style={{ background: C.mintDim, color: C.mint, fontFamily: sans, fontSize: 11, fontWeight: 700 }}><Plus size={12} />New</button>
              </div>
              {showForm && (
                <div className="p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)' }}>
                  <textarea value={form} onChange={(e) => setForm(e.target.value)} placeholder={`Describe the ${mod.name.toLowerCase()} issue you noticed…`} className="w-full bg-transparent outline-none resize-none" rows={2} style={{ fontFamily: sans, fontSize: 12.5, color: C.text }} />
                  <button onClick={() => { if (form.trim()) { addMyReport(mod.key, zone.id, form.trim()); setForm(''); setShowForm(false); } }} className="mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg" style={{ background: C.mint, color: '#04211D', fontFamily: sans, fontSize: 12, fontWeight: 700 }}><Send size={12} />Submit Report</button>
                </div>
              )}
            </Card>

            <Card>
              <SectionLabel>Your Reports for This Module</SectionLabel>
              {myModuleReports.length === 0 && <div style={{ fontFamily: sans, fontSize: 12.5, color: C.sub }}>You haven't reported anything here yet.</div>}
              <div className="space-y-2.5">
                {myModuleReports.map((r) => (
                  <div key={r.id} className="flex items-center justify-between pb-2.5" style={{ borderBottom: `1px solid ${C.border}` }}>
                    <div className="min-w-0">
                      <div style={{ fontFamily: sans, fontSize: 12.5, color: C.text, fontWeight: 600 }}>{r.title}</div>
                      <div style={{ fontFamily: sans, fontSize: 11, color: C.sub }}>{r.date}</div>
                    </div>
                    <MaintPill status={r.status} />
                  </div>
                ))}
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}

function MaintPill({ status }) {
  const map = { Resolved: C.mint, Completed: C.mint, 'In Progress': C.amber, Scheduled: C.sub, Pending: C.amber };
  const color = map[status] || C.sub;
  return <span style={{ fontFamily: sans, fontSize: 10.5, fontWeight: 700, color, background: `${color}22`, padding: '3px 8px', borderRadius: 999, whiteSpace: 'nowrap' }}>{status}</span>;
}

/* ---------------------------------------------------------------------- */
/*  Home screen                                                            */
/* ---------------------------------------------------------------------- */
function Home({ role, zone, onOpenModule, onChangeLocation, onLogout }) {
  const overallStats = [
    { label: 'Air Quality', value: zone.aqi, unit: 'AQI' },
    { label: 'Traffic Index', value: zone.traffic },
    { label: 'Energy Load', value: zone.energy, unit: '%' },
    { label: 'Water Level', value: zone.water, unit: '%' },
  ];
  return (
    <div style={{ minHeight: '100vh' }}>
      <div className="flex items-center justify-between px-5 py-3">
        <div>
          <div style={{ fontFamily: sans, fontSize: 12, color: C.sub }}>{role === 'admin' ? 'Administrator' : 'Citizen'} view</div>
          <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 19, color: C.text }}>Hi, {role === 'admin' ? 'Admin' : 'Resident'} 👋</div>
        </div>
        <div className="flex items-center gap-2">
          <IconButton icon={LogOut} onClick={onLogout} />
        </div>
      </div>

      <div className="px-5 pb-8 space-y-4">
        <button onClick={onChangeLocation} className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl" style={{ background: C.card, border: `1px solid ${C.border}` }}>
          <div className="flex items-center gap-3">
            <span style={{ width: 9, height: 9, borderRadius: 999, background: STATUS_COLOR[zone.status] }} />
            <div className="text-left">
              <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 14.5, color: C.text }}>{zone.id} · {zone.name}</div>
              <div style={{ fontFamily: sans, fontSize: 11.5, color: C.sub }}>Tap to change location</div>
            </div>
          </div>
          <ChevronDown size={18} color={C.sub} />
        </button>

        <Card>
          <SectionLabel>Location Overview</SectionLabel>
          <div className="grid grid-cols-2 gap-4">
            {overallStats.map((s) => (
              <div key={s.label}>
                <div style={{ fontFamily: sans, fontSize: 11.5, color: C.sub, marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontFamily: mono, fontSize: 20, fontWeight: 600, color: C.text }}>{s.value}{s.unit && <span style={{ fontFamily: sans, fontSize: 11, color: C.muted, marginLeft: 3 }}>{s.unit}</span>}</div>
              </div>
            ))}
          </div>
        </Card>

        <div>
          <SectionLabel>Modules for This Location</SectionLabel>
          <div className="grid grid-cols-2 gap-3">
            {MODULES.map((m) => {
              const { status } = m.derive(zone);
              return (
                <button key={m.key} onClick={() => onOpenModule(m)} className="p-4 rounded-2xl text-left" style={{ background: C.card, border: `1px solid ${C.border}` }}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: STATUS_DIM[status] }}>
                      <m.icon size={16} color={STATUS_COLOR[status]} />
                    </div>
                    <span style={{ width: 7, height: 7, borderRadius: 999, background: STATUS_COLOR[status] }} />
                  </div>
                  <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 13, color: C.text }}>{m.name}</div>
                  <div style={{ fontFamily: sans, fontSize: 11, color: C.sub, marginTop: 2 }}>{status}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Reports tab (role-aware)                                               */
/* ---------------------------------------------------------------------- */
function ReportsTab({ role, zone, reports, myReports, addMyReport }) {
  const [modKey, setModKey] = useState(MODULES[0].key);
  const [desc, setDesc] = useState('');

  if (role === 'admin') {
    return (
      <div className="px-5 pt-4 pb-8 space-y-4">
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 19, color: C.text }}>Reports</div>
        <Card>
          <SectionLabel>Generated Reports</SectionLabel>
          <div className="space-y-3">
            {reports.map((r) => (
              <div key={r.id} className="flex items-center justify-between pb-3" style={{ borderBottom: `1px solid ${C.border}` }}>
                <div className="min-w-0 pr-3">
                  <div style={{ fontFamily: sans, fontSize: 13, color: C.text, fontWeight: 600 }}>{r.title}</div>
                  <div style={{ fontFamily: sans, fontSize: 11, color: C.sub, marginTop: 2 }}>{MODULES.find((m) => m.key === r.module)?.name} · {r.zone} · {r.date}</div>
                </div>
                <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg" style={{ background: C.mintDim, color: C.mint, fontFamily: sans, fontSize: 11, fontWeight: 700 }}><Download size={12} />PDF</button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="px-5 pt-4 pb-8 space-y-4">
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 19, color: C.text }}>My Reports</div>
      <Card>
        <SectionLabel>Submit a New Report</SectionLabel>
        <div style={{ fontFamily: sans, fontSize: 11.5, color: C.sub, marginBottom: 6 }}>Module</div>
        <div className="flex flex-wrap gap-2 mb-3">
          {MODULES.map((m) => <Pill key={m.key} active={modKey === m.key} onClick={() => setModKey(m.key)}>{m.name}</Pill>)}
        </div>
        <textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What did you notice?" rows={2} className="w-full bg-transparent outline-none resize-none p-3 rounded-xl" style={{ fontFamily: sans, fontSize: 12.5, color: C.text, background: 'rgba(255,255,255,0.03)' }} />
        <button onClick={() => { if (desc.trim()) { addMyReport(modKey, zone.id, desc.trim()); setDesc(''); } }} className="mt-2 flex items-center gap-1.5 px-3.5 py-2 rounded-lg" style={{ background: C.mint, color: '#04211D', fontFamily: sans, fontSize: 12.5, fontWeight: 700 }}><Send size={13} />Submit</button>
      </Card>

      <Card>
        <SectionLabel>Report History</SectionLabel>
        <div className="space-y-3">
          {myReports.map((r) => (
            <div key={r.id} className="flex items-center justify-between pb-3" style={{ borderBottom: `1px solid ${C.border}` }}>
              <div className="min-w-0 pr-3">
                <div style={{ fontFamily: sans, fontSize: 13, color: C.text, fontWeight: 600 }}>{r.title}</div>
                <div style={{ fontFamily: sans, fontSize: 11, color: C.sub, marginTop: 2 }}>{MODULES.find((m) => m.key === r.module)?.name} · {r.date}</div>
              </div>
              <MaintPill status={r.status} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Maintenance tab (admin) / Updates tab (user)                          */
/* ---------------------------------------------------------------------- */
function MaintenanceTab({ maintenance, addMaintenance }) {
  const [modKey, setModKey] = useState(MODULES[0].key);
  const [issue, setIssue] = useState('');
  return (
    <div className="px-5 pt-4 pb-8 space-y-4">
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 19, color: C.text }}>Maintenance</div>
      <Card>
        <SectionLabel>Log a New Ticket</SectionLabel>
        <div className="flex flex-wrap gap-2 mb-3">
          {MODULES.map((m) => <Pill key={m.key} active={modKey === m.key} onClick={() => setModKey(m.key)}>{m.name}</Pill>)}
        </div>
        <textarea value={issue} onChange={(e) => setIssue(e.target.value)} placeholder="Describe the maintenance issue…" rows={2} className="w-full bg-transparent outline-none resize-none p-3 rounded-xl" style={{ fontFamily: sans, fontSize: 12.5, color: C.text, background: 'rgba(255,255,255,0.03)' }} />
        <button onClick={() => { if (issue.trim()) { addMaintenance(modKey, 'All Zones', issue.trim()); setIssue(''); } }} className="mt-2 flex items-center gap-1.5 px-3.5 py-2 rounded-lg" style={{ background: C.mint, color: '#04211D', fontFamily: sans, fontSize: 12.5, fontWeight: 700 }}><Wrench size={13} />Log Ticket</button>
      </Card>
      <Card>
        <SectionLabel>All Tickets</SectionLabel>
        <div className="space-y-3">
          {maintenance.map((m) => (
            <div key={m.id} className="flex items-center justify-between pb-3" style={{ borderBottom: `1px solid ${C.border}` }}>
              <div className="min-w-0 pr-3">
                <div style={{ fontFamily: sans, fontSize: 13, color: C.text, fontWeight: 600 }}>{m.issue}</div>
                <div style={{ fontFamily: sans, fontSize: 11, color: C.sub, marginTop: 2 }}>{MODULES.find((x) => x.key === m.module)?.name} · {m.zone} · {m.tech} · {m.date}</div>
              </div>
              <MaintPill status={m.status} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function UpdatesTab() {
  return (
    <div className="px-5 pt-4 pb-8 space-y-4">
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 19, color: C.text }}>City Updates</div>
      <Card>
        <div className="space-y-4">
          {SEED_UPDATES.map((u) => (
            <div key={u.id} className="pb-4" style={{ borderBottom: `1px solid ${C.border}` }}>
              <div style={{ fontFamily: sans, fontSize: 13.5, fontWeight: 700, color: C.text }}>{u.title}</div>
              <div style={{ fontFamily: sans, fontSize: 12, color: C.sub, marginTop: 4, lineHeight: 1.5 }}>{u.body}</div>
              <div style={{ fontFamily: mono, fontSize: 10.5, color: C.muted, marginTop: 6 }}>{u.time}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Alerts tab                                                             */
/* ---------------------------------------------------------------------- */
function AlertsTab({ zone }) {
  const alerts = useMemo(() => {
    return MODULES.map((m) => ({ m, ...m.derive(zone) })).filter((x) => x.status !== 'Healthy').map((x) => ({
      module: x.m.name, status: x.status, text: `${x.m.name} status is ${x.status.toLowerCase()} in ${zone.name}`,
    }));
  }, [zone]);
  return (
    <div className="px-5 pt-4 pb-8 space-y-4">
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 19, color: C.text }}>Alerts</div>
      <Card>
        {alerts.length === 0 ? (
          <div style={{ fontFamily: sans, fontSize: 13, color: C.sub }}>All modules are healthy in {zone.name}. No active alerts.</div>
        ) : (
          <div className="space-y-3">
            {alerts.map((a, i) => (
              <div key={i} className="flex items-start gap-3 pb-3" style={{ borderBottom: i < alerts.length - 1 ? `1px solid ${C.border}` : 'none' }}>
                <AlertTriangle size={15} color={STATUS_COLOR[a.status]} style={{ marginTop: 2 }} />
                <div>
                  <div style={{ fontFamily: sans, fontSize: 13, color: C.text, fontWeight: 600 }}>{a.module}</div>
                  <div style={{ fontFamily: sans, fontSize: 12, color: C.sub }}>{a.text}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Bottom navigation                                                      */
/* ---------------------------------------------------------------------- */
function BottomNav({ role, tab, setTab }) {
  const tabs = [
    { key: 'home', label: 'Home', icon: LayoutDashboard },
    { key: 'reports', label: role === 'admin' ? 'Reports' : 'My Reports', icon: FileText },
    { key: 'maint', label: role === 'admin' ? 'Maintenance' : 'Updates', icon: role === 'admin' ? Wrench : Bell },
    { key: 'alerts', label: 'Alerts', icon: AlertTriangle },
  ];
  return (
    <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto flex items-center justify-around py-2.5" style={{ background: 'rgba(15,22,33,0.92)', backdropFilter: 'blur(10px)', borderTop: `1px solid ${C.border}` }}>
      {tabs.map((t) => {
        const active = tab === t.key;
        return (
          <button key={t.key} onClick={() => setTab(t.key)} className="flex flex-col items-center gap-1 px-3 py-1">
            <t.icon size={19} color={active ? C.mint : C.sub} />
            <span style={{ fontFamily: sans, fontSize: 10, fontWeight: active ? 700 : 500, color: active ? C.mint : C.sub }}>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Root App                                                                */
/* ---------------------------------------------------------------------- */
export default function App() {
  const [stage, setStage] = useState('login'); // login | location | app
  const [role, setRole] = useState('user');
  const [zone, setZone] = useState(ZONES[0]);
  const [tab, setTab] = useState('home');
  const [activeModule, setActiveModule] = useState(null);

  const [reports] = useState(SEED_REPORTS);
  const [myReports, setMyReports] = useState(SEED_MY_REPORTS);
  const [maintenance, setMaintenance] = useState(SEED_MAINTENANCE);

  function addMyReport(moduleKey, zoneId, title) {
    setMyReports((prev) => [{ id: prev.length + 1, module: moduleKey, zone: zoneId, title, status: 'Pending', date: 'Just now' }, ...prev]);
  }
  function addMaintenance(moduleKey, zoneId, issue) {
    setMaintenance((prev) => [{ id: prev.length + 1, module: moduleKey, zone: zoneId, issue, tech: 'Unassigned', status: 'Scheduled', date: 'Just now' }, ...prev]);
  }

  return (
    <div style={{ background: C.bg, minHeight: '100vh', fontFamily: sans }}>
      <style>{`${FONT_IMPORT} * { box-sizing: border-box; } body { -webkit-tap-highlight-color: transparent; }`}</style>
      <div className="max-w-md mx-auto relative" style={{ minHeight: '100vh' }}>
        <StatusBar />

        {stage === 'login' && (
          <LoginScreen onLogin={(r) => { setRole(r); setStage('location'); }} />
        )}

        {stage === 'location' && (
          <LocationPicker role={role} onBack={() => setStage('login')} onSelect={(z) => { setZone(z); setStage('app'); setTab('home'); }} />
        )}

        {stage === 'app' && !activeModule && (
          <>
            {tab === 'home' && (
              <Home role={role} zone={zone} onOpenModule={setActiveModule} onChangeLocation={() => setStage('location')} onLogout={() => setStage('login')} />
            )}
            {tab === 'reports' && <ReportsTab role={role} zone={zone} reports={reports} myReports={myReports} addMyReport={addMyReport} />}
            {tab === 'maint' && (role === 'admin' ? <MaintenanceTab maintenance={maintenance} addMaintenance={addMaintenance} /> : <UpdatesTab />)}
            {tab === 'alerts' && <AlertsTab zone={zone} />}
            <div style={{ height: 70 }} />
            <BottomNav role={role} tab={tab} setTab={setTab} />
          </>
        )}

        {stage === 'app' && activeModule && (
          <ModuleDetail
            mod={activeModule}
            zone={zone}
            role={role}
            onBack={() => setActiveModule(null)}
            myReports={myReports}
            addMyReport={addMyReport}
            maintenance={maintenance}
            addMaintenance={addMaintenance}
          />
        )}
      </div>
    </div>
  );
}

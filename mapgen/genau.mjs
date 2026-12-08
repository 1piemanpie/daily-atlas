// Australia, New Zealand and their neighbors, for the Australia & New Zealand week
import fs from 'fs';
import { geoConicConformal, geoPath, geoArea, geoDistance } from 'd3-geo';
import { geoProject } from 'd3-geo-projection';
import { topology } from 'topojson-server';
import { presimplify, simplify } from 'topojson-simplify';
import { feature, merge } from 'topojson-client';

const NE = '../ne/';
const units = JSON.parse(fs.readFileSync(NE + 'ne_10m_admin_0_map_units.geojson'));
const adm1 = JSON.parse(fs.readFileSync(NE + 'ne_10m_admin_1_lakes.geojson'));
const groups = {}, names = {};
const add = (k, n, g) => { const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates; (groups[k] ||= []).push(...polys); names[k] = n; };
const REG = { 'AU-NSW': ['NSW', 'New South Wales'], 'AU-X02~': ['NSW', 'New South Wales'], 'AU-VIC': ['VIC', 'Victoria'], 'AU-QLD': ['QLD', 'Queensland'], 'AU-WA': ['WAU', 'Western Australia'],
  'AU-SA': ['SAU', 'South Australia'], 'AU-TAS': ['TAS', 'Tasmania'], 'AU-NT': ['NTE', 'Northern Territory'], 'AU-ACT': ['ACT', 'Australian Capital Territory'],
  'NZ-NTL': ['NTL', 'Northland'], 'NZ-AUK': ['AUK', 'Auckland'], 'NZ-WKO': ['WKO', 'Waikato'], 'NZ-BOP': ['BOP', 'Bay of Plenty'], 'NZ-GIS': ['GIS', 'Gisborne'], 'NZ-HKB': ['HKB', "Hawke's Bay"],
  'NZ-TKI': ['TKI', 'Taranaki'], 'NZ-MWT': ['MWT', 'Manawatū-Whanganui'], 'NZ-WGN': ['WGN', 'Wellington'], 'NZ-TAS': ['TSM', 'Tasman'], 'NZ-NSN': ['NSN', 'Nelson'], 'NZ-MBH': ['MBH', 'Marlborough'],
  'NZ-WTC': ['WTC', 'West Coast'], 'NZ-CAN': ['CAN', 'Canterbury'], 'NZ-OTA': ['OTA', 'Otago'], 'NZ-STL': ['STL', 'Southland'] };
for (const f of adm1.features) {
  const p = f.properties; if (p.adm0_a3 !== 'AUS' && p.adm0_a3 !== 'NZL') continue;
  const r = REG[p.iso_3166_2]; if (!r) { console.log('skip', p.name, p.iso_3166_2); continue; }
  add(r[0], r[1], f.geometry);
}
const UNITS = { IDN: 'Indonesia', TLS: 'Timor-Leste', PNG: 'Papua New Guinea', SLB: 'Solomon Islands', VUT: 'Vanuatu', NCL: 'New Caledonia', FJI: 'Fiji' };
for (const f of units.features) {
  const su = { PNX: 'PNG', PNB: 'PNG' }[f.properties.SU_A3] || f.properties.SU_A3; // NE splits off Bougainville
  const u = UNITS[su]; if (!u) continue;
  add(su, u, f.geometry);
}
const W = 800;
const box = { type: 'MultiPoint', coordinates: [[110, -48], [110, -7], [180, -7], [180, -48], [145, -5.5], [145, -49]] };
const proj = geoConicConformal().parallels([-18, -40]).rotate([-145, 0]).fitWidth(W, box);
const H = Math.ceil(geoPath(proj).bounds(box)[1][1]);
proj.clipExtent([[0, 0], [W, H]]);
// New Zealand is drawn at twice the scale (its 16 regions are too small to tap otherwise), anchored at its real centre
const NZK = new Set(['NTL', 'AUK', 'WKO', 'BOP', 'GIS', 'HKB', 'TKI', 'MWT', 'WGN', 'TSM', 'NSN', 'MBH', 'WTC', 'CAN', 'OTA', 'STL']);
const nzAt = proj([172.5, -41]);
const projNZ = geoConicConformal().parallels([-36, -46]).rotate([-172.5, 0]).scale(proj.scale() * 2).translate([0, 0]);
{ const o = projNZ([172.5, -41]); projNZ.translate([nzAt[0] - o[0] + 25, nzAt[1] - o[1] - 45]); }
projNZ.clipExtent([[0, 0], [W, H]]);
const nzCity = ([lon, lat]) => lon > 165 && lat < -33;
console.log('viewBox', W, H);
export const NZ_INSET = { scale: proj.scale() * 2 };

const projected = {};
for (const [k, polys] of Object.entries(groups)) {
  const fs = polys.map(c => geoProject({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: c } }, NZK.has(k) ? projNZ : proj)).filter(g => g && g.geometry);
  if (fs.length) projected[k] = { type: 'FeatureCollection', features: fs };
}
const simp = simplify(presimplify(topology(projected, 2e5)), 0.12);
const path = geoPath(null).digits(1);
const out = {};
for (const k of Object.keys(projected)) {
  const f = { geometry: merge(simp, simp.objects[k].geometries.filter(g => g.type)) };
  let polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const keep = polys.filter(c => path.area({ type: 'Polygon', coordinates: c }) > 0.3);
  if (keep.length) polys = keep;
  const g = { type: 'MultiPolygon', coordinates: polys }, d = path(g); if (!d) continue;
  const big = polys.map(c => ({ type: 'Polygon', coordinates: c })).sort((a, b) => path.area(b) - path.area(a))[0];
  out[k] = { d, c: path.centroid(big).map(v => +v.toFixed(1)) };
}
console.log(Object.keys(out).length, 'shapes', JSON.stringify(out).length);
const a = proj([145, -30]), b = proj([145, -32]);
const mpu = geoDistance([145, -30], [145, -32]) * 3958.8 / Math.hypot(a[0] - b[0], a[1] - b[1]);
console.log('mpu', mpu);

const P = ([lon, lat]) => (nzCity([lon, lat]) ? projNZ : proj)([lon, lat]).map(v => +v.toFixed(1));
const POINTS = JSON.parse(fs.readFileSync('aupoints.json'));
const points = Object.fromEntries(Object.entries(POINTS).map(([k, v]) => [k, { c: P(v.slice(0, 2)), label: v[2] }]));

// each day's warm-up: a regional box and the cities inside it
const CITIES = JSON.parse(fs.readFileSync('aucities.json'));
const cities = {}, bounds = {}, dots = {};
for (const [st, { box: [lo0, la0, lo1, la1], list }] of Object.entries(CITIES)) {
  cities[st] = list.map(([n, lon, lat]) => [n, ...P([lon, lat])]);
  dots[st] = cities[st].map(c => [c[1], c[2]]);
  const pr = nzCity([lo0, la0]) ? projNZ : proj, p0 = pr([lo0, la1]), p1 = pr([lo1, la0]), p2 = pr([lo0, la0]), p3 = pr([lo1, la1]);
  bounds[st] = [Math.min(p0[0], p2[0]), Math.min(p0[1], p3[1]), Math.max(p1[0], p3[0]), Math.max(p1[1], p2[1])].map(v => Math.round(v * 10) / 10);
}
console.log(bounds);

if (0) { const rivers = JSON.parse(fs.readFileSync('node_modules/@geo-maps/earth-rivers-1km/map.geo.json'));
const lakes = JSON.parse(fs.readFileSync('node_modules/@geo-maps/earth-lakes-1km/map.geo.json'));
const fix = p => (geoArea(p) > 2 * Math.PI ? { type: 'Polygon', coordinates: p.coordinates.map(r => r.slice().reverse()) } : p);
const split = g => g.geometries.flatMap(x => x.type === 'MultiPolygon' ? x.coordinates.map(c => ({ type: 'Polygon', coordinates: c })) : [x]).map(fix);
const rv = split(rivers), lk = split(lakes);
const wp = geoPath(proj).digits(2);
const lines = JSON.parse(fs.readFileSync(NE + 'ne_10m_rivers_lake_centerlines.geojson')).features
  .filter(f => f.geometry && !/Lake Centerline/.test(f.properties.featurecla));
const water = {};
for (const [st, [x0, y0, x1, y1]] of Object.entries(bounds)) {
  const pad = Math.max(x1 - x0, y1 - y0) * 0.12, bx0 = x0 - pad, by0 = y0 - pad, bx1 = x1 + pad, by1 = y1 + pad, sz = Math.max(x1 - x0, y1 - y0);
  const inBox = f => { const p = wp.bounds(f); return isFinite(p[0][0]) && p[0][0] < bx1 && p[1][0] > bx0 && p[0][1] < by1 && p[1][1] > by0; };
  const r = rv.filter(inBox).filter(f => wp.area(f) > sz * sz * 1e-6).map(f => wp(f)).filter(Boolean).join('');
  const l = lk.filter(inBox).filter(f => wp.area(f) > sz * sz * 1e-5).map(f => wp(f)).filter(Boolean).join('');
  const s = lines.filter(inBox).map(f => wp(f)).filter(Boolean).join('');
  water[st] = { r, l, s };
  console.log('water', st, r.length, l.length, s.length);
}
}
fs.writeFileSync('au.json', JSON.stringify({ vb: [W, H], shapes: out, names, points, mpu: +mpu.toFixed(3), pin: { cities, bounds } }));

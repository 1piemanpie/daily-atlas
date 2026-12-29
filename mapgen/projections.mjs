// The projections behind each regional map, rebuilt exactly as the map scripts set them up,
// so other data (landmark hints, satellite imagery) lands in the same map coordinates.
import { geoAlbersUsa, geoConicConformal, geoPath } from 'd3-geo';

// us-atlas's states-albers-10m: geoAlbersUsa().scale(1300).translate([487.5, 305]) on a 975x610 viewBox
export const us = geoAlbersUsa().scale(1300).translate([487.5, 305]);

const ukBox = { type: 'MultiPoint', coordinates: [[-12, 42.5], [-12, 62.4], [19, 62.4], [19, 42.5], [3.5, 63], [3.5, 42]] };
export const uk = geoConicConformal().parallels([50, 60]).rotate([-3.5, 0]).fitWidth(800, ukBox);

const mxBox = { type: 'MultiPoint', coordinates: [[-117.5, 6.8], [-117.5, 33], [-59, 33], [-59, 6.8], [-88, 33.6], [-88, 6.2]] };
export const mx = geoConicConformal().parallels([12, 28]).rotate([88, 0]).fitWidth(800, mxBox);

const inBox = { type: 'MultiPoint', coordinates: [[61, 5.5], [61, 37.5], [97.5, 37.5], [97.5, 5.5], [79, 38.2], [79, 5]] };
export const india = geoConicConformal().parallels([12, 30]).rotate([-79, 0]).fitWidth(800, inBox);

const caBox = { type: 'MultiPoint', coordinates: [[-168, 54], [-168, 70], [-141, 72], [-120, 79], [-90, 83], [-62, 83], [-52, 47], [-75, 39], [-95, 40], [-124, 40]] };
export const canada = geoConicConformal().parallels([49, 77]).rotate([96, 0]).fitWidth(800, caBox);

const cnBox = { type: 'MultiPoint', coordinates: [[72, 17], [72, 54], [136, 54], [136, 17], [104, 55], [104, 15]] };
export const china = geoConicConformal().parallels([25, 47]).rotate([-104, 0]).fitWidth(800, cnBox);

const itBox = { type: 'MultiPoint', coordinates: [[5.5, 35.3], [5.5, 47.6], [19.5, 47.6], [19.5, 35.3], [12.5, 48], [12.5, 35]] };
export const italy = geoConicConformal().parallels([38, 46]).rotate([-12.5, 0]).fitWidth(800, itBox);

const jpBox = { type: 'MultiPoint', coordinates: [[119.8, 21.8], [119.8, 46.3], [146.5, 46.3], [146.5, 21.8], [133, 46.8], [133, 21.5]] };
export const japan = geoConicConformal().parallels([28, 42]).rotate([-133, 0]).fitWidth(800, jpBox);

const daBox = { type: 'MultiPoint', coordinates: [[5.2, 45.8], [5.2, 55.2], [17.6, 55.2], [17.6, 45.8], [11.4, 55.4], [11.4, 45.6]] };
export const germanyAustria = geoConicConformal().parallels([47, 54]).rotate([-11.4, 0]).fitWidth(800, daBox);

export const params = p => ({ scale: p.scale(), translate: p.translate(), rotate: p.rotate(), parallels: p.parallels ? p.parallels() : null });
export { geoPath };

const auBox = { type: 'MultiPoint', coordinates: [[110, -48], [110, -7], [180, -7], [180, -48], [145, -5.5], [145, -49]] };
const auMain = geoConicConformal().parallels([-18, -40]).rotate([-145, 0]).fitWidth(800, auBox);
// genau.mjs draws New Zealand at twice the scale, anchored near its real place; this undoes either projection
const auNZ = (() => { const at = auMain([172.5, -41]), p = geoConicConformal().parallels([-36, -46]).rotate([-172.5, 0]).scale(auMain.scale() * 2).translate([0, 0]), o = p([172.5, -41]); return p.translate([at[0] - o[0] + 25, at[1] - o[1] - 45]); })();
export const australiaNZ = { main: auMain, nz: auNZ, invert: ([x, y]) => (x > 545 && y > 240 ? auNZ : auMain).invert([x, y]) };

const naBox = { type: 'MultiPoint', coordinates: [[-17.5, 19], [-17.5, 38], [37, 38], [37, 19], [10, 38.8], [10, 18.3]] };
export const northAfrica = geoConicConformal().parallels([22, 34]).rotate([-10, 0]).fitWidth(800, naBox);

const ibBox = { type: 'MultiPoint', coordinates: [[-10, 35.4], [-10, 44.2], [4.8, 44.2], [4.8, 35.4], [-2.6, 44.6], [-2.6, 35.0]] };
export const iberia = geoConicConformal().parallels([37, 43]).rotate([2.6, 0]).fitWidth(800, ibBox);

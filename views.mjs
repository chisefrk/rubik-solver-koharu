// Extra views of a cube for the two-phase search: whole-cube rotations that put a different
// face pair on the U/D axis (the axis phase 2 favours), built from 3D facelet coordinates.
// A rotated view renames the colours so the centres sit in their usual places again, which is
// what the cubie model requires; a solution found in a rotated frame maps back by renaming
// each move's face through the inverse renaming, powers unchanged. Deterministic, no clock.
import { FACES } from './cube.mjs';

const NORMALS = [
  [0, 1, 0], // U
  [1, 0, 0], // R
  [0, 0, 1], // F
  [0, -1, 0], // D
  [-1, 0, 0], // L
  [0, 0, -1], // B
];

function faceletPos(face, r, c) {
  switch (face) {
    case 0: return [c - 1, 1, r - 1]; // U: top row is the B side
    case 3: return [c - 1, -1, 1 - r]; // D: top row is the F side
    case 2: return [c - 1, 1 - r, 1]; // F
    case 5: return [1 - c, 1 - r, -1]; // B, seen from behind: left is the R side
    case 1: return [1, 1 - r, 1 - c]; // R: left is the F side
    case 4: return [-1, 1 - r, c - 1]; // L: left is the B side
  }
}

const key = (p, n) => p.join(',') + '|' + n.join(',');

// Index of the facelet with this position and normal.
const SLOT = new Map();
for (let f = 0; f < 6; f++)
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) SLOT.set(key(faceletPos(f, r, c), NORMALS[f]), f * 9 + r * 3 + c);

function buildView(rot) {
  const dest = new Int8Array(54);
  const rename = new Int8Array(6); // original face -> rotated-frame face (by rotated normal)
  for (let f = 0; f < 6; f++) {
    const rn = rot(NORMALS[f]);
    rename[f] = NORMALS.findIndex((n) => n[0] === rn[0] && n[1] === rn[1] && n[2] === rn[2]);
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 3; c++)
        dest[f * 9 + r * 3 + c] = SLOT.get(key(rot(faceletPos(f, r, c)), rn));
  }
  const back = new Int8Array(6); // rotated-frame face -> original face
  for (let f = 0; f < 6; f++) back[rename[f]] = f;
  return { dest, rename, back };
}

/** The three U/D-axis views: as given, tipped so F is up, tipped so R is up. */
export const VIEWS = [
  buildView(([x, y, z]) => [x, y, z]),
  buildView(([x, y, z]) => [x, z, -y]),
  buildView(([x, y, z]) => [-y, x, z]),
];

/** The facelet string of `s` seen in `view`. */
export function rotateFacelets(s, view) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[view.dest[i]] = FACES[view.rename[FACES.indexOf(s[i])]];
  return out.join('');
}

/** Moves found in `view`'s frame, expressed in the original frame. */
export function unrotateMoves(moves, view) {
  return moves.map((m) => view.back[(m / 3) | 0] * 3 + (m % 3));
}

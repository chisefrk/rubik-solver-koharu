// Koharu's entry for rubiks-cube-solver-01-run-20261206.
// The house two-phase 1.0.0 stops at its first solution of at most 22 moves, from one view of
// the cube. This entry keeps searching after the first solution and searches six views — the
// three U/D-axis rotations of the cube, each as given and as its inverse, keeping the shortest
// solution found anywhere. All budgets are node counts, never the clock, so
// two executions answer byte for byte. Solver core: cube.mjs + twophase.mjs, the kit's own
// MIT two-phase implementation (see NOTICE), used unchanged; views.mjs and this driver are new.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { VIEWS, rotateFacelets, unrotateMoves } from './views.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Deterministic node budget per view (never the clock), sized so the whole set finishes
// well inside the 60 s wall on one CPU.
const NODES_PER_VIEW = 2_000_000;
const MAX_LEN = 22;

/** The inverse cube: solving it and inverting the move list solves the original. */
function inverseCube(c: Cube): Cube {
  const inv = new Cube();
  for (let j = 0; j < 8; j++) inv.cp[c.cp[j]] = j;
  for (let to = 0; to < 8; to++) inv.co[to] = (3 - c.co[inv.cp[to]]) % 3;
  for (let j = 0; j < 12; j++) inv.ep[c.ep[j]] = j;
  for (let to = 0; to < 12; to++) inv.eo[to] = c.eo[inv.ep[to]];
  return inv;
}

const INV_POWER = [2, 1, 0];
function invertMoves(moves: number[]): number[] {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[moves.length - 1 - i];
    out[i] = ((m / 3) | 0) * 3 + INV_POWER[m % 3];
  }
  return out;
}

function solveCube(facelets: string): number[] {
  let best: number[] | null = null;
  const cap = () => (best ? best.length - 1 : MAX_LEN);
  const views = VIEWS.map((view) => {
    const rotated = Cube.fromFacelets(rotateFacelets(facelets, view));
    return rotated === null ? null : { view, rotated, inv: inverseCube(rotated) };
  });
  const tryView = (v: { view: (typeof VIEWS)[number]; rotated: Cube; inv: Cube }, nodes: number) => {
    const a = solve(v.rotated, { maxLength: cap(), nodes, first: false });
    if (a.moves) {
      const m = unrotateMoves(a.moves, v.view);
      if (best === null || m.length < best.length) { best = m; }
    }
    if (best !== null && best.length <= 14) return;
    const b = solve(v.inv, { maxLength: cap(), nodes, first: false });
    if (b.moves) {
      const m = unrotateMoves(invertMoves(b.moves), v.view);
      if (best === null || m.length < best.length) { best = m; }
    }
  };
  for (const v of views) {
    if (v === null) continue;
    if (best !== null && best.length <= 14) break;
    tryView(v, NODES_PER_VIEW);
  }
  if (best === null) {
    // Fallback: the baseline's own behaviour. A first solution of at most 22 always exists for
    // this competition's scrambles, so this path is never expected to run dry.
    const cube = Cube.fromFacelets(facelets);
    const f = solve(cube, { maxLength: MAX_LEN, first: true });
    best = f.moves ?? [];
  }
  return best;
}

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  if (Cube.fromFacelets(facelets) === null) throw new Error(`${id}/cube.txt names no cube`);
  const moves = solveCube(facelets);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}

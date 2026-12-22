// Jugador automático: mueve al rival y anima la portada.
export class Bot {
  constructor(logic, think = 1, rng = Math.random) { Object.assign(this, { logic, think, rng, wait: think }); }

  update(dt) {
    const L = this.logic;
    if (L.over || (this.wait -= dt) > 0) return;
    this.wait = this.think * (0.7 + this.rng() * 0.6);
    const hot = L.ground.cols.find((l) => l.length > 6 && l.some((b) => b.special === 'cohete'));
    if (hot) { L.useSpecial(hot.find((b) => b.special === 'cohete')); return; }
    const m = this.best();
    if (!m) return;
    const col = m.S.cols[m.c], [b] = col.splice(m.i, 1);
    b.dy += m.i - m.j;
    col.slice(Math.min(m.i, m.j), Math.max(m.i, m.j)).forEach((o) => { o.dy += m.i < m.j ? 1 : -1; });
    col.splice(m.j, 0, b);
    L.check(m.S);
  }

  best() {
    const L = this.logic;
    let best = null, top = 0;
    for (const S of L.all()) {
      for (let c = 0; c < L.W; c++) {
        const col = S.cols[c];
        for (let i = 0; i < col.length; i++) {
          if (col[i].foam || col[i].special || col[i].ice) continue;
          for (let j = Math.max(0, i - 4); j <= Math.min(col.length - 1, i + 4); j++) {
            if (i === j || col.slice(Math.min(i, j), Math.max(i, j) + 1).some((x) => x.ice)) continue;
            const [b] = col.splice(i, 1);
            col.splice(j, 0, b);
            const lines = L.lines(S);
            col.splice(j, 1);
            col.splice(i, 0, b);
            if (!lines.length) continue;
            // primero rematar lo que flota; en el fondo, lo que más levante
            const low = Math.min(...lines[0].cells.map((x) => S.cols[x.c].indexOf(x)));
            const score = (S.ground ? 1 : 6) + (lines[0].dir === 'h' ? L.world.h : L.world.v) * 0.15 + (S.ground ? (col.length - low) * 0.25 : 0) + this.rng();
            if (score > top) { top = score; best = { S, c, i, j }; }
          }
        }
      }
    }
    return best;
  }
}

import * as THREE from 'three';
import { FOODS } from '../pet/foods.js';

// Interfaz sobre el juego: nombre, necesidades, globo de diálogo y paneles.
const STATS = [
  ['comida', 'Comida', '#ff9f43', 'M4 11h16a8 8 0 0 1-16 0zM9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4'],
  ['alegria', 'Alegría', '#ff5d8f', 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'],
  ['energia', 'Energía', '#4dabf7', 'M13 3 5 13h6l-1 8 8-10h-6l1-8z'],
  ['limpio', 'Limpieza', '#38c9a0', 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z'],
];

const PANELS = {
  help: {
    title: 'Cómo jugar',
    body: `<ul>
      <li><b>Toca a tu fresa</b> para verla de cerca: desde ahí puedes acariciarla deslizando el dedo y darle comida.</li>
      <li>El <b>pastel de cumpleaños</b> (marco dorado) es especial: ¡prepara una fiesta sorpresa!</li>
      <li><b>Mantén presionado y arrastra</b> para cargarla. Suéltala en la cama para dormir o en la bañera para un baño.</li>
      <li><b>Toca el plato</b> para servirle comida.</li>
      <li><b>Toca la pelota</b> para patearla, o <b>agárrala y lánzala</b> con un movimiento rápido: ¡irá a buscarla!</li>
      <li><b>Toca los cubos</b>: hará una torre o una pirámide. Si ya están apilados, ¡los tumba! La pelota también los tira.</li>
      <li><b>Minijuegos</b>: juega Frutiderrumbe. Tu fresa te echa porras… y si pierdes, ¡queda en los huesos y se deshace!</li>
      <li>Toca el <b>suelo</b> para que camine ahí.</li>
      <li>Toca la cama o la bañera y ella irá sola.</li>
    </ul>
    <p>Sus necesidades bajan con el tiempo, también cuando la página está cerrada.</p>`,
  },
  games: {
    title: 'Minijuegos',
    body: '<div id="games"></div><p>Más minijuegos muy pronto.</p>',
  },
};

export class Hud {
  constructor(state) {
    this.state = state;
    this.$ = (s) => document.querySelector(s);
    this.$('#stats').innerHTML = STATS.map(([k, label, color, path]) => `
      <div class="stat" id="s-${k}" title="${label}">
        <span class="ic" style="background:${color}"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></span>
        <span class="lbl">${label}</span>
        <span class="bar"><i id="b-${k}" style="background:${color}"></i></span>
      </div>`).join('');

    const name = this.$('#name');
    name.value = state.nombre;
    name.addEventListener('input', () => { state.nombre = name.value.trim() || 'Fresita'; });
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); });

    this.bubble = this.$('#bubble');
    this.msg = '';
    this.msgUntil = 0;
    this.shown = '';
    this.v = new THREE.Vector3();

    this.$('#p-close').addEventListener('click', () => this.closePanel());
    this.$('#panel').addEventListener('click', (e) => { if (e.target.id === 'panel') this.closePanel(); });
  }

  say(text, sec = 2.2) {
    this.msg = text;
    this.msgUntil = performance.now() + sec * 1000;
  }

  progress(k) {
    this.$('#loadtxt').textContent = k >= 1 ? '¡Lista!' : `Cargando… ${Math.round(k * 100)}%`;
  }

  openPanel(id) {
    this.$('#p-title').textContent = PANELS[id].title;
    this.$('#p-body').innerHTML = PANELS[id].body;
    this.$('#panel').classList.remove('hidden');
    this.$('#p-close').focus();
  }

  /** Lista de minijuegos: [{ id, name, text, icon, record }]. */
  openGames(list, onPick) {
    this.openPanel('games');
    const box = this.$('#games');
    box.innerHTML = list.map((g) => `
      <button class="game" data-game="${g.id}">
        <img src="${g.icon}" alt="">
        <span><b>${g.name}</b>${g.text}${g.record ? `<em>Récord: ${g.record.toLocaleString('es')}</em>` : ''}</span>
      </button>`).join('');
    box.addEventListener('click', (e) => {
      const b = e.target.closest('.game');
      if (b) { this.closePanel(); onPick(b.dataset.game); }
    });
  }

  /** Cortinilla: se cierra un círculo, cambia la escena y se abre. */
  wipe(change) {
    const w = this.$('#wipe');
    if (w.classList.contains('on')) return;
    w.classList.add('on');
    setTimeout(() => { change(); setTimeout(() => w.classList.remove('on'), 60); }, 430);
  }

  /** Muestra u oculta todo lo de la casa mientras se juega un minijuego. */
  showMini(on) {
    this.$('#app').classList.toggle('in-mini', on);
    this.$('#mini').classList.toggle('hidden', !on);
  }

  closePanel() { this.$('#panel').classList.add('hidden'); }

  // ------------------------------------------------------------ primer plano
  /** Modo película: barras negras arriba y abajo, sin botones. */
  showCinematic(on) {
    this.$('#app').classList.toggle('cinematic', on);
  }

  showBanner(on) {
    this.$('#banner').classList.toggle('on', on);
  }

  showCloseup(on) {
    this.$('#closeup').classList.toggle('hidden', !on);
    this.$('.bottom').classList.toggle('hidden', on);
  }

  buildTray(thumbs, onPick) {
    const tray = this.$('#tray');
    tray.innerHTML = Object.entries(FOODS).map(([id, f]) => `
      <button class="food${f.special ? ' special' : ''}" role="listitem" data-id="${id}" aria-label="${f.special ? 'Pastel de cumpleaños (especial)' : f.name}">
        <img src="${thumbs[id]}" alt="">
        <span class="nm">${f.name}</span>
        <b class="ct" id="ct-${id}"></b>
      </button>`).join('');
    tray.addEventListener('click', (e) => {
      const b = e.target.closest('.food');
      if (b) onPick(b.dataset.id);
    });
    this.updateTray();
  }

  updateTray() {
    for (const [id, f] of Object.entries(FOODS)) {
      const el = this.$('#ct-' + id);
      if (!el) continue;
      const n = f.limited ? (this.state.comidas?.[id] ?? 0) : null;
      el.textContent = f.special ? '★' : n === null ? '∞' : '×' + n;
      el.parentElement.classList.toggle('empty', n === 0);
    }
  }

  updateStats() {
    for (const [k] of STATS) {
      const v = Math.round(this.state[k]);
      this.$('#b-' + k).style.width = v + '%';
      this.$('#s-' + k).classList.toggle('low', v < 25);
    }
    this.$('#day').textContent = 'Día ' + (Math.floor((Date.now() - this.state.nacio) / 86400000) + 1);
  }

  /** Coloca el globo de diálogo sobre la cabeza de la fresa. */
  updateBubble(pet, camera, canvas) {
    const text = performance.now() < this.msgUntil ? this.msg : '';
    if (text !== this.shown) {
      this.bubble.textContent = text;
      this.bubble.classList.toggle('on', !!text);
      this.shown = text;
    }
    if (!text) return;
    pet.headPosition(this.v).project(camera);
    this.bubble.style.left = ((this.v.x + 1) / 2) * canvas.clientWidth + 'px';
    this.bubble.style.top = ((1 - this.v.y) / 2) * canvas.clientHeight + 'px';
  }
}

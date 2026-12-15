// Decide qué hace la fresa cuando nadie le pide nada, según sus necesidades.
export class Brain {
  constructor(pet, ctx) {
    this.pet = pet;
    this.ctx = ctx;
    this.cool = 2;
    this.complainCool = 0;
  }

  update(dt) {
    this.complainCool -= dt;
    if (this.pet.mode !== 'idle') return;
    this.cool -= dt;
    if (this.cool > 0) return;
    this.cool = 1.5 + Math.random() * 3;
    this.decide();
  }

  complain(text) {
    if (this.complainCool > 0) return;
    this.complainCool = 12;
    this.ctx.say(text, 2.5);
  }

  decide() {
    const s = this.ctx.state, p = this.pet, room = this.ctx.room;
    if (s.energia < 20) { this.complain('Tengo sueño…'); p.goSleep(); return; }
    if (s.comida < 50 && room.bowlFull) { p.goEat(); return; }
    if (s.comida < 30) this.complain('¡Tengo hambre! Toca el plato');
    else if (s.limpio < 25) this.complain('Me siento sucia… ¿un baño?');
    else if (s.alegria < 30) this.complain('Me aburro… ¿jugamos?');

    const roll = Math.random();
    if (roll < 0.25 && s.energia > 30) p.chaseBall(2);
    else if (roll < 0.75) p.wander();
    // si no, se queda mirando alrededor
  }
}

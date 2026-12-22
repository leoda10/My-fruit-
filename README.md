# Mi Frutita 🍓

Juego original de mascota virtual en 3D, con estética de consola portátil: cuidas a una fresa que vive en su casita.
Se juega en el navegador, en computadora y en iPad.

## Cómo se juega
- **Toca a la fresa** para hacerle cosquillas.
- **Mantén presionado y arrastra** para cargarla. Suéltala en la cama para que duerma o en la bañera para bañarla.
- **Toca el plato** para servir comida, **la pelota** para jugar y **el suelo** para que camine ahí.
- **Minijuegos → Frutiderrumbe**: llena filas de cajitas de fruta para hacer jugo antes de que todo se derrumbe.
- Sus necesidades (comida, alegría, energía, limpieza) bajan con el tiempo, incluso con el juego cerrado.

## Estructura
```
art/blender/build_assets.py   Script de Blender que modela la fresa y la casa → public/models/*.json
public/models/                Modelos 3D exportados (glTF en texto)
src/main.js                   Arranque: motor 3D, cámara, luces, bucle del juego
src/core/                     Estado y guardado, sonido, entrada (ratón / táctil)
src/pet/                      La fruta: animación y acciones (Pet), decisiones (Brain), caras (Face), mano mágica (MagicHand)
src/world/                    La casa (Room), texturas pintadas y sombreado horneado (paint), partículas, toon
src/games/frutiderrumbe/      Minijuego: reglas (logic), escena (Frutiderrumbe), fresa espectadora (Berry), huesos que se caen (Bones), botones y letreros (Panel)
src/ui/                       Interfaz sobre el juego (Hud)
```

## Otro juego en este repositorio
[`geiser/`](geiser/README.md): **Géiser**, puzle de acción independiente de Mi Frutita, con sus propios personajes y mundos.

## Desarrollo
```bash
npm install
npm run dev        # servidor local con recarga
npm run build      # versión final en dist/
npm run assets     # regenerar modelos (requiere el módulo bpy de Blender: pip install bpy)
```

## Hoja de ruta
1. ✅ Base: casa modelada, fresa provisional que camina, come, duerme, se baña, juega y se deja cargar.
2. ✅ Estilo de portátil 3D: texturas pintadas, sombreado horneado, resolución retro (activable) e interfaz con marcos.
3. ✅ Mano mágica (guante blanco de caricatura) que aparece para cargar a la fruta.
4. ✅ Primer plano: tocar a la fruta acerca la cámara a su cara para acariciarla y darle de comer. Repertorio de comidas con existencias y regalo diario.
   - ✅ Lanzar la pelota con la mano mágica para que la persiga.
   - ✅ Cubos de juguete con física: la fruta hace torres y pirámides, y se caen si chocan con ellos.
   - ✅ Pastel de cumpleaños especial con cinemática: luces apagadas, vela, gorrito, decoraciones, globos 3D.
5. ⏳ Repertorio de frutas a partir de los dibujos: elegir fruta y ponerle nombre.
6. Cinemática de llegada: la fruta llega por correo en una caja.
7. ⏳ Minijuegos, monedas y tienda de comida.
   - ✅ Frutiderrumbe: juego original de cajitas que caen, con la fresa reaccionando al lado; al perder todo se derrumba y su esqueleto se deshace hueso por hueso.
8. Personalización: sombreros, ropa, muebles. Música y pulido.

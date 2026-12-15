# Mi Frutita 🍓

Juego original de mascota virtual en 3D, con estética de consola portátil: cuidas a una fresa que vive en su casita.
Se juega en el navegador, en computadora y en iPad.

## Cómo se juega
- **Toca a la fresa** para hacerle cosquillas.
- **Mantén presionado y arrastra** para cargarla. Suéltala en la cama para que duerma o en la bañera para bañarla.
- **Toca el plato** para servir comida, **la pelota** para jugar y **el suelo** para que camine ahí.
- Sus necesidades (comida, alegría, energía, limpieza) bajan con el tiempo, incluso con el juego cerrado.

## Estructura
```
art/blender/build_assets.py   Script de Blender que modela la fresa y la casa → public/models/*.glb
public/models/                Modelos 3D exportados (glTF binario)
src/main.js                   Arranque: motor 3D, cámara, luces, bucle del juego
src/core/                     Estado y guardado, sonido, entrada (ratón / táctil)
src/pet/                      La fresa: animación y acciones (Pet), decisiones (Brain), caras (Face)
src/world/                    La casa (Room), partículas y sombreado toon
src/ui/                       Interfaz sobre el juego (Hud)
```

## Desarrollo
```bash
npm install
npm run dev        # servidor local con recarga
npm run build      # versión final en dist/
npm run assets     # regenerar modelos (requiere el módulo bpy de Blender: pip install bpy)
```

## Hoja de ruta
1. ✅ Base: casa modelada, fresa provisional que camina, come, duerme, se baña, juega y se deja cargar.
2. ⏳ Fresa final a partir de los dibujos (hoja de modelo y expresiones).
3. Más habitaciones y muebles.
4. Minijuegos y monedas.
5. Sombreros y accesorios, música y pulido.

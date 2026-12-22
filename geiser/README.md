# Géiser

Juego de puzle de acción, original e independiente de Mi Frutita. La resaca se tragó a las criaturas de la laguna:
junta tres iguales y saldrán a chorro hacia la superficie con todo lo que tengan encima.

El género (lanzar bloques hacia arriba en vez de borrarlos) viene de los puzles de Nintendo DS de los 2000.
El nombre, los personajes, los mundos, los dibujos, la música y el código son propios.

## Estilo
Imita las limitaciones de una portátil de dos pantallas de los 2000: 192 px de ancho por pantalla, 5 bits por canal,
bordes sin suavizar, degradados tramados y todos los píxeles del mismo tamaño al ampliar. En vertical las pantallas se apilan;
en horizontal se abren como un libro. No hay imágenes: todo se dibuja con código.

## Reglas
- **Trío**: tres iguales en fila o columna se vuelven espuma y levantan lo de encima.
- **Empujón en el aire**: un trío dentro de un grupo que flota le da más fuerza y sube la cadena.
- **Cadena al aterrizar**: otro trío hasta 0,7 s después de caer continúa la cadena.
- **Rebose**: una columna llena durante unos segundos acaba la partida.
- **Frasco**: los empujones lo llenan; al usarlo dura 10 s (Calma, Brío o Marea).
- **Pez globo** lanza tres columnas. **Pulpo** tiñe un tipo de criatura.
- **Duelo**: los grupos grandes mandan espuma al rival.

Modos: viaje de 12 etapas, sin fin, contrarreloj y duelo. Se puede mover en todas direcciones o solo en vertical (Ajustes).

## Código
No hay que compilar nada; solo hace falta servir la carpeta.
```bash
python3 -m http.server -d geiser 8123        # y abrir http://localhost:8123
node --test geiser/test/logic.test.mjs       # pruebas de las reglas
```
- `js/worlds.js` mundos, poderes, rivales y etapas (solo datos)
- `js/logic.js` reglas, sin gráficos
- `js/bot.js` jugador automático (rivales y portada)
- `js/pixel.js` motor de píxeles: tramado, letra de mapa de bits, ventanas y fichas
- `js/art.js` personajes y paisajes · `js/scene.js` las dos pantallas · `js/audio.js` música y efectos
- `js/main.js` menús, partidas y controles

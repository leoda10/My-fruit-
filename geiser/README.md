# Géiser

Juego de puzle de acción, original e independiente de Mi Frutita. Los dibujos se han escapado de los cuentos de una biblioteca
hundida: junta tres iguales y saldrán a chorro hacia la superficie, de vuelta a su página, con todo lo que tengan encima.

El género (lanzar bloques hacia arriba en vez de borrarlos) viene de los puzles de Nintendo DS de los 2000.
El nombre, los personajes, los textos, los dibujos, los arreglos y el código son propios. Los cuentos y las melodías son clásicos de dominio público.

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

- **Trampas**: cada cierto tiempo el villano avisa con un grito y sopla, dispara espuma, baraja, mancha, congela, acelera o gira el pozo.
- **Hielo**: una ficha helada no se mueve ni hace trío hasta que se derrite, pero se puede lanzar.

Se puede mover en todas direcciones o solo en vertical (Ajustes).

## Libros
Cada libro tiene tres capítulos (el último es un duelo), partida sin fin y contrarreloj, y su propia gravedad, fichas, villano y música.
| Libro | Villano | Música |
|---|---|---|
| Caperucita Roja | El Lobo (sopla) | Grieg, En la gruta del rey de la montaña |
| La isla del tesoro | John Silver (cañonazo) | Marinera tradicional |
| Alicia en el País de las Maravillas | La Reina de Corazones (baraja) | Offenbach, Orfeo en los infiernos |
| 20.000 leguas de viaje submarino | Capitán Nemo (tinta) | Chaikovski, El lago de los cisnes |
| La Reina de las Nieves | La Reina de las Nieves (hielo) | Chaikovski, Danza del hada de azúcar |
| Las mil y una noches | El Genio Gato (prisa) | Mozart, Marcha turca |
| El mago de Oz | La Bruja del Oeste (ciclón) | Rossini, Guillermo Tell |
| El libro sin nombre | Madame Polilla (todas) | Bach, Tocata en re menor |

En la biblioteca suena la Gymnopédie n.º 1 de Satie. La música se acelera y suma instrumentos según se llena el pozo (`Logic.pressure`).

**Dificultad** (Fácil, Difícil, Pesadilla): cambia la lluvia, el margen al rebosar, la frecuencia de las trampas, la rapidez del rival y las metas.
Cada nivel superado da más estrellas. Está ajustada con el jugador automático, no con personas.

## Código
No hay que compilar nada; solo hace falta servir la carpeta.
```bash
python3 -m http.server -d geiser 8123        # y abrir http://localhost:8123
node --test geiser/test/logic.test.mjs       # pruebas de las reglas
```
- `js/worlds.js` libros, villanos, poderes, dificultad y capítulos
- `js/logic.js` reglas y trampas, sin gráficos
- `js/bot.js` jugador automático (rivales y pistas)
- `js/pixel.js` motor de píxeles: tramado, letra de mapa de bits, ventanas y fichas · `js/icons.js` dibujos de las fichas
- `js/art.js` personajes, paisajes y tapas · `js/scene.js` las dos pantallas
- `js/music.js` partituras · `js/audio.js` instrumentos sintetizados, tensión y efectos
- `js/main.js` menús, partidas y controles

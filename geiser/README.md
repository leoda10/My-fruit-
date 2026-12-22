# Géiser

Juego de puzle de acción, original e independiente de Mi Frutita. Los dibujos se han escapado de los cuentos de una biblioteca
hundida: junta tres iguales y saldrán a chorro hacia la superficie, de vuelta a su página, con todo lo que tengan encima.

El género (lanzar bloques hacia arriba en vez de borrarlos) viene de los puzles de Nintendo DS de los 2000.
El nombre, los personajes, los textos, los dibujos, la música y el código son propios. Los cuentos son clásicos de dominio público, y las fichas
se inspiran en las láminas de sus primeras ediciones (Tenniel, Denslow, Doré, Neuville, Dulac, Rhead).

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
| Caperucita Roja | El Lobo (sopla) | De puntillas por el bosque: flauta y celesta; el lobo contesta con el fagot |
| La isla del tesoro | John Silver (cañonazo) | Mar abierto en 6/8: trompa y arpa |
| Alicia en el País de las Maravillas | La Reina de Corazones (baraja) | Vals de caja de música que cambia de tono sin avisar |
| 20.000 leguas de viaje submarino | Capitán Nemo (tinta) | Lento y hondo: vibráfono, coro y un órgano lejano |
| La Reina de las Nieves | La Reina de las Nieves (hielo) | Celesta y arpa, como nieve que cae |
| Las mil y una noches | El Genio Gato (prisa) | Oboe y arpa sobre una escala oriental |
| El mago de Oz | La Bruja del Oeste (ciclón) | Paseo de clarinete con un ciclón en medio |
| El libro sin nombre | Madame Polilla (todas) | Caja de música encantada |

## Librero
La biblioteca es un librero en 3D (`js/shelf.js`): se abren las puertas, los libros se ven de canto con su nombre y el que se toca
sale, gira y se abre. Son cajas con textura en WebGL, dibujadas a 192×256. Si el navegador no tiene WebGL, se ve de frente y sin profundidad.

## Música
Los temas son originales (`musica/temas.py`) y se graban con instrumentos muestreados del banco FluidR3 GM (Frank Wen, licencia MIT).
De cada uno hay tres versiones con los mismos compases: tranquila, tensa y desesperada. El juego pasa de una a otra en la barra de compás
según se llena el pozo (`Logic.pressure`). Al terminar el nivel la música se apaga, suena un remate corto y queda en silencio.
También calla en pausa y con la página oculta. El volumen se elige en Ajustes. Los efectos usan los mismos instrumentos y el acorde que está sonando.

Para volver a grabarla (un minuto y pico): `python3 geiser/musica/componer.py`; los requisitos están al principio del archivo.
Volumen medido: −25 LUFS la tranquila, −24 la tensa y −22 la desesperada, antes del volumen del juego.

**Dificultad** (Fácil, Difícil, Pesadilla): cambia la lluvia, el margen al rebosar, la frecuencia de las trampas, la rapidez del rival y las metas.
Cada nivel superado da más estrellas. Está ajustada con el jugador automático, no con personas.

## Código
No hay que compilar nada; solo hace falta servir la carpeta.
```bash
python3 -m http.server -d geiser 8123        # y abrir http://localhost:8123
node --test geiser/test/*.test.mjs            # pruebas de las reglas y de la música
```
- `js/worlds.js` libros, villanos, poderes, dificultad y capítulos
- `js/logic.js` reglas y trampas, sin gráficos
- `js/bot.js` jugador automático (rivales y pistas)
- `js/pixel.js` motor de píxeles: tramado, letra de mapa de bits, ventanas y fichas · `js/icons.js` dibujos de las fichas
- `js/art.js` personajes y paisajes · `js/shelf.js` librero en 3D, lomos y tapas · `js/scene.js` las dos pantallas
- `js/audio.js` música por capas de intensidad, remates y efectos · `js/partitura.js` compases y acordes (lo escribe `musica/componer.py`) · `audio/` grabaciones
- `js/main.js` menús, partidas y controles

# Géiser

Juego de puzle de acción, original e independiente de Mi Frutita. Los dibujos se han escapado de los cuentos de una biblioteca
hundida: junta tres iguales y saldrán a chorro hacia la superficie, de vuelta a su página, con todo lo que tengan encima.

El género (lanzar bloques hacia arriba en vez de borrarlos) viene de los puzles de Nintendo DS de los 2000.
El nombre, los textos, los dibujos y el código son propios. Los cuentos y sus personajes son clásicos de dominio público, dibujados aquí de nuevo
a partir de las láminas de sus primeras ediciones (Tenniel, Denslow, Doré, Neuville, Dulac, Rhead). La música es de Kevin MacLeod; los créditos están más abajo.

## Estilo
Imita las limitaciones de una portátil de dos pantallas de los 2000: 192 px de ancho por pantalla, 5 bits por canal,
bordes sin suavizar, degradados tramados y todos los píxeles del mismo tamaño al ampliar. En vertical las pantallas se apilan;
en horizontal se abren como un libro. El pozo, los menús y el librero se dibujan con código. Los cuentos van pasando, uno a uno, al teatro de cine: ya está Caperucita.

## Reglas
- **Trío**: tres iguales en fila o columna se vuelven espuma y levantan lo de encima.
- **Empujón en el aire**: un trío dentro de un grupo que flota le da más fuerza y sube la cadena.
- **Cadena al aterrizar**: otro trío hasta 0,7 s después de caer continúa la cadena.
- **Rebose**: una columna llena durante unos segundos acaba la partida.
- **Magia**: la barra del costado se llena al lanzar y encadenar. Llena, empieza el rato de magia (10 s): todo cae despacio, cada trío
  sale disparado hasta arriba al instante, los puntos se multiplican y suena su propio tema.
- **Cohete**: con dos toques seguidos se lleva toda su columna.
- **Pez globo** lanza tres columnas. **Pulpo** tiñe un tipo de criatura.
- **Duelo**: los grupos grandes mandan espuma al rival.

- **Trampas**: cada cierto tiempo el villano avisa con un grito y sopla, dispara espuma, baraja, mancha, congela, acelera o gira el pozo.
- **Hielo**: una ficha helada no se mueve ni hace trío hasta que se derrite, pero se puede lanzar.

Se puede mover en todas direcciones o solo en vertical (Ajustes).

## Libros
Cada libro tiene tres capítulos (el último es un duelo), partida sin fin y contrarreloj, y su propia gravedad, fichas, villano y música.
| Libro | Villano | En calma | Peligro | Apuro |
|---|---|---|---|---|
| Caperucita Roja | El Lobo (sopla) | *Enchanted Valley* | *The Path of the Goblin King v2* | *Hall of the Mountain King*, de Grieg |
| La isla del tesoro | John Silver (cañonazo) | *Adventures in Adventureland* | *Rynos Theme* | *Volatile Reaction* |
| Alicia en el País de las Maravillas | La Reina de Corazones (baraja) | *Dreamy Flashback* | *Scheming Weasel (faster version)* | *Run Amok* |
| 20.000 leguas de viaje submarino | El Pulpo Gigante (tinta) | *Aquarium*, de Saint-Saëns | *River of Io* | *The Descent* |
| La Reina de las Nieves | La Reina de las Nieves (hielo) | *Frost Waltz* | *The Snow Queen* | *Darkling* |
| Las mil y una noches | El Genio de la Vasija (prisa) | *Mystery Bazaar* | *Ibn Al-Noor* | *Exotic Battle* |
| El mago de Oz | La Bruja del Oeste (ciclón) | *Teddy Bear Waltz* | *Evil March* | *Witch Hunt* |
| El libro sin nombre | Madame Polilla (todas) | *Fairytale Waltz* | *Danse Macabre*, de Saint-Saëns | *Danse Macabre*, el final |

En la biblioteca suena la *Danza del hada de azúcar* de Chaikovski; en el rato de magia, el *Divertimento K. 131* de Mozart; al ganar, el final de
*Evening Melodrama*, y al perder, el de *Peaceful Desolation*.

El pozo empieza vacío y las primeras fichas llegan deprisa. Todos los libros y capítulos están abiertos desde el principio.

## Teatro de cine
En Caperucita, la pantalla del cuento es una escena de cine en tiempo real (`js/cineteatro.js`). Los siete personajes están modelados, vestidos, pintados,
con esqueleto y animados en Blender, y el juego los mueve con su propio motor WebGL 2 (`js/cine.js`): piel con luz por debajo, pelaje de verdad, tela y cuero con trama,
sombras, y ropa, trenzas, orejas y colas con inercia. Pestañean, se miran entre ellos y siguen con la vista los grupos que salen disparados.
El bosque se rinde en Blender (Cycles) desde la misma cámara en tres versiones: en calma, en el final feliz y de noche. El juego pasa de una a otra según vaya la partida.
Si el aparato va justo, baja solo la resolución y las capas de pelo. Sin WebGL 2, sale el teatrillo de papel.

| Archivo | Qué hace |
|---|---|
| `blender/taller.py` | modelar con volúmenes, materiales, huesos y ojos |
| `blender/caperucita.py` | los siete personajes |
| `blender/anima.py` | los gestos: poses clave, ciclos de andar y brazos y piernas que llegan a su sitio |
| `blender/bosque.py CARPETA` | el decorado (`cine/caperucita-*.webp` y `cine/caperucita.json`) |
| `blender/exporta.py CARPETA nombre…` | lleva un personaje al juego (`cine/nombre.bin`) |
| `blender/mira.py`, `blender/tira.py` | una foto o una tira de cuadros para revisar |

Hace falta Blender 5 como módulo de Python (`pip install bpy numpy scipy pillow scikit-image`).

## Teatrillo de papel
Los otros siete cuentos siguen en el teatrillo. La otra pantalla es un libro desplegable en 3D con los personajes del cuento (`js/teatro.js`). Si la partida va bien se les van uniendo amigos
y sale el sol; si el pozo se llena, se hace de noche, se asustan y el villano crece. Cada capítulo tiene final bueno y final malo, contado
en una cinta de texto (`js/cuentos.js`): en Caperucita llegan los animales del bosque y la abuela sale a abrazarla.

## Personajes
Cada personaje es un muñeco articulado (`js/muneco.js`, `js/bichos.js`, `js/reparto.js`) que se dibuja fotograma a fotograma, como en la animación clásica:
anticipación, arco, estirar y encoger, y ropa y pelo que llegan tarde. Al abrir el cuento se dibujan entre 28 y 58 fotogramas por personaje y luego se pasan en orden, sin interpolar.
Parpadean, saludan, celebran los lanzamientos, se asustan con las trampas y caen o bailan según el final.

## Librero
La biblioteca es un armario en 3D (`js/shelf.js`): se abren las puertas y los ocho libros flotan en corro. Con las flechas (o arrastrando) pasa el siguiente,
y el que se elige se acerca y se abre. El librero y el teatrillo usan el mismo motor WebGL propio (`js/gl.js`), dibujado al doble o triple de la resolución de la consola.
Si el navegador no tiene WebGL, se ven de frente y sin profundidad.

## Música
Toda la música es de **Kevin MacLeod** ([incompetech.com](https://incompetech.com)), con licencia
[Creative Commons Atribución 4.0](https://creativecommons.org/licenses/by/4.0/). La *Dance of the Sugar Plum Fairy* se tomó de
[Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Tchaikovsky_-_Dance_of_the_Sugar_Plum_Fairy_-_The_Nutcracker.ogg), con licencia
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Está recortada para que se repita, con el volumen igualado y alguna pieza un poco más rápida.
En el juego se cita en Ajustes, «Quién toca».

Funciona como en el cine: cada cuento tiene su tema de calma y, cuando el pozo sube (`Logic.pressure`), entra el del villano con un redoble de timbal,
justo en un pulso; si baja el peligro, vuelve el de calma por donde iba. El rato de magia tiene su propio tema. Al terminar el nivel la música se apaga,
suena un remate corto y queda en silencio. También calla en pausa y con la página oculta. El volumen se elige en Ajustes.

`musica/grabaciones.py` prepara las piezas que se eligen en `musica/temas.json`: busca dos momentos casi iguales para cerrar el bucle sin costura, y detecta
los pulsos y los acordes para que los efectos del juego caigan a compás y en armonía. Volumen medido: −23,5 LUFS en calma, −22 en peligro y −21 en apuro.

Los efectos usan notas sueltas de instrumentos (`musica/efectos.py`, `musica/orquesta.py`): muestras de [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE),
de Versilian Studios y Sam Gossner (CC0). La celesta sale de FluidR3 GM, de Frank Wen (MIT).

**Dificultad** (Fácil, Difícil, Pesadilla): cambia la lluvia, el margen al rebosar, la frecuencia de las trampas, la rapidez del rival y las metas.
Cada nivel superado da más estrellas. Está ajustada con el jugador automático, no con personas.

## Código
No hay que compilar nada; solo hace falta servir la carpeta.
```bash
python3 -m http.server -d geiser 8123        # y abrir http://localhost:8123
node --test geiser/test/*.test.mjs            # pruebas de las reglas, los cuentos y la música
```
- `js/worlds.js` libros, villanos, poderes, dificultad y capítulos
- `js/logic.js` reglas y trampas, sin gráficos
- `js/bot.js` jugador automático (rivales y pistas)
- `js/pixel.js` motor de píxeles: tramado, letra de mapa de bits, ventanas y fichas · `js/icons.js` dibujos de las fichas
- `js/gl.js` motor 3D · `js/teatro.js` libro desplegable · `js/reparto.js` personajes · `js/decorado.js` decorados · `js/trazo.js` trazo y sombreado de los dibujos
- `js/cuentos.js` reparto, guion y narrador de cada cuento · `js/shelf.js` librero en 3D, lomos y tapas · `js/scene.js` las dos pantallas · `js/art.js` retratos y papel
- `js/audio.js` música, remates y efectos · `js/partitura.js` pulsos y acordes (lo escribe `musica/grabaciones.py`) · `js/creditos.js` créditos · `audio/` grabaciones
- `js/main.js` menús, partidas y controles

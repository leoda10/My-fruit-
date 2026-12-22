# Géiser

Juego de puzle de acción, original e independiente de Mi Frutita. Los dibujos se han escapado de los cuentos de una biblioteca
hundida: junta tres iguales y saldrán a chorro hacia la superficie, de vuelta a su página, con todo lo que tengan encima.

El género (lanzar bloques hacia arriba en vez de borrarlos) viene de los puzles de Nintendo DS de los 2000.
El nombre, los textos, los dibujos y el código son propios. Los cuentos y sus personajes son clásicos de dominio público, dibujados aquí de nuevo
a partir de las láminas de sus primeras ediciones (Tenniel, Denslow, Doré, Neuville, Dulac, Rhead). La música es de Kevin MacLeod; los créditos están más abajo.

## Estilo
Imita las limitaciones de una portátil de dos pantallas de los 2000: 192 px de ancho por pantalla, 5 bits por canal,
bordes sin suavizar, degradados tramados y todos los píxeles del mismo tamaño al ampliar. En vertical las pantallas se apilan;
en horizontal se abren como un libro. El pozo, los menús y el librero se dibujan con código. En el libro de Caperucita, ella misma te mira jugar.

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

## Caperucita te mira jugar
En su libro ya no hay teatro: está ella sola, de adolescente, en 3D con acabado de anime y sobre fondo blanco, mirando la partida (`js/compania.js`).

- **Sigue el juego con los ojos.** Mira la ficha que llevas, lo que acaba de encenderse o la columna más alta, y de vez en cuando te mira a ti.
- **Ánimo.** El miedo sube y baja poco a poco con lo lleno que está el pozo (`Logic.pressure`) y cambia su cara y su postura: tranquila, se retuerce las manos, se muerde las uñas, manos a las mejillas. El gozo sube con cada jugada.
- **Reacciones.** Saltan con lo que pasa y crecen con el tamaño de la jugada: asiente, cierra el puño, aplaude, se ríe o salta con los brazos en alto. También se asusta con las trampas, señala, grita, se tapa los ojos y espía, se esconde en la capucha, suspira de alivio, celebra si ganas y llora y luego te anima si pierdes.
- **Signos de manga.** Ojos de risa, gota de sudor, rubor a rayas, sombra azul en la frente, lágrimas, estrellas y rayas de susto.

`js/cine.js` es el motor (WebGL 2): 38 formas de la cara, esqueleto con muelles para el pelo y la capa, dos tonos planos, contorno de tinta y ojos pintados. Si el aparato no puede con ella, sale el teatrillo de papel.

| Archivo | Para qué |
|---|---|
| `blender/taller.py` | modelar con volúmenes, materiales y huesos |
| `blender/joven.py` | ella: cara y sus formas, pelo a mechones, manos, ropa |
| `blender/actuacion.py` | sus 24 gestos: cuerpo, manos y cara |
| `blender/anima.py` | pasa las poses a huesos: brazos y manos que llegan a su sitio, también a la cara |
| `blender/exporta.py CARPETA` | la lleva al juego (`cine/joven.bin`) |

Hace falta Blender 5 como módulo de Python (`pip install bpy numpy scipy pillow scikit-image`).

## Teatrillo de papel
Los otros siete cuentos siguen en el teatrillo. La otra pantalla es un libro desplegable en 3D con los personajes del cuento (`js/teatro.js`). Si la partida va bien se les van uniendo amigos
y sale el sol; si el pozo se llena, se hace de noche, se asustan y el villano crece. Cada capítulo tiene final bueno y final malo, contado
en una cinta de texto (`js/cuentos.js`).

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
node --test geiser/test/*.test.mjs            # pruebas de las reglas, los cuentos, la música y Caperucita
```
- `js/worlds.js` libros, villanos, poderes, dificultad y capítulos
- `js/logic.js` reglas y trampas, sin gráficos
- `js/bot.js` jugador automático (rivales y pistas)
- `js/pixel.js` motor de píxeles: tramado, letra de mapa de bits, ventanas y fichas · `js/icons.js` dibujos de las fichas
- `js/compania.js` Caperucita mirando la partida · `js/cine.js` el motor que la dibuja
- `js/gl.js` motor 3D del librero y del teatrillo · `js/teatro.js` libro desplegable · `js/reparto.js` personajes · `js/decorado.js` decorados · `js/trazo.js` trazo y sombreado de los dibujos
- `js/cuentos.js` reparto, guion y narrador de cada cuento · `js/shelf.js` librero en 3D, lomos y tapas · `js/scene.js` las dos pantallas · `js/art.js` retratos y papel
- `js/audio.js` música, remates y efectos · `js/partitura.js` pulsos y acordes (lo escribe `musica/grabaciones.py`) · `js/creditos.js` créditos · `audio/` grabaciones
- `js/main.js` menús, partidas y controles

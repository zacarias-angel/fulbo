# Diseño de juego

## Experiencia
Menú -> instrucciones breves -> calibración si corresponde -> cuenta regresiva 3-2-1 -> carrera -> resultados -> reinicio. Objetivo: recorrer la mayor distancia con pelota, esquivar rivales y sumar puntos. Duración inicial 90 s; recambio objetivo 20 s.

## Reglas propuestas (ajustables)
Tres carriles; carrera automática; izquierda/derecha mueve un carril con regate coordinado de 0,72 s. Salto de 1 s con sombrerito, elevación y recepción de pelota. Los defensores avanzan corriendo; algunos anuncian una barrida con aro rojo y marcador, se deslizan y levantan césped. Se evitan lateralmente o con salto suficientemente alto. Monedas +10, regate exitoso +50, sombrerito sobre un rival +100, distancia +1 por metro. Energía inicial 3; choque resta 1, breve invulnerabilidad y reducción temporal de velocidad; cero energía termina partida. No penalizar dos veces el mismo obstáculo. Dificultad progresiva por velocidad y densidad, con filas espaciadas para permitir maniobras completas. Otros powerups pendientes.

### Ampliación de progresión y obstáculos
Cinco niveles cada 20 s de tiempo jugado; velocidad inicial 18 y máxima 32. Intervalos base de 2,6 / 1,85 / 1,15 / 0,95 / 0,82 s, con espacio extra según los cambios de carril necesarios. Desde nivel 3 se añaden filas dobles mixtas de rivales/vallas: siempre quedan uno o dos carriles libres, y los cambios de dos carriles disponen de al menos 1,72 s. Primer encuentro a unos 2,8 s de carrera, después de la cuenta regresiva. Desde nivel 2, barreras de tiro libre con dos personas en carriles contiguos y un carril libre, sin cartel superpuesto; se mantienen las vallas actuales y se evita repetir la formación en filas consecutivas. La formación humana cuenta como un único choque/regate.

Relojes coleccionables de +5 s, presentes en la ruta libre después de los primeros 12 s y separados al menos siete filas y 14 s entre generaciones. Amplían la partida real hasta un máximo total de 10 min. La progresión depende del tiempo jugado, no del tiempo restante, por lo que un reloj no reduce el nivel. Pausa congela temporizador y efectos; reiniciar borra los segundos extra y el nivel.

## Controles
Teclado: flechas/A-D, espacio para salto, Escape pausa. Táctil: swipe horizontal y arriba. Corporal: inclinación lateral relativa al centro calibrado; elevar brazos para salto virtual. Evitar desplazamientos físicos amplios y patadas reales. Mostrar guía de posición y estado de tracking.

## Arte
Arcade deportivo, contorno negro cerrado, colores verde, azul, amarillo y blanco. Tótem 1080x1920 lógico; layout adaptable. Mundo 3D con segmentos de césped, líneas, tribunas y vallas patrocinables. Cámara detrás del personaje, perspectiva estable. Personaje Mixamo con materiales coherentes; pelota independiente. Sin marcas reales sin permiso.

## Assets UI
- atlas_buttons.png: objetivo 1024x1024, 2x4, celdas 512x256, margen 32.
- atlas_icons.png: 1024x1024, 4x4, celdas 256, contenido máximo 192.
- atlas_panels.png: preferir 2046x2046 para 3x3 exacto de 682; si ya se generó 2048, usar límites enteros medidos (0,682,1365,2048) o recortar tras inspección. No deformar sprites.
- Fondos menu, preparation, results: independientes, opacos, 1080x1920 objetivo.
- Atlas RGBA real, sin sombras, sin texto, sin mockups, sprites aislados, contornos negros definidos. Verificar dimensiones reales y alfa antes de cortar. Manifest JSON con rectángulos x/y/w/h, padding y bordes 9-slice medidos, no inventados.

## HUD
Tiempo, puntos, distancia, energía; indicadores de regate y colisión. Resultados con puntuación y botón volver a jugar. Textos por código. Personalización de colores, logos y vallas; ranking y premios fuera del MVP inicial.

Indicador de control aéreo durante el sombrerito, halo y estela en pelota, feedback +100 al superar rivales por arriba y contador de sombreritos en resultados. Destello periférico y vibración leve de cámara en impactos.

Rachas sin multiplicador, escapes ajustados, números de recompensa flotantes y mensajes compactos junto al HUD. Flujo visual del campo mediante franjas de césped, marcas de cancha y estelas periféricas. Impacto con pausa de 45 ms, recepción con respuesta leve de cámara y sonidos sintéticos de acciones/recompensas. Botón de silencio; modo de movimiento reducido respetado.

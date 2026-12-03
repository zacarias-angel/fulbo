# Diseño de juego

## Experiencia
Menú -> instrucciones breves -> calibración si corresponde -> cuenta regresiva 3-2-1 -> carrera -> resultados -> reinicio. Objetivo: recorrer la mayor distancia con pelota, esquivar rivales y sumar puntos. Duración inicial 90 s; recambio objetivo 20 s.

## Reglas propuestas (ajustables)
Tres carriles; carrera automática; izquierda/derecha mueve un carril; salto supera obstáculos bajos. Defensores se esquivan lateralmente. Monedas +10, regate exitoso +50, distancia +1 por metro. Energía inicial 3; choque resta 1, breve invulnerabilidad y reducción temporal de velocidad; cero energía termina partida. No penalizar dos veces el mismo obstáculo. Dificultad progresiva por velocidad y densidad, sin patrones imposibles. No incluir barrida ni powerups en MVP salvo validación posterior.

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

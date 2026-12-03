# Bitácora diaria

## 2026-12-03 — Inicio
- Definido Football Rush como infinite runner de fútbol para eventos.
- Usuario confirmó uso de modelo Mixamo y generación de assets UI.
- Stack y arquitectura propuestos; control desacoplado para evitar dependencia del tracking de manos.
- Documentación inicial creada. No hay código, modelos ni imágenes integrados todavía.
- Próximo paso: escena 3D local con tres carriles, teclado y modelo provisional; luego integrar GLB y atlas reales.

## Plantilla diaria
Fecha / objetivo / avances / pruebas / decisiones / bloqueos / próximo paso.

## 2026-12-03 — MVP web y assets reales
- Leídos README, arquitectura, diseño, seguridad, checklist, bitácora e incidencias.
- Implementados React + TypeScript + Vite, Three.js y servidor Express local con configuración validada.
- Integrados los tres fondos, botones e icono de trofeo del atlas; verificados PNG y transparencia real. Dimensiones reales: atlas 1254×1254, fondos 941×1672.
- Convertido Soccer Spin.fbx a GLB con sus texturas; un clip original útil de 1,27 s. Clips provisionales generados sobre el rig para carrera, salto, esquivas y tropiezo, con transiciones.
- Generadas texturas de césped seamless y valla deportiva; pelota independiente con textura local.
- Juego funcional: teclado, swipe y botones táctiles, cuenta atrás, pausa por pérdida de foco, tres carriles, monedas, vallas, defensores, energía, distancia, puntuación, resultados y reinicio.
- Pruebas: seis tests de simulación y prueba Chromium de menú→instrucciones→carrera→pausa→resultados→reinicio. Capturas revisadas en formatos 540×960 y 390×844.
- Build TypeScript/Vite correcto, smoke test también contra Express sirviendo `dist`, y `npm audit` sin vulnerabilidades conocidas.
- Pendiente descargar animaciones reales de Mixamo con sesión Adobe, revisar movimientos finales, body tracking y validación en hardware del evento.

## 2026-12-03 — Corrección de la animación original
- Usuario detectó brazos cruzados y que no se reproducía la animación descargada.
- Eliminada la generación procedural de carrera, salto, esquivas y tropiezo. Eliminada la reconstrucción de pose del modelo durante la conversión.
- Soccer Spin original se reproduce durante el juego a velocidad original. Las acciones sin clip adicional mantienen esa animación y usan el desplazamiento del motor.
- GLB regenerado y comparado contra el FBX: misma duración, 53 pistas, 3114 muestras de vértices en seis instantes y error máximo inferior a 0,00001 unidades. Captura de la secuencia original revisada.

## 2026-12-03 — Carrera Jogging y esquiva puntual
- Usuario aportó Jogging.fbx y aclaró que Soccer Spin se usa únicamente al cambiar de carril.
- Integrado Jogging original (2,57 s, 53 pistas) como bucle de carrera. Soccer Spin se reproduce una vez por cambio lateral y vuelve a Jogging mediante crossfade.
- Verificado el mapeo de los nodos animados del FBX, incluidos helpers con nombres repetidos. Ambos clips conservan sus poses originales en el GLB.
- Bloqueado root motion horizontal en ejecución; conservados los movimientos verticales y rotaciones. Pruebas de cambios a ambos lados, esquiva repetida, retorno, pausa y reinicio.

## 2026-12-03 — Ajuste de ritmo de esquiva y pelota
- Recortada la esquiva a los frames 8–32 del clip original (30 FPS) y comprimida a 0,32 s, sincronizada con el cambio de carril. Crossfade de 0,055 s; retorno a Jogging antes de que quede girando en el carril nuevo.
- Rodado de pelota reducido y calculado con la distancia real del paso de simulación. Añadida rotación lateral por desplazamiento; pausa y reinicio detienen/restablecen su orientación.
- Verificación del controlador real: retorno a Jogging dentro de 0,35 s, ambos lados, reinicio de esquiva, límites, pausa y velocidad de pelota. Build TypeScript/Vite correcto.

## 2026-12-03 — Regate coordinado con los pies
- Tras revisar las cuatro capturas del usuario, sustituida la aceleración de 0,32 s por una secuencia compartida de 0,72 s: preparación, desplazamiento suavizado, control y recuperación.
- Eliminado el desplazamiento lateral exponencial inmediato. La simulación y la animación usan el mismo progreso; las colisiones siguen la posición efectiva. Entradas adicionales quedan en cola sin reiniciar la pose.
- Pelota guiada por las posiciones reales de los pies animados, con arrastre, liberación y amortiguación; menor tamaño, cercana al suelo y con rotación por desplazamiento.
- Unificado el reloj de animación/pelota con el de simulación. Ajustada la separación mínima de filas a 1,8 s para admitir dos maniobras completas.
- Ocho pruebas de simulación y prueba de movimiento real con secuencia visual y métricas de continuidad/contacto. Material de revisión en `artifacts/dribble-sequence.png` y `dribble-verification.json`.

## 2026-12-03 — Rivales vivos, barridas y sombrerito
- Sustituidos los defensores rígidos por futbolistas arcade articulados, con carrera y avance propio. Parte de ellos avisa y ejecuta barrida con pierna extendida, marcas y césped levantado.
- Añadido sombrerito al salto: gesto de elevación/equilibrio sobre el rig actual, arco por encima de la cabeza, halo, estela, backspin y recepción amortiguada. Superar un rival por arriba suma +100 y cuenta en resultados.
- Efectos de monedas, regates, impactos, lanzamiento y aterrizaje con partículas y ondas reutilizables. Destello periférico y cámara breve al chocar.
- Once tests de simulación aprobados. Prueba real de rivales, barrida, arco/recepción, puntuación, pausa y doce reinicios con materiales reutilizados. Revisada la secuencia visual en `artifacts/sombrerito-sequence.png`.

## 2026-12-03 — Dificultad progresiva, relojes y barreras humanas
- Añadidos cinco niveles cada 20 s, aumento continuo de velocidad, mayor presencia de barridas/rivales y reducción progresiva del intervalo entre encuentros.
- Relojes de +5 s que extienden el tiempo real de partida, con límite total de 600 s, HUD y partículas, pausa y reinicio. Resultados incluye relojes, segundos extra y nivel.
- Conservadas las vallas amarillas e incorporadas barreras de tiro libre de dos personas en dos carriles contiguos, con aviso del carril libre y colisión única de la formación.
- Planificación por tiempo de llegada para combinar obstáculos estáticos y rivales en movimiento sin cerrar las rutas; pickups alineados con la llegada de su fila.
- Diecisiete tests de lógica aprobados, incluyendo 60 recorridos simulados con controles y dos rangos de velocidad. Prueba de navegador de barrera, valla, reloj, +5 s real, pausa, resultados y reinicio; capturas en `artifacts/`.

## 2026-12-03 — Ritmo cercano y game feel
- Velocidad inicial/máxima elevadas a 18/32. Primera fila a 0,45 s; primer encuentro en torno a 2,8 s de carrera. Anticipación reducida de unos 7 s a 2,35–2,6 s, con rutas y orden de llegada conservados.
- Eliminado el cartel de barrera humana. Añadidas franjas de césped, líneas de cancha, estelas periféricas y polvo de pisadas para reforzar el avance.
- Respuesta de cámara suave, impacto de 45 ms, etiquetas de recompensa reutilizables, pulsos de HUD, rachas y escapes ajustados sin alterar los puntos base.
- Audio sintético local con control de silencio, pausa y límite de voces. Movimiento reducido comprobado para cámara, estelas y CSS.
- Veinte pruebas de lógica aprobadas, incluidas 60 rutas y 40 semillas de llegada temprana. Pruebas de navegador de sonido/controles, feedback, impacto y movimiento reducido; capturas en `artifacts/game-feel*.png`.

## 2026-12-03 — Mayor densidad desde nivel 3
- Sustituida la separación universal de unos 2 s por intervalos base de 2,6 / 1,85 / 1,15 / 0,95 / 0,82 s. El espacio extra se calcula por la maniobra necesaria, manteniendo al menos 1,72 s para dos cambios de carril.
- Añadidas filas dobles mixtas de vallas/rivales en niveles 3–5, sincronizadas en su llegada y con corredor libre compartido. Se mantienen las barreras humanas y las vallas anteriores.
- Cooldown de relojes de 14 s entre generaciones para compensar el mayor número de filas.
- Veintidós tests aprobados. Medición en 20 recorridos: nivel 3 promedia 17,4 filas y 23,95 obstáculos por cada 20 s; nivel 5, 19,45 filas y 32,75 obstáculos. Hasta seis obstáculos visibles. Rutas sin salto verificadas en 60 recorridos.
- Revisada secuencia de nivel 3 generada por el juego y reproducción con controles: `artifacts/density-level-3.png`, `density-sequence.png` y `density-verification.json`.

## 2026-12-03 — El antiguo nivel 4 pasa a ser el nivel 1
- Tras la aclaración del usuario, trasladado el perfil completo del antiguo nivel 4 al inicio: intervalo 0,95 s, filas dobles al 50 %, barreras humanas, frecuencia de barridas y velocidad inicial 26,4.
- Nueva progresión: intervalos 0,95 / 0,82 / 0,74 / 0,68 / 0,62 s, dobles al 50 / 65 / 76 / 86 / 94 %, velocidad hasta 40. Se mantiene el margen necesario para cruzar carriles.
- Anticipación de 2–2,2 s y primera generación a 0,45 s, con relojes y reinicio sin cambios de reglas.
- Veintitrés tests aprobados, incluido un contrato explícito del perfil inicial. En 20 recorridos: 27,8 obstáculos en los primeros 20 s y 32,9 / 35,8 / 37,75 / 39,75 en los niveles posteriores; el tramo inicial estable equivale a unos 30,9 obstáculos por 20 s.
- Prueba visual de nivel 1 con al menos cuatro obstáculos y reproducción sin perder energía; captura `artifacts/density-level-1.png`.

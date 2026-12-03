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

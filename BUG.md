# Registro de bugs

MVP implementado y probado en Chromium. No hay fallos bloqueantes abiertos verificados en esa prueba; quedan validaciones de evento y calidad de animación pendientes.

## Corregidos durante implementación
- B01: personaje recortado en carriles laterales. Cámara alejada y capturas revisadas.
- B02: pose inicial del FBX correspondía al regate y deformaba la carrera procedural. Restablecida bind pose antes de generar los clips.
- B03: dimensiones del preview distintas al PNG real. Recortes remapeados a 1254×1254 y registrados en manifests.

## Pendientes conocidos
- A01: salto/sombrerito implementado mediante capa de pose y trayectoria; un clip de captura específico y el tropiezo completo pueden mejorar el acabado. Carrera Jogging y esquiva Soccer Spin originales ya integradas.
- A02: paneles HUD originales importados; manifest de recortes y 9-slice de paneles todavía pendiente.
- A03: rendimiento en tótem, 30 sesiones seguidas y control corporal sin verificar.

## Riesgos a validar (no son incidencias confirmadas)
- R01: pérdida de tracking durante movimientos rápidos; probar Pose, confianza y fallback.
- R02: root motion duplicado en Mixamo; usar clips in place y controlar posición por motor.
- R03: colisiones omitidas entre fotogramas; usar barrido.
- R04: atlas con alfa simulado o cuadrícula irregular; inspeccionar antes de recortar.
- R05: patrones imposibles a velocidad alta; validar ruta alcanzable.
- R06: cámara bloqueada en LAN HTTP; usar HTTPS confiable o localhost.

## Plantilla de incidencia
ID / fecha / versión / severidad / estado / entorno / pasos de reproducción / esperado / observado / evidencia / causa / solución / prueba de regresión.

## B04 — Brazos cruzados y animación distinta a la descargada — CORREGIDO
- Causa: se generaban y reproducían clips procedurales de carrera/esquiva con rotaciones de brazos incorrectas; el clip original se reservaba para resultados.
- Solución: retirados todos los clips esqueléticos generados. Conversión del FBX sin reconstruir su pose; Soccer Spin original ahora se reproduce durante el juego.
- Verificación: 3114 muestras de vértices deformados en seis instantes, 53 pistas y duración idénticas al FBX. Error máximo FBX/GLB inferior a 0,00001 unidades del modelo. Secuencia visual revisada en `artifacts/original-animation.png`.

## B05 — Soccer Spin se reproducía como carrera continua — CORREGIDO
- Aclaración del usuario: Soccer Spin es solo para esquivar lateralmente; Jogging.fbx es la carrera.
- Solución: Jogging en bucle, Soccer Spin en LoopOnce en cambios de carril y retorno con crossfade. Permite reiniciar la esquiva ante otro cambio y no se dispara al pulsar contra un límite.
- Bloqueado el desplazamiento horizontal de la raíz para mantener el personaje alineado con los carriles y la pelota. Conservadas las rotaciones originales de ambos clips.
- Verificación: comparación contra ambos FBX y prueba del controlador real para ambos lados, retorno, pausa, cambios rápidos y reinicio.

## B06 — Esquiva tardía y pelota girando demasiado rápido — CORREGIDO
- Causa: se reproducía el giro completo de 1,27 s mientras el cambio lateral se completaba en unas décimas; la pelota calculaba rotación física completa a velocidad de runner.
- Solución: recorte visual de frames 8–32 a 30 FPS y reproducción en 0,32 s, retorno anticipado con crossfade corto. Pelota con giro frontal reducido al 14 %, límite angular y rotación ligada al desplazamiento real, también lateralmente.
- Verificación: `npm run test:motion` comprueba retorno a carrera dentro de 0,35 s, rotación reducida, ausencia de giro sin avance y pausa; build correcto.

## B07 — Cambio lateral abrupto y pelota sin acompañar los pies — CORREGIDO
- Las capturas mostraron que el ajuste B06 aceleraba demasiado el clip y mantenía la pelota a un offset fijo. Ese ajuste queda sustituido por esta coordinación.
- Nueva línea temporal de 0,72 s para pose y viaje lateral, preparación antes de desplazarse y mezclas más amplias. Las entradas consecutivas se encolan.
- Control de pelota con referencias de los pies, trayectoria independiente, amortiguación y asistencia de separación del calzado. Rotación desde su desplazamiento efectivo.
- Pruebas de continuidad por paso, contacto próximo a pies, pausa, entradas en cola, colisiones durante el traslado y ausencia de avance extra por renderizar. Secuencia de ocho instantes revisada en `artifacts/dribble-sequence.png`.

## B08 — Encuentros demasiado lejanos y cartel que tapa el campo — CORREGIDO
- Causa: el planificador conservaba el largo tiempo de viaje inicial de la referencia de 85 unidades; subir velocidad no eliminaba esa espera.
- Solución: anticipación de 2,35 s/2,6 s para filas normales/humanas, primera aparición a 0,45 s y velocidades 18→32. Retirado el mensaje de barrera humana.
- Verificación: primer encuentro inferior a 3,1 s en 40 semillas, anticipación posterior acotada y rutas sin salto en 60 recorridos a dos velocidades máximas. Añadidos game feel audiovisual, silencio y modo de movimiento reducido verificados en navegador.

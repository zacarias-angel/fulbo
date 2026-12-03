# Arquitectura

## Estructura propuesta
```text
football-rush/
  client/src/
    app/             # React, pantallas y estado de sesión
    game/            # loop, reglas, colisiones, puntuación
    world/           # segmentos, carriles, spawn y pooling
    character/       # modelo, AnimationMixer, pelota
    input/           # keyboard, touch, pose
    ui/              # atlas, HUD, Canvas opcional
    diagnostics/     # FPS, latencia, confianza
  client/public/assets/
    ui/ backgrounds/ characters/ environment/ audio/
  server/src/        # configuración, sesiones, resultados
  tests/
```

## Flujo
Adaptador de entrada -> cola de acciones -> simulación -> estado -> render Three.js / HUD React. Node sirve build y API local. No enviar fotogramas al servidor. WebSocket no necesario para MVP individual.

## Contratos
`InputAction`: tipo LEFT, RIGHT, JUMP, SLIDE (reservado), PAUSE; timestamp monotónico; source; confidence opcional. Un evento por gesto, no por fotograma. `GameState`: phase, lane, distance, score, remainingMs, speed, energy, seed. Fases MENU, CALIBRATION (solo corporal), COUNTDOWN, RUNNING, PAUSED, RESULTS.

## Simulación
Paso fijo inicial 1/60 s con acumulador y límite de recuperación; render con requestAnimationFrame. Pausar al perder foco; evitar saltos temporales. Segmentos reciclables y object pooling. Carriles parametrizables, transición lateral interpolada, salto con curva vertical. Colisiones con volúmenes simples y barrido entre posiciones previas y actuales. Spawn por semilla; validar que siempre exista una ruta alcanzable según velocidad y cooldown. Limitar objetos y draw calls.

## Mixamo
Importar FBX de personaje con skin y animaciones compatibles del mismo rig (idle, run in place, jump, dodge izquierda/derecha, stumble si existe). Convertir en Blender a GLB, revisar escala, ejes, materiales, clips y root motion. GLTFLoader + AnimationMixer, crossfade, acciones one-shot y retorno a run. El motor controla posición; evitar doble desplazamiento por root motion. Pelota independiente, animación de rodado y posición relativa al jugador. No asumir que Mixamo incluye animaciones de regate específicas: validar o adaptar clips. Revisar licencia de uso comercial y no redistribuir archivos fuente como producto independiente.

## Control corporal
Pose Landmarker: 33 puntos; usar hombros, cadera, rodillas y tobillos. Calibrar centro y ancho de hombros; normalizar desplazamiento lateral; histéresis, rearme, suavizado moderado y cooldown. Salto mediante gesto de brazos configurable para evitar saltos físicos. Bloquear cambio de participante durante sesión; si confianza cae, no emitir acciones y pausar tras pérdida sostenida. Medir latencia y falsos positivos; probar con iluminación real. Adaptador intercambiable para sensores futuros.

## Rivales, trucos y efectos implementados
`Item` incluye aproximación, tipo de entrada y tiempo de barrida. La simulación controla avance, inicio de barrida, altura de colisión y recompensa de sombrerito. Eventos visuales con id creciente se mantienen en un buffer de 64 entradas; el render los consume una sola vez.

`world/Opponent.ts` construye rivales articulados con geometrías/materiales compartidos y estado visual derivado del reloj de simulación. El pool conserva los actores entre filas/partidas. `character/AirTrickPose.ts` superpone el gesto aéreo mediante orientaciones globales sobre el rig importado; `Dribble.ts` controla arco y recepción de pelota. `world/ArcadeEffects.ts` mantiene partículas, ondas y estela con capacidades fijas, y libera sus recursos al desmontar la escena. Pausa y reinicio afectan también a poses, partículas, cámara y trayectoria aérea.

## Progresión y planificación de filas
`game/balance.ts` reúne niveles, frecuencia de relojes, probabilidad de barreras humanas y mínimos de separación. El tiempo transcurrido de simulación se mantiene monotónico; `timeLimit` combina duración inicial y segundos extra, limitado a 600 s. Recoger un reloj cambia el límite de la sesión sin modificar el reloj usado por animaciones/dificultad.

Cada fila lleva `rowId`, `safeLane` y tiempos previstos de llegada. El planificador integra la velocidad creciente y la recuperación de impactos y considera la aproximación propia de los rivales. Una fila posterior no adelanta a una anterior en una ruta sin impactos. Los pickups se programan por su tiempo de llegada, no por la distancia inicial del rival móvil.

Desde nivel 1 una fila puede contener dos obstáculos independientes sincronizados por `arrivalAt`. El perfil inicial se fija al antiguo nivel 4 (incluidas velocidad, probabilidades y comportamiento del corredor), y escala desde esa base. Su unión de carriles bloqueados deja un corredor compartido. `encounterGap` combina el intervalo de dificultad con el coste de pasar del corredor previo al nuevo (0,72 s por carril + 0,28 s), y `nextSpawnGap` utiliza ese intervalo efectivo. Esto permite secuencias densas sin reservar dos segundos para filas que no necesitan cruzar dos carriles. Los relojes añaden un cooldown temporal de 14 s además del espaciado por filas.

`wall` es un único obstáculo lógico con dos actores y un volumen lateral continuo; evita dobles impactos/recompensas. `clock` es un pickup de recogida única, con su propio pool y feedback. Las vallas `barrier` y los rivales `defender` conservan sus tipos y visuales.

## Respuesta audiovisual
El generador utiliza anticipación temporal de 2/2,2 s y primera generación a 0,45 s, manteniendo el orden/separación de encuentros. La cámara, las marcas instanciadas del campo, las partículas y la cadencia usan el reloj de simulación. El loop introduce 45 ms de hitstop tras un impacto y descarta el acumulador de ese intervalo para evitar una aceleración posterior.

`GameAudio.ts` procesa los mismos eventos visuales: contexto creado al gesto del usuario, máximo de 14 voces y parada al pausar, silenciar o desmontar. `ArcadeEffects.ts` reutiliza 12 sprites de recompensa, 24 líneas periféricas, ondas, partículas y estela. Las preferencias de movimiento reducido suprimen el balanceo/FOV de cámara, las líneas de velocidad y las animaciones CSS. Rachas y escapes ajustados se mantienen en la simulación sin cambiar las recompensas base.

## API propuesta
GET /api/config; POST /api/sessions; POST /api/sessions/:id/result. Validar esquema y sesión, evitar duplicados. Resultados locales no equivalen a ranking competitivo antifraude; para premios competitivos diseñar validación autoritativa adicional. Persistencia opcional en etapa posterior.

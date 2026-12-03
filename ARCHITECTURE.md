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

## API propuesta
GET /api/config; POST /api/sessions; POST /api/sessions/:id/result. Validar esquema y sesión, evitar duplicados. Resultados locales no equivalen a ranking competitivo antifraude; para premios competitivos diseñar validación autoritativa adicional. Persistencia opcional en etapa posterior.

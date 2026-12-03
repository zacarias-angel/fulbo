# FOOTBALL RUSH

Infinite runner de fútbol para activaciones de marca. MVP local para tótem vertical 9:16, un jugador, partida inicial de 90 s configurable y ampliable con relojes (máximo total 10 min).

## Stack
React, TypeScript, Vite, Three.js, Canvas 2D para HUD cuando sea necesario, Node.js. MediaPipe Pose opcional. Modelo Mixamo convertido a GLB.

## Arranque
Requiere Node.js 22.12+ o 24 LTS. Dependencias fijadas en `package-lock.json`.

```powershell
npm ci
npm run dev
```

Abrir la URL local que indica Vite (habitualmente http://127.0.0.1:5173).

Para ejecutar el build local con servidor Node:

```powershell
npm run build
npm start
```

Abrir http://127.0.0.1:3000. Las imágenes, texturas y el modelo se sirven localmente; no hay fuentes ni recursos de juego alojados en CDNs. La instalación inicial de dependencias sí requiere internet.

## Controles y configuración
Flechas izquierda/derecha o A/D cambian de carril. Espacio o flecha arriba hace el salto con sombrerito. Escape pausa/reanuda. También hay botones en pantalla y gestos swipe. Al perder foco se pausa, incluida la cuenta regresiva.

`server/config.json` permite ajustar duración (1–600 segundos), energía (1–10), velocidad inicial y máxima (hasta 40). El servidor relee este archivo en cada solicitud de configuración; el cliente lo consulta al abrir la página. En desarrollo Vite usa los valores predeterminados de `client/src/game/simulation.ts`.

Velocidades actuales: **26,4 → 40**. El nivel 1 parte del perfil completo del antiguo nivel 4. La primera fila se genera a los 0,45 s de carrera y llega aproximadamente entre los 2,45 y 2,65 s, después de la cuenta regresiva. El botón musical del encabezado activa/silencia los sonidos; se habilitan con la interacción del jugador.

## Assets y animaciones
- Los tres fondos originales se usan en menú, instrucciones y resultados, convertidos a WebP.
- Atlas originales de 1254×1254, con alfa real. Botones e iconos se recortan mediante límites medidos, conservando proporciones; los manifests están en `client/public/assets/ui/`. Los paneles originales también están copiados, pendientes de recortes y 9-slice específicos.
- `Soccer Spin.fbx` contiene 8 meshes y un clip útil de unos 1,27 s. Convertido a `client/public/assets/characters/player.glb`, con materiales y texturas incorporadas. Blender no estaba instalado; se usó FBXLoader + GLTFExporter de Three.js.
- **`Jogging.fbx` se usa para correr en bucle** (2,57 s, 53 pistas). El conversor incorpora su clip original al mismo GLB, vinculando los nodos animados correctos del rig.
- **Soccer Spin se dispara una sola vez al cambiar de carril**, hacia izquierda o derecha, y después vuelve a Jogging con crossfade. Durante una maniobra se puede dejar un siguiente cambio en cola; la pose actual no se reinicia de golpe. Pulsar contra el límite no dispara otra animación. No se reproduce automáticamente en resultados.
- Personaje, animación y pelota comparten una secuencia de **0,72 s**. Los frames 0–38 a 30 FPS conservan la preparación del giro; el desplazamiento lateral tiene una curva suave que empieza después del apoyo y termina al recuperar la carrera. Mezclas de entrada/salida de 0,14/0,16 s. El GLB conserva ambos clips originales. Ajustes en `client/src/character/motion.ts`.
- `client/src/character/Dribble.ts` toma las posiciones reales de los huesos de los pies. La pelota se aproxima al apoyo, acompaña el arrastre y se libera hacia el nuevo carril con una trayectoria independiente y amortiguada. Radio arcade de 0,24, próxima al suelo; rodado basado en distancia real, con límite angular, pausa y reinicio coordinados.
- El reloj de simulación controla también las poses y la pelota: renderizar más fotogramas no adelanta el gesto. Las colisiones usan la posición lateral efectiva; la separación de encuentros se adapta al número de carriles que hay que cruzar.
- Los clips originales de carrera y regate se conservan; el desplazamiento horizontal del root se fija durante el juego. Para el salto, `AirTrickPose.ts` añade un gesto de elevación, recogida de piernas y equilibrio de brazos, orientando los huesos en espacio global para respetar los ejes del FBX.
- Para añadir clips específicos de salto, esquiva o tropiezo, seguir `assets/mixamo/README.md`. La descarga de esos clips requiere sesión Adobe. El conversor admite los FBX adicionales; hay que revisar visualmente la compatibilidad del rig.
- Texturas generadas por código: `environment/grass.png` (césped seamless 512×512) y `environment/advertising.png` (valla 1024×256). La pelota genera su textura Canvas localmente.

Comandos de regeneración (los assets ya están preparados):

```powershell
npm run assets
npx playwright install chromium
npm run character
```

Los originales permanecen en la raíz. Informes medidos: `client/public/assets/asset-report.json` y `client/public/assets/characters/animation-report.json`.

## Rivales, barridas y sombrerito
- Rivales arcade articulados con camiseta, pantalón, botas y cara; piernas, rodillas y brazos animados. Su avance adicional progresa de 3,52–5,04 m/s al inicio a 5–7 m/s en la dificultad máxima.
- Parte de los rivales realiza barridas. Aviso de aro rojo y marcador antes de lanzarse; bajan el cuerpo, extienden una pierna y dejan marcas y partículas de césped. Otros mantienen la carrera de frente.
- El salto dura 1 s e incluye elevación de la pelota por delante, arco por encima de la cabeza, backspin moderado, halo, estela y recepción amortiguada. Cada salto hace el gesto; **superar efectivamente a un rival por arriba suma +100 y un sombrerito**. Cambiar de carril sin saltar sigue sumando +50 por regate.
- Un rival en barrida tiene menor altura de colisión que uno de pie. Los rivales de pie requieren llegar a la parte alta del salto; una barrida se puede saltar antes. La energía se descuenta una sola vez por rival.
- `ArcadeEffects.ts`: partículas de césped, monedas e impacto, ondas de lanzamiento/aterrizaje, destello y vibración breve al chocar. Recursos acotados: 384 partículas, 8 ondas y 30 puntos de estela; rivales reutilizados mediante el pool.
- Carrera, barrida, salto y efectos se congelan en pausa y se limpian/reinician al empezar otra partida. Resultados incluye el contador de sombreritos.

## Progresión, relojes y barrera humana
- Cinco niveles, uno cada 20 s jugados: Modo pro, A todo gas, Sin respiro, Élite y Máxima presión. La velocidad sube suavemente hasta el máximo configurado durante los primeros 100 s. Intervalos base al inicio de cada nivel: **0,95 / 0,82 / 0,74 / 0,68 / 0,62 s**, interpolados entre niveles.
- Las filas dobles de vallas/rivales están activas desde el comienzo, ocupan dos carriles y dejan un corredor libre. Probabilidades en niveles 1–5: **50 % / 65 % / 76 % / 86 % / 94 %**. Se alternan con filas simples y barreras humanas. El primer nivel también hereda la frecuencia inicial de barridas del antiguo nivel 4 (53,2 % de los rivales).
- El espacio mínimo depende de la maniobra: 0,72 s por carril más 0,28 s de margen. Los cambios de dos carriles conservan al menos 1,72 s, mientras las filas que mantienen el corredor pueden llegar más seguidas. La siguiente generación usa el intervalo efectivo para evitar una cola de obstáculos lejanos.
- **Relojes +5 s**: empiezan a generarse después de los primeros 12 s, espaciados al menos siete filas y 14 s de generación. Se sitúan en la ruta libre y amplían el límite real de la partida, con confirmación en el HUD y partículas verdes. Sumar tiempo no reduce la dificultad. Límite total de 600 s, recogida única y pausa/reinicio coherentes.
- Se conservan las **vallas amarillas**. Desde nivel 1 aparecen, ocasionalmente, **dos futbolistas quietos formando una barrera de tiro libre en dos carriles contiguos**. El tercero queda libre; las marcas del césped y los pickups permiten leer la ruta, sin un cartel que tape el campo. Hay al menos tres filas intermedias antes de otra barrera humana.
- La formación tiene una colisión continua en sus dos carriles y cuenta como un único obstáculo: no se puede atravesar el hueco entre los jugadores y un choque no descuenta doble energía. Puede superarse por el carril libre o con un salto alto bien sincronizado.
- El generador programa tiempos de llegada teniendo en cuenta aceleración y velocidad de aproximación de los rivales, para que estos no alcancen una barrera estática de otra fila. Monedas y relojes se sincronizan con la llegada de su fila.
- Ajustes en `client/src/game/balance.ts`. Los resultados muestran nivel alcanzado, relojes recogidos y segundos extra.

## Game feel
- Anticipación de 2 s por fila y 2,2 s para barreras humanas, manteniendo la planificación por tiempos de llegada. Se evita acumular obstáculos lejanos a unos 7 s de distancia temporal.
- Césped con 14 franjas de corte y 7 marcas transversales reutilizables, estelas periféricas, polvo de pisadas y cadencia de carrera que acompaña la velocidad.
- Cámara con seguimiento lateral amortiguado, variación leve del campo de visión, inclinación mínima y respuesta al aterrizaje. Impactos con congelación de 45 ms, destello y vibración breve, sin recuperar de golpe el tiempo detenido.
- Recompensas flotantes con un pool de 12 etiquetas, pulsos de puntuación/energía, halo de recogida y feedback compacto cerca del HUD. Escapes ajustados se destacan con «¡Por poco!» y conservan la recompensa de +50.
- Rachas de monedas/regates sin multiplicar los puntos base; se cortan al chocar y su mejor valor aparece en resultados. Un hito cada 10 recompensas activa una respuesta visual/sonora.
- `GameAudio.ts` sintetiza chimes, golpes y whooshes localmente con Web Audio. Máximo de 14 voces, desbloqueo por gesto, silencio y parada al pausar/desmontar.
- Con `prefers-reduced-motion`, cámara/FOV/balanceo y estelas de velocidad se mantienen estables y se desactivan las animaciones CSS.

## Verificación
```powershell
npm test
npm run test:character
npm run test:motion
npm run test:magic
npm run test:progression
npm run test:feel
npm run test:density
npm run test:browser
npm run build
npm run test:browser -- --production
```

La prueba de navegador requiere Chromium de Playwright y usa el puerto 5175; la conversión usa el 5174. Capturas de menú, instrucciones, carrera, salto, pausa y resultados en `artifacts/`.

`test:character` usa el puerto 5176 y compara las poses deformadas de ambos clips contra sus FBX originales en seis instantes por clip; guarda la secuencia de referencia en `artifacts/original-animation.png` y el informe numérico en `artifacts/character-verification.json`. `test:motion` usa el puerto 5177 para comprobar la coordinación Jogging→Spin→Jogging, pies/pelota, cambios en cola, pausa, límites, continuidad y reloj de simulación. Secuencia de ocho fotogramas en `artifacts/dribble-sequence.png`, métricas y posiciones de pies/pelota en `artifacts/dribble-verification.json` y capturas individuales en `artifacts/`.

`test:magic` usa el puerto 5178 para probar rivales que corren/se barren, arco y recepción del sombrerito, recompensa, pausa y doce reinicios con reutilización de materiales. Capturas en `artifacts/rivals-running.png`, `sombrerito-apex.png` y `sombrerito-sequence.png`; informe en `artifacts/magic-verification.json`.

`test:progression` usa el puerto 5179 para comprobar el HUD de nivel, la barrera humana junto a las vallas existentes, el reloj, la ampliación real de tiempo, la pausa, los resultados y el reinicio. Capturas en `artifacts/human-wall-and-clock.png`, `extra-time-hud.png` y `progression-results.png`. Los tests de simulación comprueban también rutas con controles reales en 60 recorridos a dos rangos de velocidad.

`test:feel` usa el puerto 5180 para comprobar la llegada temprana, ausencia del cartel de barrera, desbloqueo/silencio de audio, salto por teclado después de usar el control sonoro, rachas, puntos flotantes, impactos y movimiento reducido. Capturas `artifacts/game-feel.png`, `game-feel-impact.png` e informe `game-feel-verification.json`.

`test:density` usa el puerto 5181 para comprobar que ya en nivel 1 aparecen al menos cuatro obstáculos visibles con ruta libre y reproducir la secuencia. Capturas `artifacts/density-level-1.png`, `density-sequence.png` e informe `density-verification.json`. Los tests fijan explícitamente el perfil inicial equivalente al antiguo nivel 4. En 20 recorridos medidos, los primeros 20 s tienen de media 27,8 obstáculos, y los niveles siguientes 32,9 / 35,8 / 37,75 / 39,75, con hasta seis simultáneos.

## Estado de la implementación
MVP de teclado/táctil implementado. Simulación a paso fijo, spawn por semilla con uno o dos carriles bloqueados por fila y ruta libre, colisiones barridas, pooling, progresión, relojes y sesión local inicialmente de 90 s. No incluye todavía MediaPipe, ranking persistente, API de sesiones/resultados ni personalización de patrocinadores. El objetivo de 60 FPS y las 30 partidas consecutivas deben comprobarse en el tótem real.

## MVP
Tres carriles, carrera automática con pelota, regates laterales, salto, defensores, obstáculos, monedas, puntuación, pantalla final y reinicio. Teclado primero; táctil y control corporal mediante adaptadores. Sin cuentas ni pagos. Ranking local opcional después de validar el juego.

## Documentos
ARCHITECTURE.md: módulos y contratos. DISEÑO.md: reglas y arte. SECURITY.md: seguridad. CHECK.md: aceptación. RESUMEN.md: bitácora. BUG.md: incidencias.

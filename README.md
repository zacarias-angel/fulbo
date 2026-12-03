# FOOTBALL RUSH

Infinite runner de fútbol para activaciones de marca. MVP local para tótem vertical 9:16, un jugador, partida de 90 s configurable (máximo 10 min).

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
Flechas izquierda/derecha o A/D cambian de carril. Espacio o flecha arriba salta. Escape pausa/reanuda. También hay botones en pantalla y gestos swipe. Al perder foco se pausa, incluida la cuenta regresiva.

`server/config.json` permite ajustar duración (1–600 segundos), energía (1–10), velocidad inicial y máxima (hasta 40). El servidor relee este archivo en cada solicitud de configuración; el cliente lo consulta al abrir la página. En desarrollo Vite usa los valores predeterminados de `client/src/game/simulation.ts`.

## Assets y animaciones
- Los tres fondos originales se usan en menú, instrucciones y resultados, convertidos a WebP.
- Atlas originales de 1254×1254, con alfa real. Botones e iconos se recortan mediante límites medidos, conservando proporciones; los manifests están en `client/public/assets/ui/`. Los paneles originales también están copiados, pendientes de recortes y 9-slice específicos.
- `Soccer Spin.fbx` contiene 8 meshes y un clip útil de unos 1,27 s. Convertido a `client/public/assets/characters/player.glb`, con materiales y texturas incorporadas. Blender no estaba instalado; se usó FBXLoader + GLTFExporter de Three.js.
- **`Jogging.fbx` se usa para correr en bucle** (2,57 s, 53 pistas). El conversor incorpora su clip original al mismo GLB, vinculando los nodos animados correctos del rig.
- **Soccer Spin se dispara una sola vez al cambiar de carril**, hacia izquierda o derecha, y después vuelve a Jogging con crossfade. Durante una maniobra se puede dejar un siguiente cambio en cola; la pose actual no se reinicia de golpe. Pulsar contra el límite no dispara otra animación. No se reproduce automáticamente en resultados.
- Personaje, animación y pelota comparten una secuencia de **0,72 s**. Los frames 0–38 a 30 FPS conservan la preparación del giro; el desplazamiento lateral tiene una curva suave que empieza después del apoyo y termina al recuperar la carrera. Mezclas de entrada/salida de 0,14/0,16 s. El GLB conserva ambos clips originales. Ajustes en `client/src/character/motion.ts`.
- `client/src/character/Dribble.ts` toma las posiciones reales de los huesos de los pies. La pelota se aproxima al apoyo, acompaña el arrastre y se libera hacia el nuevo carril con una trayectoria independiente y amortiguada. Radio arcade de 0,24, próxima al suelo; rodado basado en distancia real, con límite angular, pausa y reinicio coordinados.
- El reloj de simulación controla también las poses y la pelota: renderizar más fotogramas no adelanta el gesto. Las colisiones usan la posición lateral efectiva y las filas de obstáculos mantienen al menos 1,8 s para permitir dos cambios completos.
- No hay animaciones esqueléticas procedurales. Se conservan las rotaciones y el movimiento vertical originales; el desplazamiento horizontal del root se fija durante el juego para que el motor controle carriles y avance. El salto desplaza el grupo del personaje.
- Para añadir clips específicos de salto, esquiva o tropiezo, seguir `assets/mixamo/README.md`. La descarga de esos clips requiere sesión Adobe. El conversor admite los FBX adicionales; hay que revisar visualmente la compatibilidad del rig.
- Texturas generadas por código: `environment/grass.png` (césped seamless 512×512) y `environment/advertising.png` (valla 1024×256). La pelota genera su textura Canvas localmente.

Comandos de regeneración (los assets ya están preparados):

```powershell
npm run assets
npx playwright install chromium
npm run character
```

Los originales permanecen en la raíz. Informes medidos: `client/public/assets/asset-report.json` y `client/public/assets/characters/animation-report.json`.

## Verificación
```powershell
npm test
npm run test:character
npm run test:motion
npm run test:browser
npm run build
npm run test:browser -- --production
```

La prueba de navegador requiere Chromium de Playwright y usa el puerto 5175; la conversión usa el 5174. Capturas de menú, instrucciones, carrera, salto, pausa y resultados en `artifacts/`.

`test:character` usa el puerto 5176 y compara las poses deformadas de ambos clips contra sus FBX originales en seis instantes por clip; guarda la secuencia de referencia en `artifacts/original-animation.png` y el informe numérico en `artifacts/character-verification.json`. `test:motion` usa el puerto 5177 para comprobar la coordinación Jogging→Spin→Jogging, pies/pelota, cambios en cola, pausa, límites, continuidad y reloj de simulación. Secuencia de ocho fotogramas en `artifacts/dribble-sequence.png`, métricas y posiciones de pies/pelota en `artifacts/dribble-verification.json` y capturas individuales en `artifacts/`.

## Estado de la implementación
MVP de teclado/táctil implementado. Simulación a paso fijo, spawn por semilla con un carril bloqueado por fila, colisiones barridas, pooling de objetos, puntuación y sesión local de 90 s. No incluye todavía MediaPipe, ranking persistente, API de sesiones/resultados ni personalización de patrocinadores. El objetivo de 60 FPS y las 30 partidas consecutivas deben comprobarse en el tótem real.

## MVP
Tres carriles, carrera automática con pelota, regates laterales, salto, defensores, obstáculos, monedas, puntuación, pantalla final y reinicio. Teclado primero; táctil y control corporal mediante adaptadores. Sin cuentas ni pagos. Ranking local opcional después de validar el juego.

## Documentos
ARCHITECTURE.md: módulos y contratos. DISEÑO.md: reglas y arte. SECURITY.md: seguridad. CHECK.md: aceptación. RESUMEN.md: bitácora. BUG.md: incidencias.

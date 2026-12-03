# Checklist de desarrollo y aceptación

## Fase 1 — Base
- [ ] Crear repo privado, frontend, backend y scripts.
- [x] Escena vertical, cámara y tres carriles.
- [x] Césped con textura desplazada, objetos reutilizables, velocidad y temporizador.
- [x] Teclado, salto y transición lateral.

## Fase 2 — Personaje y juego
- [x] Convertir FBX Mixamo a GLB y revisar rig, escala y clip original.
- [ ] Carrera in place, salto, regate y transiciones sin saltos visuales.
- [x] Pelota independiente y sincronizada.
- [x] Defensores, obstáculos, monedas y colisiones barridas.
- [x] Generación de patrones alcanzables; pruebas con semillas repetibles.
- [x] Puntos, energía, dificultad, final y reinicio.
- [x] Rivales articulados, barridas, sombrerito y efectos con pausa/reinicio.
- [x] Relojes +5 s, barreras humanas y rutas comprobadas con controles en múltiples semillas.
- [x] Llegada inicial en menos de 3,1 s y anticipación acotada en filas posteriores.
- [x] Nivel 1 con el antiguo perfil de nivel 4 y aumento posterior; filas dobles desde la salida, corredor accesible y prueba visual de cuatro o más obstáculos.
- [x] Game feel, audio con silencio y verificación de movimiento reducido en Chromium.

## Fase 3 — UI
- [x] Verificar PNG, alfa y recortes medidos de botones e iconos.
- [ ] Manifest y 9-slice; fondos y HUD legibles en 9:16.
- [x] Instrucciones, cuenta regresiva, resultados y táctil (swipe y botones implementados; prueba física táctil pendiente).

## Fase 4 — Body Tracking
- [ ] Calibración y adaptador Pose.
- [ ] Histéresis, rearme, pérdida de tracking y público de fondo.
- [ ] Medir latencia, falsos positivos y recuperación con cámara real.
- [ ] Mantener alternativa táctil/teclado si falla.

## Fase 5 — Evento
- [ ] Build local sin internet, incluidos modelos y WASM.
- [ ] Probar 30 partidas consecutivas sin fugas ni bloqueos.
- [ ] Objetivo inicial 60 FPS en PC objetivo; medir percentiles y memoria.
- [ ] Confirmar en el tótem la duración inicial de 90 s, ampliación por relojes hasta 600 s, reinicio y pausa segura.
- [ ] Validar iluminación, distancia, seguridad física y permisos.
- [ ] Revisar licencias y personalización comercial.

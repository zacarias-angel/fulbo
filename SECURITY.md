# Seguridad y operación

- Servidor local por defecto en loopback; habilitar LAN solo cuando se requiera y limitar firewall a red de pruebas. Cámara web requiere contexto seguro: localhost o HTTPS confiable en otros dispositivos.
- No guardar ni transmitir imágenes de cámara. Permiso explícito, aviso visible, detener tracks al salir. No identificar biométricamente a usuarios.
- Validar entradas, límites de duración, tamaños de payload y sesiones. Rate limiting en API; CORS restrictivo; no secretos en frontend. Variables en .env y ejemplo sin credenciales.
- Dependencias fijadas con lockfile, auditoría y revisión de licencias. Servir modelos y WASM localmente para funcionamiento offline.
- Modo kiosco, recuperación ante desconexión de cámara, reinicio limpio, logs sin datos personales. No exponer panel de administración públicamente.
- Zona física despejada, sin necesidad de correr ni saltar realmente. Supervisión del evento y alternativa táctil accesible.
- No confiar en puntuaciones del cliente para premios de valor; diseñar validación adicional antes de producción competitiva.

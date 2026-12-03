# Animaciones adicionales de Mixamo

Descargar desde https://www.mixamo.com/ usando el mismo personaje/rig:

| Archivo local | Clip | Ajuste |
| --- | --- | --- |
| jump.fbx | Jump | Without Skin |
| dodgeLeft.fbx | Left Dodge / Strafe | In Place, Without Skin |
| dodgeRight.fbx | Right Dodge / Strafe | In Place, Without Skin |
| stumble.fbx | Stumble | Without Skin |

La web de Mixamo requiere iniciar sesión de Adobe. No se han descargado esos clips en esta sesión.
La carrera ya está integrada desde `Jogging.fbx` en la raíz del proyecto. `Soccer Spin.fbx` se usa como esquiva puntual al cambiar de carril. No se generan clips procedurales.

Guardar los FBX adicionales aquí y ejecutar `npm run character`. El conversor los incorpora, remapea nombres Mixamo al rig del modelo y descarta traslaciones de root motion de esos clips adicionales. Después ejecutar `npm run build`.

Revisar visualmente las nuevas animaciones: remapear nombres no garantiza que rigs con proporciones o poses de referencia diferentes sean compatibles.

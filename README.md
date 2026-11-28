# Paso a Paso · Enfermería

App para celular que acompaña la preparación del examen de Enfermería Médica (10/12/2026). Funciona sin conexión, guarda todo en el teléfono y programa recordatorios reales en Android.

## Arquitectura elegida (y por qué)

| Requisito | Decisión |
|---|---|
| Notificaciones con la app cerrada, prioridad Android | **App Android nativa con Capacitor 8** y `@capacitor/local-notifications`: alarmas locales del sistema (AlarmManager). No necesitan servidor ni internet, sobreviven reinicios del teléfono y tienen botones Empezar / Posponer / Descartar. |
| Por qué no una PWA | Una PWA solo recibe avisos con la app cerrada vía Web Push, que exige un servidor que los envíe a horario. Las alarmas locales de la web (Notification Triggers) se abandonaron. Para una sola persona, un servidor es infraestructura de más. |
| Offline y privacidad | Todo el código va dentro del APK. Los datos se guardan en IndexedDB del teléfono, con un espejo inmediato para no perder nada al cerrar. No se envía nada a servicios de IA. |
| Un solo código | Interfaz en HTML/CSS/JS sin framework (~190 KB). El mismo código corre como APK y como versión web de prueba. |

## Instalar en Android

**Opción A: sin instalar nada en la compu (GitHub Actions)**
1. Creá un repositorio en GitHub (puede ser privado) y subí esta carpeta tal cual.
2. En la pestaña **Actions** se ejecuta “APK Android” (o tocá *Run workflow*). Tarda unos 5–8 minutos.
3. Entrá a la ejecución terminada → **Artifacts** → descargá `PasoAPaso-apk` (un .zip con `app-debug.apk`).
4. Pasá el APK al teléfono, abrilo y aceptá “instalar apps de origen desconocido” para ese archivo.

**Opción B: Android Studio**
```
npm install
npx cap sync android
npx cap open android     # luego Run ▶ con el teléfono conectado
```
Requiere Android Studio reciente y JDK 21.

**Después de instalar**
- Ajustes → Recordatorios → activar → aceptar el permiso.
- Tocá “Alarmas exactas” y permitilas (si no, los avisos pueden llegar con algunos minutos de demora).
- En Ajustes de Android → Apps → Paso a Paso → Batería: “Sin restricciones” (algunas marcas, como Xiaomi o Samsung, cortan las alarmas si no).
- Probá: “Probar notificación” → cerrá la app deslizándola → a los 15 s tiene que aparecer.

## Pruebas
```
node tests/logic.test.js              # 18 pruebas de lógica
python3 tests/e2e.py <url>            # 41 comprobaciones en viewport de celular
python3 tests/e2e_native.py <url>     # 14 comprobaciones de integración con el plugin (simulado)
```

## Estructura
- `www/js/content.js`: programa, banco complementario, videos, esquemas y fuentes, cada uno con su estado de validación.
- `www/js/logic.js`: repasos, estados, plan y agenda de avisos (funciones puras, testeadas).
- `www/js/store.js`: persistencia, exportación e importación.
- `www/js/notify.js`: notificaciones nativas y el modo navegador.
- `www/js/app.js`: pantallas.
- `android/`: proyecto nativo generado por Capacitor.

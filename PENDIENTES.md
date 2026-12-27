# Pendientes — Black Jack: La Torre del 21

Estado actual:
- Rama: `mejora/fase5-logros-activos`
- Última fase documentada: **5.49 — Accesibilidad WCAG 2.2 (foco, formularios y contraste)**
- Commits: `c172f00` (**5.47 — lógica, accesibilidad y respaldo de cartas**) y el commit **5.48** de este lote, pusheados a `origin/mejora/fase5-logros-activos`; **no** fusionados a `main`
- Verificación: `npm run verify` con **0 errores y 0 advertencias**; smoke DOM 19/19 y la batería completa en verde
- Copias: raíz, `www/` y Android sincronizadas
- Estado del árbol: limpio tras el commit

### Progreso del bloque 5.46
- **Hecho:** nueva ayuda de atajos de teclado diálogo accesible; anuncios `aria-live` para sincronización y Google; etiquetado automático de botones solo-icono; trampa de foco de la ficha de combate corregida; `DOC_MODALES.md` actualizado.
- **Pendiente:** auditoría de etiquetas restantes, estados de la nube, onboarding, rendimiento y las tareas P3; el commiteo sigue en espera de tu OK.

### Bitácora de la auditoría por comité (24-12)
- **Roles agotados:** 18 de 30 en dos olas (10 + 8). Dos roles fallaron por límite de modelo gratuito (`HTTP 429`): Android/Capacitor y accesibilidad WCAG profunda. Diez roles siguen en curso en la segunda ola.
- **Corregido en 5.47 (`c172f00`):** guardado tolerante a clave corrupta y dos claves; `playerDrawPile` y `phoenixReviveUsed` persistidos; reroll bloqueado tras plantarse y reaplicación de mejoras; Fénix reseteo por piso; validación de apuestas y dificultad; cómic con botón visible, teclado, foco y `aria-label`; tutorial con diálogo/trampa/Escape; guía de ataque y tutorial corregidos a la mecánica real; compras sin concesión sin token/acuse y restauración solo por Play; recompensa de video solo por evento nativo; escape del tag del ranking.
- **Sigue requiriendo backend/Play o dispositivo:** verificación server-side de compras y entregas, fusión/conflicto de nube y cronómetros de renovación, borrado atómico de cuenta, firma/release y `versionCode` automático, smoke en emulador/dispositivo y TalkBack real.
- **No se hizo:** merge a `main`, release, APK ni publicación.

### Bitácora 5.48 (24-12)
- **Corregido:** guardado activo aunque la pantalla de título esté visible si la run está en piso > 1; restauración de `phase` al reanudar; límite de 2 revives por video por run (`canWatchAd` y `_grantAdReward`); watchdog de 20 s para anuncios recompensados que no terminan; login con Google no sobrescribe la nube si no se puede verificar; eliminación de cuenta informa éxito solo si se borraron todos los registros; rankings muestran “caché local / no se pudo consultar la nube” y no inventan NPCs en error; botón de reroll deshabilitado en bust; `100dvh` para modales; opción “seguir sin bendición”; texto de privacidad que revela los intersticiales automáticos; CI falla si hay advertencias.
- **Verificación:** `npm run sync` y `npm run verify` con 0 errores y 0 advertencias.
- **Pendiente:** auditoría Android re-dispachada (antes falló por 429), consolidación de la segunda ola y la tercera ola de 10 roles, y decisión sobre el despliegue/APK.

### Bitácora 5.49 — WCAG 2.2 (24-12)
- **Corregido:** ficha de combate mueve el foco al `.inspect-close-btn` al abrirse; confirmaciones dinámicas con `role="alertdialog"`, `aria-modal`, `aria-labelledby`, foco inicial en “No”, trampa de Tab, Escape, retorno y limpieza; modal de apodo como diálogo con título, etiqueta del campo, `aria-describedby`, error con `aria-invalid`/`role=alert`, trampa, Escape y retorno; Arena como diálogo con cierre nombrado, trampa, Escape y retorno; etiquetado automático de botones solo-glifo (`✕`, cierre de registro de combate, Arena y Overdrive); contraste de estados bloqueados y iconos de equipo.
- **Verificación:** `npm run verify` con 0 errores y 0 advertencias; `test-phase5-accessibility-targets` 15/15; pruebas CDP de foco inicial, Tab y retorno (confirmación, apodo y Arena) en verde. Se sincronizaron raíz, `www/` y Android.
- **Documentación:** `DOC_MODALES.md` actualizado con apodo, Arena y tutorial; `PENDIENTES.md` actualizado.
- **Pendiente:** revisar overlay por overlay los restantes sin `role` (no se convierte en diálogo un panel que no es modal); probar Tab/Shift+Tab real y TalkBack/VoiceOver en dispositivo; reordenar la corrección de etiquetas de pestañas/filtros.

### Bitácora 5.53 — Bloqueo provisional del inglés incompleto (26-12)
- **Corregido:** `EN_TRANSLATION_INCOMPLETE` bloquea la selección de EN hasta conectar las 56 claves pendientes. Al elegir inglés la app vuelve a español y avisa; si el guardado ya estaba en EN, también se resuelve a español. No se simula una UI a medias.
- **Verificación:** sync de 3 copias OK; `npm run verify` 0 errores/0 advertencias; regresión añadida en `test-critical-flows.js`. La prueba runtime del selector quedó bloqueada por un timeout intermitente del harness; la corrección está cubierta por prueba estática.
- **Pendiente:** conectar las 56 claves de tienda/ajustes/crónica/CÓDICE y quitar el bloqueo; después puede reevaluarse EN.
### Bitácora 5.60 — Inicio limpio, Laberinto Pixel Art ≤3s, Burbujas anti-desborde, Perks derecha y Balance (27-12)
- **Inicio y video:** eliminado `#btn-quick-story` de la pantalla inicial y quitados los botones de silenciar/saltar de `#screen-intro-video` (tocar la pantalla desmutea si WebView inició en silencio).
- **Transición de piso estilo mazmorra Pixel Art (`#ft-dungeon-canvas`):** animación Canvas 2D de 2.6 s con héroe caminando con antorcha hacia las escaleras y ~12% de probabilidad de hallazgo sorpresa (oro, Criptas, poción, reroll o reliquia menor).
- **Combate limpio y Perks arriba-derecha:** máximo 1 burbuja esencial activa por personaje (sin apilamiento; tamaño compacto `12.5–13.5 px` y `max-width: 155px` sin desborde; lo secundario va al Libro de Bitácora). Perks mini ubicados a la derecha-arriba del personaje (`right: -30px; top: -6px`).
- **Balance de Desafío y Economía de Oro:** retirada la inflación inicial de oro y reducido `killGold` para dar valor real al Bazar; los 4 niveles de `BATTLE_RISK_TIERS` ahora escalan HP, PWR, escudo inicial y agresividad de IA rival a cambio de Criptas `💀` y EXP.

### Bitácora 5.59 — Perks mini junto al héroe, Barra de Desafío de Batalla y reducción radical de ventanas (26-12)
- **Perks tácticos mini:** `#active-synergies-shelf` movido al costado de `#player-sprite` como micro-insignias (`22×22 px`) que no ocupan espacio de la mesa; silenciados los popups intrusivos de `showSynergyPopups` en cada mano.
- **Barra Selectora de Desafío de Batalla (`#screen-bet`):** reemplaza la apuesta de monedas (evitando inflación de oro) por 4 niveles de riesgo (`Estándar / Desafiante / Brutal / Abisal`) que escalan al rival a cambio de mejores recompensas (`+2/+4/+8 💀 Criptas` y oro moderado). Fusionado el paso `VS` para mostrar 1 sola pantalla previa antes de combatir.
- **Limpieza de banners en batalla:** eliminados los banners rutinarios (`¡GOLPE RESISTIDO!`, `¡GOLPE BLOQUEADO!`, `¡CONTRAGOLPE RIVAL!`) dejando solo los globos cómic y banners para momentos verdaderamente épicos.

### Bitácora 5.58 — Fixes reales de dispositivo (STATS, Tier 4, BET Póker, Mini Casino, Clamping y Galería) (26-12)
- **STATS (`openFighterInspect`):** eliminado el bloque duplicado de `enemyAbilityBox` que pisaba la habilidad del jugador con la del rival.
- **Tier 4 de cartas:** elevado `#screen-rewarded-ad` a `z-index: 100500` para que aparezca siempre delante de Tienda/Forja/Detalle.
- **Mensajes y combate minimalista:** clamping estricto horizontal/vertical de globos cómic dentro de `#stage` (`max-width: min(230px, 78vw)`), límite de 2 globos en cola para evitar ruido visual, y retirados los micro-bonos pasivos extra de curación/escudo por mano ganada para recuperar el ritmo real de la Torre.
- **Mesa de Apuesta estilo BET de Póker:** fondo mínimo inicial de `15 🪙` en Piso 1 y fichas táctiles (`+1/+5/+10/+25/ALL-IN/LIMPIAR`) con bote visual de monedas.
- **Mini tablero táctil de Ruleta de Casino:** paño directo con `0` verde, grilla `1–12` rojo/negro y botones `ROJO/NEGRO` tocables directo en el tablero (Altar de 5 Cartas gratis al morir intacto).
- **Galería de cartas en STATS/EQUIPO:** grilla limpia de 3 columnas con cartas más grandes y sin solapes dentro de `#screen-inspect`.

### Bitácora 5.57 — Globos cómic, habilidades en STATS, Ruleta de Casino y Video con Voz Épica ES (26-12)
- **Globos de combate estilo cómic:** `spawnComicBubble` y `_renderFloatingTextImmediate` muestran globos entintados distintos para impacto normal (`.comic-bubble-normal`), bloqueo/escudo (`.comic-bubble-block`) y crítico/21 (`.comic-bubble-crit`) tanto al atacar como al recibir daño.
- **Habilidades en menú STATS (`#screen-inspect`):** añadido `#inspect-ability-box` mostrando Habilidad Activa + Pasiva de Clase del jugador y Rasgo/Habilidad especial + afijos del rival.
- **Ruleta de Casino (metajuego `💀 Criptas`):** el modo `milestone` de la Rueda del Destino es ahora una Ruleta de Casino de 13 casillas (`0` verde, `1–12` rojo/negro) con apuestas al color (`×2`), `0` verde (`×12`) o número exacto (`×12`) usando Criptas `💀`, preservando intacto el Altar de 5 Cartas de revivir gratis al morir.
- **Video épico optimizado al celular:** `assets/video/intro_torre21.mp4` (`720×1280` full-screen `100vw × 100dvh object-fit: cover`, 24.6 s, 4.23 MB) sin subtítulos y con locución épica en español (`es-ES-AlvaroNeural`, tono grave cinematográfico) mezclada con música épica.

### Bitácora 5.56 — Video épico Pixel Art + Acuarela, Tirachinas único y Apuesta de Monedas (26-12)
- **Video de introducción épico:** producido `assets/video/intro_torre21.mp4` (`720×1280`, 22.6 s, H.264/AAC, 4.08 MB) + `assets/video/intro_poster.jpg` con 5 escenas Pixel Art sobre fondos de acuarela, movimiento Ken Burns, subtítulos en español y música épica.
- **Flujo de arranque sin regreso al Tirachinas:** `Splash Barita → Video de introducción (#screen-intro-video) → Tirachinas (#screen-intro) → Menú Principal`. Eliminado `#btn-quick-minigame` del menú y bloqueada la reapertura de `openIntroMinigame()` tras entrar al menú (`_introMinigameConsumed = true`). Botón `HISTORIA` reproduce el video en modo repetición sin reabrir el Tirachinas.
- **Apuesta de Monedas al inicio de la batalla:** `#screen-bet` rediseñado con barra horizontal (`#bet-gold-slider`), atajos `0 / 25% / 50% / MÁX` y pago `×2` (`×2.5` en jefes) al vencer la batalla; solo aparece 1 vez al iniciar el combate (`battleBetPlaced`) y quedó 100% desacoplada del daño (`p.betAmount = 0`), con persistencia en `saveMidRunState`/`resumeSavedRun`.

### Bitácora 5.55 — Evolución modular (a/b/c/d) (26-12)
- **Módulo (a) Accesibilidad, audio y nube:** 13 modales críticos adicionales declarados como `role="dialog"`/`aria-modal`/`aria-labelledby` e integrados en `_focusTrapModalIds` (`screen-hero-skin-modal`, `screen-config`, `screen-privacy`, `screen-abyss-pact-modal`, `screen-rewarded-ad`, `screen-levelup`, `screen-ascension-upgrade`, `screen-event`, `screen-combat-loot`, `screen-starter-blessing`, `screen-bet`, `screen-fate-wheel`, `screen-campfire-modal`), foco/retorno en skins, configuración, privacidad, abismo y anuncio recompensado; Escape en privacidad/skins/configuración; `DOC_MODALES.md` actualizado con pantallas no modales; `getLastCloudSyncState()` expuesto para estado de error/reintento de sync; test de `appStateChange` añadido en `test-audio-integration.js`.
- **Módulo (b) Campaña 3×6 y waypoints:** `autoHealCampaignWaypointsForFloor` corregido para las clases actuales (`monk`, `necromancer`, manteniendo retrocompatibilidad); tarjetas de capítulo convertidas a `<button type="button">` accesibles con `aria-disabled` y `:focus-visible`; `bj_campaign_waypoints_v1` respaldado y fusionado por máximo en sincronización nube.
- **Módulo (c) Crecimiento RPG (`STR/DEX/VIT/INT`):** `+5 freePoints` conectados al subir de nivel y persistidos en `heroMeta`; nuevo `getHeroAttributeBonuses()` por delta sobre base de clase (sin pérdida de decimales al asignar `+1` y 100% idempotente en `recalculatePlayerStats`); UI interactiva de atributos con botones `+1` (44×44 px) añadida a la Ficha del Héroe.
- **Módulo (d) Combate D&D + Blackjack y HUD:** indicador compacto `#combat-dnd-odds-pill` (`aria-live="polite"`) en tiempo real con `calculateSafeHitChance`/`calculateCritChance`; `resolveDnDBlackjackRound` integrado en resolución de mano con log de tier y escuelas de pintas; `checkSavingThrow("bust")` conectada en pifia (mitiga 30% del daño según `DEX`/`INT` sin anular el riesgo).
- **Pendiente de verificación externa:** pruebas en dispositivo físico/emulador, TalkBack real, zoom 200%, build Android release con keystore y aprobación para commit/merge.

### Bitácora 5.54 — Release manual explícito (26-12)
- **Corregido:** el workflow ahora acepta `workflow_dispatch` con `publish_release` (booleano). Solo compila/publica release si es push a main o si marcas esa entrada; si se solicita y no hay build release válida (falta keystore/secrets), el job falla en vez de quedarse verde con debug. La validación de artefactos y `apksigner` sigue siendo obligatoria.
- **Verificación:** sync 3 copias OK; `npm run verify` 0/0; regresión añadida en `test-v2-mechanics.js` para el input y la validación.
- **Pendiente:** usar “Run workflow → Branch: mejora/fase5-logros-activos → publice release: true” solo si tienes el keystore release; si no, el job fallará a propósito en vez de publicar un debug.
- **Checklist de release:** (1) fusionar la rama a `main` (fast-forward, sin conflictos esperados); (2) ejecutar el workflow en `main`; (3) descargar `BlackjackTorre21-release.apk/.aab` y verificar versionCode/firma; (4) probar en dispositivo arranque, run, reanudar, sync, anuncios y compras/donaciones; (5) solo entonces anunciar el release.
- **Corregido:** el límite de 2 revives por video y el mapa de videos ya usados se guardan/restauran en `saveMidRunState`/`resumeSavedRun`; el guardado ya no ignora una run activa en piso 1. El copy “2 oportunidades” se alinea a 1.
- **Corregido:** la sincronización manual es ahora async, espera a la nube y avisa si falla sin perder el respaldo local; los logros de la nube se fusionan con los locales.
- **Seguridad/CSP:** se escapan email/nombre en el diálogo de eliminar cuenta; el CSP quita `unsafe-eval` y añade `object-src 'none'`/`base-uri 'none'` (se mantiene `unsafe-inline` para los handlers inline).
- **Copy/i18n:** pestaña ES “CÓDICE”, banner “TU DESTINO ES TUYO” y log de apuesta “poder” en lugar de “HP”.
- **CI/release:** `set -euo pipefail`, falla si `apksigner` no existe o la verificación falla, comprueba que APK/AAB no están vacíos y valida el AAB con `bundletool` si está; README apunta a `BlackjackTorre21-release.apk/.aab`.
- **Verificación:** sync de 3 copias OK; `npm run verify` 0 errores/0 advertencias; regresiones añadidas en `test-critical-flows.js` y `test-phase5-critical-modals.js`. Prueba navegador: página carga, CSP sin `unsafe-eval`, banner en español y helpers de revives presentes. El flujo completo de sync/revives no se repitió en runtime por un timeout del harness.
- **Commit:** `111241b` pusheado a `mejora/fase5-logros-activos`.
- **Pendiente:** el arreglo está en `mejora/fase5-logros-activos`; `main` sigue con el workflow viejo que publica el APK debug. Para que sea el release vivo hace falta fusionar a `main` y ejecutar CI (requiere tu OK explícito; no lo hago por defecto).
- **Corregido:** `.github/workflows/build.yml` compila `assembleRelease` + `bundleRelease`, genera `BlackjackTorre21-release.apk` y `.aab`, verifica la firma con `apksigner`, calcula `versionCode` automático y deja el APK debug como artefacto interno (no se publica como release). `android/app/build.gradle` lee `VERSION_CODE` y falla si la build release falta keystore o `ADMOB_APP_ID`.
- **Recompensa diaria:** `updateDailyLoginQuickbar` reescribe el botón con la etiqueta correcta (`✓ RECLAMADO HOY` / `RECLAMAR RECOMPENSA DE HOY`) según el estado; verificado en navegador en ambos estados. Se añadió regresión en `test-critical-flows.js`.
- **Completado:** sincronizadas raíz/`www`/Android, `npm run verify` en 0 errores y 0 fallos, commit `838f938` pusheado a `mejora/fase5-logros-activos`.
- **Pendiente:** consolidación de las 4 lentes de la ola 2/3 (ciclo de vida, audio/rendimiento/seguridad, UX/i18n/onboarding y CI/CD) y sus correcciones confirmadas.

### Auditoría Android re-dispatch (24-12)
- **Resultado:** sin errores críticos en manifiesto, permisos, `allowBackup="false"`, orientación vertical, estructura de assets y lógica de firma por entorno. `versionCode 74` / `versionName 4.5.1` coherentes con la última iteración.
- **Limitación:** no ejecutó Gradle ni emulador; la revisión es estática/CI. Tampoco confirmó que el keystore de release coincida con el certificado ya publicado en Play.
- **Siguiente verificación:** `keytool -list -v` sobre el keystore privado, `./gradlew clean assembleRelease`, `apksigner verify` y comprobar que el `gmpAppId` de `google-services.json` coincide con Firebase. Ojo: Play exige subir un `versionCode` nuevo; 74 no sirve para un segundo upload.

Leyenda de prioridad:
- **P0:** antes de probar en celular o publicar.
- **P1:** mejora importante de usabilidad, accesibilidad o estabilidad.
- **P2:** mejora de producto cuando haya tiempo.
- **P3:** deuda técnica o refactors riesgosos.

## Lista de pendientes

| # | P | Pendiente | Qué falta | Criterio de aceptación |
|---|---|---|---|---|
| 1 | P0 | Revisar el diff actual antes de commitear | `README.md`, CSS, `js/game.js`, `js/improvements.js`, `package.json` y tests nuevos están modificados o sin commitear | Diff revisado línea por línea; sin archivos basura; mensaje de commit claro y commit solo con tu OK |
| 2 | P0 | Revisar overlay por overlay los modales que aún no son diálogos | Había 46 overlays y 4 diálogos; ahora el apodo y Arena también son diálogos. Queda revisar los overlays restantes uno por uno: algunos son paneles no modales y no deben llevar `role="dialog"` | Cada modal crítico declarado como diálogo, con título accesible y `aria-hidden`/estado correcto cuando está cerrado; los paneles no modales quedan igual |
| 3 | P0 | Trampa de foco y retorno de foco en los modales críticos | 13 modales usan el patrón común y 4 tienen trampa/retorno propio. La ficha de combate ya no depende del selector de equipo; 5.49 añadió foco inicial y pruebas CDP de retorno | Tab/Shift+Tab se quedan dentro; al cerrar, el foco vuelve al botón que abrió el modal |
| 4 | P0 | Probar en dispositivo real con lector de pantalla | Las pruebas son estáticas (texto/CSS), no pruebas con TalkBack ni VoiceOver | Prueba en Android interno con TalkBack; se recorre pausa, Códice, logros y confirmaciones sin perder el foco |
| 5 | P0 | Probar pantallas pequeñas, modo claro/oscuro y zoom de texto | La app se ha probado con métricas y CSS, pero no con un dispositivo real ni escala de texto extrema | Ningún modal se corta, no hay solapes y los textos siguen legibles con zoom de 200% |
| 6 | P1 | Etiquetas en botones solo-icono y campos de formulario | Las etiquetas automáticas ahora cubren `✕`, cierre de registro de combate, Arena y Overdrive, además de banner, sobre y ayuda. Queda auditar pestañas, filtros y campos de nombre/nickname | Cada control solo-icono tiene `aria-label`; cada campo tiene `<label>` o `aria-label` |
| 7 | P1 | Anuncios para acciones que no cambian de foco | Sincronización manual y Google ahora usan `aria-status`. Compras y recompensas ya usan toast `role=status`; falta revisar todos los flujos async | La acción lenta dice “procesando” y luego “listo” o “no se pudo completar”, sin interrumpir |
| 8 | P1 | Teclado: ayudas y atajos consistentes | Añadido `screen-shortcuts` con H/D/R/P/S, Esc y ayuda; accesible desde pausa y con foco/trampa/retorno | Existe una vista/ajuste de “Atajos de teclado” con las teclas reales y sus usos |
| 9 | P1 | Completar la traducción ES/EN sin texto huérfano | Hay textos en inglés en la interfaz y ajustes; hay que revisar que no queden etiquetas mezcladas | Ningún texto visible en español aparece en inglés sin traducir (o viceversa), salvo nombres propios |
| 10 | P1 | Onboarding y tutorial más claros | El tutorial y el primer uso todavía pueden explicar demasiado o poco según el caso | Primer arranque explica apuesta, carta, pausa y guardado en menos pasos; puedes omitir o rever |
| 11 | P1 | Rendimiento en listas grandes (Códice, logros, mercado) | Las listas se renderizan con HTML dinámico; con muchos ítems puede costar en dispositivos modestos | Lista de 100+ ítems abre y filtra sin bloqueos perceptibles; se mide en dispositivo real |
| 12 | P1 | Audio y ciclo de vida en segundo plano | Hay control de sonido y música, pero conviene verificar pausa/al muteado al salir de la app o cambiar de pantalla | Al ir a segundo plano la música/combate se pausa o se detiene según el diseño; al volver no suena de fondo sin control |
| 13 | P1 | Sincronización en la nube: estados de error y conflictos | La sincronización existe; falta una experiencia clara de fallo, reintento y conflicto de progreso | El usuario entiende si guardó, falló o tiene dos versiones; hay reintento sin perder progreso visible |
| 14 | P1 | Pruebas de integración de foco, no solo estáticas | Los tests actuales revisan texto/CSS. 5.49 añadió un test estático de 15/15 y pruebas CDP reales de foco inicial, Tab y retorno en confirmación, apodo y Arena; falta automatizar Tab/Shift+Tab real y lector de pantalla | Test automatizado que abre, mueve Tab, cierra y comprueba que el foco vuelve al origen |
| 15 | P2 | Flujo de compra y anuncios: revisión final de ética y estados | La política prohíbe vender poder con dinero real y usar urgencia falsa; conviene revisar pantallas de compra y anuncios recompensados | No hay energía, estamina ni timers agresivos; no hay revivir gratis eliminado; no hay patrones de urgencia falsa |
| 16 | P2 | Accesibilidad con zoom y contraste en todos los modales | Ya hay movimiento reducido y contraste alto global; falta verificarlos modal por modal | Con contraste alto y zoom 200% todos los modales siguen usables sin recortes |
| 17 | P2 | Documentación técnica mínima del modalidad de modales | `DOC_MODALES.md` registra los modales del patrón común, la ficha de combate, el tutorial, el apodo y Arena con foco, trampa y retorno | Documento o tabla con modal, título, foco inicial, trampa y retorno; actualizado al cambiar |
| 18 | P2 | Integración continua con `npm run verify` | Añadido `.github/workflows/verify.yml` para push/PR: `npm ci` y `npm run verify` | Un pipeline lance tests, smoke DOM, integridad y sincronización; falla si hay errores o advertencias |
| 19 | P3 | Dividir `js/game.js` por módulos | `js/game.js` tiene ~27.000 líneas; un refactor grande puede romper comportamiento | Solo después de estabilizar; se divide por responsabilidad con tests verdes antes y después |
| 20 | P3 | Pipeline de firma y publicación en Play Store | El build interno funciona, pero la firma/release y la publicación necesitan una ruta revisada | APK interno generado y verificado; release firmado con la configuración correcta y sin secretos en el repo |

## Recomendación de arranque

Empezar por **1, 2 y 3** como un bloque de accesibilidad de modales:
1. Revisar el diff y dejar la rama limpia con tu OK.
2. Convertir en diálogo el primer lote de modales críticos.
3. Añadir trampa de foco y retorno solo para ese lote, con pruebas.

Así se mide el beneficio antes de tocar los modales restantes.

## Fuera de alcance por ahora
- Reescribir el juego o cambiar el diseño general.
- Añadir energía, estamina o timers agresivos.
- Quitar el revivir gratis ni las oportunidades gratis del Altar.
- Vender poder con dinero real.
- Commitear en `main` sin tu decisión.

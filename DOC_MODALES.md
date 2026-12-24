# Modales con foco accesible

Registro de los modales que ya usan el patrón común: **foco inicial, trampa de Tab y retorno de foco**.

| Modal | ID | Título | Foco inicial | Trampa | Retorno | Test |
|---|---|---|---|---|---|---|
| Ficha del Héroe | `screen-hero-sheet` | `hero-sheet-title` | `.hero-sheet-close-btn` | Sí | Sí | 5.45 |
| Recompensas Diarias | `screen-daily-login` | `daily-login-title` | `.daily-login-close-btn` | Sí | Sí | 5.45 |
| Crónica | `screen-lore-chapter` | `lore-chapter-title` | `.hero-sheet-close-btn` | Sí | Sí | 5.45 |
| El Yunque | `screen-gamble-forge` | `gamble-forge-title` | `.gamble-forge-leave-btn` | Sí | Sí | 5.45 |
| Mercado de Héroes | `screen-hero-market-modal` | `hero-market-title` | `.inspect-close-btn` | Sí | Sí | 5.44 |
| Detalle de Carta | `screen-card-detail` | `card-detail-name` | `.card-detail-close-btn` | Sí | Sí | 5.45 |
| Códice de detalle | `screen-codex-detail-modal` | `cdd-name` | `.cdd-close-btn` | Sí | Sí | 5.44 |
| Salón de Logros | `screen-achievements-modal` | `ach-title` | `.achievements-close-btn` | Sí | Sí | 5.44 |
| Visor de Baraja | `screen-deck-viewer` | `deck-viewer-title` | `.deck-close-action` | Sí | Sí | 5.45 |
| Altar de Prestigio | `screen-prestige-modal` | `prestige-modal-title` | `.prestige-modal-header .inspect-close-btn` | Sí | Sí | 5.44 |
| Respaldo de Progreso | `screen-backup-modal` | `backup-modal-title` | `.backup-modal-card .inspect-close-btn` | Sí | Sí | 5.44 |
| Tienda de Apoyo | `screen-support-store` | `support-store-title` | `.support-store-card .inspect-close-btn` | Sí | Sí | 5.44 |
| Atajos de Teclado | `screen-shortcuts` | `shortcuts-title` | `.shortcuts-close-btn` | Sí | Sí | 5.46 |

## Diálogos con rol fuera del registro automático

Estos tienen `role="dialog"` en `index.html`, pero no usan el registro común de `rememberModalFocus`/`showModalWithFocus`. Sí tienen trampa de foco o retorno propio:

- `screen-inspect`: usa `trapInspectFocus` y `_inspectReturnFocus`.
- `screen-codex`: usa `trapCodexFocus` y `_codexReturnFocus`.
- `screen-ingame-pause`: usa `trapPauseMenuFocus` y `_pauseReturnFocus`.
- `arena-condition-overlay`: usa `trapArenaConditionFocus`.

La ficha de combate tenía una trampa que solo se activaba si estaba abierto el selector de equipo; eso ya está corregido.

## Cómo verificar

```bash
npm run verify
node scripts/test-phase5-critical-modals.js
```

El test comprueba que cada modal del registro tenga `role`, `aria-modal`, título accesible y llamadas de foco inicial/retorno en el código.
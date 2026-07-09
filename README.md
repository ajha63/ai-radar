# AI Radar

AI Radar es el proyecto del curso avanzado de Codex.

El objetivo del producto es organizar noticias, herramientas, papers, repos y lanzamientos de IA para convertirlos en senales accionables para builders: que paso, por que importa, que tan confiable es y que vale la pena probar.

Estado actual: vision de producto, reglas para agentes y una primera capa local de datos con contrato JSON, fixtures diarios y script de consulta. La implementacion se construye por capas durante el curso con Codex.

## Problema

El ritmo de la inteligencia artificial genera demasiado ruido:

- lanzamientos repetidos en varias fuentes,
- repos que parecen importantes pero no tienen adopcion,
- demos sin documentacion suficiente,
- papers sin ejemplo practico,
- herramientas con impacto real mezcladas con marketing.

AI Radar debe ayudar a separar ruido de senales utiles.

## Producto Objetivo

Al final del curso, AI Radar debe poder:

- recopilar novedades de IA desde fuentes seleccionadas,
- normalizar noticias, repos, papers y productos,
- detectar duplicados y noticias parecidas,
- agrupar senales por tema,
- rankear por novedad, impacto, evidencia y accionabilidad,
- generar guias practicas para decidir que probar,
- exponer resultados en un dashboard,
- guardar trazas de decisiones y validaciones,
- desplegarse con infraestructura controlada.

## Estado Actual

El repositorio ya paso del estado inicial minimo a una primera capa local de datos. Actualmente contiene:

- `README.md`, con la vision del producto, stack objetivo y convenciones iniciales.
- `AGENTS.md`, con instrucciones operativas para agentes.
- `.gitignore`, con artefactos locales, credenciales, outputs y datos derivados ignorados.
- `schemas/dailySignals.schema.json`, contrato JSON local para senales diarias.
- `data/daily/2026-06-28.json`, fixture diario de ejemplo con senales normalizadas.
- `scripts/query_signals.py`, utilidad local para consultar fixtures diarios.
- `scripts/find_duplicate_signals.py`, utilidad local para identificar senales duplicadas o parecidas.
- `skills/airadar-query-signals/SKILL.md`, skill versionable para consultar senales locales con el script.
- `skills/guardar-senales-airadar/SKILL.md`, skill versionable para persistir fixtures en Supabase cuando el entorno server-side este configurado.
- `skills/airadar-news-signals/SKILL.md`, version repo de la skill de busqueda con handoff a persistencia.
- `skills/airadar-source-discovery/SKILL.md`, skill versionable para descubrir fuentes editoriales, deduplicarlas contra Notion y actualizar el cache local.
- `skills/desarrollo-frontend-airadar/SKILL.md`, skill versionable para construir y verificar frontend con datos declarados, estados, responsividad, accesibilidad, consola limpia y capturas.
- `supabase/migrations/20260706000000_create_airadar_signal_tables.sql`, migracion inicial ya aplicada al proyecto Supabase de desarrollo documentado en la seccion Persistencia Supabase.
- `api/signals.js` y `api/signals/import.js`, endpoints server-side para leer e importar senales persistidas.
- `src/server/`, modulos server-side sin dependencias externas para mapear fixtures y hablar con Supabase REST.
- `data/sources/ai-radar-sources.cache.json`, cache local de fuentes activas agrupadas por subagente.
- `data/sources/airadar-source-discovery.subagent.json`, configuracion del subagente editorial de descubrimiento de fuentes.
- `tests/test_query_signals.py` y `test-node/*.test.js`, pruebas locales para scripts, skills y mapeo server-side.

Tambien existen directorios locales reservados como `docs/` y `fixtures/`. Mientras no tengan archivos versionados, tratarlos como estructura de trabajo local y no como funcionalidad disponible.

## Datos Locales

Las busquedas diarias de senales se guardan como fixtures JSON en `data/daily/`.

- Contrato: `schemas/dailySignals.schema.json`
- Ejemplo diario: `data/daily/2026-06-28.json`
- Consultar senales locales: `python3 scripts/query_signals.py --day 2026-06-28 -n 3 --order impact`
- Identificar duplicados locales: `python3 scripts/find_duplicate_signals.py --threshold 0.72`
- Importar fixture a Supabase desde server-side: `node scripts/import_signals_to_supabase.mjs data/daily/2026-07-05.json`
- Skill local de consulta: `skills/airadar-query-signals/SKILL.md`
- Skill local de guardado: `skills/guardar-senales-airadar/SKILL.md`
- Cache local de fuentes editoriales: `data/sources/ai-radar-sources.cache.json`
- Subagente de descubrimiento editorial: `skills/airadar-source-discovery/SKILL.md`

Cada senal debe incluir fuente, evidencia, impacto, accion recomendada y estado. El contrato inicial usa `contractVersion: "1.0.0"` y esta pensado para evolucionar antes de conectar APIs externas o bases de datos.

## Comandos Disponibles

Existe un servidor local simple para el frontend y las funciones de lectura. Todavia no existe build frontend ni CLI `airadar`. `package.json` contiene pruebas Node.js y validacion combinada.

Comandos disponibles hoy:

- `npm run dev`
- `npm run notify:change`
- `python3 scripts/query_signals.py --day 2026-06-28 -n 3 --order impact`
- `python3 scripts/query_signals.py --order status --limit 5`
- `python3 scripts/query_signals.py --day 2026-07-04 -n 2 --order title --direction asc`
- `python3 scripts/find_duplicate_signals.py --threshold 0.72`
- `python3 -m unittest discover -s tests`
- `npm test`
- `npm run test:node`
- `npm run test:python`
- `npm run sync:source-cache -- --name "NVIDIA AI Blog" --url "https://blogs.nvidia.com/blog/category/deep-learning/" --category "Official" --frequency "Daily" --priority "Medium" --last-reviewed "2026-07-08" --notes "Fuente oficial para anuncios de IA aplicada, infraestructura acelerada y casos de uso NVIDIA."`
- `node scripts/import_signals_to_supabase.mjs data/daily/2026-07-05.json`
- `node scripts/send_change_notification.mjs --send`

Cuando se agreguen nuevos comandos de desarrollo, build, test o automatizacion, documentarlos aqui antes de asumir que existen.

## Publicacion en Vercel

AI Radar se publica como proyecto sin framework:

- Framework preset: `Other`.
- Build command: vacio.
- Output directory: `public`.
- Functions: `api/**/*.js`.

El deploy puede leer Supabase si las variables server-side estan configuradas. Si faltan `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY`, `GET /api/signals` usa los fixtures versionados de `data/daily/` como respaldo de demostracion. `vercel.json` incluye esos fixtures en el paquete de funciones.

Variables para Vercel:

- `SUPABASE_URL`: URL del proyecto Supabase.
- `SUPABASE_SERVICE_ROLE_KEY`: secreto server-side; nunca debe exponerse en frontend.
- `AIRADAR_API_TOKEN`: requerido solo para `POST /api/signals/import`.
- `SUPABASE_ANON_KEY`: reservado para frontend futuro; no usado actualmente.

## Persistencia Supabase

La persistencia remota es server-side y esta documentada en `docs/persistencia-supabase.md`.

- Migracion inicial: `supabase/migrations/20260706000000_create_airadar_signal_tables.sql`
- Variables: ver `.env.example`
- API lectura: `GET /api/signals?day=YYYY-MM-DD&limit=5&order=impact`
- API importacion: `POST /api/signals/import` con `Authorization: Bearer $AIRADAR_API_TOKEN`

Estado actual: la migracion inicial ya fue aplicada al proyecto Supabase de desarrollo `AIradar` (`xgprxcxwfvgagfcurumj`). Configurar secretos locales o de despliegue sigue requiriendo aprobacion explicita. Mientras la API no tenga variables de entorno, `data/daily/` sigue siendo la fuente local disponible.

Para desarrollo local, `npm run dev` carga `.env` desde la raiz del repositorio sin sobrescribir variables ya exportadas en el shell. Si `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` estan disponibles, `/api/signals` lee Supabase; si faltan, usa fixtures locales y reporta el origen de datos en la interfaz.

## Notificaciones de Publicacion

AI Radar incluye un pipeline versionado en `.github/workflows/notify-published-change.yml` para preparar un correo cuando se publica un cambio en GitHub o cuando GitHub recibe un `deployment_status` exitoso asociado a Vercel.

Los workflows usan majors actuales de GitHub Actions para mantener actualizaciones de seguridad sin fijar SHAs por ahora. Si se cambia a SHAs fijos o a otra politica de versionado, actualiza todos los workflows en la misma actividad para mantener consistencia.

Por seguridad, el comportamiento predeterminado es `dry-run`: el workflow compone el correo y lo imprime en la salida del job, pero no lo envia. El destinatario configurado por defecto es `hernandez.alvaro@gmail.com`.

Comando local para revisar el correo que se generaria:

- `npm run notify:change`

El envio real por Gmail API queda detras de variables de entorno seguras y requiere ejecutar:

- `node scripts/send_change_notification.mjs --send`

Secretos requeridos para envio real desde GitHub Actions:

- `GMAIL_CLIENT_ID`
- `GMAIL_CLIENT_SECRET`
- `GMAIL_REFRESH_TOKEN`
- `GMAIL_FROM`

Variables opcionales para enriquecer datos de Vercel:

- `VERCEL_PROJECT_ID`
- `VERCEL_PROJECT_NAME`
- `SEND_CHANGE_EMAIL=true`, como variable del repositorio, activa el envio automatico. Tambien puede activarse manualmente con el input `send_email=true` en `workflow_dispatch`.

El correo incluye repositorio, rama, autor, commit, archivos cambiados, enlace del workflow y, cuando exista, URL, ambiente y estado del deployment de Vercel.

## Stack Objetivo

El stack debe mantenerse simple para que el foco del curso sea Codex, no el framework.

- Frontend: HTML, CSS y JavaScript.
- Dominio: modulos JavaScript reutilizables.
- CLI: `airadar` para comandos internos del proyecto.
- Automatizacion local: scripts Node.js.
- Proyecto agent-friendly: Dekk cuando existan comandos que deban usar humanos y agentes.
- API: Vercel Functions cuando hagan falta endpoints.
- Datos locales: fixtures y snapshots antes de conectar servicios externos.
- Base de datos: Supabase cuando el contrato local ya funcione.
- QA: `node:test` para dominio y Playwright cuando exista interfaz visual.
- Demo final: video programatico con la evidencia del proyecto.

## Reglas Iniciales Para Codex

Antes de implementar, Codex debe distinguir:

- vision del producto,
- estado actual del repositorio,
- decisiones tecnicas tomadas,
- decisiones pendientes,
- limites de seguridad.

Codex no debe inventar archivos, comandos, servicios ni integraciones como si ya existieran.

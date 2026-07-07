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
- `supabase/migrations/20260706000000_create_airadar_signal_tables.sql`, migracion inicial pendiente de aplicar contra un proyecto Supabase de desarrollo.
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

No existe todavia servidor local de desarrollo, build frontend ni CLI `airadar`. Si existe `package.json` para pruebas Node.js y validacion combinada.

Comandos disponibles hoy:

- `npm run dev`
- `python3 scripts/query_signals.py --day 2026-06-28 -n 3 --order impact`
- `python3 scripts/query_signals.py --order status --limit 5`
- `python3 scripts/query_signals.py --day 2026-07-04 -n 2 --order title --direction asc`
- `python3 scripts/find_duplicate_signals.py --threshold 0.72`
- `python3 -m unittest discover -s tests`
- `npm test`
- `npm run test:node`
- `npm run test:python`
- `node scripts/import_signals_to_supabase.mjs data/daily/2026-07-05.json`

Cuando se agreguen nuevos comandos de desarrollo, build, test o automatizacion, documentarlos aqui antes de asumir que existen.

## Persistencia Supabase

La persistencia remota es server-side y esta documentada en `docs/persistencia-supabase.md`.

- Migracion inicial: `supabase/migrations/20260706000000_create_airadar_signal_tables.sql`
- Variables: ver `.env.example`
- API lectura: `GET /api/signals?day=YYYY-MM-DD&limit=5&order=impact`
- API importacion: `POST /api/signals/import` con `Authorization: Bearer $AIRADAR_API_TOKEN`

Estado actual: la migracion inicial ya fue aplicada al proyecto Supabase de desarrollo `AIradar` (`xgprxcxwfvgagfcurumj`). Configurar secretos locales o de despliegue sigue requiriendo aprobacion explicita. Mientras la API no tenga variables de entorno, `data/daily/` sigue siendo la fuente local disponible.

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

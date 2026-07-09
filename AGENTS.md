# Guía del Repositorio

## Estructura del Proyecto y Organización de Módulos

Este repositorio es el starter de **AI Radar**, un proyecto de curso para construir un dashboard de señales de IA preparado para trabajar con agentes. El repositorio actual ya contiene una primera capa local para datos de señales:

- `README.md`, que define la visión del producto, el stack objetivo y las reglas iniciales.
- `.gitignore`, que contiene los archivos ignorados.
- `AGENTS.md`, que define estas instrucciones para agentes.
- `schemas/dailySignals.schema.json`, contrato local para fixtures diarios de señales.
- `data/daily/2026-06-28.json`, fixture diario de ejemplo.
- `scripts/query_signals.py`, script local para consultar fixtures diarios.
- `tests/test_query_signals.py`, prueba local para validar el script y la convención del skill.

También pueden existir directorios locales vacíos o ignorados como `docs/` y `fixtures/`. No los trates como funcionalidad disponible hasta que tengan archivos versionados o documentación explícita.

Todavía no existen código fuente de aplicación, tests, frontend ni assets versionados. Cuando empiece la implementación, prefiere una estructura simple: `src/` para módulos JavaScript reutilizables, `tests/` para archivos de `node:test`, `fixtures/` para datos locales de ejemplo y `public/` o `assets/` para archivos del frontend.

## Comandos de Build, Test y Desarrollo

Todavía no existen comandos de build, test o desarrollo. No asumas que `npm test`, `npm run dev` o la CLI `airadar` están disponibles hasta que los archivos necesarios estén versionados.

Comando disponible hoy para consultar datos locales:

- `python3 scripts/query_signals.py --day 2026-06-28 -n 3 --order impact`

Comando disponible hoy para validar el script y la convención local del skill:

- `python3 -m unittest discover -s tests`

Comandos futuros esperados:

- `node --test` para ejecutar tests de dominio cuando existan archivos de prueba.
- `npm run dev` para levantar un frontend o servidor API local cuando exista `package.json`.
- `airadar <comando>` para automatización del proyecto cuando la CLI esté implementada.

Documenta cada comando nuevo en `README.md` cuando se introduzca.

## Estilo de Código y Convenciones de Nombres

Usa HTML, CSS y JavaScript sin frameworks salvo que se adopte otra herramienta explícitamente. Mantén módulos pequeños y enfocados en dominio. Prefiere nombres descriptivos como `normalizeSignal.js`, `rankSignals.js` o `dedupeSignals.js`.

Usa indentación de 2 espacios para JavaScript, HTML, CSS, JSON y ejemplos en Markdown. Mantén los comentarios breves y útiles. Evita agregar frameworks o servicios antes de tener claro el contrato local.

## Guías de Testing

El framework objetivo de pruebas es `node:test` de Node.js para lógica de dominio. Agrega tests junto al comportamiento que validan o bajo `tests/`, con nombres como `rankSignals.test.js`.

Usa fixtures y snapshots antes de conectar servicios externos. Los tests deben cubrir normalización, deduplicación, agrupación, ranking y reglas de trazabilidad conforme esos módulos se agreguen.

## Guías de Commits y Pull Requests

El historial actual usa prefijos estilo Conventional Commits, por ejemplo:

- `docs: definir README inicial de AI Radar`
- `chore: crear repositorio inicial de AI Radar`

Sigue ese patrón con resúmenes concisos en español o inglés. Usa `docs:`, `chore:`, `feat:`, `fix:` y `test:` según corresponda.

Los pull requests deben explicar el cambio, listar la validación realizada y mencionar comandos, archivos o supuestos nuevos. Incluye capturas cuando agregues interfaz visual.

## Instrucciones Específicas para Agentes

Antes de implementar, distingue la visión del producto del estado actual del repositorio. No inventes archivos, comandos, integraciones ni servicios desplegados. Prefiere comportamiento local incremental con fixtures antes de APIs externas, bases de datos o automatización.

Cuando agregues o modifiques una funcionalidad de AI Radar, considera activar la skill `airadar-figma-pipeline` para mantener actualizado el mapa visual del proyecto en Figma. La skill debe preparar primero una propuesta gráfica basada solo en funcionalidad real del repositorio y debe pedir autorización explícita al usuario desarrollador antes de crear, editar, publicar o actualizar cualquier contenido en Figma.

## Branch Principal y CI

El branch principal protegido actual de este repositorio es `main`. Los workflows de GitHub Actions que protegen Pull Requests deben apuntar a `main` mientras `origin/HEAD` y `ai-radar/HEAD` resuelvan a esa rama.

Si el branch principal cambia, actualiza en la misma actividad:

- `origin/HEAD` o el remoto equivalente usado por el equipo.
- Los filtros `branches` de `.github/workflows/*.yml`.
- Las reglas de protección en GitHub.
- Esta documentación y `README.md`.

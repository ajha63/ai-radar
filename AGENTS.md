# Guía del Repositorio

## Estructura del Proyecto y Organización de Módulos

Este repositorio es **AI Radar**, un proyecto de curso para construir un dashboard de señales de IA preparado para trabajar con agentes. El repositorio actual ya contiene una capa local de datos, una interfaz frontend simple, endpoints server-side y automatización local:

- `README.md`, que define la visión del producto, el stack objetivo y las reglas iniciales.
- `.gitignore`, que contiene los archivos ignorados.
- `AGENTS.md`, que define estas instrucciones para agentes.
- `schemas/dailySignals.schema.json`, contrato local para fixtures diarios de señales.
- `data/daily/*.json`, fixtures diarios de ejemplo.
- `scripts/query_signals.py` y `scripts/find_duplicate_signals.py`, scripts locales para consultar y deduplicar fixtures.
- `src/server/`, módulos server-side para fixtures, Supabase REST, cache de fuentes y notificaciones.
- `api/signals.js` y `api/signals/import.js`, endpoints Vercel para lectura e importación de señales.
- `public/`, frontend HTML/CSS/JavaScript sin framework.
- `test-node/*.test.js` y `tests/*.py`, pruebas Node.js y Python.
- `skills/`, skills versionadas del proyecto.

También pueden existir directorios locales ignorados como `fixtures/` o artefactos generados. No los trates como funcionalidad disponible hasta que tengan archivos versionados o documentación explícita.

Cuando agregues implementación nueva, conserva la estructura simple existente: `src/` para módulos JavaScript reutilizables, `test-node/` para `node:test`, `tests/` para pruebas Python, `data/` para fixtures versionados y `public/` para el frontend.

## Comandos de Build, Test y Desarrollo

El repositorio ya incluye comandos de desarrollo y pruebas en `package.json`. No asumas que existe una CLI `airadar` hasta que esté implementada y documentada.

Comandos disponibles hoy:

- `npm run dev`
- `npm test`
- `npm run test:node`
- `npm run test:python`
- `python3 scripts/query_signals.py --day 2026-06-28 -n 3 --order impact`
- `python3 scripts/find_duplicate_signals.py --threshold 0.72`
- `python3 -m unittest discover -s tests`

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

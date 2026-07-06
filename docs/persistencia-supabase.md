# Persistencia Supabase para AI Radar

AI Radar mantiene `data/daily/YYYY-MM-DD.json` como respaldo local y usa Supabase como persistencia server-side cuando el proyecto de desarrollo este conectado.

## Estado de Conexion

El plugin Supabase esta conectado al proyecto de desarrollo:

- Nombre: `AIradar`
- Project ref: `xgprxcxwfvgagfcurumj`
- Region: `us-east-2`
- Postgres: `17`

La migracion inicial fue aplicada via plugin Supabase y registrada como `20260706141203_create_airadar_signal_tables`.

## Modelo Minimo

La migracion inicial versionada en el repo esta en:

```text
supabase/migrations/20260706000000_create_airadar_signal_tables.sql
```

Tablas:

- `signal_sources`: fuente canonica por URL normalizada.
- `signal_batches`: corrida diaria o busqueda importada.
- `signals`: senales normalizadas vinculadas a batch y fuente.

Las tablas tienen RLS activado y no conceden acceso a `anon` ni `authenticated`. La API usa `SUPABASE_SERVICE_ROLE_KEY` solo en server-side.

## Variables de Entorno

Ver `.env.example`.

- `SUPABASE_URL`: URL del proyecto Supabase.
- `SUPABASE_SERVICE_ROLE_KEY`: secreto server-side para la API e importaciones.
- `SUPABASE_ANON_KEY`: reservado para frontend futuro, no usado por la importacion.
- `AIRADAR_API_TOKEN`: token simple para proteger `POST /api/signals/import`.

## API Server-Side

Endpoints versionados:

- `GET /api/signals?day=YYYY-MM-DD&limit=5&order=impact`
- `POST /api/signals/import`

El endpoint de importacion exige:

```text
Authorization: Bearer $AIRADAR_API_TOKEN
```

## Flujo de Guardado

1. Generar o editar el fixture local en `data/daily/YYYY-MM-DD.json`.
2. Validar lectura local:

   ```bash
   python3 scripts/query_signals.py --day YYYY-MM-DD --limit 1
   ```

3. Revisar duplicados:

   ```bash
   python3 scripts/find_duplicate_signals.py --day YYYY-MM-DD --threshold 0.72
   ```

4. Importar a Supabase desde server-side:

   ```bash
   node scripts/import_signals_to_supabase.mjs data/daily/YYYY-MM-DD.json
   ```

5. Validar readback por API cuando exista servidor:

   ```bash
   curl -sS "$AIRADAR_API_BASE_URL/api/signals?day=YYYY-MM-DD&limit=5&order=impact"
   ```

## Riesgos

- Cambios futuros de schema requieren aprobacion explicita antes de aplicar nuevas migraciones.
- `SUPABASE_SERVICE_ROLE_KEY` no debe exponerse en frontend, fixtures, logs ni README.
- El modelo SQL conserva `raw_signal` y `raw_batch` para absorber cambios del contrato sin migraciones prematuras.
- La primera importacion historica debe tratar duplicados como idempotentes por `query_date + topic`, fuente normalizada y `batch_id + local_id`.

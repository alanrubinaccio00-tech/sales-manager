# REX Sales Manager

App web para trackear la producción diaria de los 30 agentes part-time del equipo REX. El admin ve quién produce, quién no reporta, y compara contra los datos reales del CRM semanalmente.

**Stack:** Next.js 15 (App Router) · Supabase (Postgres + Auth) · Tailwind · shadcn/ui · Recharts · Vercel.

---

## 1. Crear el proyecto Supabase

1. Entra a https://supabase.com y crea un proyecto nuevo (`rex-sales-manager`, región más cercana a tu equipo).
2. Anota del dashboard (Settings → API):
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (secreta, server-side)
3. Abre el **SQL Editor** y ejecuta el archivo `supabase/migrations/0001_initial_schema.sql`. Esto crea:
   - Tabla `profiles` (extiende `auth.users`)
   - Tabla `daily_reports`
   - Tabla `weekly_audits`
   - Trigger que crea un `profile` automáticamente al registrarse un usuario
   - Función `is_admin()` usada por las policies
   - Todas las Row Level Security policies

---

## 2. Correr localmente

```bash
# Clona e instala deps
npm install

# Copia el ejemplo de env y llénalo con tus valores
cp .env.local.example .env.local

# Dev server
npm run dev
```

Abre http://localhost:3000 y regístrate con tu email + nombre completo. Supabase te va a pedir confirmar el email (a menos que desactives esa opción en **Authentication → Providers → Email**).

### Convertirte en admin

Después del primer signup, Supabase te marcó como `agent`. Para convertirte en admin, abre el **SQL Editor** y corre:

```sql
update public.profiles
set role = 'admin'
where full_name = 'Alan Rubin';  -- tu nombre exacto
```

(O usa `where id = '...'` si prefieres.)

Refresca la app y deberías entrar automáticamente a `/admin`.

---

## 3. Páginas

### Públicas
- `/login`
- `/signup`

### Agente (`/app`)
- `/app` — dashboard personal, embudo semana actual, tasas, evolución 12 semanas vs. benchmark
- `/app/report` — formulario diario (mobile-first)
- `/app/leaderboard` — ranking público por cierres de la semana

### Admin (`/admin`)
- `/admin` — tabla de los 30 agentes, check si reportaron hoy, totales del equipo
- `/admin/agent/[id]` — detalle por agente (semana + últimas 4, histórico, reportes recientes)
- `/admin/audit` — comparación reporte vs. CRM semana por semana. Flag rojo si >20% de discrepancia en 2+ métricas
- `/admin/agents` — activar/desactivar, asignar rol

---

## 4. Deploy en Vercel

1. Sube el repo a GitHub.
2. En Vercel: **Add New → Project → Import** el repo.
3. En la pantalla de environment variables, pega las tres:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deploy. URL pública: `https://tu-proyecto.vercel.app`.

Cada `git push` redesplega automáticamente.

En Supabase: **Authentication → URL Configuration** → añade tu dominio de Vercel (y `localhost:3000`) como Site URL + Redirect URLs.

---

## 5. Lógica clave

- **Semana:** lunes 00:00 – domingo 23:59 en **America/New_York**.
- **Tasas:** cada paso del embudo muestra `siguiente / anterior`. Cuando el denominador es 0, se muestra `—`.
- **Benchmark:** promedio y top 20% de cierres por semana entre agentes activos que reportaron.
- **Leaderboard:** ranking por cierres; desempate por (1) prima, (2) tasa de cierre / presentación, (3) nombre.
- **Discrepancia auditoría:** `|reportado − CRM| / max(reportado, CRM)`. Si excede 20% en 2+ métricas → flag rojo.
- **RLS:** los agentes solo escriben en sus propios reportes; el admin hace todo. Las lecturas de `daily_reports` están abiertas a authenticated porque el leaderboard y los dashboards del equipo agregan datos de todos.

---

## 6. Estructura

```
src/
├── app/
│   ├── layout.tsx, globals.css, page.tsx
│   ├── login/, signup/
│   ├── app/           → agente
│   │   ├── page.tsx (dashboard)
│   │   ├── report/page.tsx
│   │   └── leaderboard/page.tsx
│   ├── admin/
│   │   ├── page.tsx
│   │   ├── agent/[id]/page.tsx
│   │   ├── audit/page.tsx
│   │   └── agents/page.tsx
│   └── actions/       → server actions (reports, audits, agents)
├── components/        → NavBar, StatCard, Funnel, WeeklyChart, forms
├── lib/
│   ├── supabase/      → client, server, middleware
│   ├── dates.ts       → semana NY, helpers
│   ├── metrics.ts     → totales, tasas, discrepancia
│   ├── queries.ts     → agregaciones para dashboards
│   ├── types.ts       → Database, Profile, DailyReport…
│   └── utils.ts
└── middleware.ts      → protección por sesión + rol
supabase/migrations/
└── 0001_initial_schema.sql
```

---

## 7. Siguientes iteraciones

1. Webhook GoHighLevel → llenar `weekly_audits.crm_*` automáticamente.
2. WhatsApp bot para reporte diario (Twilio Conversations o WhatsApp Cloud API).
3. Integración con Gong/Chorus para adherencia de guión.
4. Dashboard financiero: prima vs. gasto en ads por agente (ROI por cabeza).

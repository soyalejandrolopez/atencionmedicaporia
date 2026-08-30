# 🏥 MediCuidar IA

SaaS de **gestión de clínicas y reserva de citas** con **agentes de IA** para médicos y pacientes.

- Los **pacientes** programan citas manualmente o mediante un asistente conversacional de IA.
- Los **médicos** gestionan su disponibilidad semanal y revisan su agenda con un agente de IA.
- La **IA automatiza el proceso de reserva**: entiende los síntomas, recomienda especialidad, consulta disponibilidad real y reserva la cita.

**Stack:** Nuxt 3 + Nitro · Cloudflare D1 · Cloudflare Workers AI · Wrangler · TypeScript

---

## ✨ Funcionalidades

| Área | Descripción |
|------|-------------|
| 🔐 **Auth** | Registro e inicio de sesión (paciente/médico) con sesiones por token (PBKDF2-SHA256) |
| 🩺 **Directorio de médicos** | Especialidades, valoraciones, precios y disponibilidad en tiempo real |
| 📅 **Reserva manual** | Selección de especialidad → médico → fecha → turno libre → confirmación |
| 🤖 **Agente de reservas (Medi)** | Chatea con el paciente, recomienda especialidad, consulta turnos y reserva con `booked_by = agent` |
| 🧑‍⚕️ **Agente del médico (Asist)** | Resumen del día, ingresos estimados, consulta de citas y gestión de disponibilidad conversacional |
| 📋 **Agenda del médico** | Confirmar/completar/cancelar citas, estadísticas del día |
| 🗓️ **Disponibilidad semanal** | Plantilla por día/hora con duración de turno configurable |

## 🤖 Agentes de IA (tool calling)

Ambos agentes usan **tool calling** con `@cf/zai-org/glm-4.7-flash` (modelo del catálogo de Workers AI optimizado para tool calling multilingüe).

**Bucle del agente** (`server/ai/run-agent.ts`): el modelo recibe las herramientas → devuelve `tool_calls` → se ejecutan contra D1 → el resultado se realimenta → se repite hasta obtener una respuesta final.

**Herramientas del agente de reservas** (`server/ai/tools.ts`):
`get_specialties`, `search_doctors`, `get_doctor_slots`, `book_appointment`, `get_my_appointments`, `cancel_appointment`

**Herramientas del agente del médico:**
`get_doctor_id`, `get_schedule`, `get_availability_template`, `update_availability`, `get_day_summary`

> La conversación (con `user_id`) y cada mensaje/herramienta ejecutada se guardan en las tablas `conversations` y `messages`.

## 🚀 Puesta en marcha

### 1. Requisitos
- Node.js ≥ 20
- Cuenta de Cloudflare (gratuita)

### 2. Instalación

```bash
npm install
```

### 3. Crear la base de datos D1

```bash
# 1) Crea el recurso en tu cuenta
wrangler d1 create atencion-medica-db
# → copia el database_id que devuelve

# 2) Pégalo en dos sitios:
#    - wrangler.toml  →  database_id = "..."   (producción)
#    - nuxt.config.ts →  devProxy.d1.id = "..." (desarrollo local)
```

### 4. Migraciones y datos demo

```bash
# Local
npm run db:migrate:local
npm run db:seed:local

# Remoto
npm run db:migrate
npm run db:seed
```

**Usuarios demo** (contraseña de todos: `demo1234`):

| Email | Rol |
|-------|-----|
| `laura@medicuidar.dev` | Médica (Cardiología) |
| `carlos@medicuidar.dev` | Médico (Medicina general) |
| `sofia@medicuidar.dev` | Médica (Pediatría) |
| `andres@medicuidar.dev` | Médico (Dermatología) |
| `paciente@medicuidar.dev` | Paciente |

### 5. Desarrollo local

```bash
npm run dev
```

Abre **http://localhost:3000**. El módulo `nitro-cloudflare-dev` conecta el dev server con los bindings locales de D1 (`DB`) y Workers AI (`AI`) definidos en `wrangler.toml`.

> El agente de IA llama al modelo real de Workers AI (requiere haber iniciado sesión con `wrangler login`). Sin credenciales, el resto del SaaS funciona igual.

### 6. Despliegue en Cloudflare

```bash
wrangler login
npm run deploy
```

El build genera un Worker (`preset: cloudflare_module`) que se publica con las migraciones de D1 aplicadas.

---

## 🗂️ Estructura del proyecto

```
├── app/                       # Frontend (srcDir)
│   ├── assets/css/main.css    # Design system
│   ├── components/            # Header, DoctorCard, AgentChat, Pill…
│   ├── composables/           # useAuth, useToast
│   ├── layouts/default.vue
│   └── pages/
│       ├── index.vue          # Landing
│       ├── login.vue / register.vue
│       ├── booking/           # Reserva manual
│       ├── agent/             # Chat con los agentes de IA
│       └── doctor/            # Agenda + disponibilidad
├── server/                    # Backend (serverDir)
│   ├── api/                   # Rutas REST (auth, doctors, appointments, availability, agent)
│   ├── ai/                    # run-agent.ts (bucle), tools.ts (herramientas), agents.ts (prompts)
│   └── utils/                 # cloudflare.ts (bindings), auth.ts, db.ts
├── db/
│   ├── migrations/0001_init.sql
│   └── seed.sql
├── nuxt.config.ts
└── wrangler.toml
```

## 🔌 API principal

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/register` | Registro (paciente o médico) |
| POST | `/api/auth/login` | Login → `{ token, user }` |
| GET | `/api/auth/me` | Usuario actual |
| GET | `/api/doctors?specialty=` | Lista de médicos activos |
| GET | `/api/doctors/:id/slots?date=` | Turnos libres de una fecha |
| POST | `/api/appointments` | Crear cita (paciente) |
| PATCH | `/api/appointments/:id` | Cambiar estado |
| GET/POST | `/api/availability` | Plantilla semanal del médico |
| POST | `/api/agent/chat` | Mensaje al agente (`agent: 'booking' \| 'doctor'`) |

## 🛠️ Notas técnicas

- **Autenticación:** tokens opacos en la tabla `sessions`; contraseñas con PBKDF2-SHA256 (WebCrypto, funciona en Workers).
- **Concurrencia:** `isSlotAvailable` valida que el turno no esté ocupado y pertenezca a la plantilla antes de insertar.
- **Modelo LLM:** `@cf/zai-org/glm-4.7-flash` (recomendado por Cloudflare en 2026). Cámbialo en `server/ai/run-agent.ts` si el catálogo evoluciona.
- **Idioma:** interfaz y agentes en español; la búsqueda de especialidades es tolerante a acentos y mayúsculas.

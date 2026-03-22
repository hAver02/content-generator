# SmartFlow AI — Tickets de Desarrollo

> Organizado por módulos en orden de construcción. Cada ticket es independiente y ejecutable.
> Última actualización: Marzo 2026

---

## Orden de módulos

| # | Módulo | Razón del orden |
|---|---|---|
| 1 | Infraestructura & Setup | Base de todo — sin esto nada corre |
| 2 | Autenticación | El usuario debe poder entrar antes que todo |
| 3 | Proyectos | Primera acción post-login |
| 4 | Conexión con Instagram (OAuth) | Necesario para cualquier publicación |
| 5 | Dashboard & Calendario | La pantalla principal de la app |
| 6 | Formulario de publicación individual | Core del MVP modo manual |
| 7 | Formulario de carga en lote | Potencia el modo manual |
| 8 | Motor de publicación automática | El corazón del sistema |
| 9 | Notificaciones de error | Cierra el loop de publicación |
| 10 | Onboarding | Pule la experiencia de primer uso |

---

---

# MÓDULO 1 — Infraestructura & Setup

> Objetivo: tener el proyecto corriendo localmente con Supabase conectado y la base de datos creada.

---

### ✅ TICKET-001 — Inicializar proyecto React con Vite y configurar estructura de carpetas

**Tipo:** Setup
**Prioridad:** Crítica
**Dependencias:** Ninguna

**Descripción:**
Crear el proyecto base de React usando Vite como bundler. Configurar la estructura de carpetas que vamos a usar en todo el proyecto para mantener el código ordenado y escalable.

**Estructura de carpetas a crear:**
```
src/
  components/      → componentes reutilizables de UI
  pages/           → páginas de la app (una por ruta)
  hooks/           → custom hooks de React
  lib/             → configuraciones de librerías externas (supabase client, etc.)
  services/        → funciones que llaman a Supabase o APIs externas
  store/           → estado global si se necesita
  types/           → tipos de TypeScript
  utils/           → funciones utilitarias puras
  assets/          → imágenes, íconos estáticos
```

**Tareas:**
- [x] Crear proyecto con `npm create vite@latest smartflow-ai -- --template react-ts`
- [x] Instalar dependencias base: `react-router-dom`, `@supabase/supabase-js`, `date-fns`
- [x] Crear la estructura de carpetas definida arriba
- [x] Configurar `tsconfig.json` con paths aliases (`@/` apunta a `src/`)
- [x] Crear archivo `.env.local` con variables de entorno vacías y `.env.example` con las keys necesarias
- [x] Configurar `.gitignore` para excluir `.env.local` y `node_modules`
- [x] Verificar que el proyecto corre con `npm run dev`

**Variables de entorno necesarias:**
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_META_APP_ID=
```

**Criterio de aceptación:**
- El proyecto corre en `localhost:5173` sin errores
- La estructura de carpetas está creada
- El archivo `.env.example` documenta todas las variables necesarias

---

### ✅ TICKET-002 — Crear proyecto en Supabase y configurar cliente

**Tipo:** Setup
**Prioridad:** Crítica
**Dependencias:** TICKET-001

**Descripción:**
Crear el proyecto en Supabase, obtener las credenciales y configurar el cliente de Supabase en el frontend para que toda la app pueda comunicarse con la base de datos y los servicios.

**Tareas:**
- [x] Crear proyecto nuevo en supabase.com
- [x] Copiar `Project URL` y `anon public key` al `.env.local`
- [x] Crear archivo `src/lib/supabase.ts` con la inicialización del cliente:
```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```
- [x] Verificar conexión haciendo una query de prueba desde el frontend

**Criterio de aceptación:**
- El cliente de Supabase se inicializa sin errores
- Una query de prueba a Supabase retorna respuesta (aunque sea vacía)

---

### ✅ TICKET-003 — Crear esquema completo de base de datos en Supabase

**Tipo:** Base de datos
**Prioridad:** Crítica
**Dependencias:** TICKET-002

**Descripción:**
Crear todas las tablas de la base de datos con sus columnas, tipos, relaciones y políticas de seguridad (RLS — Row Level Security). Este es el esquema definitivo del MVP.

**SQL a ejecutar en Supabase SQL Editor:**

```sql
-- Tabla de proyectos
CREATE TABLE projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  logo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de cuentas de redes sociales
CREATE TYPE social_platform AS ENUM ('instagram');

CREATE TABLE social_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  platform social_platform NOT NULL,
  username TEXT NOT NULL,
  access_token TEXT NOT NULL,
  token_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de publicaciones
CREATE TYPE post_type AS ENUM ('post', 'story', 'reel');
CREATE TYPE post_status AS ENUM ('programado', 'publicado', 'fallido');

CREATE TABLE posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  social_account_id UUID REFERENCES social_accounts(id) ON DELETE CASCADE NOT NULL,
  type post_type NOT NULL,
  file_url TEXT NOT NULL,
  caption TEXT,
  hashtags TEXT,
  location TEXT,
  scheduled_at TIMESTAMPTZ NOT NULL,
  published_at TIMESTAMPTZ,
  status post_status DEFAULT 'programado' NOT NULL,
  instagram_post_id TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de notificaciones
CREATE TABLE notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance del cron job
CREATE INDEX idx_posts_scheduled_at ON posts(scheduled_at);
CREATE INDEX idx_posts_status ON posts(status);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(read);
```

**Políticas de seguridad (RLS):**
```sql
-- Habilitar RLS en todas las tablas
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Projects: el usuario solo ve sus propios proyectos
CREATE POLICY "Users can manage own projects"
ON projects FOR ALL
USING (auth.uid() = user_id);

-- Social accounts: el usuario solo ve cuentas de sus proyectos
CREATE POLICY "Users can manage own social accounts"
ON social_accounts FOR ALL
USING (
  project_id IN (
    SELECT id FROM projects WHERE user_id = auth.uid()
  )
);

-- Posts: el usuario solo ve posts de sus proyectos
CREATE POLICY "Users can manage own posts"
ON posts FOR ALL
USING (
  project_id IN (
    SELECT id FROM projects WHERE user_id = auth.uid()
  )
);

-- Notifications: el usuario solo ve sus propias notificaciones
CREATE POLICY "Users can manage own notifications"
ON notifications FOR ALL
USING (auth.uid() = user_id);
```

**Criterio de aceptación:**
- Todas las tablas se crean sin errores
- Los enums están correctamente definidos
- RLS está habilitado en todas las tablas
- Los índices están creados
- Verificar en el dashboard de Supabase que las tablas aparecen correctamente

---

### ✅ TICKET-004 — Configurar Supabase Storage para archivos de publicaciones

**Tipo:** Infraestructura
**Prioridad:** Crítica
**Dependencias:** TICKET-002

**Descripción:**
Crear y configurar el bucket de Storage en Supabase donde se van a guardar las imágenes y videos que los usuarios suben para sus publicaciones.

**Tareas:**
- [x] Crear bucket llamado `posts-media` en Supabase Storage
- [x] Configurar el bucket como **privado** (los archivos no son públicos por URL directa)
- [x] Crear política de acceso: el usuario solo puede subir/leer archivos dentro de su propia carpeta (`{user_id}/`)
- [x] Configurar límites del bucket:
  - Tamaño máximo por archivo: **100 MB**
  - Tipos de archivo permitidos: `image/jpeg`, `image/png`, `image/webp`, `video/mp4`, `video/quicktime`
- [x] Crear función helper en `src/services/storage.ts` para subir archivos:

```typescript
export async function uploadPostMedia(
  file: File,
  userId: string,
  projectId: string
): Promise<string> {
  const fileExt = file.name.split('.').pop()
  const fileName = `${userId}/${projectId}/${Date.now()}.${fileExt}`

  const { error } = await supabase.storage
    .from('posts-media')
    .upload(fileName, file)

  if (error) throw error

  const { data } = supabase.storage
    .from('posts-media')
    .getPublicUrl(fileName)

  return data.publicUrl
}
```

**Criterio de aceptación:**
- El bucket `posts-media` existe en Supabase
- Un archivo de prueba se puede subir y recuperar correctamente
- Archivos fuera de los tipos permitidos son rechazados
- Archivos mayores a 100MB son rechazados

---

### ✅ TICKET-005 — Configurar React Router y estructura de rutas

**Tipo:** Frontend
**Prioridad:** Alta
**Dependencias:** TICKET-001

**Descripción:**
Configurar el sistema de rutas de la aplicación con React Router. Definir todas las rutas del MVP y crear los componentes de página vacíos como placeholders.

**Rutas a definir:**
```
/login                    → Página de login
/register                 → Página de registro
/onboarding               → Flujo de primer uso
/                         → Dashboard principal (calendario) — protegida
/projects                 → Lista de proyectos — protegida
/projects/new             → Crear nuevo proyecto — protegida
/projects/:id/settings    → Configuración del proyecto — protegida
```

**Tareas:**
- [x] Instalar `react-router-dom` si no está instalado
- [x] Crear `src/App.tsx` con la configuración de rutas usando `<BrowserRouter>`
- [x] Crear componente `<ProtectedRoute>` que redirige a `/login` si el usuario no está autenticado
- [x] Crear páginas vacías (solo con un `<h1>` placeholder) para cada ruta
- [x] Configurar ruta 404 que redirige al dashboard si está autenticado o a login si no

**Criterio de aceptación:**
- Navegar a cada ruta renderiza el componente correcto
- Intentar acceder a una ruta protegida sin sesión redirige a `/login`
- La ruta `/` con sesión activa renderiza el dashboard

---

---

# MÓDULO 2 — Autenticación

> Objetivo: el usuario puede registrarse, iniciar sesión y mantener su sesión activa.

---

### ✅ TICKET-006 — Página de registro de usuario

**Tipo:** Frontend + Auth
**Prioridad:** Crítica
**Dependencias:** TICKET-002, TICKET-005

**Descripción:**
Crear la página de registro donde un nuevo usuario puede crear su cuenta con email y contraseña.

**Campos del formulario:**
- Email (requerido, validar formato)
- Contraseña (requerido, mínimo 8 caracteres)
- Confirmar contraseña (requerido, debe coincidir con contraseña)

**Comportamiento:**
- Al hacer submit exitoso → redirigir a `/onboarding`
- Si el email ya existe → mostrar mensaje de error claro: "Ya existe una cuenta con este email"
- Si las contraseñas no coinciden → error de validación inline antes de hacer submit
- Mientras el request está en curso → deshabilitar botón y mostrar loading

**Tareas:**
- [x] Crear `src/pages/Register.tsx` con el formulario
- [x] Crear `src/services/auth.ts` con la función `registerUser(email, password)`
- [x] La función usa `supabase.auth.signUp({ email, password })`
- [x] Manejar todos los estados: idle, loading, error, success
- [x] Agregar link "Ya tenés cuenta → Iniciar sesión" que lleva a `/login`

**Criterio de aceptación:**
- Un usuario nuevo puede registrarse con email y contraseña
- Los errores de validación se muestran inline sin recargar la página
- Al registrarse exitosamente redirige a `/onboarding`
- Un email ya registrado muestra un mensaje de error claro

---

### ✅ TICKET-007 — Página de login

**Tipo:** Frontend + Auth
**Prioridad:** Crítica
**Dependencias:** TICKET-006

**Descripción:**
Crear la página de login donde un usuario existente puede iniciar sesión.

**Campos del formulario:**
- Email (requerido)
- Contraseña (requerido)

**Comportamiento:**
- Al hacer submit exitoso → redirigir a `/` (dashboard)
- Si las credenciales son incorrectas → mostrar mensaje: "Email o contraseña incorrectos"
- Mientras el request está en curso → deshabilitar botón y mostrar loading
- Si el usuario ya tiene sesión activa y navega a `/login` → redirigir a `/`

**Tareas:**
- [x] Crear `src/pages/Login.tsx` con el formulario
- [x] Agregar función `loginUser(email, password)` en `src/services/auth.ts`
- [x] La función usa `supabase.auth.signInWithPassword({ email, password })`
- [x] Agregar link "¿Olvidaste tu contraseña?" (funcionalidad futura, por ahora placeholder)
- [x] Agregar link "No tenés cuenta → Registrate" que lleva a `/register`

**Criterio de aceptación:**
- Un usuario existente puede iniciar sesión correctamente
- Credenciales incorrectas muestran un mensaje de error claro
- Al login exitoso redirige al dashboard
- Si ya hay sesión activa, `/login` redirige al dashboard automáticamente

---

### ✅ TICKET-008 — Manejo de sesión global y logout

**Tipo:** Frontend + Auth
**Prioridad:** Crítica
**Dependencias:** TICKET-007

**Descripción:**
Crear el sistema de manejo de sesión global para que toda la app sepa si hay un usuario autenticado, y permitir cerrar sesión desde cualquier parte de la app.

**Tareas:**
- [x] Crear `src/hooks/useAuth.ts` — custom hook que expone:
  - `user` — el usuario actual (o `null` si no hay sesión)
  - `loading` — booleano mientras se verifica la sesión inicial
  - `logout` — función para cerrar sesión
- [x] Usar `supabase.auth.getSession()` para verificar sesión al cargar la app
- [x] Usar `supabase.auth.onAuthStateChange()` para escuchar cambios de sesión en tiempo real
- [x] Agregar botón de logout en el header del dashboard que llama a `supabase.auth.signOut()`
- [x] Al hacer logout → limpiar estado global y redirigir a `/login`
- [x] Mientras se verifica la sesión inicial → mostrar pantalla de loading para evitar flash de contenido incorrecto

**Criterio de aceptación:**
- Al recargar la página, la sesión se mantiene si el token no venció
- El logout limpia la sesión y redirige a login
- No hay flash de pantalla incorrecta al cargar la app (primero verifica sesión, luego renderiza)
- `useAuth` puede usarse desde cualquier componente de la app

---

---

# MÓDULO 3 — Proyectos

> Objetivo: el usuario puede crear y gestionar proyectos, y seleccionar el proyecto activo.

---

### ✅ TICKET-009 — Crear nuevo proyecto

**Tipo:** Frontend + Backend
**Prioridad:** Crítica
**Dependencias:** TICKET-003, TICKET-008

**Descripción:**
Permitir al usuario crear un nuevo proyecto con nombre, descripción opcional y logo opcional.

**Campos del formulario:**
- Nombre del proyecto (requerido, máximo 50 caracteres)
- Descripción del negocio (opcional, máximo 200 caracteres)
- Logo (opcional — subir imagen, se guarda en Supabase Storage en bucket `project-logos`)

**Comportamiento:**
- Al crear exitosamente → redirigir al dashboard con el nuevo proyecto seleccionado
- El `user_id` se toma de la sesión activa, no lo ingresa el usuario

**Tareas:**
- [x] Crear `src/pages/NewProject.tsx` con el formulario
- [x] Crear `src/services/projects.ts` con la función `createProject(name, description?, logoFile?)`
- [x] Si hay logo: subirlo a Storage primero, obtener URL, luego guardar el proyecto
- [x] Crear bucket `project-logos` en Supabase Storage (público, máximo 5MB, solo imágenes)
- [x] Insertar en tabla `projects` con el `user_id` del usuario autenticado
- [x] Validar que el nombre no esté vacío antes de hacer submit

**Criterio de aceptación:**
- El usuario puede crear un proyecto solo con nombre
- El logo se sube correctamente y se muestra preview antes de guardar
- Al crear el proyecto, aparece en el dashboard como proyecto activo
- El proyecto queda vinculado al `user_id` correcto en la base de datos

---

### ✅ TICKET-010 — Selector de proyecto activo en el sidebar

**Tipo:** Frontend
**Prioridad:** Alta
**Dependencias:** TICKET-009

**Descripción:**
En el sidebar del dashboard, mostrar el proyecto activo y permitir cambiar entre proyectos o crear uno nuevo. Todo el contenido del dashboard (calendario, stats, publicaciones) debe corresponder al proyecto activo.

**Comportamiento:**
- El sidebar muestra el nombre y logo del proyecto activo
- Al hacer click → dropdown con la lista de proyectos del usuario
- Opción "+" al final del dropdown para crear nuevo proyecto
- Al seleccionar un proyecto diferente → el dashboard se actualiza con el contenido de ese proyecto
- El proyecto activo se guarda en `localStorage` para recordarlo entre sesiones

**Tareas:**
- [x] Crear `src/hooks/useActiveProject.ts` — hook que maneja el proyecto activo globalmente
- [x] Crear componente `src/components/ProjectSelector.tsx`
- [x] Función `getProjects(userId)` en `src/services/projects.ts` que trae todos los proyectos del usuario
- [x] Persistir el `project_id` activo en `localStorage` con la key `smartflow_active_project`
- [x] Si no hay proyecto activo guardado → seleccionar el primero de la lista automáticamente
- [x] Si el usuario no tiene ningún proyecto → redirigir a `/projects/new`

**Criterio de aceptación:**
- El proyecto activo se muestra en el sidebar
- Cambiar de proyecto actualiza todo el contenido del dashboard
- Al recargar la página, el proyecto activo se mantiene (viene de localStorage)
- Si no hay proyectos, el usuario es redirigido a crear uno

---

### ✅ TICKET-011 — Configuración y edición del proyecto

**Tipo:** Frontend + Backend
**Prioridad:** Media
**Dependencias:** TICKET-009

**Descripción:**
Permitir al usuario editar el nombre, descripción y logo de un proyecto existente, y eliminarlo.

**Tareas:**
- [x] Crear `src/pages/ProjectSettings.tsx`
- [x] Formulario pre-cargado con los datos actuales del proyecto
- [x] Función `updateProject(projectId, data)` en `src/services/projects.ts`
- [x] Función `deleteProject(projectId)` — mostrar modal de confirmación antes de eliminar
- [x] Al eliminar un proyecto → eliminar todos sus posts y social accounts en cascada (ya configurado en la DB con `ON DELETE CASCADE`)
- [x] Si se elimina el proyecto activo → seleccionar otro proyecto automáticamente o redirigir a crear uno

**Criterio de aceptación:**
- El usuario puede editar nombre, descripción y logo del proyecto
- Al eliminar un proyecto aparece un modal de confirmación con el texto: "¿Estás seguro? Se eliminarán todas las publicaciones de este proyecto."
- La eliminación borra todos los datos relacionados correctamente

---

---

# MÓDULO 4 — Conexión con Instagram (OAuth)

> Objetivo: el usuario puede conectar su cuenta de Instagram a un proyecto y el token queda guardado de forma segura.

---

### TICKET-012 — Configurar app de Meta y flujo OAuth

**Tipo:** Setup + Backend
**Prioridad:** Crítica
**Dependencias:** TICKET-003

**Descripción:**
Configurar la aplicación en Meta for Developers para obtener las credenciales necesarias e implementar el flujo de OAuth que permite al usuario conectar su cuenta de Instagram.

**Contexto importante:**
La API de Instagram requiere que el usuario tenga una cuenta de Instagram Business o Creator conectada a una página de Facebook. El flujo OAuth usa la Instagram Graph API a través de Meta.

**Configuración en Meta for Developers:**
- [ ] Crear app en developers.facebook.com
- [ ] Agregar producto "Instagram Graph API"
- [ ] Configurar `Valid OAuth Redirect URIs`: `http://localhost:5173/auth/instagram/callback` (dev) y la URL de producción
- [ ] Obtener `App ID` y `App Secret`
- [ ] Agregar `VITE_META_APP_ID` al `.env`
- [ ] Agregar `META_APP_SECRET` como variable de entorno en Supabase Edge Functions (nunca en el frontend)

**Permisos (scopes) necesarios:**
- `instagram_basic` — leer información básica de la cuenta
- `instagram_content_publish` — publicar contenido
- `pages_read_engagement` — leer páginas de Facebook vinculadas

**Flujo OAuth a implementar:**
1. El usuario hace click en "Conectar Instagram"
2. Se abre una ventana/redirect a Meta con los scopes solicitados
3. El usuario autoriza la app
4. Meta redirige a `/auth/instagram/callback` con un `code`
5. El backend (Edge Function) intercambia el `code` por un `access_token`
6. El `access_token` se encripta y se guarda en `social_accounts`

**Tareas:**
- [ ] Crear `src/pages/InstagramCallback.tsx` — página que maneja el redirect de Meta
- [ ] Crear Edge Function `exchange-instagram-token` en Supabase que intercambia el código por token (esto va en el servidor para no exponer el App Secret en el frontend)
- [ ] La Edge Function guarda el token encriptado en `social_accounts`
- [ ] Crear función `connectInstagram(projectId)` en `src/services/instagram.ts` que inicia el flujo

**Criterio de aceptación:**
- El usuario puede iniciar el flujo de OAuth haciendo click en "Conectar Instagram"
- Después de autorizar, el token queda guardado en `social_accounts`
- El `App Secret` nunca aparece en el código del frontend
- El username de Instagram se guarda correctamente en `social_accounts.username`

---

### TICKET-013 — UI de cuenta conectada en el sidebar

**Tipo:** Frontend
**Prioridad:** Alta
**Dependencias:** TICKET-012

**Descripción:**
Mostrar en el sidebar del dashboard el estado de la cuenta de Instagram conectada al proyecto activo.

**Estados posibles:**
- Sin cuenta conectada → botón "Conectar Instagram"
- Cuenta conectada → mostrar username + indicador verde "Conectado"
- Token vencido → indicador naranja + botón "Reconectar"

**Tareas:**
- [ ] Crear componente `src/components/InstagramAccountStatus.tsx`
- [ ] Función `getSocialAccount(projectId)` en `src/services/instagram.ts`
- [ ] Verificar si el `token_expires_at` ya pasó para mostrar el estado "Token vencido"
- [ ] El botón "Conectar Instagram" llama a `connectInstagram(projectId)`

**Criterio de aceptación:**
- El sidebar muestra el estado correcto de la cuenta de Instagram
- El usuario puede iniciar la conexión desde el sidebar
- Si el token está vencido, se muestra un aviso claro con opción de reconectar

---

### TICKET-014 — Renovación automática del token de Instagram

**Tipo:** Backend
**Prioridad:** Alta
**Dependencias:** TICKET-012

**Descripción:**
Los tokens de la Instagram Graph API son de larga duración (60 días) pero deben renovarse antes de que venzan. Implementar la renovación automática para que el usuario no tenga que reconectar su cuenta manualmente.

**Contexto técnico:**
Meta permite renovar un token de larga duración si quedan menos de 60 días para que venza. Se hace con un llamado a `GET /refresh_access_token?grant_type=ig_refresh_token&access_token={token}`.

**Tareas:**
- [ ] Crear Edge Function `refresh-instagram-tokens` que:
  - Busca en `social_accounts` todos los tokens donde `token_expires_at < NOW() + 30 days`
  - Para cada uno, llama a la API de Meta para renovar el token
  - Actualiza `access_token` y `token_expires_at` en la base de datos
- [ ] Programar esta Edge Function para ejecutarse **una vez por día** (cron: `0 9 * * *`)
- [ ] Si la renovación falla → crear notificación para el usuario con mensaje: "Tu cuenta de Instagram necesita ser reconectada"

**Criterio de aceptación:**
- Los tokens se renuevan automáticamente antes de vencer
- Si la renovación falla, el usuario recibe una notificación
- El cron de renovación corre diariamente sin intervención manual

---

---

# MÓDULO 5 — Dashboard & Calendario

> Objetivo: el usuario puede ver todo su contenido programado y publicado en un calendario mensual y semanal.

---

### ✅ TICKET-015 — Layout principal del dashboard

**Tipo:** Frontend
**Prioridad:** Crítica
**Dependencias:** TICKET-010, TICKET-013

**Descripción:**
Crear el layout base del dashboard que contiene el sidebar izquierdo y el área principal del calendario. Este layout es el shell que envuelve toda la app una vez que el usuario está autenticado.

**Estructura del layout:**
```
[Header: logo + nombre proyecto + notificaciones + avatar]
[Sidebar: selector proyecto + cuenta IG + stats + filtros]
[Main: área del calendario]
```

**Tareas:**
- [x] Crear `src/components/AppLayout.tsx` — el layout general
- [x] Crear `src/components/Sidebar.tsx` — sidebar con todas sus secciones
- [x] Crear `src/components/Header.tsx` — header con logo, selector de proyecto, ícono de notificaciones y avatar del usuario
- [x] El layout usa CSS Grid: sidebar fijo de 220px + área principal flexible
- [x] El layout solo se muestra en rutas protegidas

**Criterio de aceptación:**
- El layout se renderiza correctamente en el dashboard
- El sidebar y el header son componentes separados y reutilizables
- El área principal cambia de contenido según la ruta sin que el sidebar se recargue

---

### ✅ TICKET-016 — Componente de calendario mensual

**Tipo:** Frontend
**Prioridad:** Crítica
**Dependencias:** TICKET-015

**Descripción:**
Crear el componente central del dashboard: el calendario mensual que muestra todos los posts programados y publicados del proyecto activo.

**Comportamiento:**
- Muestra el mes actual por defecto
- Botones "anterior" y "siguiente" para navegar entre meses
- Cada día muestra chips de color con los posts de ese día:
  - Chip violeta = Post
  - Chip verde = Story
  - Chip coral = Reel
- Cada chip muestra el tipo y la hora programada (ej: "Story · 20:00")
- Si hay más de 3 posts en un día → mostrar los primeros 2 y un indicador "+N más"
- El día actual tiene fondo diferenciado
- Los días del mes anterior/siguiente aparecen en tono gris
- Botón "+" en cada día para agregar contenido (abre el formulario)

**Tareas:**
- [x] Crear `src/components/Calendar/MonthView.tsx`
- [x] Crear `src/components/Calendar/DayCell.tsx` — celda de cada día
- [x] Crear `src/components/Calendar/PostChip.tsx` — chip de publicación
- [x] Usar `date-fns` para toda la lógica de fechas (nunca manipular fechas a mano)
- [x] La función `getPostsForMonth(projectId, year, month)` en `src/services/posts.ts` trae todos los posts del mes
- [x] Suscribirse a Supabase Realtime en la tabla `posts` para actualizar el calendario automáticamente cuando un post cambia de estado

**Criterio de aceptación:**
- El calendario muestra correctamente los 7 días de la semana y todas las semanas del mes
- Los posts aparecen en el día correcto con el color correcto según su tipo
- La hora del chip corresponde a la hora programada en la zona horaria del usuario
- Al cambiar de mes, se cargan los posts del nuevo mes
- Si un post cambia de estado "programado" a "publicado" en tiempo real, el chip se actualiza sin recargar la página

---

### TICKET-017 — Componente de vista semanal del calendario

**Tipo:** Frontend
**Prioridad:** Alta
**Dependencias:** TICKET-016

**Descripción:**
Agregar la vista semanal al calendario, accesible desde el toggle "Semana / Mes" en el header del calendario.

**Comportamiento:**
- Muestra los 7 días de la semana actual
- Cada día tiene más espacio vertical para mostrar más posts con detalle
- Los posts muestran: tipo, hora, y los primeros 20 caracteres del caption
- Botones "anterior" y "siguiente" navegan semana a semana

**Tareas:**
- [ ] Crear `src/components/Calendar/WeekView.tsx`
- [ ] Toggle entre vistas guarda la preferencia en `localStorage` (key: `smartflow_calendar_view`)
- [ ] Reutilizar `PostChip` de la vista mensual con una variante más detallada

**Criterio de aceptación:**
- El toggle cambia entre vista mensual y semanal sin perder el mes/semana actual
- La vista semanal muestra más detalle por post que la mensual
- La preferencia de vista se mantiene al recargar la página

---

### TICKET-018 — Estadísticas del mes en el sidebar

**Tipo:** Frontend + Backend
**Prioridad:** Media
**Dependencias:** TICKET-015

**Descripción:**
Mostrar en el sidebar las estadísticas del mes actual del proyecto activo: cuántos posts están programados, publicados, generados con IA, y pendientes.

**Métricas a mostrar:**
- Programados (status = 'programado')
- Publicados (status = 'publicado')
- Fallidos (status = 'fallido')
- Total del mes

**Tareas:**
- [ ] Crear función `getMonthStats(projectId, year, month)` en `src/services/posts.ts`
- [ ] La query hace un COUNT agrupado por status para el mes indicado
- [ ] Crear componente `src/components/MonthStats.tsx`
- [ ] Las stats se actualizan cuando cambia el mes en el calendario o cuando cambia el proyecto activo

**Criterio de aceptación:**
- Los números son correctos y corresponden al mes visible en el calendario
- Al cambiar de mes en el calendario, las stats se actualizan
- Al cambiar de proyecto activo, las stats se actualizan

---

### TICKET-019 — Filtros por tipo de contenido en el sidebar

**Tipo:** Frontend
**Prioridad:** Media
**Dependencias:** TICKET-016

**Descripción:**
Agregar filtros en el sidebar que permiten al usuario mostrar u ocultar tipos de contenido específicos en el calendario.

**Filtros:**
- Post (checkbox, por defecto activado)
- Story (checkbox, por defecto activado)
- Reel (checkbox, por defecto activado)

**Comportamiento:**
- Al desactivar un tipo → los chips de ese tipo desaparecen del calendario
- Los filtros son puramente visuales — no afectan la base de datos
- Los filtros se aplican en tiempo real sin recargar

**Tareas:**
- [ ] Crear componente `src/components/ContentFilters.tsx`
- [ ] El estado de los filtros vive en el hook `useCalendar` o en un contexto
- [ ] Los posts ya cargados se filtran en el cliente (no se hace una nueva query)

**Criterio de aceptación:**
- Desactivar "Story" oculta todos los chips de story del calendario
- Reactivar "Story" los vuelve a mostrar instantáneamente
- Se pueden combinar múltiples filtros

---

---

# MÓDULO 6 — Formulario de Publicación Individual

> Objetivo: el usuario puede programar una publicación individual subiendo su propio archivo.

---

### TICKET-020 — Modal del formulario de nueva publicación

**Tipo:** Frontend
**Prioridad:** Crítica
**Dependencias:** TICKET-016

**Descripción:**
Crear el modal que contiene el formulario de nueva publicación. Se abre desde el botón "+" de cualquier día del calendario o desde el botón "Nueva publicación" del header.

**Comportamiento:**
- Al abrir desde el "+" de un día específico → la fecha del formulario se pre-completa con ese día
- Al abrir desde "Nueva publicación" → la fecha queda vacía
- El modal tiene dos tabs: "Publicación individual" y "Carga en lote"
- Por defecto abre en "Publicación individual"
- Cerrar el modal (X o click fuera) descarta los cambios con confirmación si hay datos cargados

**Tareas:**
- [ ] Crear `src/components/PostForm/PostFormModal.tsx` — el modal contenedor
- [ ] El modal recibe como prop opcional `defaultDate` (cuando se abre desde un día específico)
- [ ] Manejar el cierre con confirmación si el formulario tiene datos

**Criterio de aceptación:**
- El modal se abre y cierra correctamente desde ambos puntos de entrada
- Al abrir desde un día, la fecha se pre-completa
- Intentar cerrar con datos cargados muestra una confirmación

---

### TICKET-021 — Formulario de publicación individual — campos y validaciones

**Tipo:** Frontend
**Prioridad:** Crítica
**Dependencias:** TICKET-020

**Descripción:**
Implementar todos los campos del formulario de publicación individual con sus validaciones.

**Campos:**
- Tipo de contenido: selector de pills (Post / Story / Reel) — requerido
- Archivo: zona de drag & drop + botón de selección — requerido
- Caption: textarea — opcional
- Hashtags: input de texto — opcional
- Fecha de publicación: date picker — requerido
- Hora de publicación: time picker — requerido
- Ubicación: input de texto — opcional

**Validaciones:**
- Tipo de contenido: debe estar seleccionado
- Archivo: debe ser JPG, PNG, WEBP, MP4 o MOV — máximo 100MB
- Para Posts: la imagen debe ser mínimo 320px de ancho
- Para Reels: el archivo debe ser video (MP4 o MOV)
- Para Stories: la imagen o video debe tener relación de aspecto 9:16 o se mostrará un aviso
- Fecha: debe ser en el futuro (no se puede programar en el pasado)
- Hora: si la fecha es hoy, la hora debe ser al menos 30 minutos en el futuro

**Tareas:**
- [ ] Crear `src/components/PostForm/SinglePostForm.tsx`
- [ ] Crear `src/components/PostForm/FileUploader.tsx` — componente de drag & drop reutilizable
- [ ] Mostrar preview del archivo seleccionado (thumbnail para imágenes, primer frame para videos)
- [ ] Mostrar indicador de progreso al subir el archivo
- [ ] Validaciones inline que se muestran al perder el foco del campo o al intentar hacer submit

**Criterio de aceptación:**
- Todos los campos se validan correctamente antes de enviar
- El preview del archivo se muestra inmediatamente después de seleccionarlo
- Los archivos de tipo incorrecto son rechazados con un mensaje claro
- No se puede programar una publicación en el pasado

---

### TICKET-022 — Guardar publicación individual en la base de datos

**Tipo:** Frontend + Backend
**Prioridad:** Crítica
**Dependencias:** TICKET-021, TICKET-004

**Descripción:**
Al hacer submit del formulario individual, subir el archivo a Storage y guardar el post en la base de datos con status "programado".

**Flujo al hacer submit:**
1. Validar todos los campos (si hay error, no continuar)
2. Mostrar loading en el botón "Programar publicación"
3. Subir el archivo a Supabase Storage en la ruta `{user_id}/{project_id}/{timestamp}.{ext}`
4. Obtener la URL del archivo
5. Insertar registro en tabla `posts` con todos los datos y `status = 'programado'`
6. Cerrar el modal
7. El calendario se actualiza automáticamente vía Realtime

**Tareas:**
- [ ] Crear función `createPost(postData)` en `src/services/posts.ts`
- [ ] Manejar errores en cada paso (si falla la subida del archivo, no crear el post)
- [ ] Si algo falla → mostrar mensaje de error dentro del modal sin cerrarlo
- [ ] Al éxito → cerrar modal y mostrar toast "¡Publicación programada!" por 3 segundos

**Criterio de aceptación:**
- El archivo se sube correctamente a Storage
- El post se crea en la base de datos con todos los campos correctos
- El calendario muestra el nuevo chip sin recargar la página
- Si falla la subida del archivo, el post NO se crea en la DB (no quedan registros huérfanos)
- El usuario ve feedback claro durante todo el proceso (loading, éxito, error)

---

### TICKET-023 — Ver y editar una publicación existente

**Tipo:** Frontend + Backend
**Prioridad:** Alta
**Dependencias:** TICKET-022

**Descripción:**
Al hacer click en un chip del calendario, abrir un panel lateral (o modal) que muestra los detalles de esa publicación y permite editarla si aún está en estado "programado".

**Comportamiento:**
- Click en un chip → abre panel lateral derecho con los detalles
- Si status = "programado" → se pueden editar todos los campos
- Si status = "publicado" o "fallido" → solo lectura, sin edición
- Botón "Eliminar" disponible solo para publicaciones con status = "programado"

**Datos que se muestran:**
- Preview del archivo
- Tipo de contenido
- Caption y hashtags
- Fecha y hora programada
- Status actual con color (programado=azul, publicado=verde, fallido=rojo)
- Si falló: mensaje de error

**Tareas:**
- [ ] Crear `src/components/PostDetail.tsx` — panel lateral de detalle
- [ ] Función `updatePost(postId, data)` en `src/services/posts.ts`
- [ ] Función `deletePost(postId)` — con confirmación antes de eliminar
- [ ] Solo se puede editar/eliminar si `status = 'programado'`

**Criterio de aceptación:**
- Click en cualquier chip abre el panel de detalle
- Los datos del post se muestran correctamente
- Un post programado se puede editar y los cambios se reflejan en el calendario
- Un post publicado o fallido solo se puede ver, no editar
- Eliminar un post programado lo borra de la DB y del calendario

---

---

# MÓDULO 7 — Formulario de Carga en Lote

> Objetivo: el usuario puede programar múltiples publicaciones de una vez, con fechas individuales o un patrón de repetición.

---

### ✅ TICKET-024 — Formulario de carga en lote — subida de múltiples archivos

**Tipo:** Frontend
**Prioridad:** Alta
**Dependencias:** TICKET-020

**Descripción:**
Implementar la tab "Carga en lote" del formulario, con la zona de subida múltiple y la lista de archivos donde se asignan fechas.

**Comportamiento:**
- Zona de drag & drop que acepta múltiples archivos a la vez
- Al soltar los archivos → aparecen listados en orden con:
  - Thumbnail del archivo
  - Nombre y tamaño
  - Campo de fecha (date picker)
  - Campo de hora (time picker)
  - Botón de eliminar (X)
- Se pueden agregar más archivos después (los nuevos se suman a la lista)
- Máximo 30 archivos por carga en lote

**Tareas:**
- [ ] Crear `src/components/PostForm/BatchPostForm.tsx`
- [ ] Crear `src/components/PostForm/BatchFileList.tsx` — la lista de archivos
- [ ] Crear `src/components/PostForm/BatchFileRow.tsx` — fila individual de cada archivo
- [ ] Validar cada archivo individualmente (tipo y tamaño) al agregarlo
- [ ] Los archivos inválidos se rechazan con un mensaje inline y no se agregan a la lista

**Criterio de aceptación:**
- Se pueden subir múltiples archivos con drag & drop o selector
- Cada archivo en la lista tiene sus propios campos de fecha y hora
- Archivos inválidos son rechazados individualmente sin afectar los demás
- El máximo de 30 archivos se respeta y se muestra un aviso si se supera

---

### ✅ TICKET-025 — Patrón de repetición en carga en lote

**Tipo:** Frontend
**Prioridad:** Alta
**Dependencias:** TICKET-024

**Descripción:**
Implementar el cuadro de "patrón de repetición" que permite asignar automáticamente fechas a todos los archivos basándose en un día de la semana y una hora.

**Comportamiento:**
- El usuario selecciona un día de la semana (ej: Jueves) y una hora (ej: 20:00)
- Al hacer click en "Aplicar a todos" → el sistema asigna la fecha correcta a cada archivo
- La lógica de asignación:
  - Archivo 1 → primer jueves disponible desde hoy a las 20:00
  - Archivo 2 → el siguiente jueves a las 20:00
  - Archivo 3 → el siguiente jueves a las 20:00
  - Y así sucesivamente
- Si un archivo ya tiene fecha asignada → se sobreescribe con el patrón
- El usuario puede editar individualmente cualquier fecha después de aplicar el patrón

**Tareas:**
- [ ] Crear `src/components/PostForm/RepeatPatternBox.tsx`
- [ ] Crear función utilitaria `applyRepeatPattern(files, dayOfWeek, time)` en `src/utils/scheduling.ts`
- [ ] La función calcula las fechas usando `date-fns` (`nextDay`, `setHours`, etc.)
- [ ] Mostrar las fechas calculadas en preview antes de confirmar

**Criterio de aceptación:**
- El patrón se aplica correctamente — el primer archivo recibe el próximo día seleccionado, los siguientes reciben las semanas siguientes
- Las fechas resultantes se muestran en los campos de cada archivo
- Cualquier fecha se puede editar manualmente después de aplicar el patrón
- No se puede aplicar un patrón que genere fechas en el pasado

---

### ✅ TICKET-026 — Guardar publicaciones en lote en la base de datos

**Tipo:** Frontend + Backend
**Prioridad:** Alta
**Dependencias:** TICKET-025, TICKET-004

**Descripción:**
Al hacer submit del formulario de lote, subir todos los archivos y crear todos los posts en la base de datos de forma eficiente.

**Flujo al hacer submit:**
1. Validar que todos los archivos tienen fecha y hora asignada
2. Validar que ninguna fecha es en el pasado
3. Mostrar barra de progreso: "Subiendo archivos 1 de N..."
4. Subir los archivos a Storage en paralelo (máximo 3 en simultáneo para no saturar)
5. Una vez subidos todos → hacer un insert en lote en la tabla `posts` (un solo query con todos los registros)
6. Cerrar el modal
7. El calendario se actualiza vía Realtime

**Tareas:**
- [ ] Crear función `createPostsBatch(postsData[])` en `src/services/posts.ts`
- [ ] Usar `supabase.from('posts').insert(arrayDePosts)` para el insert en lote
- [ ] Implementar subida paralela con límite de concurrencia (usar Promise con cola de 3)
- [ ] Barra de progreso que muestra cuántos archivos van subidos
- [ ] Si falla la subida de algún archivo → continuar con los demás y mostrar resumen al final: "X publicaciones programadas, Y fallaron"

**Criterio de aceptación:**
- Todos los posts se crean con los datos correctos en la base de datos
- La barra de progreso se actualiza en tiempo real
- Si falla algún archivo, los demás se procesan igual
- El resumen final muestra cuántos salieron bien y cuántos fallaron
- Los posts aparecen en el calendario sin recargar la página

---

---

# MÓDULO 8 — Motor de Publicación Automática

> Objetivo: el sistema publica automáticamente en Instagram cada 15 minutos sin intervención del usuario.

---

### TICKET-027 — Edge Function: cron job de publicación

**Tipo:** Backend
**Prioridad:** Crítica
**Dependencias:** TICKET-003, TICKET-012

**Descripción:**
Crear la Edge Function principal que se ejecuta cada 15 minutos y publica los posts programados cuya hora ya llegó.

**Lógica de la función:**
```
1. SELECT posts WHERE status = 'programado' AND scheduled_at <= NOW()
2. Para cada post:
   a. Obtener el social_account correspondiente y su access_token
   b. Desencriptar el access_token
   c. Llamar a la función de publicación según el tipo (post/story/reel)
   d. Si éxito: UPDATE posts SET status='publicado', published_at=NOW(), instagram_post_id=X
   e. Si error: UPDATE posts SET status='fallido', error_message=X
              + INSERT INTO notifications (mensaje de error para el usuario)
3. Log del resultado de cada ejecución
```

**Configuración del cron:**
```
Horario: */15 * * * * (cada 15 minutos)
```

**Tareas:**
- [ ] Crear Edge Function `publish-scheduled-posts` en Supabase
- [ ] Configurar el cron schedule en Supabase (Dashboard → Edge Functions → Schedules)
- [ ] La función debe tener un timeout máximo de 60 segundos
- [ ] Si hay más de 50 posts pendientes en una ejecución → procesar los primeros 50 y dejar el resto para la siguiente ejecución (evitar timeouts)
- [ ] Agregar logs estructurados en cada paso para poder debuggear

**Criterio de aceptación:**
- El cron se ejecuta exactamente a los minutos 00, 15, 30 y 45
- Posts con `scheduled_at <= NOW()` y `status = 'programado'` son procesados
- Posts publicados exitosamente quedan con `status = 'publicado'`
- Posts fallidos quedan con `status = 'fallido'` y el mensaje de error guardado
- La función no procesa el mismo post dos veces (la query con `status = 'programado'` lo previene)

---

### TICKET-028 — Integración con Instagram Graph API — publicar Post

**Tipo:** Backend
**Prioridad:** Crítica
**Dependencias:** TICKET-027

**Descripción:**
Implementar la publicación de imágenes estáticas (Posts) en Instagram usando la Graph API. La publicación de posts en Instagram es un proceso de dos pasos: primero crear un "container" con el contenido, luego publicarlo.

**Flujo de publicación de un Post:**
```
Paso 1 — Crear media container:
POST /{ig-user-id}/media
  image_url: URL pública del archivo
  caption: caption + hashtags

Paso 2 — Publicar el container:
POST /{ig-user-id}/media_publish
  creation_id: id del container creado en paso 1

→ Retorna: instagram_post_id
```

**Nota importante:** La `image_url` debe ser una URL pública. El archivo en Supabase Storage está en un bucket privado, por lo que necesitamos generar una URL firmada temporal (válida por 1 hora) para pasarle a Instagram.

**Tareas:**
- [ ] Crear función `publishInstagramPost(post, account)` en la Edge Function
- [ ] Generar URL firmada temporal del archivo con `supabase.storage.from('posts-media').createSignedUrl(path, 3600)`
- [ ] Implementar el flujo de dos pasos con la Graph API
- [ ] Manejar errores específicos de la API de Instagram:
  - Token inválido o vencido → error descriptivo
  - Imagen de formato no soportado → error descriptivo
  - Rate limit alcanzado → retry después de 5 minutos

**Criterio de aceptación:**
- Un Post de tipo imagen se publica correctamente en Instagram
- El `instagram_post_id` retornado se guarda en la base de datos
- Los errores de la API de Instagram se capturan y se guardan en `error_message`

---

### TICKET-029 — Integración con Instagram Graph API — publicar Story

**Tipo:** Backend
**Prioridad:** Alta
**Dependencias:** TICKET-027

**Descripción:**
Implementar la publicación de Stories en Instagram. El flujo es similar al de posts pero con el campo `media_type: 'STORIES'`.

**Flujo de publicación de una Story:**
```
Paso 1 — Crear media container:
POST /{ig-user-id}/media
  image_url: URL pública del archivo (para imagen)
  video_url: URL pública del archivo (para video)
  media_type: STORIES

Paso 2 — Publicar el container:
POST /{ig-user-id}/media_publish
  creation_id: id del container

→ Retorna: instagram_story_id
```

**Tareas:**
- [ ] Crear función `publishInstagramStory(post, account)` en la Edge Function
- [ ] Para videos: el proceso es asíncrono — después del paso 1 hay que esperar a que Instagram procese el video antes del paso 2 (polling cada 5 segundos hasta que el status sea `FINISHED`)
- [ ] Manejar el caso de video con polling y timeout de 5 minutos

**Criterio de aceptación:**
- Stories de imagen se publican correctamente
- Stories de video se publican correctamente (con el polling del procesamiento)
- Si el video tarda más de 5 minutos en procesarse → marcar como fallido con mensaje claro

---

### TICKET-030 — Integración con Instagram Graph API — publicar Reel

**Tipo:** Backend
**Prioridad:** Alta
**Dependencias:** TICKET-027

**Descripción:**
Implementar la publicación de Reels en Instagram. Similar a Stories pero con `media_type: 'REELS'` y con campos adicionales.

**Flujo de publicación de un Reel:**
```
Paso 1 — Crear media container:
POST /{ig-user-id}/media
  video_url: URL pública del video
  media_type: REELS
  caption: caption + hashtags

Paso 2 — Esperar procesamiento (polling):
GET /{container-id}?fields=status_code
  → esperar hasta que status_code = 'FINISHED'

Paso 3 — Publicar:
POST /{ig-user-id}/media_publish
  creation_id: id del container
```

**Restricciones de los Reels:**
- Solo acepta videos MP4
- Duración mínima: 3 segundos, máxima: 15 minutos
- Resolución mínima: 720px

**Tareas:**
- [ ] Crear función `publishInstagramReel(post, account)` en la Edge Function
- [ ] Implementar polling de hasta 10 minutos con intervalos de 10 segundos
- [ ] Validar duración y formato del video antes de intentar publicar (si es posible desde la Edge Function)

**Criterio de aceptación:**
- Reels se publican correctamente en Instagram
- El polling espera el procesamiento del video antes de publicar
- Si el video no cumple los requisitos, el error se guarda con un mensaje descriptivo

---

---

# MÓDULO 9 — Notificaciones de Error

> Objetivo: el usuario sabe cuando una publicación falló y puede tomar acción.

---

### TICKET-031 — Ícono de notificaciones en el header

**Tipo:** Frontend
**Prioridad:** Alta
**Dependencias:** TICKET-015

**Descripción:**
Mostrar un ícono de campana en el header que indica cuántas notificaciones no leídas tiene el usuario, y al hacer click muestra el listado de notificaciones.

**Comportamiento:**
- Ícono de campana con badge rojo si hay notificaciones no leídas (muestra el número)
- Al hacer click → dropdown con el listado de notificaciones
- Cada notificación muestra:
  - Mensaje de error
  - Nombre del proyecto
  - Fecha y hora del fallo
  - Link "Ver publicación" que lleva al post fallido en el calendario
- Botón "Marcar todas como leídas"
- Al hacer click en una notificación individual → marcarla como leída
- Las notificaciones se reciben en tiempo real (Supabase Realtime)

**Tareas:**
- [ ] Crear `src/components/NotificationsMenu.tsx`
- [ ] Función `getUnreadNotifications(userId)` en `src/services/notifications.ts`
- [ ] Función `markAsRead(notificationId)` y `markAllAsRead(userId)`
- [ ] Suscribirse a Supabase Realtime en la tabla `notifications` para mostrar nuevas notificaciones sin recargar
- [ ] El badge desaparece cuando todas las notificaciones están leídas

**Criterio de aceptación:**
- El badge muestra el número correcto de notificaciones no leídas
- Al publicarse una notificación nueva en la DB, el badge se actualiza en tiempo real
- Marcar como leída actualiza el badge correctamente
- Hacer click en "Ver publicación" navega al día correcto en el calendario y resalta el post fallido

---

### TICKET-032 — Toast de error en tiempo real

**Tipo:** Frontend
**Prioridad:** Media
**Dependencias:** TICKET-031

**Descripción:**
Cuando el cron job marca un post como fallido, mostrar un toast (notificación emergente) en la esquina inferior derecha de la pantalla para que el usuario que tiene la app abierta se entere de inmediato.

**Comportamiento:**
- Toast con fondo rojo claro, ícono de error
- Mensaje: "Falló la publicación programada para [fecha] — [nombre del proyecto]"
- Botón "Ver detalles" que abre el panel de detalle del post
- Se cierra automáticamente después de 8 segundos o al hacer click en X

**Tareas:**
- [ ] Crear `src/components/Toast.tsx` y `src/hooks/useToast.ts`
- [ ] La suscripción a Realtime en `notifications` que ya existe en TICKET-031 dispara el toast
- [ ] El toast no interrumpe lo que el usuario está haciendo

**Criterio de aceptación:**
- Si el usuario tiene la app abierta cuando falla una publicación, el toast aparece en menos de 5 segundos
- El toast se cierra automáticamente después de 8 segundos
- Hacer click en "Ver detalles" abre el panel de detalle del post fallido

---

---

# MÓDULO 10 — Onboarding

> Objetivo: el usuario que entra por primera vez tiene una experiencia guiada que lo lleva a crear su primer proyecto y conectar Instagram antes de llegar al dashboard.

---

### TICKET-033 — Flujo de onboarding paso a paso

**Tipo:** Frontend
**Prioridad:** Alta
**Dependencias:** TICKET-009, TICKET-012

**Descripción:**
Crear el flujo de onboarding de 3 pasos que se muestra solo cuando el usuario no tiene ningún proyecto creado. Una vez completado, lleva directamente al dashboard con todo configurado.

**Pasos del onboarding:**
1. **Bienvenida** — "Bienvenido a SmartFlow AI. Vamos a configurar tu primera cuenta en 3 pasos."
2. **Crear proyecto** — Formulario de creación de proyecto (nombre + descripción opcional)
3. **Conectar Instagram** — Botón para iniciar el OAuth de Meta + explicación de por qué se necesita

**Comportamiento:**
- Barra de progreso con los 3 pasos en la parte superior
- No se puede saltar pasos
- Si el usuario cierra el browser durante el onboarding y vuelve → retomar desde el paso donde estaba (guardar progreso en `localStorage`)
- Al completar el paso 3 → redirigir al dashboard

**Tareas:**
- [ ] Crear `src/pages/Onboarding.tsx` con el stepper de 3 pasos
- [ ] Crear `src/components/Onboarding/StepWelcome.tsx`
- [ ] Crear `src/components/Onboarding/StepCreateProject.tsx` — reutiliza la lógica de TICKET-009
- [ ] Crear `src/components/Onboarding/StepConnectInstagram.tsx` — reutiliza la lógica de TICKET-012
- [ ] Guardar el step actual en `localStorage` (key: `smartflow_onboarding_step`)
- [ ] Verificar al entrar a la app: si el usuario tiene sesión pero no tiene proyectos → redirigir a `/onboarding`

**Criterio de aceptación:**
- Un usuario nuevo pasa por los 3 pasos antes de llegar al dashboard
- Si cierra y vuelve, retoma desde donde estaba
- Un usuario que ya tiene proyectos nunca ve el onboarding
- Al finalizar el onboarding, el dashboard muestra el proyecto recién creado con la cuenta de Instagram conectada

---

### TICKET-034 — Estado vacío del calendario

**Tipo:** Frontend
**Prioridad:** Media
**Dependencias:** TICKET-016

**Descripción:**
Cuando el proyecto activo no tiene ninguna publicación programada para el mes visible, mostrar un estado vacío que guía al usuario a crear su primera publicación.

**Diseño del estado vacío:**
- Ilustración simple (SVG) centrada en el área del calendario
- Texto: "No hay publicaciones este mes"
- Subtexto: "Empezá a programar tu contenido haciendo click en cualquier día del calendario o usando el botón de arriba."
- Botón secundario: "Nueva publicación"

**Tareas:**
- [ ] Detectar cuando el mes actual no tiene posts
- [ ] Crear `src/components/EmptyCalendar.tsx`
- [ ] El estado vacío no reemplaza el calendario — se muestra dentro del área del calendario como overlay
- [ ] Al agregar el primer post del mes, el estado vacío desaparece automáticamente vía Realtime

**Criterio de aceptación:**
- Un proyecto sin publicaciones muestra el estado vacío
- Al programar el primer post, el estado vacío desaparece y aparece el chip en el calendario
- El botón "Nueva publicación" del estado vacío abre el formulario correctamente

---

---

## Resumen de tickets por módulo

| Módulo | Tickets | Tipo principal |
|---|---|---|
| 1 — Infraestructura | TICKET-001 al 005 | Setup, DB, Storage |
| 2 — Autenticación | TICKET-006 al 008 | Auth, Frontend |
| 3 — Proyectos | TICKET-009 al 011 | Frontend + Backend |
| 4 — Instagram OAuth | TICKET-012 al 014 | OAuth, Backend |
| 5 — Dashboard & Calendario | TICKET-015 al 019 | Frontend |
| 6 — Formulario individual | TICKET-020 al 023 | Frontend + Backend |
| 7 — Carga en lote | TICKET-024 al 026 | Frontend + Backend |
| 8 — Motor de publicación | TICKET-027 al 030 | Backend, Edge Functions |
| 9 — Notificaciones | TICKET-031 al 032 | Frontend + Realtime |
| 10 — Onboarding | TICKET-033 al 034 | Frontend |

**Total: 34 tickets**

---

*Proyecto desarrollado por: Fundador + Claude (IA)*

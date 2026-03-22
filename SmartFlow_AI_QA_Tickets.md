# SmartFlow AI — Tickets de QA & Testing Automatizado

> **Filosofía:** El testing no es opcional ni se agrega al final. Cada módulo tiene sus tests definidos ANTES de que se considere terminado. Un ticket de desarrollo sin sus tests de QA aprobados NO está completo.
> Última actualización: Marzo 2026

---

## Stack de Testing

| Capa | Herramienta | Para qué |
|---|---|---|
| Unit tests | **Vitest** | Funciones puras, utils, hooks |
| Component tests | **React Testing Library** | Componentes de UI aislados |
| Integration tests | **Vitest + Supabase local** | Servicios que tocan la DB |
| E2E tests | **Playwright** | Flujos completos de usuario |
| API tests | **Playwright / Supertest** | Edge Functions de Supabase |
| CI/CD | **GitHub Actions** | Corre todos los tests en cada PR |

---

## Reglas de oro del QA en SmartFlow AI

1. **Los tests E2E corren contra una base de datos de test separada** — nunca contra producción
2. **Cada test es independiente** — no depende del estado que dejó otro test
3. **Antes de cada test E2E se resetea el estado** — se crean los datos necesarios en el setup y se limpian en el teardown
4. **Un PR no se mergea si algún test falla** — sin excepciones
5. **Los tests cubren el happy path Y los casos de error** — un test que solo prueba lo que funciona bien es medio test
6. **Nunca mockear la base de datos en tests E2E** — se usa Supabase local (Docker) para que los tests sean reales
7. **Los tests de seguridad son obligatorios** — RLS, autenticación y autorización se testean explícitamente

---

## Setup del entorno de testing

### QA-SETUP-001 — Configurar Vitest y React Testing Library

**Tipo:** Setup
**Prioridad:** Crítica
**Se hace en:** Módulo 1 — antes de escribir el primer test

**Tareas:**
- [ ] Instalar dependencias: `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`
- [ ] Configurar `vite.config.ts` para incluir Vitest:
```typescript
export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.ts'],
  }
})
```
- [ ] Crear `src/tests/setup.ts` con los mocks globales necesarios
- [ ] Agregar scripts en `package.json`:
```json
"test": "vitest",
"test:ui": "vitest --ui",
"test:coverage": "vitest run --coverage"
```
- [ ] Verificar que `npm test` corre sin errores

---

### QA-SETUP-002 — Configurar Playwright para tests E2E

**Tipo:** Setup
**Prioridad:** Crítica
**Se hace en:** Módulo 1 — antes del primer test E2E

**Tareas:**
- [ ] Instalar: `npm install -D @playwright/test`
- [ ] Correr `npx playwright install` para instalar browsers (Chromium, Firefox, WebKit)
- [ ] Crear `playwright.config.ts`:
```typescript
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
})
```
- [ ] Crear carpeta `e2e/` con subcarpetas por módulo:
```
e2e/
  fixtures/         → datos de test reutilizables
  helpers/          → funciones helper (login, createProject, etc.)
  auth/
  projects/
  calendar/
  posts/
  publishing/
  notifications/
  onboarding/
```
- [ ] Crear `e2e/helpers/auth.ts` con helper `loginAsTestUser(page)` que loguea con credenciales de test

---

### QA-SETUP-003 — Configurar Supabase local para tests

**Tipo:** Setup
**Prioridad:** Crítica
**Se hace en:** Módulo 1

**Descripción:**
Los tests de integración y E2E necesitan una instancia local de Supabase (Docker) para no tocar la base de datos de producción.

**Tareas:**
- [ ] Instalar Supabase CLI: `npm install -D supabase`
- [ ] Inicializar: `npx supabase init`
- [ ] Configurar `supabase/config.toml` con los puertos locales
- [ ] Crear script `npm run test:db:start` que levanta Supabase local con Docker
- [ ] Crear script `npm run test:db:reset` que resetea la DB de test al estado inicial
- [ ] Crear `supabase/seed.sql` con datos de test básicos (usuario de test, proyecto de test)
- [ ] Agregar variables de entorno de test en `.env.test`:
```
VITE_SUPABASE_URL=http://localhost:54321
VITE_SUPABASE_ANON_KEY=<local anon key>
```
- [ ] Documentar en README cómo levantar el entorno de test local

---

### QA-SETUP-004 — Configurar GitHub Actions para CI

**Tipo:** Setup
**Prioridad:** Crítica
**Se hace en:** Módulo 1 — desde el primer PR

**Tareas:**
- [ ] Crear `.github/workflows/test.yml`:
```yaml
name: Tests
on: [push, pull_request]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npm test -- --run

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npx supabase start
      - run: npx supabase db reset
      - run: npx playwright test
      - uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: playwright-report
          path: playwright-report/
```
- [ ] Configurar las secrets de GitHub con las variables de entorno de test
- [ ] Verificar que el pipeline corre en verde con los primeros tests

---

---

# MÓDULO 1 — QA: Infraestructura & Setup

---

### QA-001 — Tests de configuración del cliente Supabase

**Tipo:** Unit test
**Herramienta:** Vitest
**Cubre:** TICKET-002
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// src/lib/supabase.test.ts

describe('Supabase client', () => {
  test('se inicializa correctamente con las variables de entorno', () => {
    expect(supabase).toBeDefined()
    expect(supabase.auth).toBeDefined()
    expect(supabase.storage).toBeDefined()
  })

  test('lanza error si VITE_SUPABASE_URL no está definida', () => {
    // Guardar original, borrar, verificar error, restaurar
  })

  test('lanza error si VITE_SUPABASE_ANON_KEY no está definida', () => {
    // ídem
  })
})
```

**Criterio de aceptación:** Todos los tests pasan en verde.

---

### QA-002 — Tests de esquema de base de datos

**Tipo:** Integration test
**Herramienta:** Vitest + Supabase local
**Cubre:** TICKET-003
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// src/tests/database/schema.test.ts

describe('Database schema', () => {
  describe('Tabla projects', () => {
    test('se puede insertar un proyecto con campos requeridos', async () => { })
    test('falla si user_id es null', async () => { })
    test('falla si name es null', async () => { })
    test('created_at se auto-asigna', async () => { })
  })

  describe('Tabla social_accounts', () => {
    test('se puede insertar una cuenta con platform = instagram', async () => { })
    test('falla si platform tiene un valor no permitido por el enum', async () => { })
    test('falla si project_id no existe', async () => { })
  })

  describe('Tabla posts', () => {
    test('se puede insertar un post con status = programado por defecto', async () => { })
    test('falla si type no es post, story o reel', async () => { })
    test('falla si status no es un valor del enum', async () => { })
    test('falla si scheduled_at es null', async () => { })
    test('ON DELETE CASCADE: al borrar un proyecto se borran sus posts', async () => { })
    test('ON DELETE CASCADE: al borrar un social_account se borran sus posts', async () => { })
  })

  describe('Tabla notifications', () => {
    test('read es false por defecto', async () => { })
    test('falla si post_id no existe', async () => { })
  })
})
```

---

### QA-003 — Tests de Row Level Security (RLS)

**Tipo:** Integration test — SEGURIDAD
**Herramienta:** Vitest + Supabase local
**Cubre:** TICKET-003
**Prioridad:** CRÍTICA — nunca skipear estos tests
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// src/tests/database/rls.test.ts
// IMPORTANTE: estos tests usan DOS usuarios diferentes para verificar aislamiento

describe('Row Level Security', () => {
  describe('Tabla projects', () => {
    test('usuario A NO puede ver proyectos de usuario B', async () => {
      // Crear proyecto con userA
      // Hacer query con userB
      // Resultado debe ser array vacío
    })

    test('usuario A NO puede modificar proyectos de usuario B', async () => {
      // Intentar UPDATE con userB sobre proyecto de userA
      // Debe retornar 0 rows afectadas o error de RLS
    })

    test('usuario A NO puede eliminar proyectos de usuario B', async () => { })

    test('usuario NO autenticado no puede ver ningún proyecto', async () => {
      // Query sin token de auth
      // Debe retornar error de autenticación
    })
  })

  describe('Tabla posts', () => {
    test('usuario A NO puede ver posts de proyectos de usuario B', async () => { })
    test('usuario A NO puede modificar posts de proyectos de usuario B', async () => { })
    test('usuario NO autenticado no puede insertar posts', async () => { })
  })

  describe('Tabla social_accounts', () => {
    test('usuario A NO puede ver tokens de Instagram de usuario B', async () => { })
    test('usuario NO autenticado no puede acceder a access_tokens', async () => { })
  })

  describe('Tabla notifications', () => {
    test('usuario A NO puede marcar como leídas las notificaciones de usuario B', async () => { })
  })
})
```

---

### QA-004 — Tests de Supabase Storage

**Tipo:** Integration test
**Herramienta:** Vitest + Supabase local
**Cubre:** TICKET-004
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// src/tests/storage/upload.test.ts

describe('Supabase Storage — posts-media', () => {
  test('se puede subir un archivo JPG válido', async () => { })
  test('se puede subir un archivo MP4 válido', async () => { })
  test('la URL retornada es accesible', async () => { })
  test('rechaza archivos mayores a 100MB', async () => { })
  test('rechaza archivos con MIME type no permitido (PDF, EXE, etc.)', async () => { })
  test('usuario A NO puede leer archivos de usuario B', async () => { })
  test('usuario NO autenticado no puede subir archivos', async () => { })
  test('la ruta del archivo sigue el formato {userId}/{projectId}/{timestamp}.{ext}', async () => { })
})
```

---

---

# MÓDULO 2 — QA: Autenticación

---

### QA-005 — Tests unitarios de funciones de auth

**Tipo:** Unit test
**Herramienta:** Vitest
**Cubre:** TICKET-006, 007, 008
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// src/services/auth.test.ts

describe('registerUser()', () => {
  test('retorna user cuando el registro es exitoso', async () => { })
  test('lanza error si el email ya está registrado', async () => { })
  test('lanza error si la contraseña tiene menos de 8 caracteres', async () => { })
  test('lanza error si el email tiene formato inválido', async () => { })
})

describe('loginUser()', () => {
  test('retorna session cuando las credenciales son correctas', async () => { })
  test('lanza error si la contraseña es incorrecta', async () => { })
  test('lanza error si el email no existe', async () => { })
})

describe('useAuth hook', () => {
  test('user es null cuando no hay sesión', () => { })
  test('loading es true durante la verificación inicial', () => { })
  test('user se actualiza cuando hay cambio de sesión', () => { })
  test('logout llama a supabase.auth.signOut()', () => { })
})
```

---

### QA-006 — Tests E2E de registro

**Tipo:** E2E test
**Herramienta:** Playwright
**Cubre:** TICKET-006
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// e2e/auth/register.spec.ts

test.describe('Registro de usuario', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/register')
  })

  // Happy path
  test('un nuevo usuario puede registrarse exitosamente', async ({ page }) => {
    await page.fill('[data-testid="email"]', 'nuevo@test.com')
    await page.fill('[data-testid="password"]', 'Password123!')
    await page.fill('[data-testid="confirm-password"]', 'Password123!')
    await page.click('[data-testid="register-btn"]')
    await expect(page).toHaveURL('/onboarding')
  })

  // Casos de error
  test('muestra error si el email ya está registrado', async ({ page }) => {
    await page.fill('[data-testid="email"]', 'existente@test.com')
    await page.fill('[data-testid="password"]', 'Password123!')
    await page.fill('[data-testid="confirm-password"]', 'Password123!')
    await page.click('[data-testid="register-btn"]')
    await expect(page.locator('[data-testid="error-message"]')).toContainText('Ya existe una cuenta')
  })

  test('muestra error si las contraseñas no coinciden', async ({ page }) => {
    await page.fill('[data-testid="password"]', 'Password123!')
    await page.fill('[data-testid="confirm-password"]', 'OtraPassword!')
    await page.click('[data-testid="register-btn"]')
    await expect(page.locator('[data-testid="error-confirm-password"]')).toBeVisible()
    // Verifica que NO se hizo el submit (no hay loading)
    await expect(page.locator('[data-testid="register-btn"]')).not.toBeDisabled()
  })

  test('muestra error si la contraseña tiene menos de 8 caracteres', async ({ page }) => { })
  test('muestra error si el email tiene formato inválido', async ({ page }) => { })
  test('el botón se deshabilita mientras el request está en curso', async ({ page }) => { })
  test('el link "Iniciar sesión" lleva a /login', async ({ page }) => { })

  // Seguridad
  test('no almacena la contraseña en texto plano en localStorage ni sessionStorage', async ({ page }) => {
    // Revisar storage después del registro
    const localStorage = await page.evaluate(() => JSON.stringify(window.localStorage))
    expect(localStorage).not.toContain('Password123!')
  })
})
```

---

### QA-007 — Tests E2E de login

**Tipo:** E2E test
**Herramienta:** Playwright
**Cubre:** TICKET-007
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// e2e/auth/login.spec.ts

test.describe('Login de usuario', () => {
  test('usuario existente puede iniciar sesión', async ({ page }) => { })
  test('credenciales incorrectas muestran error sin revelar si es email o contraseña', async ({ page }) => {
    // El mensaje de error debe ser genérico: "Email o contraseña incorrectos"
    // NO debe decir "ese email no existe" — eso es una vulnerabilidad
  })
  test('usuario ya autenticado que va a /login es redirigido al dashboard', async ({ page }) => { })
  test('el botón se deshabilita durante el request', async ({ page }) => { })
  test('después de 5 intentos fallidos seguidos muestra mensaje de rate limit', async ({ page }) => { })
})
```

---

### QA-008 — Tests E2E de sesión y protección de rutas

**Tipo:** E2E test
**Herramienta:** Playwright
**Cubre:** TICKET-008, TICKET-005
**Prioridad:** CRÍTICA
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// e2e/auth/session.spec.ts

test.describe('Protección de rutas', () => {
  test('usuario NO autenticado que va a / es redirigido a /login', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL('/login')
  })

  test('usuario NO autenticado que va a /projects es redirigido a /login', async ({ page }) => { })

  test('la sesión se mantiene al recargar la página', async ({ page }) => {
    await loginAsTestUser(page)
    await page.reload()
    await expect(page).not.toHaveURL('/login')
  })

  test('el logout cierra la sesión y redirige a /login', async ({ page }) => {
    await loginAsTestUser(page)
    await page.click('[data-testid="logout-btn"]')
    await expect(page).toHaveURL('/login')
    // Verificar que volver al dashboard redirige a login
    await page.goto('/')
    await expect(page).toHaveURL('/login')
  })

  test('no hay flash de contenido incorrecto al cargar la app', async ({ page }) => {
    // Navegar a / sin sesión
    // Verificar que NUNCA se muestra el dashboard aunque sea por un frame
    const dashboardVisible = await page.locator('[data-testid="dashboard"]').isVisible()
    expect(dashboardVisible).toBe(false)
  })
})
```

---

---

# MÓDULO 3 — QA: Proyectos

---

### QA-009 — Tests unitarios de servicios de proyectos

**Tipo:** Unit test + Integration test
**Herramienta:** Vitest + Supabase local
**Cubre:** TICKET-009, 010, 011
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// src/services/projects.test.ts

describe('createProject()', () => {
  test('crea un proyecto con nombre y lo retorna', async () => { })
  test('el proyecto queda vinculado al user_id correcto', async () => { })
  test('falla si el nombre está vacío', async () => { })
  test('falla si el nombre supera 50 caracteres', async () => { })
  test('crea el proyecto sin logo si no se proporciona', async () => { })
})

describe('getProjects()', () => {
  test('retorna solo los proyectos del usuario autenticado', async () => { })
  test('retorna array vacío si el usuario no tiene proyectos', async () => { })
  test('NO retorna proyectos de otros usuarios', async () => { })
})

describe('updateProject()', () => {
  test('actualiza el nombre correctamente', async () => { })
  test('falla si se intenta actualizar un proyecto de otro usuario', async () => { })
})

describe('deleteProject()', () => {
  test('elimina el proyecto y todos sus posts en cascada', async () => { })
  test('elimina el proyecto y todas sus social_accounts en cascada', async () => { })
  test('falla si se intenta eliminar un proyecto de otro usuario', async () => { })
})
```

---

### QA-010 — Tests E2E de creación y gestión de proyectos

**Tipo:** E2E test
**Herramienta:** Playwright
**Cubre:** TICKET-009, 010, 011
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// e2e/projects/projects.spec.ts

test.describe('Gestión de proyectos', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page)
  })

  test('el usuario puede crear un proyecto con solo nombre', async ({ page }) => {
    await page.goto('/projects/new')
    await page.fill('[data-testid="project-name"]', 'Mi Comercio Test')
    await page.click('[data-testid="create-project-btn"]')
    await expect(page).toHaveURL('/')
    await expect(page.locator('[data-testid="active-project-name"]')).toContainText('Mi Comercio Test')
  })

  test('el usuario puede crear un proyecto con nombre y descripción', async ({ page }) => { })

  test('no se puede crear un proyecto con nombre vacío', async ({ page }) => {
    await page.goto('/projects/new')
    await page.click('[data-testid="create-project-btn"]')
    await expect(page.locator('[data-testid="error-project-name"]')).toBeVisible()
  })

  test('cambiar de proyecto activo actualiza el dashboard', async ({ page }) => {
    // Setup: 2 proyectos con posts distintos
    // Cambiar al segundo proyecto
    // Verificar que el calendario muestra los posts del segundo proyecto
  })

  test('el proyecto activo persiste al recargar la página', async ({ page }) => {
    // Seleccionar proyecto B
    await page.reload()
    await expect(page.locator('[data-testid="active-project-name"]')).toContainText('Proyecto B')
  })

  test('eliminar un proyecto muestra modal de confirmación', async ({ page }) => { })

  test('confirmar eliminación borra el proyecto y sus datos', async ({ page }) => {
    // Verificar que los posts del proyecto también desaparecen
  })

  test('usuario sin proyectos es redirigido a /projects/new', async ({ page }) => {
    // Login con usuario sin proyectos
    await expect(page).toHaveURL('/projects/new')
  })
})
```

---

---

# MÓDULO 4 — QA: Conexión con Instagram

---

### QA-011 — Tests de la Edge Function exchange-instagram-token

**Tipo:** API test
**Herramienta:** Playwright / fetch directo
**Cubre:** TICKET-012
**Prioridad:** CRÍTICA
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// e2e/instagram/token-exchange.spec.ts

test.describe('Edge Function: exchange-instagram-token', () => {
  test('rechaza requests sin token de autenticación de Supabase', async () => {
    const res = await fetch('/functions/v1/exchange-instagram-token', {
      method: 'POST',
      body: JSON.stringify({ code: 'fake-code', projectId: 'fake-id' })
      // Sin header Authorization
    })
    expect(res.status).toBe(401)
  })

  test('rechaza si el code de Meta es inválido o ya fue usado', async () => { })
  test('rechaza si el projectId no pertenece al usuario autenticado', async () => { })
  test('el access_token NO aparece en la respuesta al cliente', async () => {
    // La respuesta solo debe confirmar éxito, no devolver el token
    const body = await res.json()
    expect(body).not.toHaveProperty('access_token')
  })
  test('el access_token se guarda encriptado en la DB', async () => {
    // Leer el valor de access_token en la DB directamente
    // Verificar que no es el token en texto plano
  })
})
```

---

### QA-012 — Tests de renovación automática de tokens

**Tipo:** Integration test
**Herramienta:** Vitest + Supabase local
**Cubre:** TICKET-014
**Prioridad:** CRÍTICA
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// src/tests/instagram/token-refresh.test.ts

describe('Edge Function: refresh-instagram-tokens', () => {
  test('renueva tokens que vencen en menos de 30 días', async () => {
    // Setup: crear social_account con token_expires_at = NOW() + 25 days
    // Ejecutar la función
    // Verificar que token_expires_at se actualizó
  })

  test('NO renueva tokens que vencen en más de 30 días', async () => {
    // Setup: token_expires_at = NOW() + 45 days
    // Ejecutar la función
    // Verificar que token_expires_at NO cambió
  })

  test('crea notificación si la renovación falla', async () => {
    // Mock del endpoint de Meta que retorna error
    // Ejecutar la función
    // Verificar que se creó una notificación para el usuario
  })

  test('procesa múltiples tokens en una sola ejecución', async () => {
    // Setup: 5 social_accounts con tokens próximos a vencer
    // Ejecutar la función una vez
    // Verificar que los 5 tokens se renovaron
  })
})
```

---

### QA-013 — Tests E2E del flujo de conexión de Instagram

**Tipo:** E2E test
**Herramienta:** Playwright
**Cubre:** TICKET-012, 013
**Se corre:** En cada PR

**Nota:** El OAuth real no se puede testear en E2E sin acceso a Meta. Se usa un mock del endpoint de callback.

**Tests a implementar:**

```typescript
// e2e/instagram/connect.spec.ts

test.describe('Conexión con Instagram', () => {
  test('el sidebar muestra "Conectar Instagram" cuando no hay cuenta conectada', async ({ page }) => {
    await loginAsTestUser(page)
    await expect(page.locator('[data-testid="connect-instagram-btn"]')).toBeVisible()
    await expect(page.locator('[data-testid="instagram-status"]')).not.toBeVisible()
  })

  test('el sidebar muestra username y "Conectado" cuando hay cuenta conectada', async ({ page }) => {
    // Setup: proyecto con social_account ya creada
    await expect(page.locator('[data-testid="instagram-username"]')).toContainText('@testcomercio')
    await expect(page.locator('[data-testid="instagram-status-connected"]')).toBeVisible()
  })

  test('token vencido muestra indicador naranja y botón "Reconectar"', async ({ page }) => {
    // Setup: social_account con token_expires_at en el pasado
    await expect(page.locator('[data-testid="instagram-status-expired"]')).toBeVisible()
    await expect(page.locator('[data-testid="reconnect-btn"]')).toBeVisible()
  })
})
```

---

---

# MÓDULO 5 — QA: Dashboard & Calendario

---

### QA-014 — Tests unitarios de lógica del calendario

**Tipo:** Unit test
**Herramienta:** Vitest
**Cubre:** TICKET-016, 017
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// src/utils/calendar.test.ts

describe('Lógica del calendario', () => {
  test('genera correctamente los días del mes de febrero en año bisiesto', () => { })
  test('genera correctamente los días del mes de febrero en año NO bisiesto', () => { })
  test('los días del mes anterior aparecen al inicio si el mes no empieza en lunes', () => { })
  test('los días del mes siguiente aparecen al final si el mes no termina en domingo', () => { })
  test('el día actual se identifica correctamente', () => { })
  test('navegar al mes anterior desde enero va a diciembre del año anterior', () => { })
  test('navegar al mes siguiente desde diciembre va a enero del año siguiente', () => { })
})

describe('getPostsForMonth()', () => {
  test('retorna solo los posts del mes y proyecto indicados', async () => { })
  test('retorna array vacío si no hay posts en el mes', async () => { })
  test('NO retorna posts de otros proyectos del mismo usuario', async () => { })
  test('NO retorna posts de otros usuarios', async () => { })
})

describe('Filtros de calendario', () => {
  test('filtrar por "post" oculta stories y reels', () => { })
  test('filtrar por múltiples tipos combina correctamente', () => { })
  test('desactivar todos los filtros no muestra ningún chip', () => { })
  test('activar todos los filtros muestra todos los chips', () => { })
})
```

---

### QA-015 — Tests de componentes del calendario

**Tipo:** Component test
**Herramienta:** React Testing Library
**Cubre:** TICKET-016, 017, 019
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// src/components/Calendar/MonthView.test.tsx

describe('MonthView', () => {
  test('renderiza 7 columnas de días de la semana', () => { })
  test('renderiza el número correcto de días del mes', () => { })
  test('muestra chips de color correcto por tipo: violeta=post, verde=story, coral=reel', () => { })
  test('muestra "+N más" cuando hay más de 3 posts en un día', () => { })
  test('el botón "+" aparece en cada día', () => { })
  test('click en "+" llama al callback con la fecha correcta del día', () => { })
  test('click en un chip llama al callback con el post correcto', () => { })
})

describe('PostChip', () => {
  test('muestra el tipo y la hora correcta', () => { })
  test('chip de post tiene fondo violeta', () => { })
  test('chip de story tiene fondo verde', () => { })
  test('chip de reel tiene fondo coral', () => { })
})
```

---

### QA-016 — Tests E2E del dashboard y calendario

**Tipo:** E2E test
**Herramienta:** Playwright
**Cubre:** TICKET-015, 016, 017, 018, 019
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// e2e/calendar/calendar.spec.ts

test.describe('Dashboard y Calendario', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page)
    // Setup: proyecto con posts en distintos días del mes
  })

  test('el calendario muestra el mes actual por defecto', async ({ page }) => {
    const currentMonth = new Date().toLocaleDateString('es', { month: 'long', year: 'numeric' })
    await expect(page.locator('[data-testid="calendar-title"]')).toContainText(currentMonth)
  })

  test('los posts aparecen en el día correcto del calendario', async ({ page }) => {
    // Verificar que un post programado para el día 15 aparece en la celda del 15
    await expect(page.locator('[data-testid="day-15"] [data-testid="post-chip"]')).toBeVisible()
  })

  test('navegar al mes anterior y siguiente funciona correctamente', async ({ page }) => {
    await page.click('[data-testid="calendar-prev"]')
    // Verificar que cambió el mes
    await page.click('[data-testid="calendar-next"]')
    await page.click('[data-testid="calendar-next"]')
    // Verificar que está en el mes siguiente
  })

  test('cambiar a vista semanal muestra los 7 días de la semana actual', async ({ page }) => {
    await page.click('[data-testid="view-toggle-week"]')
    await expect(page.locator('[data-testid="week-day"]')).toHaveCount(7)
  })

  test('las estadísticas del sidebar corresponden al mes visible', async ({ page }) => {
    // Stats del mes actual
    const scheduled = await page.locator('[data-testid="stat-scheduled"]').textContent()
    // Navegar al mes anterior
    await page.click('[data-testid="calendar-prev"]')
    const scheduledPrev = await page.locator('[data-testid="stat-scheduled"]').textContent()
    // Los números deben ser distintos (a menos que coincidan, pero el test verifica que cambian)
  })

  test('los filtros ocultan y muestran los chips correctamente', async ({ page }) => {
    // Desactivar "Story"
    await page.click('[data-testid="filter-story"]')
    await expect(page.locator('[data-testid="chip-story"]')).toHaveCount(0)
    // Reactivar
    await page.click('[data-testid="filter-story"]')
    await expect(page.locator('[data-testid="chip-story"]')).toHaveCount.greaterThan(0)
  })

  test('el calendario se actualiza en tiempo real cuando un post cambia de estado', async ({ page, context }) => {
    // Abrir segunda página y desde ahí cambiar el status de un post a "publicado"
    // En la primera página verificar que el chip se actualizó
  })
})
```

---

---

# MÓDULO 6 — QA: Formulario de Publicación Individual

---

### QA-017 — Tests unitarios de validaciones del formulario

**Tipo:** Unit test
**Herramienta:** Vitest
**Cubre:** TICKET-021
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// src/utils/postValidations.test.ts

describe('Validaciones de archivo', () => {
  test('acepta JPG', () => { })
  test('acepta PNG', () => { })
  test('acepta WEBP', () => { })
  test('acepta MP4', () => { })
  test('acepta MOV', () => { })
  test('rechaza PDF', () => { })
  test('rechaza GIF', () => { })
  test('rechaza archivos > 100MB', () => { })
  test('acepta archivos de exactamente 100MB', () => { })
  test('rechaza archivo de 100.1MB', () => { })
})

describe('Validaciones de fecha y hora', () => {
  test('rechaza fechas en el pasado', () => { })
  test('rechaza hora en el pasado si la fecha es hoy', () => { })
  test('rechaza hora si tiene menos de 30 minutos de margen desde ahora', () => { })
  test('acepta cualquier hora si la fecha es mañana', () => { })
  test('acepta fecha y hora con 31 minutos de margen desde ahora', () => { })
})

describe('Validaciones por tipo de contenido', () => {
  test('Reel requiere archivo de video (rechaza imagen)', () => { })
  test('Post acepta imagen y video', () => { })
  test('Story acepta imagen y video', () => { })
})
```

---

### QA-018 — Tests E2E del formulario individual

**Tipo:** E2E test
**Herramienta:** Playwright
**Cubre:** TICKET-020, 021, 022, 023
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// e2e/posts/single-post.spec.ts

test.describe('Formulario de publicación individual', () => {
  test('el modal se abre al hacer click en "Nueva publicación"', async ({ page }) => { })

  test('el modal se abre con la fecha pre-completada al hacer click en "+" de un día', async ({ page }) => {
    await page.click('[data-testid="day-20"] [data-testid="add-post-btn"]')
    await expect(page.locator('[data-testid="field-date"]')).toHaveValue('2026-03-20')
  })

  // Happy path completo
  test('se puede programar un post de imagen correctamente', async ({ page }) => {
    await page.click('[data-testid="new-post-btn"]')
    await page.click('[data-testid="type-post"]')
    await page.setInputFiles('[data-testid="file-input"]', 'e2e/fixtures/test-image.jpg')
    await expect(page.locator('[data-testid="file-preview"]')).toBeVisible()
    await page.fill('[data-testid="caption"]', 'Test caption #test')
    await page.fill('[data-testid="field-date"]', '2026-04-01')
    await page.fill('[data-testid="field-time"]', '20:00')
    await page.click('[data-testid="submit-post-btn"]')
    // Verificar toast de éxito
    await expect(page.locator('[data-testid="toast-success"]')).toBeVisible()
    // Verificar que el chip aparece en el calendario
    await expect(page.locator('[data-testid="day-01-apr"] [data-testid="chip-post"]')).toBeVisible()
  })

  // Casos de error
  test('muestra error si se intenta hacer submit sin archivo', async ({ page }) => { })
  test('muestra error si se intenta programar en el pasado', async ({ page }) => { })
  test('rechaza archivo PDF con mensaje de error claro', async ({ page }) => {
    await page.setInputFiles('[data-testid="file-input"]', 'e2e/fixtures/test.pdf')
    await expect(page.locator('[data-testid="error-file"]')).toContainText('Tipo de archivo no permitido')
  })
  test('rechaza Reel con imagen en lugar de video', async ({ page }) => { })
  test('el modal pide confirmación antes de cerrarse si hay datos cargados', async ({ page }) => {
    await page.fill('[data-testid="caption"]', 'Algo escrito')
    await page.click('[data-testid="modal-close"]')
    await expect(page.locator('[data-testid="confirm-discard-modal"]')).toBeVisible()
  })

  // Edición
  test('click en un chip abre el panel de detalle con los datos correctos', async ({ page }) => { })
  test('se puede editar un post con status programado', async ({ page }) => { })
  test('NO se puede editar un post con status publicado', async ({ page }) => {
    // Verificar que los campos están deshabilitados
    await expect(page.locator('[data-testid="field-caption"]')).toBeDisabled()
  })
  test('se puede eliminar un post programado con confirmación', async ({ page }) => { })
  test('NO aparece botón de eliminar en posts publicados', async ({ page }) => { })
})
```

---

---

# MÓDULO 7 — QA: Carga en Lote

---

### QA-019 — Tests unitarios del patrón de repetición

**Tipo:** Unit test
**Herramienta:** Vitest
**Cubre:** TICKET-025
**Prioridad:** CRÍTICA — lógica de negocio compleja
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// src/utils/scheduling.test.ts

describe('applyRepeatPattern()', () => {
  // Referencia: hoy es jueves 19 de marzo de 2026

  test('el primer archivo recibe el próximo día seleccionado', () => {
    // Seleccionar "Jueves" → debe ser jueves 26 de marzo (no el 19, que ya pasó)
    const result = applyRepeatPattern(3files, 'thursday', '20:00')
    expect(result[0].scheduledAt).toEqual(new Date('2026-03-26T20:00:00'))
  })

  test('si hoy es el día seleccionado y la hora aún no pasó, usa hoy', () => {
    // Hoy es jueves, son las 15:00, se selecciona jueves a las 20:00
    // El primer archivo debe ser hoy a las 20:00
  })

  test('si hoy es el día seleccionado pero la hora ya pasó, usa la semana siguiente', () => {
    // Hoy es jueves, son las 21:00, se selecciona jueves a las 20:00
    // El primer archivo debe ser jueves siguiente (26/03)
  })

  test('el segundo archivo es exactamente 7 días después del primero', () => {
    const result = applyRepeatPattern(3files, 'thursday', '20:00')
    const diff = result[1].scheduledAt - result[0].scheduledAt
    expect(diff).toBe(7 * 24 * 60 * 60 * 1000) // 7 días en ms
  })

  test('10 archivos generan 10 fechas semanales consecutivas', () => {
    const result = applyRepeatPattern(10files, 'monday', '10:00')
    expect(result).toHaveLength(10)
    for (let i = 1; i < 10; i++) {
      const diff = result[i].scheduledAt - result[i-1].scheduledAt
      expect(diff).toBe(7 * 24 * 60 * 60 * 1000)
    }
  })

  test('funciona correctamente en el cambio de mes', () => {
    // 3 archivos, lunes, la tercera fecha cae en el mes siguiente
  })

  test('funciona correctamente en el cambio de año', () => {
    // Diciembre → enero del año siguiente
  })

  test('no genera fechas en el pasado nunca', () => {
    const result = applyRepeatPattern(files, 'any-day', 'past-time')
    result.forEach(f => {
      expect(f.scheduledAt.getTime()).toBeGreaterThan(Date.now())
    })
  })
})
```

---

### QA-020 — Tests E2E de carga en lote

**Tipo:** E2E test
**Herramienta:** Playwright
**Cubre:** TICKET-024, 025, 026
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// e2e/posts/batch-post.spec.ts

test.describe('Carga en lote', () => {
  test('se pueden subir múltiples archivos con drag & drop', async ({ page }) => { })

  test('cada archivo tiene sus propios campos de fecha y hora', async ({ page }) => {
    // Subir 3 archivos
    // Verificar que hay 3 filas con fecha y hora independientes
    await expect(page.locator('[data-testid="batch-file-row"]')).toHaveCount(3)
    await expect(page.locator('[data-testid="batch-date-input"]')).toHaveCount(3)
  })

  test('aplicar patrón "todos los jueves a las 20hs" asigna fechas correctas', async ({ page }) => {
    // Subir 3 archivos
    await page.selectOption('[data-testid="pattern-day"]', 'thursday')
    await page.fill('[data-testid="pattern-time"]', '20:00')
    await page.click('[data-testid="apply-pattern-btn"]')
    // Verificar las 3 fechas
    const dates = await page.locator('[data-testid="batch-date-input"]').allInputValues()
    // Verificar que son 3 jueves consecutivos
  })

  test('se puede editar una fecha individual después de aplicar el patrón', async ({ page }) => {
    // Aplicar patrón
    // Editar la fecha del archivo 2 manualmente
    await page.locator('[data-testid="batch-date-input"]').nth(1).fill('2026-04-15')
    // Los archivos 1 y 3 no deben cambiar
  })

  test('archivo inválido en el lote se rechaza sin afectar los demás', async ({ page }) => {
    // Subir 2 archivos válidos + 1 PDF
    await expect(page.locator('[data-testid="batch-file-row"]')).toHaveCount(2)
    await expect(page.locator('[data-testid="error-file-rejected"]')).toBeVisible()
  })

  test('no se puede hacer submit si algún archivo no tiene fecha asignada', async ({ page }) => { })

  test('la barra de progreso se actualiza mientras se suben los archivos', async ({ page }) => { })

  test('el resumen final muestra cuántos salieron bien y cuántos fallaron', async ({ page }) => {
    // Mock: hacer que falle 1 de 3 subidas
    await expect(page.locator('[data-testid="batch-summary"]')).toContainText('2 programadas, 1 falló')
  })

  test('el límite de 30 archivos se respeta', async ({ page }) => {
    // Intentar subir 31 archivos
    await expect(page.locator('[data-testid="error-max-files"]')).toBeVisible()
    await expect(page.locator('[data-testid="batch-file-row"]')).toHaveCount(30)
  })

  test('los posts en lote aparecen en el calendario después de guardar', async ({ page }) => { })
})
```

---

---

# MÓDULO 8 — QA: Motor de Publicación Automática

---

### QA-021 — Tests de la Edge Function publish-scheduled-posts

**Tipo:** API test + Integration test
**Herramienta:** Playwright / fetch
**Cubre:** TICKET-027, 028, 029, 030
**Prioridad:** CRÍTICA — es el corazón del sistema
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// e2e/publishing/cron-job.spec.ts

test.describe('Cron job de publicación', () => {
  test('publica posts con scheduled_at <= NOW() y status = programado', async () => {
    // Setup: crear post con scheduled_at = 5 minutos atrás y status = programado
    await triggerCronJob()
    // Verificar que el post ahora tiene status = publicado
    const post = await getPost(postId)
    expect(post.status).toBe('publicado')
    expect(post.published_at).toBeDefined()
  })

  test('NO publica posts con scheduled_at en el futuro', async () => {
    // Setup: post con scheduled_at = 1 hora en el futuro
    await triggerCronJob()
    const post = await getPost(postId)
    expect(post.status).toBe('programado')
  })

  test('NO procesa el mismo post dos veces', async () => {
    // Setup: post ya publicado
    await triggerCronJob()
    // Verificar que published_at no cambió
    const post = await getPost(postId)
    expect(post.published_at).toEqual(originalPublishedAt)
  })

  test('marca como fallido y crea notificación si la API de Instagram retorna error', async () => {
    // Mock Instagram API para que retorne error
    await triggerCronJob()
    const post = await getPost(postId)
    expect(post.status).toBe('fallido')
    expect(post.error_message).toBeDefined()
    // Verificar notificación
    const notifications = await getNotificationsForUser(userId)
    expect(notifications).toHaveLength(1)
    expect(notifications[0].post_id).toBe(postId)
  })

  test('procesa múltiples posts en una sola ejecución', async () => {
    // Setup: 5 posts vencidos
    await triggerCronJob()
    const posts = await getPostsByIds(postIds)
    posts.forEach(p => expect(p.status).toBe('publicado'))
  })

  test('no procesa más de 50 posts por ejecución', async () => {
    // Setup: 60 posts vencidos
    await triggerCronJob()
    const published = await countPublishedPosts()
    expect(published).toBe(50)
    const stillScheduled = await countScheduledPosts()
    expect(stillScheduled).toBe(10)
  })

  test('la función rechaza requests sin autenticación de sistema', async () => {
    const res = await fetch('/functions/v1/publish-scheduled-posts', { method: 'POST' })
    expect(res.status).toBe(401)
  })
})

test.describe('Publicación de Posts (imágenes)', () => {
  test('el flujo de dos pasos (container → publish) se completa correctamente', async () => { })
  test('la URL firmada de Storage se genera antes de llamar a Instagram', async () => { })
  test('el instagram_post_id se guarda en la DB después de publicar', async () => { })
})

test.describe('Publicación de Stories', () => {
  test('story de imagen se publica en un solo intento', async () => { })
  test('story de video espera el procesamiento antes de publicar', async () => { })
  test('story de video que tarda más de 5 min se marca como fallida', async () => { })
})

test.describe('Publicación de Reels', () => {
  test('reel se publica correctamente después del procesamiento', async () => { })
  test('reel con duración menor a 3 segundos se marca como fallido con mensaje claro', async () => { })
  test('reel que tarda más de 10 min en procesarse se marca como fallido', async () => { })
})
```

---

### QA-022 — Tests de resiliencia del motor de publicación

**Tipo:** Integration test
**Herramienta:** Vitest
**Cubre:** TICKET-027
**Prioridad:** ALTA
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// src/tests/publishing/resilience.test.ts

describe('Resiliencia del motor de publicación', () => {
  test('si Instagram retorna 429 (rate limit), el post se reintenta en la próxima ejecución', async () => {
    // El post no debe quedar como "fallido" inmediatamente en caso de 429
    // Debe quedar como "programado" para que el próximo cron lo intente
  })

  test('si Instagram retorna 401 (token inválido), el post se marca como fallido y se notifica', async () => { })

  test('si falla la conexión a internet, el post no cambia de status', async () => { })

  test('si la función falla a mitad del proceso, no quedan posts en estado inconsistente', async () => {
    // Setup: 3 posts pendientes
    // Mock: hacer que la función falle después del segundo post
    // Verificar que posts 1 y 2 tienen status actualizado y post 3 sigue como programado
  })

  test('dos ejecuciones simultáneas del cron no publican el mismo post dos veces', async () => {
    // Simular condición de carrera
    await Promise.all([triggerCronJob(), triggerCronJob()])
    const post = await getPost(postId)
    // El instagram_post_id no debe estar duplicado en Instagram
    // (verificar que solo se llamó a la API una vez)
  })
})
```

---

---

# MÓDULO 9 — QA: Notificaciones

---

### QA-023 — Tests E2E de notificaciones

**Tipo:** E2E test
**Herramienta:** Playwright
**Cubre:** TICKET-031, 032
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// e2e/notifications/notifications.spec.ts

test.describe('Sistema de notificaciones', () => {
  test('el ícono de campana no muestra badge cuando no hay notificaciones', async ({ page }) => {
    await expect(page.locator('[data-testid="notification-badge"]')).not.toBeVisible()
  })

  test('el badge muestra el número correcto de notificaciones no leídas', async ({ page }) => {
    // Setup: 3 notificaciones no leídas
    await expect(page.locator('[data-testid="notification-badge"]')).toContainText('3')
  })

  test('el badge se actualiza en tiempo real cuando llega una nueva notificación', async ({ page }) => {
    // Insertar una notificación en la DB directamente
    await insertNotification(userId, postId)
    // Verificar que el badge se actualiza sin recargar
    await expect(page.locator('[data-testid="notification-badge"]')).toContainText('1')
  })

  test('el toast aparece en menos de 5 segundos cuando falla una publicación', async ({ page }) => {
    // Insertar notificación en la DB
    await insertNotification(userId, postId)
    await expect(page.locator('[data-testid="toast-error"]')).toBeVisible({ timeout: 5000 })
  })

  test('el toast se cierra automáticamente después de 8 segundos', async ({ page }) => {
    await insertNotification(userId, postId)
    await expect(page.locator('[data-testid="toast-error"]')).toBeVisible()
    await page.waitForTimeout(8500)
    await expect(page.locator('[data-testid="toast-error"]')).not.toBeVisible()
  })

  test('hacer click en una notificación la marca como leída', async ({ page }) => {
    await page.click('[data-testid="notification-bell"]')
    await page.click('[data-testid="notification-item"]')
    await expect(page.locator('[data-testid="notification-badge"]')).not.toBeVisible()
  })

  test('"Marcar todas como leídas" limpia el badge', async ({ page }) => {
    // Setup: 5 notificaciones no leídas
    await page.click('[data-testid="notification-bell"]')
    await page.click('[data-testid="mark-all-read-btn"]')
    await expect(page.locator('[data-testid="notification-badge"]')).not.toBeVisible()
  })

  test('el link "Ver publicación" navega al día correcto del calendario', async ({ page }) => {
    // Notificación para post del 15 de abril
    await page.click('[data-testid="notification-view-post"]')
    await expect(page).toHaveURL('/') // dashboard
    // Verificar que el calendario está en abril y el post del 15 está resaltado
  })

  test('usuario A NO puede ver notificaciones de usuario B', async ({ page }) => {
    // Login como usuario B
    // Insertar notificación para usuario A
    // Verificar que el badge de usuario B no muestra nada
  })
})
```

---

---

# MÓDULO 10 — QA: Onboarding

---

### QA-024 — Tests E2E del flujo de onboarding

**Tipo:** E2E test
**Herramienta:** Playwright
**Cubre:** TICKET-033, 034
**Se corre:** En cada PR

**Tests a implementar:**

```typescript
// e2e/onboarding/onboarding.spec.ts

test.describe('Flujo de onboarding', () => {
  test('usuario nuevo es redirigido a /onboarding después del registro', async ({ page }) => {
    await registerNewUser(page, 'nuevo@test.com', 'Password123!')
    await expect(page).toHaveURL('/onboarding')
  })

  test('usuario con proyectos existentes NO ve el onboarding', async ({ page }) => {
    await loginAsTestUser(page) // tiene proyectos
    await page.goto('/onboarding')
    await expect(page).toHaveURL('/') // redirige al dashboard
  })

  test('el paso 1 muestra la bienvenida y el botón para continuar', async ({ page }) => {
    await expect(page.locator('[data-testid="onboarding-step-1"]')).toBeVisible()
    await expect(page.locator('[data-testid="onboarding-progress"]')).toContainText('1')
  })

  test('no se puede saltar al paso 3 sin completar el paso 2', async ({ page }) => {
    await page.goto('/onboarding?step=3')
    await expect(page.locator('[data-testid="onboarding-step-1"]')).toBeVisible()
  })

  test('el paso 2 crea el proyecto correctamente', async ({ page }) => {
    await completeOnboardingStep1(page)
    await page.fill('[data-testid="project-name"]', 'Mi Comercio')
    await page.click('[data-testid="onboarding-next"]')
    // Verificar en DB que el proyecto existe
    const project = await getProjectByName('Mi Comercio')
    expect(project).toBeDefined()
  })

  test('cerrar el browser y volver retoma desde el mismo paso', async ({ page, context }) => {
    await completeOnboardingStep1(page)
    // Cerrar y reabrir
    await page.close()
    const newPage = await context.newPage()
    await newPage.goto('/onboarding')
    await expect(newPage.locator('[data-testid="onboarding-step-2"]')).toBeVisible()
  })

  test('completar los 3 pasos lleva al dashboard con el proyecto activo', async ({ page }) => {
    await completeFullOnboarding(page)
    await expect(page).toHaveURL('/')
    await expect(page.locator('[data-testid="active-project-name"]')).toContainText('Mi Comercio')
  })
})

test.describe('Estado vacío del calendario', () => {
  test('proyecto sin publicaciones muestra el estado vacío', async ({ page }) => {
    // Login con proyecto sin posts
    await expect(page.locator('[data-testid="empty-calendar"]')).toBeVisible()
    await expect(page.locator('[data-testid="empty-calendar"]')).toContainText('No hay publicaciones este mes')
  })

  test('el botón del estado vacío abre el formulario de nueva publicación', async ({ page }) => {
    await page.click('[data-testid="empty-calendar-new-post-btn"]')
    await expect(page.locator('[data-testid="post-form-modal"]')).toBeVisible()
  })

  test('al programar el primer post, el estado vacío desaparece', async ({ page }) => {
    await createTestPost(page)
    await expect(page.locator('[data-testid="empty-calendar"]')).not.toBeVisible()
    await expect(page.locator('[data-testid="post-chip"]')).toBeVisible()
  })
})
```

---

---

# Tests de Performance & Seguridad — Transversales

> Estos tests se corren en cada módulo donde aplican, no solo al final.

---

### QA-025 — Tests de performance del calendario

**Tipo:** E2E performance test
**Herramienta:** Playwright
**Se corre:** En cada PR que toque el calendario

```typescript
// e2e/performance/calendar.spec.ts

test('el calendario con 100 posts en el mes carga en menos de 2 segundos', async ({ page }) => {
  // Setup: 100 posts distribuidos en el mes
  const start = Date.now()
  await page.goto('/')
  await page.waitForSelector('[data-testid="calendar-grid"]')
  const loadTime = Date.now() - start
  expect(loadTime).toBeLessThan(2000)
})

test('cambiar de mes con muchos posts tarda menos de 500ms', async ({ page }) => {
  const start = Date.now()
  await page.click('[data-testid="calendar-next"]')
  await page.waitForSelector('[data-testid="calendar-grid"]')
  const transitionTime = Date.now() - start
  expect(transitionTime).toBeLessThan(500)
})

test('subir 30 archivos en lote tarda menos de 30 segundos', async ({ page }) => {
  // Upload de 30 imágenes de prueba de 1MB cada una
})
```

---

### QA-026 — Tests de seguridad transversales

**Tipo:** Security test
**Herramienta:** Playwright
**Prioridad:** CRÍTICA
**Se corre:** En cada PR

```typescript
// e2e/security/security.spec.ts

test.describe('Seguridad general', () => {
  test('las variables de entorno secretas no aparecen en el bundle del frontend', async () => {
    // Inspeccionar los archivos JS del build
    // Verificar que no contienen META_APP_SECRET ni access_tokens
  })

  test('el access_token de Instagram no se expone en ninguna response del frontend', async ({ page }) => {
    // Interceptar todas las requests y responses
    await page.route('**', route => {
      // Verificar que ninguna response contiene el token
    })
  })

  test('los headers de seguridad HTTP están presentes', async ({ page }) => {
    const response = await page.goto('/')
    expect(response.headers()['x-content-type-options']).toBe('nosniff')
    expect(response.headers()['x-frame-options']).toBeDefined()
  })

  test('XSS: un caption con script tags no ejecuta código', async ({ page }) => {
    // Crear post con caption: '<script>alert("xss")</script>'
    // Verificar que el chip muestra el texto sin ejecutar el script
    page.on('dialog', () => { throw new Error('XSS ejecutado!') })
  })

  test('SQL injection: un nombre de proyecto con caracteres especiales no rompe la DB', async ({ page }) => {
    await createProject(page, "'; DROP TABLE projects; --")
    // Verificar que la tabla projects sigue existiendo
  })

  test('un usuario no puede acceder a archivos de Storage de otro usuario', async ({ page }) => {
    // Obtener la URL de un archivo de userA
    // Intentar acceder con userB
    // Debe retornar 403
  })
})
```

---

---

## Resumen de cobertura por módulo

| Módulo | Tickets QA | Unit | Component | Integration | E2E | Seguridad |
|---|---|---|---|---|---|---|
| Setup | QA-SETUP-001 al 004 | — | — | — | — | — |
| 1 — Infraestructura | QA-001 al 004 | ✓ | — | ✓ | — | ✓ |
| 2 — Autenticación | QA-005 al 008 | ✓ | — | — | ✓ | ✓ |
| 3 — Proyectos | QA-009 al 010 | ✓ | — | ✓ | ✓ | ✓ |
| 4 — Instagram OAuth | QA-011 al 013 | — | — | ✓ | ✓ | ✓ |
| 5 — Dashboard | QA-014 al 016 | ✓ | ✓ | — | ✓ | — |
| 6 — Form individual | QA-017 al 018 | ✓ | — | — | ✓ | — |
| 7 — Carga en lote | QA-019 al 020 | ✓ | — | — | ✓ | — |
| 8 — Motor publicación | QA-021 al 022 | — | — | ✓ | ✓ | ✓ |
| 9 — Notificaciones | QA-023 | — | — | — | ✓ | ✓ |
| 10 — Onboarding | QA-024 | — | — | — | ✓ | — |
| Transversales | QA-025 al 026 | — | — | — | ✓ | ✓ |

**Total: 26 tickets de QA + 4 tickets de setup**

---

## Definición de "módulo terminado"

Un módulo se considera **terminado y listo para mergear** solo cuando:

- [ ] Todos los unit tests del módulo pasan ✓
- [ ] Todos los component tests del módulo pasan ✓
- [ ] Todos los integration tests del módulo pasan ✓
- [ ] Todos los tests E2E del módulo pasan en Chromium y Firefox ✓
- [ ] Los tests de seguridad del módulo pasan ✓
- [ ] La cobertura de código del módulo es mayor al 80% ✓
- [ ] El pipeline de CI/CD está en verde ✓

**Sin excepción. Sin "lo testeo después". Sin "es solo un cambio pequeño".**

---

*QA a cargo de: Claude (IA) en rol de QA Engineer — revisado con el Fundador*

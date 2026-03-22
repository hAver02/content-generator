# SmartFlow AI — Plan Maestro del Proyecto

> **Documento vivo** — Se actualiza progresivamente a medida que el proyecto avanza.
> Última actualización: Marzo 2026

---

## 1. Visión General

**SmartFlow AI** es una plataforma integral de gestión y creación de contenido que automatiza por completo el ecosistema digital de un negocio en redes sociales.

La plataforma actúa como un **centro de mando inteligente** donde la IA genera, programa y distribuye contenido de forma autónoma en Instagram, TikTok, YouTube y Twitter — transformando una simple idea o temática en una campaña multicanal completa, sin necesidad de intervención manual diaria.

---

## 2. Problema que Resuelve

Los negocios físicos y PYMEs tienen presencia en redes sociales pero enfrentan tres problemas constantes:

- **Tiempo** — Crear contenido diario es costoso en tiempo y energía.
- **Consistencia** — Sin un sistema, la presencia en redes es irregular y poco profesional.
- **Costo** — Contratar una agencia de marketing es caro y muchas veces inaccesible.

SmartFlow AI elimina los tres problemas con automatización inteligente.

---

## 3. Usuario Objetivo

### Etapa 1 — Validación Interna
- El propio negocio del fundador (comercio físico)
- Objetivo: probar, iterar y validar con un caso real

### Etapa 2 — Mercado Principal
- PYMEs y comercios con presencia en redes sociales
- Negocios que no quieren (o no pueden) pagar una agencia de marketing
- Empresas que quieren profesionalizar su presencia digital de forma autónoma

### Etapa 3 — Expansión
- Agencias de marketing que gestionan múltiples clientes
- Herramienta white-label o multicliente

---

## 4. Plataformas Soportadas

| Plataforma | Tipo de Contenido Principal |
|---|---|
| Instagram | Imágenes, Reels, Stories, Carruseles |
| TikTok | Videos cortos |
| YouTube | Videos, Shorts |
| Twitter / X | Tweets, Hilos |

---

## 5. Funcionalidades Clave (Vista General)

- [ ] Generación de contenido visual con IA (imágenes, videos)
- [ ] Generación de copy y texto (captions, hilos, hashtags)
- [ ] Programación y publicación automática por plataforma
- [ ] Optimización de horarios de impacto por audiencia
- [ ] Dashboard central de gestión multicanal
- [ ] Personalización por marca (tono, estilo visual, colores)

> ⚠️ *Las funcionalidades se detallarán en profundidad en secciones separadas a medida que avancemos.*

---

## 6. Stack Tecnológico

### Frontend
**React** — interfaz de usuario web. App web únicamente en el MVP, mobile queda para versiones posteriores.

### Backend / Infraestructura
**Supabase** — plataforma que centraliza todo lo que el MVP necesita en un solo lugar:
- Base de datos (PostgreSQL)
- Autenticación de usuarios
- Storage de archivos (imágenes y videos subidos)
- Edge Functions (funciones serverless para disparar publicaciones programadas)
- Realtime (para actualizar el calendario en vivo)

### Servidor de IA *(Etapa 2 — no es parte del MVP inicial)*
**Python** — servidor dedicado exclusivamente a todo lo relacionado con inteligencia artificial. Cuando lleguemos a la etapa de generación de contenido con IA, este servidor va a orquestar múltiples agentes usando frameworks como LangChain, LangGraph o CrewAI.

### Integración externa
**Instagram Graph API** — API oficial de Meta para publicar posts, stories y reels de forma programática.

---

### Diagrama de arquitectura del MVP

```
[Usuario]
    ↓
[React App]
    ↓
[Supabase]
 ├── Auth        → login / sesión
 ├── Database    → contenido programado, estado de publicaciones
 ├── Storage     → archivos subidos (imágenes y videos)
 └── Edge Fn     → dispara publicación cuando llega la hora
                        ↓
                [Instagram Graph API]
                        ↓
                [Instagram del usuario]
```

> 💡 *El servidor Python de IA se conectará al mismo Supabase cuando llegue la etapa 2, leyendo las solicitudes de generación y guardando el contenido generado.*

---

## 7. Arquitectura del Sistema

### Mecanismo de publicación automática — Cron Job

El sistema usa un **cron job en Supabase Edge Functions** que se ejecuta cada 15 minutos en punto: 00, 15, 30 y 45.

En cada ejecución la lógica es simple:
1. Buscar en la base de datos todos los posts donde `scheduled_at <= ahora` y `status = 'programado'`
2. Para cada uno, llamar a la API de Instagram y publicar
3. Actualizar el status a `publicado` o `fallido` según el resultado
4. Si falla, crear una notificación para el usuario

> 💡 *El desfase máximo de publicación es de 14 minutos. Para contenido de marketing de un comercio esto es completamente aceptable.*

---

### Base de datos — Tablas principales

**`profiles`**
| Campo | Tipo | Descripción |
|---|---|---|
| id | uuid | Igual al auth.users.id de Supabase |
| full_name | text | Nombre completo del usuario |
| avatar_url | text | URL del avatar (opcional) |
| created_at | timestamp | Fecha de creación |

> 💡 *La tabla profiles extiende el usuario de Supabase Auth con datos extra. Se crea automáticamente via trigger cuando un usuario se registra.*

**`projects`**
| Campo | Tipo | Descripción |
|---|---|---|
| id | uuid | ID único |
| user_id | uuid | Referencia a profiles.id |
| name | text | Nombre del proyecto (ej: "Mi Comercio") |
| description | text | Descripción del negocio (opcional) |
| logo_url | text | Logo del proyecto (opcional) |
| created_at | timestamp | Fecha de creación |

**`social_accounts`** ← tabla base, datos comunes a todas las plataformas
| Campo | Tipo | Descripción |
|---|---|---|
| id | uuid | ID único |
| project_id | uuid | Referencia al proyecto |
| platform | enum | 'instagram' (luego: 'tiktok', 'youtube', 'twitter') |
| username | text | Nombre de usuario en la red social |
| status | enum | 'connected', 'expired', 'disconnected' |
| created_at | timestamp | Fecha de conexión |

**`instagram_accounts`** ← datos específicos de Instagram
| Campo | Tipo | Descripción |
|---|---|---|
| id | uuid | ID único |
| social_account_id | uuid | Referencia a social_accounts.id (1 a 1) |
| instagram_user_id | text | ID del usuario en Instagram Graph API |
| access_token | text | Token de acceso (encriptado) |
| token_expires_at | timestamp | Vencimiento del token |

> 💡 *Cuando llegue TikTok se agrega `tiktok_accounts` con sus campos específicos sin tocar nada de lo existente. Cada plataforma tiene exactamente los campos que necesita, sin nulls innecesarios.*

**`posts`**
| Campo | Tipo | Descripción |
|---|---|---|
| id | uuid | ID único |
| project_id | uuid | Referencia al proyecto |
| social_account_id | uuid | Cuenta de red social a usar |
| type | enum | 'post', 'story', 'reel' |
| file_url | text | URL del archivo en Supabase Storage |
| caption | text | Texto de la publicación |
| hashtags | text | Hashtags |
| location | text | Ubicación (opcional) |
| scheduled_at | timestamp | Fecha y hora programada |
| published_at | timestamp | Fecha y hora real de publicación |
| status | enum | 'programado', 'publicado', 'fallido' |
| instagram_post_id | text | ID devuelto por la red social al publicar |
| error_message | text | Mensaje de error si falló |
| created_at | timestamp | Fecha de creación |

**`notifications`**
| Campo | Tipo | Descripción |
|---|---|---|
| id | uuid | ID único |
| user_id | uuid | Referencia al usuario |
| project_id | uuid | Referencia al proyecto |
| post_id | uuid | Referencia al post que falló |
| message | text | Mensaje de error legible |
| read | boolean | Si el usuario ya lo vio |
| created_at | timestamp | Fecha de creación |

---

### Jerarquía del sistema

```
Usuario (auth.users + profiles)
  └── Proyectos
        ├── social_accounts (base)
        │     └── instagram_accounts (específico)
        │     └── tiktok_accounts (futuro)
        │     └── youtube_accounts (futuro)
        ├── Posts
        └── Notificaciones
```

---

### Flujo completo de una publicación

```
[Usuario programa publicación en React]
        ↓
[Supabase guarda el post con status = 'programado']
[Supabase Storage guarda el archivo]
        ↓
[Cron job cada 15 minutos]
        ↓
[Busca posts donde scheduled_at <= ahora y status = 'programado']
        ↓
        ├── Llama a Instagram Graph API
        │       ↓
        │   Éxito → status = 'publicado', guarda instagram_post_id
        │       ↓
        │   Falla → status = 'fallido', crea notificación para el usuario
        ↓
[Calendario se actualiza en React vía Supabase Realtime]
```

---

## 8. MVP — Producto Mínimo Viable

### Objetivo del MVP
Tener una versión funcional y profesional de SmartFlow AI que el fundador pueda usar en su propio comercio físico para generar, programar y publicar contenido en Instagram de forma completamente autónoma — sin intervención manual diaria.

### Plataforma del MVP
**Instagram** — foco exclusivo en la primera versión.

### Tipos de contenido soportados en el MVP
Todos los formatos nativos de Instagram:
- Posts (imágenes estáticas y carruseles)
- Stories
- Reels

### Modos de operación

El MVP soporta dos modos que coexisten y evolucionan en el tiempo:

**Modo 1 — Manual + Programado** *(prioridad absoluta del MVP)*
El usuario sube su propio contenido (imagen + caption + hashtags) y lo deja programado con anticipación — por ejemplo, toda la semana de una sola vez. El sistema se encarga de publicar en el horario exacto sin intervención manual.

**Modo 2 — Generación con IA** *(segunda etapa del MVP)*
El usuario ingresa un tema o idea. La IA genera el contenido completo (imagen + caption + hashtags) desde cero. El usuario revisa, aprueba o regenera, y lo deja programado.

> 💡 *El Modo 1 resuelve el problema real desde el día uno sin depender de la IA. El Modo 2 potencia una base que ya funciona.*

---

### Flujo — Modo 1 (Manual + Programado)
1. El usuario sube el contenido: imagen/video + caption + hashtags
2. Selecciona el tipo de publicación: Post, Story o Reel
3. Elige fecha y hora de publicación
4. Puede programar múltiples publicaciones de una vez (vista semanal)
5. El sistema publica automáticamente en Instagram en el horario definido

### Flujo — Modo 2 (Generación con IA)
1. El usuario ingresa un **tema o idea** (ej: "promoción de fin de semana" o "nuevo producto")
2. La IA genera el contenido completo — imagen + caption + hashtags — desde cero
3. El usuario revisa y aprueba (o regenera si no le convence)
4. Elige fecha y hora de publicación
5. El sistema publica automáticamente en Instagram

---

### Funcionalidades del MVP — Por Prioridad

| Prioridad | Funcionalidad | Modo | Descripción |
|---|---|---|---|
| 🥇 1 | **Publicación automática en Instagram** | Ambos | Conectar con la API de Instagram y publicar posts, stories y reels en el horario definido |
| 🥈 2 | **Programación semanal de contenido** | Modo 1 | Vista de calendario donde el usuario carga y organiza todo el contenido de la semana de una vez |
| 🥉 3 | **Dashboard de contenido** | Ambos | Vista central con todo el contenido programado, publicado y pendiente |
| 4 | **Generación de contenido con IA** | Modo 2 | A partir de un tema, la IA genera imagen + caption + hashtags listos para publicar |

---

### Comportamiento de publicación
- El sistema publica **automáticamente** al llegar la hora programada — sin intervención manual
- Si una publicación falla, el sistema **notifica al usuario** inmediatamente
- Si no falla, no hay ninguna notificación — silencio total

### Lo que el MVP NO incluye (por ahora)
- TikTok, YouTube, Twitter — se suman en versiones posteriores
- Optimización automática de horarios por audiencia
- Gestión multiusuario o multicliente
- Analytics e informes de rendimiento
- Monetización

---

## 9. Diseño de UI/UX

### Filosofía de diseño
- Interfaz limpia, plana y profesional — sin elementos decorativos innecesarios
- El usuario entiende qué está pasando de un vistazo
- Todo opera desde el calendario — es el centro de mando

---

### Pantalla principal — Dashboard con Calendario

El corazón de la aplicación es un **calendario mensual** que muestra todo el contenido programado y publicado. El usuario puede navegar entre semana y mes, filtrar por tipo de contenido y agregar nuevas publicaciones directamente desde cualquier día con el botón "+".

**Sidebar izquierdo:**
- Cuenta de Instagram conectada (nombre de usuario + estado de conexión)
- Estadísticas del mes: publicados, programados, generados con IA, pendientes
- Filtros por tipo de contenido: Post, Story, Reel, Generado con IA

**Área principal — Calendario:**
- Vista mensual y semanal (toggle)
- Navegación entre meses
- Chips de color en cada día mostrando el contenido programado
- Botón "+" en cada día para agregar contenido nuevo
- Día actual resaltado visualmente
- Botón global "Nueva publicación" en el header

**Código de colores:**

| Color | Tipo de contenido |
|---|---|
| Violeta | Post |
| Verde | Story |
| Coral | Reel |
| Azul | Generado con IA |

---

### Formulario de nueva publicación

El formulario se abre desde el "+" de cualquier día del calendario o desde "Nueva publicación" en el header. Tiene dos modos seleccionables desde tabs en la parte superior.

**Modo 1 — Publicación individual:**
- Tipo de contenido: Post, Story o Reel (selector de pills)
- Subida de archivo único (imagen o video)
- Caption
- Hashtags
- Fecha y hora de publicación
- Ubicación (opcional)

**Modo 2 — Carga en lote:**
- Tipo de contenido: Post, Story o Reel
- Zona de subida múltiple (drag & drop o selector de archivos)
- Lista de archivos donde cada uno tiene su propia fecha y hora asignable individualmente
- Cuadro de patrón de repetición: elegís día de la semana + horario y se aplica a todos los archivos de una vez (ej: "todos los jueves a las 20hs")
- Caption compartido para todos (o editable por separado)
- Hashtags
- Ubicación (opcional)

> 💡 *El patrón de repetición es la clave del modo lote — permite planificar toda la semana o el mes en segundos.*

---

## 10. Hoja de Ruta (Roadmap)

> 🔄 *Por definir — próximo paso del plan.*

---

## 11. Modelo de Negocio

> 🔄 *Por definir en una etapa posterior. Foco actual: que funcione de forma profesional.*

---

## 12. Decisiones Tomadas

| Fecha | Decisión | Motivo |
|---|---|---|
| Mar 2026 | Nombre tentativo: SmartFlow AI | Nombre de trabajo, puede cambiar |
| Mar 2026 | Arrancar con el comercio propio del fundador | Validar con caso real antes de escalar |
| Mar 2026 | Monetización se define después | Foco primero en funcionalidad profesional |
| Mar 2026 | Plataformas finales: Instagram, TikTok, YouTube, Twitter | Cobertura máxima del ecosistema digital |
| Mar 2026 | MVP enfocado exclusivamente en Instagram | Red social con mayor impacto para el caso de uso inicial |
| Mar 2026 | MVP cubre todos los formatos de Instagram | Posts, Stories y Reels desde el inicio |
| Mar 2026 | La IA genera el contenido desde cero a partir de un tema | El usuario no sube material, la IA crea todo |
| Mar 2026 | Prioridad del MVP: publicar → dashboard → generar contenido | Lo que no publica, no sirve |
| Mar 2026 | UI centrada en calendario mensual con chips por tipo | Vista clara de todo el mes de un vistazo |
| Mar 2026 | Formulario "+" desde cada día del calendario | Flujo natural: ver el día → agregar contenido |
| Mar 2026 | Stack MVP: React + Supabase | Arranque rápido, infraestructura completa en un solo lugar |
| Mar 2026 | Servidor Python para IA en etapa 2 | Mejor ecosistema para agentes y LLMs |
| Mar 2026 | App web únicamente en el MVP | Mobile se suma en versiones posteriores |
| Mar 2026 | Estructura: Usuario → Proyectos → Redes sociales → Contenido | Escala naturalmente a multicliente y agencias sin rediseñar |
| Mar 2026 | Mecanismo de publicación: Supabase Edge Functions + cron cada 15 min | Simple para el MVP, sin infraestructura extra |
| Mar 2026 | Publicación 100% automática, sin aprobación previa | El sistema es autónomo |
| Mar 2026 | Notificación al usuario solo si una publicación falla | Silencio total si todo va bien |
| Mar 2026 | Diseño de social_accounts: tabla base + tablas específicas por plataforma | Evita nulls, escala limpio al agregar TikTok/YouTube sin tocar lo existente |

---

## 13. Temas Pendientes de Definir

- ¿Cuál será el nombre final de la plataforma?
- Autenticación de usuarios (email/contraseña, Google, o ambos)
- Definir el trigger de Supabase que crea el profile automáticamente al registrarse
- Proceso de aprobación de la app en Meta for Developers (necesario antes de producción)
- Manejo y renovación automática de tokens de Instagram
- Storage: límites de archivos y conversión de formatos
- Onboarding y flujo de primer uso
- Roadmap completo con fases y tiempos estimados

---

*Proyecto desarrollado por: Fundador + Claude (IA)*

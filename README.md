# 🌸 GlowPass - Sistema de Fidelidad Premium

App de fidelidad para negocios de estética y bienestar.  
Stack: **Next.js 15 + Supabase + Vercel + PWA (Android + iPhone)**

---

## 🏗️ ESTRUCTURA DEL PROYECTO

```
glowpass/
├── app/
│   ├── auth/
│   │   ├── login/page.tsx          ← Login (email, Google, Apple)
│   │   ├── register/page.tsx       ← Registro de negocio
│   │   ├── forgot-password/page.tsx
│   │   └── callback/route.ts       ← OAuth callback
│   ├── admin/
│   │   ├── dashboard/page.tsx      ← Panel admin con filtro por mes
│   │   ├── clients/page.tsx        ← Lista clientes + asignar sellos
│   │   ├── rewards/page.tsx        ← Templates + iconos tarjeta
│   │   ├── stats/page.tsx          ← Estadísticas
│   │   ├── team/page.tsx           ← Gestión de trabajadores
│   │   └── settings/page.tsx       ← Colores, logo, plan, código
│   ├── super-admin/
│   │   ├── dashboard/page.tsx      ← Control de todas las empresas
│   │   └── businesses/[id]/
│   │       ├── page.tsx            ← Detalle empresa
│   │       └── toggle/page.tsx     ← Activar/suspender
│   ├── worker/
│   │   └── dashboard/page.tsx      ← Panel trabajador
│   ├── client/
│   │   └── [clientId]/page.tsx     ← Tarjeta digital pública
│   ├── layout.tsx
│   ├── page.tsx                    ← Redirect según rol
│   └── globals.css
├── lib/
│   ├── supabase/
│   │   ├── client.ts               ← Cliente browser
│   │   └── server.ts               ← Cliente server + service role
│   └── types/database.ts           ← TypeScript types + PLANS
├── middleware.ts                   ← Auth + routing por rol
├── supabase/
│   ├── schema.sql                  ← Schema completo (ejecutar 1°)
│   └── seed.sql                    ← Funciones extra (ejecutar 2°)
└── public/
    └── manifest.json               ← PWA config
```

---

## ⚙️ SETUP PASO A PASO

### 1. Crear proyecto en Supabase
1. Ve a https://supabase.com → New Project
2. Guarda: **URL** y **anon key** y **service_role key**

### 2. Ejecutar SQL
En Supabase → SQL Editor:
1. Ejecuta todo el contenido de `supabase/schema.sql`
2. Ejecuta todo el contenido de `supabase/seed.sql`

### 3. Configurar autenticación en Supabase
En Authentication → Providers:
- **Email**: ✅ habilitado
- **Google**: Agregar Client ID y Secret (desde Google Cloud Console)
- **Apple**: Agregar Service ID y Key (desde Apple Developer)

En Authentication → URL Configuration:
```
Site URL: https://tu-app.vercel.app
Redirect URLs: https://tu-app.vercel.app/auth/callback
```

### 4. Crear bucket de almacenamiento
En Storage → New Bucket:
- Nombre: `business-assets`
- Public: ✅ (para logos públicos)

### 5. Configurar variables de entorno

```bash
# Copiar el archivo de ejemplo
cp .env.example .env.local

# Llenar con tus valores reales:
NEXT_PUBLIC_SUPABASE_URL=https://XXXX.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
NEXT_PUBLIC_APP_URL=http://localhost:3000
SUPER_ADMIN_EMAIL=tuadmin@glowpass.com
```

### 6. Instalar dependencias y correr localmente

```bash
npm install
npm run dev
# Abre http://localhost:3000
```

### 7. Crear el Super Admin
1. Regístrate con el email definido en `SUPER_ADMIN_EMAIL`
2. En Supabase SQL Editor ejecuta:
   ```sql
   UPDATE profiles SET role = 'super_admin' 
   WHERE email = 'tuadmin@glowpass.com';
   ```
3. Ahora ese usuario accede a `/super-admin/dashboard`

---

## 🚀 DEPLOY EN VERCEL

### Opción A: Vercel CLI
```bash
npm install -g vercel
vercel login
vercel --prod
```

### Opción B: Vercel Dashboard
1. Ve a https://vercel.com → New Project
2. Importa desde GitHub/GitLab (sube tu código primero)
3. Agrega las variables de entorno en Settings → Environment Variables
4. Deploy automático

---

## 📱 INSTALAR COMO APP (PWA)

### Android (Chrome):
1. Abre la app en Chrome
2. Toca el menú (⋮) → "Añadir a pantalla de inicio"
3. ¡Listo! Funciona como app nativa

### iPhone (Safari):
1. Abre la app en Safari
2. Toca el ícono compartir (□↑)
3. "Añadir a pantalla de inicio"
4. ¡Listo!

### Generar íconos PWA:
Necesitas crear los íconos en `/public/icons/`:
- icon-72x72.png hasta icon-512x512.png
- Herramienta: https://realfavicongenerator.net/

---

## 👥 ROLES Y FLUJOS

### Super Admin
- URL: `/super-admin/dashboard`
- Ve todas las empresas
- Activa / suspende empresas
- Cambia planes manualmente
- Acceso con: email del super admin

### Admin (dueño del negocio)
- URL: `/admin/dashboard`
- Registra su negocio en `/auth/register`
- Plan trial 30 días automático
- Gestiona clientes, sellos, recompensas, equipo
- Configura colores y logo

### Trabajador
- URL: `/worker/dashboard`
- Inicia sesión con: su email + contraseña + **código de empresa**
- Puede asignar sellos vía QR o búsqueda
- Ve historial de lo que él asignó

### Cliente
- URL: `/client/[clientId]` (página pública, sin login)
- Ve su tarjeta digital con sellos
- Historial completo de sellos y canjes
- Genera QR para mostrar en el negocio

---

## 💰 PLANES

| Plan | Precio | Duración | Trabajadores | Clientes |
|------|--------|----------|-------------|---------|
| Trial | Gratis | 30 días | 0 | 100 |
| Mensual | 100 Bs | 30 días | 5 | 500 |
| Anual | 1000 Bs | 1 año | Ilimitado | Ilimitado |

---

## 🔧 PENDIENTE POR IMPLEMENTAR

Estos archivos faltan y debes crear según necesites:
- `app/admin/clients/new/page.tsx` → Formulario nuevo cliente
- `app/admin/clients/[id]/page.tsx` → Detalle cliente
- `app/worker/scan/page.tsx` → Escáner QR (usar html5-qrcode)
- `app/worker/clients/page.tsx` → Búsqueda de clientes
- `app/worker/history/page.tsx` → Historial del trabajador
- `app/admin/stats/activity/page.tsx` → Log de actividad
- `app/admin/stats/redemptions/page.tsx` → Historial canjes
- `app/super-admin/businesses/[id]/set-plan/page.tsx` → Cambiar plan
- `app/admin/settings/plan/page.tsx` → Ver/cambiar plan (admin)

---

## 🎨 SISTEMA DE COLORES

```css
--glow-pink:   #C4A0A0  /* Principal */
--glow-rose:   #F5E6E6  /* Fondos */
--glow-dark:   #8B5E5E  /* Acento */
--glow-text:   #4A2C2C  /* Texto */
--glow-muted:  #9E8A8A  /* Texto secundario */
--glow-bg:     #FDF6F6  /* Background */
--glow-border: #EDD9D9  /* Bordes */
```

---

## 📞 SOPORTE

Para consultas del proyecto, contactar via GlowPass Support.

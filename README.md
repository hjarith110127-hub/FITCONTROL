# FITCONTROL — aplicación multiplataforma con experiencia web adaptable

FITCONTROL está construida con Expo, React Native y Supabase. La interfaz se adapta a navegador de escritorio, tableta y móvil: menú lateral en pantallas amplias y navegación inferior en pantallas pequeñas.

## 1. Requisitos

- Node.js LTS (recomendado).
- Un proyecto Supabase.
- Las variables públicas del proyecto Supabase: URL y clave publicable/anon.

## 2. Configurar la conexión

1. Duplica `.env.example` y nombra la copia `.env` en la raíz del proyecto.
2. Completa `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` con los valores públicos de tu propio proyecto Supabase.
3. Ejecuta el esquema `supabase/schema.sql` en el editor SQL de Supabase y revisa las políticas de seguridad antes de usar datos reales.

No pegues contraseñas, claves `service_role`, claves privadas ni credenciales de publicación en el chat o en el código del navegador. La clave publicable/anon está diseñada para el cliente, siempre acompañada de políticas RLS correctas.

## 3. Ejecutar en la web

```bash
npm install
npm run web
```

Expo mostrará una dirección local, normalmente `http://localhost:8081`. Ábrela en Chrome, Edge, Firefox o Safari actualizado. Para probar desde otro dispositivo de la misma red, inicia Expo con `npx expo start --web --host lan`.

## 4. Generar la versión web de producción

```bash
npm run build:web
```

El resultado se genera en `dist/`. Publica el contenido de esa carpeta en un hosting estático con HTTPS (por ejemplo, Vercel, Netlify o Cloudflare Pages). Configura las variables `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` durante el proceso de compilación en el proveedor de hosting y vuelve a generar el build después de cambiarlas.

La configuración solicita presentación tipo aplicación (`standalone`) en navegadores compatibles. La instalación como acceso directo/PWA depende del navegador y del hosting HTTPS.

## 5. Android e iOS

```bash
npm run build:android:preview
npm run build:ios:preview
```

Para distribución pública se requieren cuentas y procesos de publicación de Google Play y Apple.

## 6. Funciones incluidas en esta base

- Inicio de sesión con Supabase Auth.
- Vistas separadas para administración y usuario.
- Menú web lateral y navegación móvil inferior.
- Consulta de planes asignados.
- Registro básico de sesiones.
- Envío de respuestas privadas al administrador.
- Listado administrativo de usuarios y respuestas.

## 7. Alcance y pendientes

Este proyecto es una base de aplicación, no un servicio ya desplegado. Aún deben completarse y probarse flujos como invitaciones seguras de usuarios, edición detallada de planes, cuestionarios configurables, historial completo de progreso, asignación de pautas de alimentación y notificaciones. No se han ejecutado pruebas de extremo a extremo ni se ha publicado un sitio público desde este paquete.

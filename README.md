# CodeLearn

App para guardar los comandos de terminal que vas aprendiendo, con su explicación, y practicarlos de memoria hasta que no se te olviden.

Hecha con **React Native + Expo (SDK 58)** y **TypeScript**. Funciona en Android, iOS y el navegador.

## Qué hace

- **Áreas**: organiza los comandos por temas (Dev, Configuración de red, Configuración de servidor…). Puedes crear, editar y borrar áreas; al borrar una, sus comandos pasan a «Sin área».
- **Biblioteca**: guarda cada comando con nombre, para qué sirve, categoría, terminal (Bash, PowerShell, CMD, Cisco IOS, Python, SQL), etiquetas, notas y un desglose de qué significa cada parte.
- **Variables**: escribe `{{ip}}`, `{{archivo}}`… en las partes que cambian. En el detalle las rellenas y copias el comando ya armado.
- **Práctica**: te muestra para qué sirve un comando y tú lo escribes. Marca en verde las partes correctas, da pistas progresivas y prioriza lo que no has practicado o más te cuesta.
- **Copia de seguridad**: exporta/importa todo en JSON. Acepta también las copias del prototipo web (`prototype/`).

Los datos se guardan en una base de datos SQLite local, en el propio dispositivo.

## Cómo ejecutarla

Necesitas [Node.js](https://nodejs.org) (LTS) y, para el teléfono, la app **Expo Go** (Play Store / App Store).

```bash
npm install      # solo la primera vez
npm start        # arranca el servidor de desarrollo
```

- **En el teléfono**: escanea el QR que aparece con Expo Go (Android) o con la cámara (iPhone). El teléfono y el PC deben estar en la misma red Wi-Fi.
- **En el navegador**: pulsa `w` en la terminal, o usa `npm run web`.

Al guardar un archivo, la app se recarga sola.

## Comprobaciones

```bash
npm test             # pruebas de la lógica (corrección de respuestas, copias, filtros…)
npm run typecheck    # errores de tipos de TypeScript
npm run lint         # estilo y reglas de React
```

## Estructura

```
src/
  app/                 Pantallas (cada archivo es una ruta de Expo Router)
    _layout.tsx        Raíz: base de datos, tema y navegación
    (tabs)/            Pestañas: index (áreas y búsqueda), practice, backup
    area/[id].tsx      Comandos de un área, agrupados por categoría
    area-editor.tsx    Crear / editar un área (modal)
    command/[id].tsx   Detalle de un comando
    editor.tsx         Crear / editar (se abre como modal)
  components/          Piezas de interfaz reutilizables
  db/                  SQLite: migraciones y consultas
  lib/                 Lógica pura, sin React (fácil de probar)
    commands.ts        Variables, tokens, corrección, pistas, prioridad de práctica
    areas.ts           Áreas: filtros, progreso y unión de copias
    seed-areas.ts      Áreas iniciales y comandos de Cisco
    backup.ts          Exportar / importar y validación de archivos
  store/               Estado compartido (comandos, avisos)
prototype/             El primer prototipo web (HTML/JS), como referencia
```

### Cambiar la base de datos

Añade un paso **al final** de `MIGRATIONS` en [src/db/migrations.ts](src/db/migrations.ts) y no modifiques los anteriores. Así los teléfonos que ya tienen datos se actualizan sin perder nada.

## Publicar en el teléfono (más adelante)

Con [EAS Build](https://docs.expo.dev/build/introduction/) se genera el `.apk`/`.aab` de Android o la app de iOS en la nube, sin Android Studio ni Mac:

```bash
npx eas-cli@latest build --platform android --profile preview
```

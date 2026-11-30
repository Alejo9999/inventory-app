# Inventario

App de ventas e inventario del local (Android). Expo SDK 58 + Expo Router + TypeScript.

El código anterior (React Native 0.64 y Expo SDK 53) quedó archivado en el tag `v0-abandonado`.

## Entorno

Se desarrolla en **WSL2 (Ubuntu)**, con el repo dentro de Linux (`~/inventory-app`, nunca en `/mnt/c`).

- Node 22 con `nvm`
- `npx expo install <paquete>` para agregar dependencias (elige versiones compatibles con el SDK)

## Comandos

```bash
npm install
npx expo start --tunnel   # probar en el celular (Windows 10 no deja usar la red local desde WSL)
npm test                  # tests (jest-expo)
npm run lint              # ESLint
npm run typecheck         # TypeScript
npm run format            # Prettier
```

## Estructura

- `src/app/`: pantallas (Expo Router). Solo pantallas y layouts.
- `src/domain/`: reglas del negocio como funciones puras, con tests (recargos, pago dividido, quincenas).

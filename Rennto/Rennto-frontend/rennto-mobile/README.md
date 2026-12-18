# Rennto Mobile

Single Expo app for both Tenant and Owner roles. Shared splash, role selection, onboarding and authentication live in `src/screens/`; role-specific modules live in `src/app/tenant-mobile/` and `src/app/owner-mobile/`. Common configuration files and `assets/` are directly under `rennto-mobile/`.

```bash
npm install
npx expo start
```

This starter currently uses local demo state. Connect screen actions to the Django REST API before production.

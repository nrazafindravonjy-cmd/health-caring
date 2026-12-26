# Health Caring

Application Android, en français, pour suivre un rythme de vie inspiré du protocole public de un protocole public : sommeil, repas, sport, lumière et soins. Elle fonctionne hors ligne, sans compte ni serveur.

## Commandes

```bash
npm install
npm test            # logique
npm run typecheck
npx expo start      # développement
npx eas-cli@latest build -p android --profile preview   # APK dans le cloud Expo
```

Build local (Android SDK et JDK 17+ requis) :

```bash
npx expo prebuild -p android && cd android && ./gradlew assembleRelease
```

Ce build local est signé avec la clé de débogage publique du modèle Expo. Il convient à un usage personnel, mais pas au Play Store.

## Structure

- `src/logic.ts` : horaires, scores, statistiques, validation des sauvegardes
- `src/content.ts` : recettes et séances
- `src/store.tsx` : état et stockage local ; `src/reminders.ts` : notifications locales
- `src/Today.tsx` et `src/Sky.tsx` : journée guidée ; `src/screens.tsx` : progrès et réglages ; `src/ui.tsx`, `App.tsx` : composants et navigation

## Sources

- [Protocole](https://example.com/)
- [Guide d’exercice du protocole, 14 octobre 2026](https://example.com/)

Le protocole indique un réveil vers 4 h 30 dans une section et vers 5 h dans une autre. L’application retient 5 h, heure cohérente avec le reste de sa journée type. Elle exclut les médicaments sur ordonnance, n’est pas affiliée à un protocole public et ne remplace pas un avis médical.

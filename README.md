# Sanitory

Application Android, en français, pour suivre un rythme de vie inspiré d’un protocole de longévité public : sommeil, repas, sport, lumière et soins. Elle fonctionne hors ligne, sans compte ni serveur.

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
- `src/Intro.tsx` : animation d’ouverture ; `src/Onboarding.tsx` : questionnaire du premier lancement
- `src/store.tsx` : état et stockage local ; `src/reminders.ts` : notifications locales
- `src/Today.tsx` et `src/Sky.tsx` : journée guidée ; `src/screens.tsx` : progrès et réglages ; `src/ui.tsx`, `App.tsx` : composants et navigation

## Contenu

Les horaires, quantités et séances viennent d’un protocole de longévité public et de son guide d’exercice (14 octobre 2026). Les calories du Super Veggie et les protéines des deux recettes sont des estimations.

Le protocole indique un réveil vers 4 h 30 dans une section et vers 5 h dans une autre. L’application retient 5 h, heure cohérente avec le reste de sa journée type. Elle exclut les médicaments sur ordonnance, n’est pas affiliée à l’auteur du protocole et ne remplace pas un avis médical.

Le questionnaire estime l’énergie avec la formule de Mifflin-St Jeor et les protéines entre 0,8 et 1,6 g/kg. Il n’affiche aucune calorie aux mineurs, ni en cas de grossesse ou de trouble alimentaire. Toutes les données restent sur le téléphone : la sauvegarde Google d’Android est désactivée (`allowBackup`).

# Sweet Spot pour Android

Petite appli (un seul fichier Java, aucune dépendance) qui affiche https://melvini-droid.github.io/sweet-spot/ en plein écran.

- **Mise à jour du contenu** : automatique. Une mise en ligne sur GitHub Pages (avec `VERSION` dans `js/app.js` et `CACHE` dans `sw.js` augmentés) arrive à l'ouverture suivante, sans nouvel APK.
- **Mise à jour de l'appli Android** : seulement si le code de ce dossier change. Au lancement, l'appli lit `version.json` et propose le téléchargement si `versionCode` est plus grand que le sien.

## Compiler

    ./gradlew assembleRelease      # APK dans <dossier temp>/sweet-spot-android/app/outputs/apk/release
    ./gradlew assembleDebug        # version d'essai, lit http://localhost:8766 (adb reverse tcp:8766 tcp:8766)

La clé de signature est hors du dépôt : `../../android-signature/`. Sans elle, impossible de mettre à jour l'appli installée (il faudrait la désinstaller et perdre les réglages). La sauvegarder.

## Publier un nouvel APK

1. Augmenter `versionCode` et `versionName` dans `version.json`, compiler.
2. Créer une release GitHub contenant l'APK nommé `sweet-spot.apk`.
3. Seulement ensuite, pousser `version.json` : c'est lui qui déclenche la proposition de mise à jour.

# Guide d’exploitation & Accès — Amicale TSA

Ce document regroupe tous les accès nécessaires pour administrer la plateforme **Amicale TSA Agronomie** sans modifier le code source.

---

## 1. Accès au site en ligne (Vercel)

- **Site principal (Bibliothèque)** : https://tsa-black.vercel.app/
- **Page d’accueil** : https://tsa-black.vercel.app/accueil.html
- **Orientation & Concours** : https://tsa-black.vercel.app/orientation.html
- **Panneau d’administration** : https://tsa-black.vercel.app/admin.html
- **Dépôt GitHub** : https://github.com/Raoul-2003/tsa (`main` en production, `v1-backup` pour l’ancienne version)

---

## 2. Accès Administrateur (`/admin.html`)

- **URL de connexion** : https://tsa-black.vercel.app/admin.html
- **Adresse e-mail** : `admin@tsa.ci`
- **Mot de passe** : `[À compléter avec le mot de passe défini dans Firebase Authentication]`

> Pour changer le mot de passe ou ajouter un autre administrateur : ouvrir **Firebase Console > Authentication > Users** (`https://console.firebase.google.com/project/amicale-tsa/authentication/users`). Aucune inscription publique n’est activée sur le site.

---

## 3. Accès Firebase (Base de données & Authentification)

- **Console Firebase** : https://console.firebase.google.com/project/amicale-tsa
- **ID du projet** : `amicale-tsa`
- **Application Web** : `Amicale Web` (configuration déjà enregistrée dans `assets/js/firebase-config.js`)
- **Base de données** : Cloud Firestore (collection `librarySubjects`)

### Sécurité Firestore (`firebase/firestore.rules`)

La lecture du catalogue est publique et l’écriture est réservée aux comptes connectés via Firebase Authentication :

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /librarySubjects/{subjectId} {
      allow read: if true;
      allow create, update, delete: if request.auth != null;
    }
  }
}
```

> **Important :** Si Firestore a été initialisé en **mode test**, pensez à copier le contenu de `firebase/firestore.rules` dans **Firestore Database > Rules** puis cliquer sur **Publier** afin que l’accès reste actif au-delà des 30 jours initiaux.

---

## 4. Accès Google Drive (Cours, TD, Devoirs & Supports)

Les documents étant trop volumineux pour GitHub/Vercel, tous les fichiers téléchargeables sont hébergés sur Google Drive :

- **Dossier racine (`Bibliothèque TSA`)** : https://drive.google.com/drive/folders/1G6XdJnzC4T_AFkwpZqenZRepI03_au0s?usp=sharing
- **Info générales** : https://drive.google.com/drive/folders/1uXIiiQnQhHRlvn9Odm4EiNL_yD1fUzYY
- **TSA 1 (`GBAKI_TSA1 2024/2025`)** : https://drive.google.com/drive/folders/1QjVDQxdTG9UqjKi5EGocVBoyBeIu0du6
- **TSA 2 (`TSA2 2024/2025`)** : https://drive.google.com/drive/folders/1be5KndBIqBe8I3uIM78S7mhSIah6P_bA
- **TSA 3 (`TSA3 2024/2025`)** : https://drive.google.com/drive/folders/12hhkD2rPJyRG9vXrfWq-wcmBJTMqL_Uu

---

## 5. Modifier ou ajouter des ressources depuis `/admin.html`

1. Ouvrir `/admin.html` et se connecter avec le compte administrateur.
2. Cliquer sur **Modifier** à côté d’une matière existante, ou remplir le formulaire pour en créer une nouvelle.
3. Dans le champ **Ressources (format JSON)**, ajouter ou modifier des entrées :
   - **Pour un fichier Drive :**
     ```json
     {
       "name": "Nom du document.pdf",
       "path": "https://drive.google.com/file/d/ID_DU_FICHIER/view?usp=sharing",
       "type": "cours",
       "folder": "Nom du module"
     }
     ```
   - **Pour un dossier Drive complet :**
     ```json
     {
       "name": "Ouvrir tout le dossier",
       "path": "https://drive.google.com/drive/folders/ID_DU_DOSSIER?usp=sharing",
       "type": "cours",
       "kind": "folder",
       "folder": "Nom du module"
     }
     ```
   - Types acceptés : `cours`, `td`, `corrige`, `livre`.
4. Cliquer sur **Enregistrer** : la bibliothèque publique (`index.html`) est mise à jour en temps réel via Firestore sans toucher au code.

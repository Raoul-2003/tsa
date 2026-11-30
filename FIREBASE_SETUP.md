# Activation de l’administration Firebase

La bibliothèque fonctionne sans Firebase tant que la configuration est vide. Pour activer l’administration :

1. Crée (ou ouvre) un projet dans la [console Firebase](https://console.firebase.google.com/), puis enregistre une application Web.
2. Dans **Authentication > Sign-in method**, active **E-mail/Mot de passe**. Crée ensuite le premier utilisateur administrateur dans **Authentication > Users**. Pour chaque administrateur supplémentaire, crée aussi son utilisateur ici : aucune inscription publique n’est proposée.
3. Dans **Firestore Database**, crée la base en mode Production. Copie le contenu de `firebase/firestore.rules` dans l’onglet **Rules**, puis publie-le.
4. Après avoir créé l’utilisateur, récupère son UID dans **Authentication > Users**. Dans Firestore, crée manuellement le document `admins/<UID>` avec le champ booléen `active: true`.
5. Copie l’objet `firebaseConfig` de l’application Web dans `assets/js/firebase-config.js`.
6. Déploie le site. L’administrateur se connectera ensuite sur `/admin.html`.

Les documents de la collection `librarySubjects` remplacent une matière existante lorsqu’ils ont le même `level` et le même `id`; ils peuvent aussi créer de nouvelles matières. La suppression depuis l’administration masque aussi les matières fournies dans les données initiales.

Le `firebaseConfig` est une configuration d’identification publique de l’application Web. La protection effective est assurée par Firebase Authentication et les règles Firestore ci-dessus : ne les remplace pas par des règles ouvertes.


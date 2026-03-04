# 🚀 Guide de déploiement - Suivi des Dépenses

## 📋 Étape 1 : Créer un projet Firebase

1. Allez sur [console.firebase.google.com](https://console.firebase.google.com)
2. Cliquez sur **"Ajouter un projet"**
3. Donnez un nom (ex: "suivi-depenses-votre-pseudo")
4. **Désactivez** Google Analytics (pas nécessaire)
5. Cliquez sur **"Créer un projet"**

## ⚙️ Étape 2 : Activer l'authentification

1. Dans votre projet Firebase, allez dans **"Build"** → **"Authentication"**
2. Cliquez sur **"Commencer"**
3. Activez **"Email/Password"**
4. Cliquez sur **"Enregistrer"**

## 👤 Étape 3 : Créer votre compte utilisateur

1. Toujours dans **Authentication**
2. Cliquez sur l'onglet **"Utilisateurs"**
3. Cliquez sur **"Ajouter un utilisateur"**
4. Entrez votre email et mot de passe
5. Cliquez sur **"Ajouter un utilisateur"**

> **Note** : Vous seul aurez ces identifiants, donc seul vous pourrez accéder à l'app !

## 🔥 Étape 4 : Activer Firestore Database

1. Allez dans **"Build"** → **"Firestore Database"**
2. Cliquez sur **"Créer une base de données"**
3. Choisissez **"Mode production"** (ou mode test pour débuter)
4. Sélectionnez la localisation **"europe-west"** (plus proche de la France)
5. Cliquez sur **"Activer"**

## 🔐 Étape 5 : Règles de sécurité Firestore

1. Dans Firestore, allez dans l'onglet **"Règles"**
2. Remplacez les règles par :

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

3. Cliquez sur **"Publier"**

## 🔑 Étape 6 : Récupérer vos clés Firebase

1. Cliquez sur la **roue dentée** ⚙️ → **Paramètres du projet**
2. Faites défiler jusqu'à **"Vos applications"**
3. Cliquez sur l'icône **Web** (</>)
4. Copiez le contenu de `firebaseConfig`
5. Collez ces valeurs dans `src/firebaseConfig.js`

Remplacez :
```javascript
apiKey: "VOTRE_API_KEY",
authDomain: "VOTRE_PROJET.firebaseapp.com",
projectId: "VOTRE_PROJET_ID",
storageBucket: "VOTRE_PROJET.firebasestorage.app",
messagingSenderId: "VOTRE_SENDER_ID",
appId: "VOTRE_APP_ID"
```

Par vos **vraies valeurs** Firebase.

## 🌐 Étape 7 : Déployer sur Vercel (gratuit)

1. Installez Vercel CLI :
```bash
npm i -g vercel
```

2. Dans le dossier du projet, exécutez :
```bash
vercel
```

3. Suivez les instructions :
   - Connectez-vous ou créez un compte Vercel
   - Choisissez les paramètres par défaut
   - Cliquez sur Entrée pour chaque question

4. Votre site sera en ligne ! ✨

## 🎉 Étape 8 : Tester

1. Vercel vous donnera une URL (ex: `https://votre-app.vercel.app`)
2. Ouvrez-la dans votre navigateur
3. Connectez-vous avec **votre** email et mot de passe Firebase
4. Vos données seront synchronisées sur PC, mobile, tablette !

## 📱 Pour accéder depuis votre mobile :

Ouvrez simplement l'URL Vercel dans le navigateur de votre téléphone :
- Ajoutez l'app à **l'écran d'accueil**
- Utilisez-la comme une application native !

---

## 💡 Coûts

**Tout est GRATUIT !**

- Firebase : 0€ (plan Spark - 50K lectures/jour, 20K écritures/jour)
- Vercel : 0€ (plan Hobby - bandwidth illimitée pour usage personnel)

Vous ne payerez rien pour un usage personnel normal.

## 🔒 Sécurité

- **Seul vous** avez les identifiants de connexion
- Les règles Firestore garantissent que vous ne pouvez voir que **vos** données
- Personne ne peut accéder à votre application sans vos identifiants

---

## Problèmes ?

Si vous avez des erreurs :
1. Vérifiez que vos clés Firebase sont correctement copiées
2. Vérifiez que l'authentification Email/Password est activée
3. Vérifiez que les règles Firestore sont publiées

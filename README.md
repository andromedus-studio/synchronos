# Synchronos — fan-made d'après Take Time

Projet 100 % statique (HTML/JS) : écran titre, pseudo, salons (créer / rejoindre), parties à tour de rôle.

## Mode test (sans serveur)
Ouvre `index.html` via un petit serveur (`python3 -m http.server`) et lance **deux onglets du même navigateur** :
les salons sont synchronisés entre onglets (BroadcastChannel). Aucun réglage nécessaire.

## Jouer en ligne (Firebase + GitHub Pages)
1. Console Firebase → *Realtime Database* → créer la base (mode verrouillé, région au choix).
2. Onglet **Règles** → colle :

```json
{
  "rules": {
    "synchronos": {
      "lobbies": {
        ".read": true,
        "$code": { ".write": true }
      },
      "users": {
        "$uid": {
          ".read": "auth != null && auth.uid === $uid",
          ".write": "auth != null && auth.uid === $uid"
        }
      }
    }
  }
}
```

3. *Paramètres du projet* → *Vos applications* → application Web → copie la config.
4. Ouvre `firebase-config.js` et remplace `null` par ta config (le champ `databaseURL` est le seul indispensable) :

```js
window.SYNCHRONOS_FIREBASE = {
  apiKey: "…", authDomain: "…", projectId: "…", appId: "…",
  databaseURL: "https://TON-PROJET-default-rtdb.europe-west1.firebasedatabase.app"
};
```

5. Pousse le dossier sur GitHub et active **GitHub Pages** (branche `main`, racine). Chaque joueur ouvre l'URL, choisit un pseudo, crée ou rejoint un salon.

Salons sans authentification : chaque onglet reçoit un identifiant aléatoire. Les règles ci-dessus sont ouvertes (suffisant entre amis) ;
l'état des mains est dans la base, donc un joueur très motivé pourrait le lire avec les outils du navigateur.

## Compte Google (sauvegarde de la progression)
1. Console Firebase → *Authentication* → *Commencer* → *Sign-in method* → activer **Google**.
2. *Authentication* → *Settings* → *Domaines autorisés* → ajouter `andromedus-studio.github.io`.
3. Publier les règles ci-dessus (nœud `users` : chacun ne lit et n'écrit que sa progression).

## Ajouter un niveau
Les niveaux sont des données dans `engine.js` (`LEVELS`) : thème du cadran, quartier de départ de l'aiguille, plafond 24 ou ∞, règles par quartier (`count`, `range`, `first`, `target`, `pair`, `forbid` ; `noFaceUp`, `boss`) **comptées depuis l'aiguille**.

## Fichiers
`index.html` · `style.css` · `engine.js` (règles, donne, résolution) · `net.js` (Firebase / salon local) · `game.js` (plateau + jeu) · `online.js` (écrans, salons, actions) · `progress.js` (progression, compte Google) · `clock.js` (dessin du cadran) · `sand.js` (message « À ton tour ») · `firebase-config.js` · `img/`

## Musique et ambiance
Déposer `musique.mp3` et `ambiance.mp3` à la racine : ils sont lus en boucle (réglages dans ⚙️).

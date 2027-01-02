# Synchronos — fiche complète du projet

Adaptation fan-made, en HTML/CSS/JS pur, du jeu coopératif de plateau **Take Time**.
Dernière mise à jour : **30/12/2026**. Auteur : Dam (andromedus-studio).
Dernière version livrée : **v20270102-1830**.

---

## 1. Pour reprendre le projet (à lire en premier)

- Dépôt public : `andromedus-studio/synchronos`, en ligne sur `https://andromedus-studio.github.io/synchronos/` (GitHub Pages, branche `main`, racine).
- Base : Firebase Realtime Database, projet `synchronos-e625c`, région europe-west1.
- Tous les fichiers sont à la **racine** du dépôt (pas de dossier `img/`).
- Dam dépose lui-même les fichiers sur GitHub et teste sur un téléphone Android.

**Façon de travailler**
- Échanges en français, courts et directs.
- Livrer des **fichiers complets** à remplacer (pas de diff), en disant lesquels.
- À chaque livraison, changer le numéro de version dans `index.html` (affichage et `?v=`) et le nom du cache `CACHE` dans `sw.js`. Dam vérifie ce numéro sous le titre.
- Vérifier avant d'envoyer : `node --check` sur les JS, puis essai dans un navigateur sans écran (Playwright), avec `window.SYNCHRONOS_FIREBASE = null;` dans une copie pour le mode local.
- Les dessins (cadrans, aiguille) sont **originaux** : inspirés du jeu, sans recopier les illustrations officielles.

**Attention dans le CSS** : la classe `.back` désigne le dos des cartes. Le bouton « Retour » doit être ciblé avec `button.back` (sinon les cartes s'affichent écrasées et noires).

**Au moment de cette fiche** : la v20270102-1830 vient d’être livrée (`engine.js`, `game.js`, `clock.js`, `progress.js`, `livre.js`, `style.css`, `index.html`, `sw.js`). Vérifier qu’elle est déposée.

---

## 2. Règles implémentées

### Base
- **6 quartiers** autour de l'horloge, comptés dans le sens horaire **depuis l'aiguille** (n°1 = 12 h à 2 h quand l'aiguille est en haut).
- **24 cartes** : 12 Solaires (☀) + 12 Lunaires (☾), valeurs 1 à 12. **12 cartes** distribuées par épreuve.
- 2 joueurs : 4 cartes + 2 en réserve chacun (la réserve arrive dès que **le joueur** a posé sa 2e carte). 3 joueurs : 4 cartes. 4 joueurs : 3 cartes.
- Au moins **1 carte par quartier**.
- Sommes **croissantes ou égales** dans le sens horaire.
- **24 maximum par quartier** à partir de l'horloge 1-4 (les horloges 1-1 à 1-3 n'ont pas de plafond).
- **Indices** (cartes face visible) : autant que de joueurs, +1 après chaque défaite, jusqu'à 3 bonus. Le bonus repart à zéro après une réussite.

### Chapitre I « Éveil » (thème sable)

| Horloge | Règles | Thème |
|---|---|---|
| 1-1 | Q1 : exactement 1 carte, Solaire. Q6 : exactement 3 cartes. | `nuit` |
| 1-2 | Q3 : somme de 8 à 12. Q4 : exactement 3 cartes. | `mirage` |
| 1-3 | 1re carte posée au Q3, 2e au Q2. Q6 : somme de 20 à 30. | `tempete` |
| 1-4 Boss (doré) | Q1 : somme la plus proche de 6. Q4 : 1 Solaire + 1 Lunaire (2 cartes). Max 24. | `boss` |

### Chapitre II « Interdit » (thème forêt, max 24, aiguille fixe)

| Horloge | Règles | Thème |
|---|---|---|
| 2-1 | Cartes 1/2/3 interdites aux Q1, Q2, Q3. | `sapins` |
| 2-2 | Cartes 7/8/9 interdites aux Q3, Q4. | `lac` |
| 2-3 | Interdites : 1-3 au Q1, 4-6 au Q3, 7-9 au Q4, 10-12 au Q6. | `sousbois` |
| 2-4 Boss (doré) | Aucune carte face visible. | `arbredor` |

- Au chapitre I, l'aiguille n'est réglable qu'en partie locale.

### Chapitre III « Démesure » (thème marais, max 24)
L'aiguille reste au nord ; pendant la discussion, les joueurs **tournent le plateau** (⟲ ⟳) pour placer les défis. Verrouillé dès « Je commence ! ». Positions ci-dessous = plateau non tourné.

| Horloge | Règles | Thème |
|---|---|---|
| 3-1 | Q4 : la plus grande carte du groupe (nombre libre). Q6 : somme la plus proche de 20. | `marais` |
| 3-2 | Q1 et Q4 : les deux plus petites cartes du groupe (une chacun). Q5 : la dernière carte posée. | `nenuphars` |
| 3-3 | Q2 : la plus petite. Q3 : la 1re et la 2e carte posées. Q6 : la plus grande. | `roseaux` |
| 3-4 Boss | Q1 : le plus proche de 6. Q2 : la plus petite Solaire. Q4 : la plus grande Lunaire. Q6 : exactement 2 cartes. | `libellule` |

### Chapitre IV « Tumulte » (thème mer, max 24)
Règle au **centre de l'aiguille** : ordre dans lequel **chaque joueur** pose ses propres cartes (les autres sont grisées). À 2 joueurs, la réserve arrive comme d'habitude ; l'ordre s'applique aux cartes en main.

| Horloge | Centre | Quartiers | Thème |
|---|---|---|---|
| 4-1 | grand → petit | Q1 : 1re carte de la partie. Q4 : exactement 1 carte. | `lagon` |
| 4-2 | petit → grand | Q1 : la plus grande du groupe. Q6 : 1re carte. | `corail` |
| 4-3 | gauche → droite (ordre de la donne) | Q1, Q3, Q5 : 1/2/3 interdites. | `abysses` |
| 4-4 Boss | gauche → droite | Q3 : le plus proche de 12. Q4 : la plus petite. Q5 : la plus grande. | `tortue` |

- **Chapitres V à X** : prévus dans le menu, règles à fournir par Dam.

À confirmer avec le livret : le maximum de 24 à partir de 1-4 (chapitre II compris), et l'égalité acceptée pour « le plus proche de 6 ».

---

### Extension Mirage (31/12, d'après les photos de Dam ; aiguille fixe, max 24)
L'Oiseau de Sable avance de 1 (sens horaire) quand une carte est jouée devant lui ; les quartiers à flèche le déplacent (s'additionne). Un franchissement au mauvais moment arrête la partie aussitôt (échec). Ordre des horloges = ordre des photos (**à confirmer**).

| Horloge | Déplacements | Départ | Condition | Thème |
|---|---|---|---|---|
| M-1 | Q1, Q2, Q4 : ↻1 | Q1 | jamais franchir | `tourbillon` |
| M-2 | Q3 : ↻1, Q5 : ↺5 | Q4 | jamais franchir | `perles` |
| M-3 | Q1, Q3, Q5 : ↺2 | Q6 | jamais franchir | `vitraux` |
| M-4 Boss | Q1 ↺1, Q2 ↺2, Q3 ↺3, Q4 ↻3, Q5 ↻2, Q6 ↻1 | Q3 | franchir avec la 12e carte, pas avant | `oiseaudor` |

**Jeton Renaissance** (horloges I à IV) : débloqué après avoir tenté M-1 à M-4 (sur l'appareil ; toujours disponible en partie locale). Oiseau au Q1, avance de 2, doit franchir avec la 12e carte. Jeton côté Nuit au départ (pas de carte visible), retourné à chaque carte jouée devant l'oiseau.
Mirage est débloqué à part : M-1 toujours ouverte, puis dans l'ordre.

## 3. Écrans et fonctionnalités

### Accueil
- Pseudo, **Créer un salon**, **Rejoindre un salon** (avec pastille du nombre de salons ouverts), **Partie locale**.
- Bouton **Chapitres et horloges** : 10 chapitres de 4 horloges, ✓ quand réussie, tuiles illustrées selon le thème.
- ⚙️ **Paramètres**, aussi accessibles pendant une partie.

### Progression
- Enregistrée sur l'appareil, ou sur le compte Google (`synchronos/users/{uid}/progress`).
- Une réussite dans le salon d'un ami compte.
- En salon, les horloges se débloquent **dans l'ordre** (jouable : déjà réussie, la première, ou celle qui suit une réussite).
- La **partie locale** donne accès à toutes les horloges et **ne compte pas**.

### Salons
- Création : nom, 2 à 4 joueurs, **horloge de départ** choisie sur la grille de progression. Les suivantes s'enchaînent à chaque réussite.
- L'hôte peut retirer un joueur, fermer le salon, puis lancer la partie.

### En jeu
- Discussion → Pose → Résolution. Le premier qui touche « Je commence ! » ouvre la pose.
- Résolution : **zoom** sur le quartier visé par l'aiguille, retournement des cartes, puis dézoom avant le résultat.
- Toucher une carte puis un quartier : pose immédiate. Un quartier interdit ou non imposé est refusé.
- **Appui long 1,5 s** : rendre la carte visible.
- Gros engrenage d'or à maintenir pour voir ses cartes posées ; petits engrenages = indices.
- Dos des cartes des autres joueurs visibles pendant la pose.
- Message « **À ton tour** » en sable au centre.
- **Chat** en ligne, seulement en discussion et sur l'écran de résultat.
- L'aide « carte visible » disparaît une fois l'horloge 1-1 réussie.
- Aiguille : main dorée à grand anneau central (`needle.svg`).

### Habillage
- Fond : engrenages, planètes, constellations, étoiles filantes. Dam n'a **pas voulu** d'aiguille qui tourne, de sabliers ni de lune.
- Boutons retour en pilule bien visible ; grains de sable animés dans les boutons jaunes.
- Application installable (PWA) avec icône.

---

## 4. Son

| Fichier | Quand |
|---|---|
| `theme synchronos 1.mp3` | Piste A : menus et salons |
| `synchronos P1.mp3` à `synchronos P4.mp3` | Piste B : dès l'arrivée sur une pendule, selon sa place dans le chapitre (1 et 5 = P1, boss = P4) |
| `son1.mp3` + `son2.mp3` | Ensemble, pendant la résolution |
| `touche sable.mp3` | Appui sur un bouton jaune (sable) |
| `ambiance.mp3` | Facultatif, pas encore fourni |

- Les noms des OST contiennent des **espaces** : ne pas les renommer sans modifier `audio.js`.
- Fondu enchaîné de 2 s. Au retour menu, le thème reprend où il était.
- OST à **moitié de volume** pendant la résolution.
- Le thème démarre dès l'ouverture si le navigateur l'autorise (normalement le cas dans l'application installée, non testé sur téléphone), sinon au premier toucher.
- ⚙️ : Son du jeu (tout), Musiques (OST), Volume des OST, Ambiance, Sons de la résolution. Tout est mémorisé.
- L'icône 🔊 en jeu coupe **tout le son**.

---

## 5. Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page, numéro de version, chargement des scripts |
| `style.css` | Thème marine/or, écrans, plateau, cartes, popups |
| `engine.js` | Niveaux (`LEVELS`), règles, évaluation, donne |
| `progress.js` | Chapitres, progression, compte Google |
| `net.js` | Réseau : `FirebaseDB` ou `LocalDB` (entre onglets) |
| `firebase-config.js` | Config Firebase |
| `game.js` | Plateau, pose, résolution, sons de résolution, fond |
| `online.js` | Écrans, salons, paramètres, actions en ligne |
| `clock.js` | Dessin des cadrans par thème |
| `sand.js` | Message « À ton tour » |
| `audio.js` | OST, ambiance, coupure du son |
| `app.js`, `sw.js`, `manifest.webmanifest` | Application installable |
| `needle.svg`, `clock_face.webp`, `needle.webp` | Images du cadran et de l'aiguille |
| `card_*.webp` | 24 faces et 2 dos |
| `icon-*.png`, `apple-touch-icon.png` | Icônes |
| `README.md` | Règles Firebase, compte Google, ajout de niveaux |

---

## 6. Firebase

Données : `synchronos/lobbies/{code}` = `{ meta, players, game, chat }` et `synchronos/users/{uid}/progress`.

Règles à publier :

```json
{
  "rules": {
    "synchronos": {
      "lobbies": { ".read": true, "$code": { ".write": true } },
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

Connexion Google, dans la console :
1. *Authentication* → *Sign-in method* → activer **Google**.
2. *Domaines autorisés* → ajouter `andromedus-studio.github.io`.
3. Publier les règles ci-dessus.

Salons ouverts à tous et mains lisibles dans la base : suffisant entre amis.

---

## 7. Ajouter un niveau

Dans `engine.js`, ajouter un objet à `LEVELS` :

```js
{
  id: '3-1', chapter: 'Nom', chapterNo: 'III', clock: 1, title: 'Nom III · Horloge 1',
  theme: 'nuit', needle: 0, noLimit: false,   // boss: true, noFaceUp: true si besoin
  quarters: [                                 // 6 entrées, depuis l'aiguille
    { rules: [{ type: 'count', n: 2, color: 'lunar' }] },
    { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] },
  ],
}
```

Types de règles : `count`, `range`, `first`, `last`, `max`, `min` (avec `color` facultatif), `target`, `pair`, `forbid`. `turnable: true` = plateau tournant.
Ajouter aussi le nom du chapitre dans `progress.js` (`CHAPTERS`) et, pour un nouveau thème, son dessin dans `clock.js`.

---

## 8. À faire / à vérifier

- Activer la connexion Google dans Firebase, puis la tester (jamais testée avec la vraie base).
- Confirmer sur le téléphone que l'installation de l'application fonctionne.
- Fournir `ambiance.mp3` (facultatif).
- Fournir les règles des chapitres V à X.
- Idées proposées : bouton « réinitialiser ma progression », purge des anciens salons.

---

## 9. Journal

- **26 → 28/12** : abandon de la version Android, reprise en HTML, niveau 1, salons Firebase, cadran SVG, engrenages, sons de résolution, version mobile, chat.
- **28 → 29/12** : menu des chapitres, progression et compte Google, chapitres I et II, message en sable, nouvelle aiguille, application installable, paramètres, ergonomie des salons.
- **29/12** : OST (thème et P1 à P4), volume, coupure du son, correction des cartes noires.
- **29/12** (v2200) : chapitre III « Démesure », plateau tournant, zoom à la révélation.
- **29/12** (v2215) : zoom plus léger, cartes du quartier étalées pendant la révélation, règles lisibles en discussion.
- **30/12** (v1210) : logo Andromedus Studio à l’ouverture (`logo_studio.webp`), correction du démarrage du son.
- **30/12** (v1420) : chapitre IV (mer), règle du centre, son des boutons de sable.
- **30/12** (v1430) : réserve rétablie à 2 joueurs sur 4-1 et 4-2, nom « Tumulte ».
- **30/12** (v1500) : à partir du chapitre III, l’orientation des défis est libre. `turnable: true` ajouté au chapitre IV ; à garder sur les chapitres suivants sauf indication contraire.
- **30/12** (v1830) : fondus entre écrans et fenêtres (`Fade`), livre des règles en 10 pages sur l’accueil (`Book`), le tout dans `livre.js`. **Mettre le livre à jour à chaque nouvelle règle ou nouveau chapitre.**
- **31/12** (v20261231-1630) : extension Mirage et jeton Renaissance, 2 pages ajoutées au livre.
- **31/12** (v20261231-2359) : extension à part en haut du menu ; ambiance orange foncé en Mirage ; oiseau = grande ombre orange animée hors du cadran ; franchissement au mauvais moment = partie arrêtée aussitôt (remplace « échec à la résolution »).
- **01/01** (v20270101-0030) : carte « Mode expert » avec l’oiseau et la règle ; verrou supprimé.
- **01/01** (v20270101-0100) : en mode expert, le décor suit le jeton Renaissance (nuit teintée orange / plein jour orange foncé) ; petit oiseau à 45° sous les horloges réussies en salon en mode expert (champ `x` dans la progression).
- **01/01** (v20270101-0130) : Mirage et mode expert jouent les pistes `synchronos P1-1.mp3` à `P4-1.mp3`, enchaînées en partant de la place de la pendule (fichiers à la racine) ; repère « Mode expert » avec l’oiseau dans la liste des salons et le salon d’attente.
- **02/01** (v20270102-1300) : chapitre V « Quiétude » (thème coraux), exactement 2 cartes par quartier jugé à la résolution, plateau tournant. H2 : ▼ au n°1, ◎15 au n°5 ; H3 : ▼ au n°1, ▲ au n°2 ; H4 boss : 3e carte au n°1, ☀+☾ aux n°2 et 3, 2e carte au n°4. Pistes Mirage/expert : les fichiers 3 et 4 s’appellent `synchronos p3-1.mp3` et `p4-1.mp3` (p minuscule).
- **02/01** (v20270102-1320) : mode expert verrouillé (salon et local) tant que les 4 horloges Mirage ne sont pas réussies en salon ; seul l’hôte doit l’avoir débloqué.
- **02/01** (v20270102-1830) : chapitre VI « Profondeur » (méduses). Règle `diff` : 2 cartes par quartier, la différence doit monter, les autres défis gardent la somme. H1 : ▲ au n°1 ; H2 : ✕1-3 au n°1, ☀+☾ au n°2 ; H3 : ◎12 au n°1, 2e et 3e cartes au n°4 ; H4 boss : ▲☾ au n°1, ▼☀ au n°4, ◎24 au n°5. Corrigé aussi : quitter pendant la fin de la révélation n’affiche plus le résultat après coup.

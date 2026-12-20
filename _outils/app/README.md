# Application de bureau (Universal Learn Academy)

Le portail, les cours, les quiz, les TD et le suivi dans leur propre fenêtre : ni navigateur, ni terminal. Les pages et le serveur sont ceux de `lancer.bat` ; l'application ajoute la fenêtre, avec son icône dans le menu Démarrer et la barre des tâches.

Ce dossier est le programme de la fenêtre, lancé sans installation par `lancer-app.bat`. La copie construite par `lancer-app.bat` s'appelle **ULA (dev)** (exécutable, raccourcis ; **Studies** jusqu'à la version 1.0.0 de ce programme, reprise d'elle-même à la réinstallation) ; l'application installée s'appelle **Universal Learn Academy**. La page de départ est l'accueil (profils, cursus, catalogue), servi par le serveur local à la place de `index.html`. Le même programme tourne dans **l'application installable** (`app/`, voir `app/README.fr.md`) : installeur Windows et AppImage Linux publiés en releases GitHub, mises à jour automatiques, paramètres. Celle-ci publie `global.studiesHote` avant de charger `principal.js` ; sans cet hôte, rien ne change ici.

## Utilisation

### Installer et lancer

Double-cliquer sur `lancer-app.bat`, à la racine d’`ula` (`lancer-app.sh` dans un terminal). Il faut Node.js 22.12 ou plus récent.

- La première fois, l'application s'installe en quelques minutes, puis s'ouvre. Elle crée les raccourcis **ULA (dev)** sur le Bureau et dans le menu Démarrer ; on peut l'épingler à la barre des tâches.
- Ensuite, on l'ouvre par ces raccourcis, ou par `lancer-app.bat`, qui l'ouvre directement.
- Elle s'installe dans `%LOCALAPPDATA%\studies-quiz\app`, hors de Google Drive : Electron y occupe plus de 300 Mo. Ses réglages sont dans `%APPDATA%\ULA (dev)` (position de la fenêtre reprise de `%APPDATA%\Studies`).
- `lancer-app.bat --reinstaller` refait l'installation. Fermer ULA (dev) avant : sinon elle s'arrête sans rien toucher.

Sur ce PC, tout a été essayé sous Windows. `lancer-app.sh` et le paquet Linux n'ont pas été essayés sous Linux, où un bureau et le bac à sable de Chromium sont nécessaires.

### Au quotidien

- L'application rouvre la dernière page, à la même position et au même zoom (dans l'application installée : à l'échelle choisie dans ses paramètres). Une seule instance tourne : la relancer ramène sa fenêtre devant.
- La barre du haut des pages porte **Précédent** et **Suivant**, à gauche du fil d'Ariane. Le menu complet apparaît avec la touche **Alt**.
- Un **PDF** s'ouvre dans sa propre fenêtre, dont la visionneuse occupe toute la place : la fermer ramène à la page.
- Un lien vers un autre site s'ouvre dans le navigateur du système.
- Quand une génération de quiz se termine, une notification Windows prévient, si l'application n'est pas au premier plan ; un clic ouvre le quiz.
- Fermer la dernière fenêtre arrête le serveur. Si une génération de quiz est en cours, l'application demande d'abord.

| Raccourci                                   | Effet                                                                                               |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Ctrl+N                                      | nouvelle fenêtre                                                                                    |
| Ctrl+F                                      | rechercher dans la page (Entrée : suivant, Maj+Entrée : précédent, Échap : fermer)                  |
| Alt+←, Alt+→, boutons latéraux de la souris | précédent, suivant                                                                                  |
| Alt+Début                                   | portail                                                                                             |
| Ctrl+P, Ctrl+Maj+S                          | imprimer, enregistrer en PDF                                                                        |
| Ctrl+Plus, Ctrl+Moins, Ctrl+0, Ctrl+molette | zoom (Ctrl+0 : taille normale, ou l'échelle choisie dans les paramètres de l'application installée) |
| F5, Ctrl+R                                  | recharger                                                                                           |
| F11, F12                                    | plein écran, outils de développement                                                                |
| Ctrl+W, Ctrl+Q                              | fermer la fenêtre, quitter                                                                          |

### Avec ou sans navigateur

Les deux restent possibles. `lancer.bat` ouvre le portail dans le navigateur ; si un serveur tourne déjà, l'application s'y raccorde et le laisse tourner en se fermant, et inversement. Le travail enregistré sur le serveur (tentatives, `td_results/`, `TODO.md`) est le même des deux côtés. Ce que chaque page garde dans le navigateur, comme le thème choisi, n'est pas partagé.

### En cas de problème

- **« Le dossier du dépôt ula est introuvable »** (racine du dépôt, `ula` depuis le 12 novembre 2026) : le dossier noté dans `racine.json` n'existe plus (ou son lecteur n'est pas encore monté) ; attendre, puis « Réessayer ». Si `studies` a changé de place (il est passé de Google Drive à `C:\Users\piaur\Prog\studies` le 12 novembre 2026), relancer `lancer-app.bat` depuis le nouvel emplacement.
- **Le serveur s'arrête** : l'application propose de le relancer ou d'ouvrir son journal (`%LOCALAPPDATA%\studies-quiz\app\serveur.log`, aussi dans le menu Aide).

## Contenu du dossier

```
_outils/app/
├── README.md             ce document
├── package.json          versions de l'application et d'Electron
├── tsconfig.json         vérification des types (étend ../tsconfig.base.json)
├── installer.ts          installation et lancement (appelé par lancer-app.bat et lancer-app.sh)
├── amorce/               seul code embarqué dans l'exécutable (main.ts)
├── principal.ts          démarrage, arrêt, raccourcis, notifications
├── serveur.ts            lance le serveur local ou s'y raccorde, l'arrête, suit ses tâches
├── fenetres.ts           fenêtres, liens, clic droit, recherche, impression, état mémorisé
├── menu.ts               menu de l'application
├── textes.ts             textes du menu, des dialogues et des notifications (français, anglais)
├── recherche.html        barre de recherche, et recherche-pont.ts, sa passerelle
├── cadre-pont.ts         passerelle du cadre de suivi des soumissions
├── secours.ts            barre de secours des pages sans barre de la charte
├── hote.d.ts             ce que l'application installée publie (global.studiesHote)
├── electron-ajouts.d.ts  propriétés posées sur les fenêtres
├── demarrage.html        écran affiché pendant le démarrage du serveur
└── assets/               icône (icone.svg est la source de icone.ico et icone.png)
```

Le code est en TypeScript (2.16.0). Chaque `.ts` a, à côté de lui, son `.js` compilé et commité : c'est lui que chargent Electron, l'amorce et `lancer-app.bat`, sans étape de construction. On ne modifie jamais ces `.js` à la main : après une modification d'un `.ts`, `npm run outils-ts` (dans `app/`) les refait, et `npm run check` échoue si l'un d'eux n'est pas à jour. Le code reste en CommonJS (`import x = require('…')`, `export =`).

## Fonctionnement

- **Electron**, parce que le serveur a besoin de Node de toute façon et qu'Electron embarque Chromium, son Node et la visionneuse PDF ; les pages tournent sur le moteur pour lequel elles sont écrites.
- **Exécutable et dépôt.** `ULA (dev).exe` ne contient que `amorce/`. L'amorce lit `racine.json`, écrit à côté de l'exécutable par `installer.js`, et charge `_outils/app/principal.js` depuis `studies/`. Une modification du dépôt s'applique donc au lancement suivant, sans réinstaller.
- **Serveur.** C'est `_outils/quiz/serveur/serveur.js`, sans modification de logique, dans un processus à part, pour que les lectures sur Google Drive ne figent pas la fenêtre. Il tourne avec le Node d'Electron (`ELECTRON_RUN_AS_NODE`), si bien que `process.execPath` y reste un Node utilisable pour les questions de JavaScript, et que l'application n'a pas besoin du Node du PC une fois installée, sauf pour la première installation de PGlite.
- **Arrêt.** Sous Windows, tuer le processus ne laisserait pas au serveur le temps d'arrêter ses tâches : l'application lui envoie le message `arreter` et il s'arrête seul. Il s'arrête aussi si l'application disparaît (`disconnect`).
- **Sécurité.** Les pages tournent dans un rendu isolé (`sandbox`), sans accès à Node. Seule l'origine du serveur s'affiche dans les fenêtres. Les permissions se limitent au presse-papiers et au plein écran.
- **Reste d'un navigateur.** Electron ne fournit pas d'office le clic droit, le zoom à la molette, la recherche, l'impression au clavier, ni l'avertissement avant de quitter une page non enregistrée (`beforeunload`, qu'il applique sans rien afficher). `fenetres.ts` les ajoute.

## Faire évoluer l'application

- **Modifier le programme** (`principal.ts`, `fenetres.ts`, `menu.ts`…) : `npm run outils-ts` dans `app/`, puis fermer et rouvrir ULA (dev).
- **Modifier l'amorce, l'icône ou changer de version d'Electron** : augmenter `version` ou `dependancesLocales.electron` dans `package.json`, puis `lancer-app.bat` réinstalle. Un raccourci ne vérifie pas les versions : il faut passer par `lancer-app.bat`.
- **Nouvelle commande** : l'ajouter à `menu.ts`. Dans `demarrage.html` et `recherche.html`, les couleurs reprennent celles de la charte, sans la charger.
- **Précédent et Suivant** sont dans `_outils/charte/assets/cours.ts` (`installerHistorique`), qui reconnaît l'application à son agent utilisateur (`Electron/`). Une page sans ces boutons (documentation Doxygen d'un TP, page fournie par un enseignant, liste d'un dossier, texte brut) reçoit à la place la barre de secours de `secours.ts`, posée en bas à gauche par `fenetres.ts` (`brancherSecours`) : Précédent, Suivant, Revenir au cours (dernière page à la charte de la fenêtre, retrouvée dans l'historique) et Accueil.
- Après une modification : `npm run check` dans `app/` (types, `.js` à jour), puis ouvrir ULA (dev) et faire le tour d'une page de cours, d'un quiz et du suivi.
- Pour piloter l'application dans un essai automatique : `"ULA (dev).exe" --inspect=9229 --remote-debugging-port=9333` donne accès au processus principal et aux pages. Node attend la déconnexion de l'inspecteur pour quitter.

## Historique

- **1.0**, 31 octobre 2026 : création. Fenêtre, menu, raccourcis, recherche dans la page, impression et PDF, reprise de la dernière page, notifications de fin de génération, raccordement à un serveur déjà lancé, reprise après une panne du serveur.
- 12 novembre 2026 : le programme sert aussi à l'application installable (`app/`). Avec son hôte, la fenêtre s'ouvre selon le réglage « Fenêtre au lancement », le menu gagne « Paramètres de l'application… » (Ctrl+,) et « Rechercher une mise à jour », et la fenêtre des paramètres ne compte pas comme une fenêtre de cours. Sans hôte, aucun changement.
- **12 novembre 2026** : réorganisation ula. La page de départ est l'accueil (`index.html`, servi dynamiquement : profils, cursus, catalogue) ; menu **Aller** : Accueil, Mes révisions, Mon suivi ; le serveur reçoit la racine des données de l'hôte (`ULA_RACINE`) et refuse de se raccorder au serveur d'un autre dossier ; titres « Universal Learn Academy ».
- 20 novembre 2026 : l'entrée « Mon suivi » du menu **Aller** n'apparaît que si `_outils/todo/` existe (dépôt ula) : l'outil n'est plus livré avec l'application installée ni publié. Avec l'hôte 2.6.2, les paramètres s'ouvrent par-dessus la page, dans la fenêtre des cours.
- 7 décembre 2026 : barre de secours sur les pages sans barre de la charte. Depuis la documentation Doxygen du TP 3 de programmation système, on ne pouvait plus revenir en arrière sans connaître Alt+← ou le clic droit dans le vide.

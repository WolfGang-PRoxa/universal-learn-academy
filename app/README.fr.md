**Français** · [English](README.md)

# Universal Learn Academy, application installable

Les cours, quiz et TD interactifs d'ula dans une application de bureau qui s'installe, se met à jour toute seule, télécharge les cours à la demande et se règle dans ses paramètres. Sur le modèle de CV Studio (Electron, electron-builder, electron-updater, publication par la GitHub CLI). Jusqu'à la version 1.0.3, elle s'appelait **Studies** et livrait tous les cours dans son installeur.

Le fonctionnement sans installation reste le même : `lancer.bat` (serveur et navigateur), `lancer-app.bat` (fenêtre construite sur le PC à partir du dépôt) et `git pull` pour retrouver ses cours et ses progressions d'un poste à l'autre.

## Installer

| Système                | Fichier de la [dernière version](https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/latest) | Installation                                                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Windows 10 ou 11 (x64) | `Universal-Learn-Academy-Setup-<version>.exe`                                                               | Pour l'utilisateur courant, sans droits administrateur. L'application n'est pas signée : SmartScreen demande « Informations complémentaires », puis « Exécuter quand même ». |
| Linux (x64)            | `Universal-Learn-Academy-<version>.AppImage`                                                                | `chmod +x Universal-Learn-Academy-<version>.AppImage`, puis le lancer.                                                                                                       |

Les versions suivantes s'installent d'elles-mêmes au démarrage (voir « Mises à jour »). Le passage de Studies 1.0.x à 2.0.0 se fait aussi par la mise à jour automatique : l'identifiant de l'application (`fr.wolfgangproxa.studies`) est gardé, et avec lui le dossier d'installation `%LOCALAPPDATA%\Programs\studies` (les nouvelles installations, depuis la 2.14.0 et le paquet renommé `universal-learn-academy`, vont dans `%LOCALAPPDATA%\Programs\universal-learn-academy`) ; les paramètres de `%APPDATA%\Studies` sont repris dans `%APPDATA%\Universal Learn Academy`, et les anciens raccourcis « Studies » retirés.

## Premier lancement

Une petite fenêtre au style de l'application (`src/renderer/langue/`) demande d'abord la **langue** : français ou anglais, celle du système proposée (flèches et Entrée suffisent). Fermée sans choix, la langue du système sert pour cette fois et la question revient au lancement suivant. Ensuite, l'accueil demande le nom d'utilisateur, prérempli avec celui de la session Windows ou Linux : c'est le nom du dossier de son espace. Il propose aussi un cursus exemple (« Informatique » : dossiers L1, L2, L3 avec tous leurs cours) et de télécharger ses cours tout de suite, en arrière-plan. Puis le « Catalogue en ligne » de l'accueil propose les cours ; chaque cours téléchargé se range dans un dossier de son cursus (voir `_outils/ula/README.md`).

```
<données locales>/Universal Learn Academy/donnees/   dossier des données (par défaut)
├── explore/<domaine>/<cours>/    cours téléchargés, en lecture seule
└── <profil>/<cursus>/<cours>/    lien vers le cours (ula-lien.json) et progression
```

## Langue, documentation et paramétrage guidé

Depuis la version 2.6.0 :

- **Langue** (`langue` dans `parametres.json`, carte « Langue » des paramètres) : français ou anglais pour les menus, les paramètres, les notifications, la barre du haut des pages, l'accueil, la documentation et le guide. Le changement s'applique tout de suite à toutes les fenêtres. Les cours, les quiz et les TD restent en français pour le moment. Textes : `src/shared/i18n/fr.ts` (référence) et `en.ts` ; `_outils/app/textes.ts` (menu, dialogues) ; `TEXTES_BARRE` de `_outils/charte/assets/cours.ts` (barre du haut) ; `_outils/ula/assets/textes.ts` (accueil). La langue est annoncée aux pages dans l'agent utilisateur (`ULA-langue/<code>`) et `window.ulaLangue(code)` les prévient d'un changement. Sans hôte (`lancer.bat`, `lancer-app.bat`), tout reste en français.
- **Documentation intégrée** (`src/renderer/doc/`, `src/main/documentation.ts`) : F1, bouton « ? » de la barre des pages, menu **Aide › Documentation**, menu de l'icône ou carte « Aide » des paramètres. Un guide d'utilisation et une documentation technique, en pages Markdown par langue (`resources/doc/<langue>/<id>.md`, ordre dans `sommaire.json`), avec recherche (Ctrl+F) et liens vers les paramètres (`parametres:<section>`) ou le guide (`guide:`). Depuis la version 2.7.0, elle s'ouvre comme les paramètres, par-dessus la page dans la fenêtre des cours (même voile et panneau centré, Échap ou la croix la referment) ; un lien vers les paramètres les ouvre par-dessus elle. Depuis la version 2.14.2, la page occupe toute la largeur à côté du sommaire (largeur en `clamp()`) : chaque section (titre `##`) est une carte, et les cartes se rangent en colonnes fluides (une sur une petite fenêtre, deux vers 1600 px, trois à 2560 px).
- **Paramétrage guidé** (`src/renderer/guide/`) : bouton de la documentation, menu **Aide › Paramétrage guidé…** ou carte « Aide ». Les réglages un par un, avec une courte explication et le lien vers la carte des paramètres correspondante : langue, profil (et cursus exemple s'il n'y en a pas encore), Claude, échelle, fenêtre au lancement, fermeture de la fenêtre, mises à jour, raccourcis, dossier des données, synchronisation (si le dossier est un dépôt suivi), puis un récapitulatif. Chaque choix s'applique tout de suite. Depuis la version 2.14.2, il s'ouvre lui aussi par-dessus la page dans la fenêtre des cours (même voile, panneau centré de taille moyenne qui suit la fenêtre ; la croix, Échap, « Quitter le guide » ou un clic sur le voile le referment) ; ouvert depuis la documentation, il passe devant elle.

`npm run check` vérifie que chaque dictionnaire a les mêmes clés et les mêmes variables dans les deux langues, que toute clé utilisée existe, et que chaque page du sommaire existe dans chaque langue avec des liens valides.

## Paramètres

La roue dentée de la barre du haut, sur toutes les pages, ou Ctrl+, (menu **Fichier › Paramètres de l'application…**). Dans l'application installée, elle remplace la roue « Réglages » de l'outil de quiz, dont les réglages sont réunis ici ; dans un navigateur ou avec `lancer-app.bat`, la roue des quiz reste celle d'avant.

Depuis la version 2.6.2, les paramètres ne sont plus une fenêtre du système : comme ceux de Modding Manager, ils s'ouvrent dans la fenêtre des cours, par-dessus la page (`src/main/parametres-integres.ts`, qui porte aussi la documentation depuis la 2.7.0). Une vue transparente couvre la fenêtre ; la page des paramètres y dessine un voile sombre et un panneau centré (depuis la 2.14.0, toute la fenêtre moins une marge qui grandit avec elle, de 12 à 48 px, sans taille maximale), dont seul le contenu défile. La croix, Échap ou un clic sur le voile les referment ; rouverts depuis une autre fenêtre de cours, ils y passent. Dès 860 px de panneau, la navigation des sections passe sur le côté (section courante surlignée) et les cartes se rangent en 2 à 4 colonnes d'au moins 440 px, sans trous : l'ordre est gardé, une carte large (fenêtre au lancement, modèles de Claude) prend toute la ligne, la dernière carte d'une ligne incomplète s'élargit jusqu'au bord, et les cartes d'une ligne ont la même hauteur. En dessous, une seule colonne et la navigation en haut.

- **Mises à jour** (activées par défaut) : au démarrage, puis toutes les 6 heures (examen tous les quarts d'heure), au réveil du PC et peu après que la fenêtre se cache, l'application cherche une nouvelle version dans les releases GitHub, comme Modding Manager. Elle la télécharge en arrière-plan (en différentiel, grâce aux fichiers `.blockmap`), le signale par une notification (une fois par version ; un clic ouvre cette section) et par l'entrée « Redémarrer et installer la version… » du menu de l'icône, et l'installe quand on quitte l'application. « Redémarrer et installer » l'applique tout de suite. Le réglage désactive aussi la recherche périodique.
- **Thème** (2.14.0, carte Affichage) : « Selon Windows » (par défaut), « Clair » ou « Sombre », appliqué à toutes les fenêtres par `nativeTheme.themeSource` (`affichage.theme` : `system`, `light`, `dark`). Le bouton soleil ou lune de la barre des cours bascule entre clair et sombre, et un appui long (2.17.0) revient à « selon Windows » (seconde ligne de l'infobulle) ; dans l'application, il change ce réglage (message de console `__ula_theme__:dark` lu par `src/main/main.ts`, puis `window.ulaTheme('dark')` dans chaque page ; le choix figure aussi dans l'agent utilisateur, `ULA-theme/dark`) ; dans un navigateur, il garde sa propre mémoire (`charte-theme`, aucune valeur = selon le système). Le fond des fenêtres suit le thème sans relancer (`src/main/fond-fenetre.ts`). Test : `test-ui/theme.test.mjs`.
- **Échelle de l'interface** : « Automatique » (100 %, par défaut : les accueils occupent toute la largeur de la fenêtre et le texte grandit un peu sur un grand écran) ou de 50 à 200 %. Elle s'applique tout de suite à toutes les fenêtres de cours, aux paramètres (même lisibilité partout) et à chaque lancement ; Ctrl+Plus, Ctrl+Moins et Ctrl+molette ajustent en plus jusqu'à la fermeture, Ctrl+0 revient à l'échelle choisie.
- **Arrière-plan** (activé par défaut) : voir « Arrière-plan » ci-dessous.
- **Fenêtre au lancement** : grande fenêtre (agrandie, par défaut) ou taille et position personnalisées, réglées dans un cadre qui représente les écrans à l'échelle (souris ou clavier) ou par quatre champs. Si l'emplacement n'est plus visible (écran débranché), la fenêtre s'ouvre agrandie. Repris de CV Studio.
- **Raccourcis** : Bureau, menu Démarrer (menu des applications sous Linux), ou n'importe quel dossier choisi. Pour chaque emplacement, l'application dit ce qu'elle trouve : rien (« Créer »), un raccourci valide, un raccourci vers une ancienne copie ou cassé (« Réparer »), un fichier qui ouvre autre chose (« Remplacer », après confirmation). Les raccourcis portent le nom de ceux de l'installeur (« Universal Learn Academy ») : la désinstallation retire ceux du Bureau et du menu Démarrer. Sous Linux, ce sont des fichiers `.desktop` qui lancent l'AppImage.
- **Connexion à Claude** : voir ci-dessous.
- **Modèles de Claude et exécution du code** (ex-« Réglages » des quiz) : chemin de Claude Code, modèle et effort pour l'aide, la correction, l'évaluation et la génération de quiz (avec un bouton « Tester »), langages exécutables. Lus et enregistrés par l'API du serveur local (`_outils/quiz/reglages.json` des outils).
- **Profil** : le profil actif (mémorisé sur le poste), l'ajout et le renommage d'un profil. L'accueil permet aussi d'en changer.
- **Synchronisation** : voir « Synchronisation entre plusieurs PC » ci-dessous.
- **Dossier des données** : `%LOCALAPPDATA%\Universal Learn Academy\donnees` (`~/.local/share/Universal Learn Academy/donnees` sous Linux) par défaut, ou un autre dossier. « Choisir un autre dossier… » change de dossier sans rien copier ; « Déplacer… » copie les données dans le dossier choisi au démarrage suivant, vérifie la copie (mêmes fichiers, mêmes tailles) et ne supprime l'ancien dossier qu'ensuite. Un dépôt git d'ula (il contient `_outils/app` et `explore/`) est reconnu : c'est le « mode dépôt » de l'auteur du catalogue, où outils et catalogue sont ceux du dépôt et où `git pull` / `git push` synchronisent tout.

## Connexion à Claude

Les quiz font appel à Claude (aide, correction des réponses rédigées, évaluation, génération de quiz) par Claude Code (`claude -p`, voir `_outils/quiz/serveur/lib/claude.ts`).

Ce qu'autorise Anthropic, d'après la documentation de Claude Code relue le 12 novembre 2026 ([Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance), [Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview)) :

- une application tierce **ne peut pas** proposer la connexion avec un compte claude.ai, ni faire passer des requêtes par l'abonnement Free, Pro ou Max de ses utilisateurs, ni recueillir ou conserver leurs identifiants ou jetons de session ;
- elle **peut** utiliser la clé d'API de l'utilisateur, facturée à son compte ;
- rien n'empêche l'utilisateur de se connecter lui-même, avec son abonnement, au binaire de Claude Code non modifié.

L'application propose donc deux modes :

| Mode                                                | Ce que fait l'application                                                                                                                                                                                                                                                                          | Pour qui                                                 |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **Mon compte Claude, via Claude Code** (par défaut) | Détecte Claude Code et affiche le compte connecté (`claude auth status`). « Se connecter… » ouvre un terminal sur `claude auth login` : la connexion se fait sur le site d'Anthropic, l'application ne voit jamais les identifiants.                                                               | Qui a un abonnement Claude.                              |
| **Une clé d'API Anthropic**                         | La clé est vérifiée auprès d'Anthropic, chiffrée par le système (`safeStorage` : DPAPI sous Windows, trousseau sous Linux ; refusée s'il n'y a pas de trousseau), jamais renvoyée à l'interface. Au démarrage, elle est passée au serveur local dans `ANTHROPIC_API_KEY`, que Claude Code utilise. | Qui n'a pas d'abonnement : l'usage est facturé à la clé. |

Dans les deux cas, Claude Code doit être installé ; sans lui, les cours et les quiz s'affichent, mais sans l'aide de Claude. L'application ne s'appelle ni ne se présente comme un produit d'Anthropic.

## Synchronisation entre plusieurs PC

Depuis la version 2.5.0, quand le dossier des données est un dépôt Git dont la branche suit une branche d'un dépôt distant, l'application propose une fois, dans une petite fenêtre à son style centrée sur la fenêtre des cours (`src/renderer/proposition/`), de le synchroniser automatiquement (« Activer », « Plus tard » : redemandé au prochain lancement, comme la croix ou Échap, « Non merci ») (`synchro.auto` dans `parametres.json`). Activée, la synchro tourne au lancement (une dizaine de secondes après), toutes les 30 minutes (même fenêtre fermée, puisque l'application reste en arrière-plan), au réveil du PC et en quittant (10 secondes au plus). « Synchroniser maintenant » : bouton nuage de la barre des pages (pastille verte : à jour, bleue : en cours, rouge : problème, un clic ouvre alors les paramètres), menu de l'icône de la zone de notification, carte « Synchronisation » des paramètres.

Un cycle (`src/main/synchro-git.ts`, vérifié par `npm run check` sur deux clones d'un même dépôt) :

1. rien si une commande Git est en cours (`index.lock`, fusion ou rebase à terminer) : nouvel essai au cycle suivant ;
2. commit de ce qui a changé dans le périmètre, message « Progression du 16/11/2026 à 15:50 (<nom du PC>) », avec l'identité Git du poste ;
3. `git fetch`, puis fusion avec la branche suivie (`--autostash` : les fichiers modifiés hors périmètre ne gênent pas) ;
4. `git push`, recommencé une fois si l'autre PC vient de pousser ; jamais de `--force`.

| Dossier des données                         | Ce qui est committé tout seul                                                                                                                                                                                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dépôt d'ula (mode de l'auteur du catalogue) | Seulement la progression écrite par l'application dans l'espace d'un profil : `quiz_results/`, `td_results/`, `ula-lien.json`, `ula-profil.json`. Le reste (TP, cours en rédaction) attend ses commits ; les commits locaux déjà faits partent avec la progression. |
| Autre dossier devenu dépôt                  | Tout, sauf `explore/`, `_outils/` et les fichiers temporaires.                                                                                                                                                                                                      |

Conflits (même fichier modifié sur deux PC entre deux synchros) : `td_results/<page>.json` est fusionné atelier par atelier (le plus récent d'après `maj`), une tentative de quiz garde la version enregistrée le plus récemment, les fiches `ula-lien.json` et `ula-profil.json` la version locale. Pour un autre fichier, dans le dépôt d'ula la fusion est annulée et reste à faire à la main (`git pull`) ; dans un autre dossier, la version locale reste et l'autre est enregistrée à côté (`nom (conflit 16-11-2026 15h50).ext`), avec une notification. Un fichier supprimé d'un côté et modifié de l'autre est gardé. Un fichier de plus de 50 Mo n'est pas committé (signalé dans la carte).

Identifiants : Git doit être installé et déjà connecté au dépôt distant (Git Credential Manager, GitHub CLI, clé SSH). L'application n'en demande ni n'en garde aucun, et Git ne peut rien lui demander (`GIT_TERMINAL_PROMPT=0`, `GCM_INTERACTIVE=never`, SSH en `BatchMode`) : un accès refusé est signalé (« lancer une fois git pull à la main »).

`git pull` à la main : il reste possible à tout moment (à l'université, sans l'application). Si l'application tourne, elle le voit (commit de HEAD surveillé toutes les 5 secondes) et recharge l'accueil.

Sans l'hôte (`lancer.bat`, `lancer-app.bat`, navigateur), rien ne change : pas de bouton nuage, synchronisation par `git pull` et `git push` comme avant. `ULA_SYNCHRO_INTERVALLE_MS` raccourcit l'intervalle pour les essais.

Suite prévue (proposition validée le 16 novembre 2026) : lier un dépôt GitHub depuis l'application (application GitHub limitée au dépôt choisi, connexion par code, Git téléchargé à la demande), puis un miroir de l'espace du profil vers un dossier OneDrive, Google Drive, pCloud ou Dropbox.

## Catalogue, outils et données personnelles

### Ce qui est livré

- **L'installeur** ne contient que le programme (`app.asar`) et les **outils** : les fichiers suivis par git sous `_outils/`, moins ceux qu'écartent les règles (`_outils/ula/lib/regles.ts` : scans, réglages locaux…). Plus aucun cours : environ 100 Mo au lieu de 640.
- **Les cours** se téléchargent à la demande depuis la release `catalogue` du dépôt public, un par un ou par pack de niveau (« Licence 1 informatique »…, `explore/packs/`, voir `_outils/ula/README.md`) : `catalogue.json` et une archive par cours, produits par `npm run catalogue` (`scripts/catalogue.mjs`). Une archive contient les fichiers suivis par git du cours (`explore/<domaine>/<cours>/`), moins les données personnelles ; les fichiers de TP seulement s'ils sont dans la liste blanche, dans leur version d'origine.

Ce qui n'est **jamais** publié (ni dans un installeur, ni dans le catalogue, ni dans le dépôt public) : tout ce qui est hors de `explore/` et `_outils/` (les espaces des profils : `romain/` avec ses TP, ses tentatives, son TODO, son administratif, Hop3x…), les `quiz_results/` et `td_results/`, l'outil « Mon suivi » (`_outils/todo/`, qui sert au développement de l'application), les fichiers de TP hors liste ou modifiés, les fiches d'anglais remplies, les notebooks de devoir maison, les scans, tout chemin contenant le nom de l'étudiant, et l'adresse électronique de l'identité git dans un fichier texte.

**Fichiers de TP.** Le dossier de TP de l'étudiant (`romain/<cursus>/<cours>/TP/`) mêle fichiers fournis et travail. Les consignes et fichiers d'origine (énoncés, données, fichiers fournis, documentation, Makefile, lanceurs) sont publiés dans `explore/<domaine>/<cours>/TP/`, dans leur **version d'origine** (premier commit ; le dernier pour `run.sh` et `run.bat`, qui ne contiennent que l'environnement), d'après les règles de `scripts/tp-fournis.mjs` ; `app/tp-fournis.json` garde pour chacun son fichier de travail, le commit d'origine et l'empreinte. Après un nouveau TP, mettre les règles à jour et relancer `node scripts/tp-fournis.mjs` : il écrit les versions d'origine dans `explore/` et met la liste à jour. Pour l'étudiant, un fichier absent d'un cours est cherché dans le dossier de ce cours de son espace (son TP).

### Contrôles bloquants

1. `scripts/preparer-contenu.mjs` ne copie dans `app/.outils/` que les outils autorisés, avec un manifeste (taille et empreinte de chaque fichier) ;
2. electron-builder les place dans `resources/outils/` ;
3. après l'empaquetage et avant la création de l'installeur ou de l'AppImage, `scripts/apres-empaquetage.cjs` parcourt tout le paquet (outils, `app.asar`, ressources) : un fichier personnel, un fichier de cours ou un écart avec le manifeste **fait échouer la construction** ;
4. `npm run catalogue` et `npm run public` contrôlent chaque fichier publié (règles, empreintes des fichiers de TP, adresse électronique) et refusent le tout au premier problème ;
5. `npm run check` vérifie qu'un paquet, une archive de cours et une proposition de cours piégés sont bien refusés.

### Où l'application écrit

- **Dossier des données** (`%LOCALAPPDATA%\Universal Learn Academy\donnees` par défaut, `~/.local/share/Universal Learn Academy/donnees` sous Linux ; jamais dans Documents) : les cours téléchargés (`explore/`, versions dans `.ula-version.json`) et les espaces des profils. Rien de ce que l'utilisateur produit ne va dans `explore/` : une mise à jour ou une suppression d'un cours ne touche jamais à son travail.
- **Outils** : copiés au premier lancement, puis à chaque nouvelle version, dans `%LOCALAPPDATA%\Universal Learn Academy\outils` (`~/.local/share/Universal Learn Academy/outils` sous Linux), d'après le manifeste : un fichier modifié depuis sa copie (les réglages du quiz…) n'est jamais écrasé.
- **Dépôt git d'ula** (mode de l'étudiant) : le dépôt est utilisé tel quel, outils, catalogue et travail compris, et `git pull` / `git push` les synchronisent comme avant.
- **Paramètres** : `%APPDATA%\Universal Learn Academy\parametres.json` (`~/.config/Universal Learn Academy`). La désinstallation les conserve.
- **Journal des gels** : `%APPDATA%\Universal Learn Academy\logs\gels.log` (moins de 512 Ko, l'ancien passe en `gels.1.log`), voir « Défilement et journal des gels ».
- **Profil actif** : `%LOCALAPPDATA%\studies-quiz\ula-profil-actif.json`, partagé avec `lancer.bat`.
- PGlite (questions SQL) est livré avec l'application et copié au besoin dans `%LOCALAPPDATA%\studies-quiz` : Node n'est pas nécessaire sur le poste.

### Dépôt public et dépôt de travail

| Dépôt                                                                                                 | Visibilité | Contenu                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WolfGang-PRoxa/ula` (celui-ci, ex-`studies`)                                                         | privé      | tout : catalogue, outils, application, et l'espace de l'étudiant (`romain/` : TP, tentatives, TD, TODO, administratif). Sert au `git pull` d'un poste à l'autre. |
| [`WolfGang-PRoxa/universal-learn-academy`](https://github.com/WolfGang-PRoxa/universal-learn-academy) | public     | seulement le contenu publiable, les releases de l'application et la release `catalogue`. Les mises à jour automatiques et le catalogue le lisent.                |

Le dépôt public n'est jamais modifié à la main : `npm run public` (aperçu) puis `npm run public -- --pousser` le met à jour depuis ce dépôt (`scripts/exporter-public.mjs`) : le catalogue (les mêmes fichiers que ses archives) et ses accueils de domaine, les outils, l'accueil, les lanceurs, la licence (`LICENSE`), le journal des modifications (`CHANGELOG.md`, `CHANGELOG.fr.md`), le code de `app/` (sans `tp-fournis.json`), `app/public/README.md` et `README.fr.md` comme page d'accueil. L'historique de ce dépôt privé ne part jamais dans le dépôt public. `npm run donnees-perso` liste les fichiers suivis que les règles tiennent pour personnels.

Les supports d'origine (polycopiés, diapositives, sujets, annales) sont publiés avec le catalogue : leur redistribution reste à valider avec leurs auteurs.

## Propositions de cours

« Proposer ce cours » (accueil, sur un cours de son espace) prépare une archive des seules pages générées, contrôlée, et ouvre une issue préremplie du dépôt public ; l'utilisateur y joint l'archive. Pour l'accepter : `npm run accepter-proposition -- <archive.zip> [--domaine d] [--id id] [--essai]` (mêmes contrôles, liens rendus relatifs, vérificateurs, accueils de domaine), puis committer et `npm run catalogue -- --publier`. Détails : `_outils/ula/README.md`.

## Arrière-plan

Repris de Modding Manager (version 2.4.0). Fermer la fenêtre (la croix, Ctrl+W) ne quitte plus l'application : la fenêtre se cache, l'icône de l'application reste dans la zone de notification (en bas à droite de la barre des tâches), et le serveur local continue de tourner (une génération de quiz va à son terme). La première fois, une bulle le rappelle (`arrierePlan.bulleMontree`). Sous Windows, l'icône est le fichier `build/icon.ico`, empaqueté exprès (`build.files`) : Windows y prend la taille qui convient à l'écran.

- **Rouvrir** : clic ou double-clic sur l'icône, entrée « Ouvrir Universal Learn Academy » de son menu, ou relancer l'application (raccourci, menu Démarrer) : une seule instance tourne, et un nouveau lancement réaffiche la fenêtre existante, à la même page.
- **Menu de l'icône** (clic droit) : Ouvrir, Rechercher les mises à jour (ou « Redémarrer et installer la version… » quand une version est prête), Quitter.
- **Quitter** : l'entrée Quitter de l'icône ou Ctrl+Q. Si une génération de quiz est en cours, l'application le demande d'abord ; « Continuer » annule et la croix recache la fenêtre. Une mise à jour téléchargée s'installe à ce moment-là.
- **Réglage** « Garder Universal Learn Academy en arrière-plan quand je ferme la fenêtre » (carte Arrière-plan des paramètres, `arrierePlan.fermeture`, activé par défaut) : décoché, la croix de la dernière fenêtre quitte l'application comme avant. Modding Manager n'a pas ce réglage ; il est ajouté ici pour qui préfère l'ancien comportement.
- **Linux (AppImage)** : même comportement si le bureau a une zone de notification (StatusNotifierItem : KDE, Cinnamon, XFCE, GNOME avec l'extension AppIndicator, détectée par D-Bus au lancement) ; sinon la croix ferme l'application.
- Le lancement avec Windows de Modding Manager n'est pas repris.

## Journal et signalement d'un problème

Depuis la 2.14.0 (standard « Erreurs et logs » d'apps-hub, sur le modèle de CV Studio), `src/main/logger.ts` écrit `logs\universal-learn-academy.log` dans le dossier des paramètres (`%APPDATA%\Universal Learn Academy\logs`) : date, niveau, version et partie de l'application sur chaque ligne, 1 Mo et 3 fichiers en rotation, jetons, clés d'API et dossier personnel masqués (`src/main/log-core.ts`, testé). Il note les erreurs non prévues du processus principal (`uncaughtException`, `unhandledRejection`), des fenêtres (erreurs de la console, chargements échoués, processus tombés) et la sortie d'erreur du serveur local. Les messages d'erreur sont écrits pour l'utilisateur (ce qui s'est passé, quoi faire), avec « Copier les détails » et « Ouvrir le journal » ; la cause technique ne va que dans le journal et les détails copiés. « Signaler un problème » (Paramètres › À propos, menu Aide) ouvre une issue préremplie sur `universal-learn-academy` (`src/main/report.ts`) : version, système et, si la case reste cochée, les 50 dernières lignes du journal ; rien n'est envoyé avant la validation de l'issue sur GitHub.

## Défilement et journal des gels

Jusqu'à la 2.3.0, le défilement à la molette s'interrompait parfois, sur n'importe quelle page, et reprenait après un clic. Mesures faites (molette envoyée par le protocole de débogage pendant que les paramètres, l'état de Claude, la recherche de mise à jour et Ctrl+F s'enchaînaient) :

- le seul gel long reproduit (6 à 52 s) vient du calcul des fenêtres masquées de Chromium sous Windows : quand il juge la fenêtre couverte, la page passe « cachée », ne se dessine plus et ne défile plus jusqu'à ce qu'un clic ou un changement de focus le refasse. Ce calcul est désactivé (`--disable-features=CalculateNativeWinOcclusion`, dans `src/main/main.ts`), comme le fait VS Code ; plus aucun gel ensuite ;
- le processus principal, par où passent la molette et le clavier sous Windows, était bloqué environ 0,3 s à chaque ouverture des paramètres (recherche de Claude Code par `spawnSync`), jusqu'à 20 s par exécutable si l'un ne répondait pas, et par `gh auth token` lors d'une recherche de mise à jour. Tous ces appels sont désormais asynchrones (`src/main/claude.ts`, `src/main/mises-a-jour.ts`) ;
- la barre de recherche (Ctrl+F) est retirée de la fenêtre à sa fermeture au lieu d'être seulement masquée, et se ferme quand on change de page.

`src/main/diagnostic.ts` tient un journal court, `gels.log`, dans le dossier des journaux de l'application (`%APPDATA%\Universal Learn Academy\logs`, `~/.config/Universal Learn Academy/logs` ; bouton dans Paramètres › À propos) : chaque blocage du processus principal de plus de 150 ms, avec l'appel en cours, et chaque page encore cachée une seconde après alors que sa fenêtre est affichée. Si le défilement se fige encore, ce journal dit lequel des deux se produit.

## Mises à jour

electron-updater lit les releases de `universal-learn-academy`, dépôt public. **Aucun jeton n'est mis dans l'exécutable.** Si la lecture publique échoue (404, dépôt redevenu privé), l'application essaie le jeton de la GitHub CLI déjà connectée sur le poste (`gh auth token`), gardé en mémoire le temps de la recherche et du téléchargement. Le catalogue procède de même.

La release `catalogue` est une préversion : elle n'est jamais « Latest », et l'API `releases/latest` que lit electron-updater ne la renvoie pas.

## Développement

Prérequis : Node.js 22 ou plus récent ; pour l'AppImage, WSL avec Node (`~/.local/node` suffit) ou un Linux.

```bash
cd app
npm install        # dépendances (si Electron n'est pas téléchargé : node node_modules/electron/install.js)
npm start          # lance l'application (outils du dépôt, dossier des données des paramètres)
npm run check      # prettier --check et eslint, puis vérifications : syntaxe, règles, paquet/catalogue/proposition piégés, profils, outils, raccourcis
npm run format     # formate app/ et ../_outils/ avec Prettier (.prettierrc.json et .prettierignore à la racine d'ula)
npm run lint       # ESLint seul, sur app/ et ../_outils/ (eslint.config.js à la racine d'ula : Node pour le processus principal, les scripts, les tests et les serveurs des outils, navigateur pour les pages)
npm test           # tests unitaires (test/*.test.ts, vitest)
npm run typecheck  # vérification des types TypeScript (comprise dans npm run check), app/ et les outils (un tsconfig.json par dossier de _outils/)
npm run outils-ts  # compile les .ts des outils en .js à côté d'eux, commités et livrés (ne jamais modifier ces .js ; npm run check échoue si l'un n'est pas à jour)
npm run test:layout # mise en page dans la vraie fenêtre (test-ui/, Playwright) : accueil et paramètres de 800 à 2560 px (xvfb-run -a sous Linux sans écran)
npm run dist       # construit installeur Windows et AppImage dans dist/ sans les publier (-- --win ou -- --linux pour un seul)
npm run catalogue  # construit le catalogue dans app/.catalogue (-- --publier pour l'envoyer)
```

Intégration continue : `.github/workflows/ci.yml` à la racine d'ula (à chaque push et pull request : Ubuntu, Node 22, `npm ci`, `npm run check`, `npm test` dans `app/`, et un job `layout` qui lance `npm run test:layout` sous `xvfb-run`) ; celle du dépôt public est `public/.github/workflows/ci.yml`, recopiée par `npm run public` (là, `check.mjs` saute la liste blanche des TP, qui n'est pas publiée). Pousser un fichier de workflow avec le jeton de la GitHub CLI demande la portée `workflow` : `gh auth refresh -h github.com -s workflow`.

Packs et cursus exemples (catalogue, côté développeur seulement) : `npm run catalogue -- pack-ajouter | pack-ajouter-cours | cursus-ajouter | cursus-ajouter-pack | verifier`, voir `_outils/ula/README.md`.

`ULA_USER_DATA=<dossier>` lance l'application avec un autre dossier de paramètres (essais) ; `ULA_CATALOGUE=<dossier>` lui fait lire un catalogue local (par exemple `app/.catalogue`).

### Publier une version

1. Augmenter `version` dans `app/package.json` (les mises à jour comparent ce numéro ; format `X.Y.Z`, seul endroit où la version est écrite), déplacer les entrées de `[Unreleased]` de `CHANGELOG.md` et `CHANGELOG.fr.md` sous un nouveau titre `## [X.Y.Z] - AAAA-MM-JJ` (et ajouter son lien en bas), committer et pousser sur `main`, puis mettre à jour le dépôt public : `npm run public -- --pousser`.
2. Depuis le PC Windows :

   ```bash
   cd app
   npm ci
   npm run release
   ```

   Prérequis : GitHub CLI connectée (`gh auth login`), WSL pour l'AppImage.

Le script (`scripts/release.mjs`) :

- refuse de publier hors de `main`, avec des modifications locales (les outils livrés sont ceux du dernier commit), si `main` n'est pas à jour avec GitHub, ou si la version est déjà publiée ;
- construit (`scripts/construire.mjs`) : outils préparés et contrôlés, installeur NSIS x64 avec `electron-builder`, puis AppImage x64 dans WSL (`scripts/construire-linux.sh` : electron-builder ne sait pas faire d'AppImage sous Windows) ;
- extrait la carte de blocs intégrée à l'AppImage dans `Universal-Learn-Academy-<version>.AppImage.blockmap` (`scripts/carte-appimage.mjs`), au format de celle de Windows ;
- crée la release `v<version>` en brouillon, y envoie les six fichiers (installeur, AppImage, leurs `.blockmap`, `latest.yml`, `latest-linux.yml`), puis la publie et la marque « Latest » : une application installée ne voit jamais une release incomplète ;
- relit la release et vérifie la présence et la taille de chaque fichier. S'il en manque, relancer `npm run release` la répare.

Les cours ne dépendent plus des versions de l'application : un cours nouveau ou corrigé se publie par `npm run catalogue -- --publier`, et les utilisateurs le voient dans le catalogue de l'accueil (« Mise à jour disponible »).

### Structure

```
app/
  package.json            version, dépendances, configuration d'electron-builder
  src/                    TypeScript (depuis 2.15.0), construit par electron-vite dans out/
    main/                 processus principal (sortie CommonJS)
      main.ts             hôte : dossier des données et des outils, PGlite, clé d'API, profils, puis charge _outils/app/principal.js
      donnees.ts          dossier des données (dossier local de l'application ou dépôt), copie locale des outils livrés
      deplacement.ts      déplacement vérifié du dossier des données (migration 2.8 depuis Documents/ULA, « Déplacer… »)
      reglages.ts         paramètres (parametres.json)
      mises-a-jour.ts     electron-updater, jeton de gh pour un dépôt privé
      fenetre-lancement.ts  taille et position de la fenêtre au lancement
      raccourcis.ts       raccourcis Bureau, menu, dossiers choisis (Windows et Linux)
      raccourcis-regles.ts  détection d'un raccourci existant, fichiers .desktop (testés)
      claude.ts, ia.ts    Claude Code, Codex CLI, Gemini CLI (détection, compte), clés d'API chiffrées
      depot.ts            dépôt GitHub et identifiant de l'application
      parametres-integres.ts  paramètres, documentation et guide par-dessus la page de la fenêtre des cours
      annexe.ts           fenêtres annexes au style de l'application, centrées sur la fenêtre des cours
      choix-langue.ts     choix de la langue au premier lancement
      documentation.ts    lecture des pages de la documentation (sommaire, page, recherche)
      synchro.ts, synchro-git.ts  synchronisation du dossier des données
      logger.ts, log-core.ts, report.ts, diagnostic.ts  journal, « Signaler un problème », gels
    preload/              ponts des fenêtres (window.studies, window.choixLangue, window.proposition)
    shared/
      api.ts              contrat entre le processus principal et les fenêtres (commandes, messages, types)
      i18n/               textes de l'hôte, des paramètres, de la documentation et du guide (fr.ts, en.ts)
    renderer/             fenêtres, en React 19
      commun/             pièces partagées (textes, icônes, boutons, notes, dialogues, infobulles)
      parametres/         page des paramètres (Parametres.tsx, un composant par carte dans cartes/)
      doc/                documentation (Doc.tsx, markdown.ts)
      guide/              paramétrage guidé (Guide.tsx)
      langue/, proposition/  choix de la langue, proposition de synchronisation
      injecte/            script injecté dans toutes les pages (défilement fluide), compilé en texte
  resources/              livré tel quel : pages de la documentation (doc/<langue>/, sommaire.json), icône
  scripts/
    contenu-regles.cjs    reprend _outils/ula/lib/regles.js (données personnelles)
    tp-fournis.mjs        règles des fichiers de TP publiés ; écrit leur version d'origine dans explore/ et tp-fournis.json
    preparer-contenu.mjs  copie des outils autorisés dans .outils, avec le manifeste
    verifier-paquet.cjs   contrôle d'un paquet construit (outils seuls)
    apres-empaquetage.cjs crochet afterPack : fait échouer la construction
    catalogue.mjs         archives des cours et catalogue.json (release « catalogue »)
    accepter-proposition.mjs  ajoute au catalogue un cours proposé
    construire.mjs        installeur Windows et AppImage (WSL), cartes de blocs
    construire-linux.sh   AppImage sous Linux ou dans WSL
    carte-appimage.mjs    carte de blocs de l'AppImage en fichier à part
    release.mjs           publication par la GitHub CLI (releases du dépôt public)
    exporter-public.mjs   mise à jour du dépôt public universal-learn-academy
    check.mjs             vérifications
  test/                   tests unitaires (vitest) : règles de contenu, manifestes du catalogue, modules du processus principal
  test-ui/                tests dans la vraie fenêtre (Playwright) : mise en page, langue, proposition, guide, paramètres
  public/                 page d'accueil du dépôt public (README.md en anglais, README.fr.md) et sa CI (.github/workflows/ci.yml)
  build/                  icônes de l'installeur
```

L'hôte (`src/main/main.ts`) publie `global.studiesHote` et `ULA_RACINE` avant de charger le programme des outils (`_outils/app/principal.js`, le même que `lancer-app.bat`) : la fenêtre au lancement, l'entrée « Paramètres » et « Rechercher une mise à jour » du menu, l'identifiant de l'application et la racine des données en viennent. Sans hôte, le programme se comporte exactement comme avant (racine = le dossier qui contient `_outils`).

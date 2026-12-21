**Français** · [English](CHANGELOG.md)

# Journal des modifications

Les changements notables d'Universal Learn Academy sont notés dans ce fichier. Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et les versions suivent `X.Y.Z` (une seule source : `app/package.json`, étiquette `vX.Y.Z` pour chaque release). Les cours sont publiés à part, dans le catalogue, et ne figurent pas ici.

## [Unreleased]

## [2.17.0] - 2026-12-21

### Modifié

- Thème : un appui long sur le bouton de thème de la barre des cours revient à « Selon Windows » (l'infobulle l'indique, comme les options cachées du bouton GitHub) ; un clic bascule toujours entre clair et sombre.

### Corrigé

- Thème : le fond des fenêtres suit le thème et le mode de Windows sans relancer ; un redimensionnement ne montre plus l'ancienne couleur.
- Barre des cours : un menu (GitHub) rouvert pendant sa fermeture ne se referme plus aussitôt.

## [2.16.0] - 2026-12-20

### Modifications

- Le code des outils (pages de cours, quiz, ateliers des TD, accueil, portail « Mes révisions », serveur local) est désormais écrit en TypeScript. Tout garde la même apparence et le même fonctionnement.

## [2.15.0] - 2026-12-19

### Modifications

- Le code de l'application est désormais écrit en TypeScript, et ses fenêtres (paramètres, documentation, paramétrage guidé, choix de la langue, proposition de synchronisation) sont faites avec React. Elles gardent la même apparence et le même fonctionnement.

### Corrections

- Paramètres : sans profil actif, la carte Profil affichait un « null » égaré.
- Paramètres : après un défilement, la section courante n'était plus surlignée dans le menu de côté.
- Paramétrage guidé : un raccourci absent était décrit « à réparer ou à remplacer » au lieu de « Pas de raccourci ».
- Paramètres : changer l'échelle n'écrit plus une fausse erreur (« ResizeObserver loop ») dans le journal.

## [2.14.2] - 2026-12-18

### Modifications

- Documentation : les pages occupent toute la largeur de la fenêtre. Chaque section est une carte, et les cartes se rangent sur une à trois colonnes selon la place ; la colonne du sommaire s'élargit avec la fenêtre.
- Paramétrage guidé : il ne s'ouvre plus dans une fenêtre du système à part, mais par-dessus la page, dans la fenêtre des cours, comme la documentation et les paramètres. La croix, Échap, « Quitter le guide » ou un clic à côté le referment ; les choix déjà faits sont gardés.

### Corrections

- Documentation : les notes (comme celle sur les langues en bas de « Bienvenue ») étaient invisibles.
- Documentation : dans une fenêtre étroite, la croix de fermeture reste en haut à droite au lieu de passer sous la recherche.

## [2.14.1] - 2026-12-13

### Ajouts

- Paramètres › Mises à jour : fréquence de la recherche (de toutes les 30 minutes à toutes les 24 heures, toutes les heures par défaut), téléchargement automatique, installation à la fermeture et nouveautés après une mise à jour se règlent chacun, et la carte affiche la dernière recherche. L’ancienne case unique est reprise : décochée, toutes les options automatiques restent désactivées.
- Après une mise à jour, le premier lancement montre les nouveautés de la version (ce journal) ; « Voir les nouveautés » les remontre.
- Paramètres › Affichage : défilement « Désactivé », « Défaut » ou « Fluide » (molette amortie), dans toutes les fenêtres, appliqué tout de suite.
- Mon cursus : les blocs (L1, L2, L3…) se réordonnent en glissant leur en-tête ou par leur menu « ⋯ » (Afficher avant, Afficher après). Affichage seulement, gardé dans le profil.

### Modifications

- Listes déroulantes : la liste ouverte est dessinée par l’application, arrondie comme le reste de l’interface et exactement de la largeur de la liste fermée ; l’option choisie est teintée.
- Catalogue : un cursus exemple ou un pack déjà dans le cursus affiche « Dans mon cursus » au lieu de proposer de l’ajouter à nouveau, « Compléter mon cursus (n cours) » s’il en manque une partie, et une coche sur chacun de ses cours déjà dans le cursus.

### Corrections

- Paramètres : les boutons de connexion à Claude, ChatGPT et Gemini ne touchent plus le message au-dessus d’eux ; de même pour le cadre personnalisé de la fenêtre.

## [2.14.0] - 2026-12-12

### Ajouts

- Paramètres › Affichage : choix du thème « Selon Windows / Clair / Sombre » (« Selon Windows » par défaut), appliqué à toutes les fenêtres. Dans l'application, le bouton soleil ou lune de la barre des cours change ce même réglage.
- Journal de l'application `logs\universal-learn-academy.log` (date, niveau et version sur chaque ligne, 1 Mo et 3 fichiers en rotation, jetons et clés masqués), à côté de `gels.log`. Les erreurs non prévues du processus principal, des fenêtres et du serveur local y sont notées.
- « Signaler un problème » (Paramètres › À propos, menu Aide) : ouvre une issue préremplie sur le dépôt public, avec la version, le système et, si on le veut, la fin du journal. Aucun compte n'est nécessaire dans l'application.
- Les messages d'erreur disent ce qui s'est passé et quoi faire, avec les boutons « Copier les détails » et « Ouvrir le journal », sans trace technique.
- Test de mise en page (`npm run test:layout`, aussi en CI) : l'accueil et les paramètres doivent occuper la fenêtre, de 800 à 2560 px, sans défilement horizontal.

### Modifications

- Le panneau des paramètres occupe toute la fenêtre sur un grand écran (il était limité à 1500 px), avec jusqu'à 4 colonnes de cartes.
- Paquets renommés d'après le dépôt : `universal-learn-academy` (ex-`studies`), `universal-learn-academy-tools` et `universal-learn-academy-quiz-server`. L'identifiant `fr.wolfgangproxa.studies` est gardé : les mises à jour continuent et les installations existantes restent où elles sont. Les nouvelles installations vont dans `%LOCALAPPDATA%\Programs\universal-learn-academy`.
- La copie de développement construite par `lancer-app` s'appelle « ULA (dev) » (ex-« Studies ») ; la position de sa fenêtre est reprise, l'ancienne copie et ses raccourcis sont retirés.

## [2.13.0] - 2026-12-07

### Ajouts

- Atelier, éditeur de code : langage C POSIX (`c-posix`, exécuté sous Linux ou WSL) et option `entree`, une entrée standard que l'apprenant modifie avant d'exécuter. Les contrôles de l'éditeur ignorent les commentaires `/* … */`.

### Corrections

- Fenêtre de l'application : une page sans la barre des cours (documentation Doxygen d'un TP, page HTML d'un enseignant, liste d'un dossier, texte brut) ne laissait aucun moyen visible de revenir en arrière, la barre de menus étant cachée. Elle reçoit maintenant une petite barre en bas à gauche : Précédent, Suivant, Revenir au cours (dernière page de cours de la fenêtre, retrouvée dans son historique) et Accueil.
- Un programme tué par un signal affiche le code de sortie 128 + n au lieu d'un code vide.

## [2.12.0] - 2026-12-01

### Ajouts

- Mises à jour des cours sans nouvelle version de l'application : quelques secondes après le démarrage, puis toutes les 6 heures, les cours installés dont la version du catalogue a changé sont retéléchargés en arrière-plan (bandeau « Mise à jour des cours » dans l'accueil). La progression rangée dans l'espace du profil n'est jamais touchée. L'onglet « Installés sur ce poste » nomme les cours mis à jour depuis l'ouverture de l'application et propose « Rechercher des mises à jour ».

### Corrections

- Atelier, éditeur de code Ruby : un mutateur (`def valeur=(v)`) compte comme un bloc ouvert, et non plus comme une méthode sans `end` ; un modificateur placé après une chaîne (`@a += '.' unless …`) n'ouvre plus de bloc. « Vérifier » ne signale donc plus de `end` en trop ou manquant dans ces deux cas.

## [2.11.0] - 2026-11-27

### Ajouts

- Catalogue : onglet « Mes cours » avec les cours personnels du profil, l'état de leur soumission et un bouton « Soumettre » (ou « Suivre la soumission ») sur chaque carte.
- Soumissions de packs et de cursus : « Proposer comme pack… » et « Proposer comme cursus… » dans le menu ⋯ d'un dossier de Mon cursus. Seuls les cours du catalogue sont repris ; les cours personnels sont signalés et laissés de côté. La vérification relit le catalogue en ligne.
- Cours de profs : « Proposer des cours de profs… » (onglet Mes cours) envoie à l'administrateur des fichiers bruts (PDF, diaporamas, documents, textes, images, code ; 50 Mo au plus), avec deux déclarations obligatoires (droit de partager, informations personnelles retirées). Le suivi montre ensuite le cours généré à partir d'eux.
- Soumissions reçues (administrateur) : filtre par sorte, acceptation d'un pack ou d'un cursus dans `explore/packs/` et `explore/cursus/` en mode dépôt (`node app/scripts/catalogue.mjs importer`), « Relier le cours généré… » pour des cours de profs ; seuls les cours sont analysés par l'IA. Le service de soumission (1.1.0) contrôle chaque sorte et garde son type (migration D1 `0002_sortes.sql`).
- Barre du haut : bouton GitHub, le même que celui d'Interactive Music Player (la queue du chat ondule et sa tête s'incline au survol ; un appui long ouvre un menu Mettre en favori, Partager le projet, Soumettre une issue), et lien vers le projet sur GitHub en bas de chaque page. Les liens s'ouvrent dans le navigateur du système.
- Barre du haut : bouton « Quitter » tout à droite, qui ferme complètement l'application (elle ne reste pas en arrière-plan), comme le dit son infobulle.
- Barre de défilement à la charte : celle de la page est posée par-dessus le contenu, sous la barre du haut, et ne prend plus de largeur à la fenêtre ; discrète au repos, elle se montre au défilement et au survol, se saisit et se déplace (un clic sur le rail saute à cet endroit). Les panneaux qui défilent seuls (sommaire, code, paramètres) ont une barre fine et arrondie.
- Infobulles à la charte (bulle près du pointeur, ou sous l'élément au clavier) à la place de celles du système, dans les pages et les fenêtres de l'application. Paramètres › Échelle de l'interface : délai d'apparition réglable de 0 à 2,5 s par pas de 0,1 s (0 s par défaut).

- Accueil : un profil se supprime depuis le volet des profils (« Supprimer « nom »… »). Une fenêtre de l'accueil explique ce qui sera effacé (cursus, progression, résultats, TP, cours créés) et demande de retaper le nom du profil ; le bouton « Supprimer définitivement » ne s'active qu'avec le nom exact, et le serveur local vérifie de nouveau le nom avant d'effacer.
- Volets latéraux (sommaire des cours, profils de l'accueil, colonne de gauche des quiz) : ouverture et fermeture animées, la colonne glisse et le volet apparaît ou s'efface en fondu. Rien ne bouge au chargement d'une page, ni quand le système demande de réduire les animations.

### Améliorations

- Paramètres : la carte « Soumissions reçues » est toujours affichée (sans jeton, elle propose d'en enregistrer un) ; l'action cachée des cinq clics sur la version, dans À propos, est retirée.
- Pleine largeur : l'accueil, les cours, les quiz et les portails occupent toute la largeur de la fenêtre, avec des marges fluides, au lieu d'une colonne centrée (46rem pour les cours, 80 ou 84rem ailleurs). La barre du haut suit les mêmes marges.

### Corrections

- Cadres « Complément » : le pointillé a la même épaisseur et les mêmes tirets sur les quatre bords (il était de 1 px, très serré, en haut, à droite et en bas).
- Accueil : la touche Entrée dans un champ d'une fenêtre (renommer, nouveau dossier…) valide au lieu d'annuler.

## [2.10.0] - 2026-11-27

### Ajouts

- Soumissions reçues : vérification automatique du service toutes les 30 min (au choix 1 h, 2 h, 6 h, 12 h ou 24 h, Paramètres › Soumissions reçues), même application réduite dans la zone de notification ; une notification du système signale chaque nouvelle soumission et ouvre la section de l'accueil. La carte des paramètres et la section de l'accueil disent l'heure de la dernière vérification, et « Aucune soumission reçue pour l'instant » quand il n'y en a pas ; « Vérifier maintenant » relève tout de suite.
- Accueil : volet latéral des profils (changer, créer, renommer, ouvrir le dossier), repliable par le bouton de la barre ; il remplace la section « Profil ».
- Quiz : la colonne de gauche (titre, cours, date) se replie par le bouton de la barre, comme le sommaire des cours ; l'état est mémorisé.

### Améliorations

- Accueil : « Explorer » et « Catalogue en ligne » ne font plus qu'une section « Catalogue », avec deux onglets : « Installés sur ce poste » (par domaine) et « Tous les cours » (cursus exemples, packs, cours à télécharger, chargés sans bouton « Afficher »). Un cours installé s'ouvre et s'ajoute au cursus depuis les deux onglets.

### Corrections

- Accueil : un seul trait sous l'en-tête (le titre de la première section en ajoutait un second).

## [2.9.0] - 2026-11-27

### Ajouts

- Paramètres › IA préférées : quand au moins deux IA sont connectées (Claude, ChatGPT, Gemini), leurs blocs se rangent par ordre de préférence en les faisant glisser (ou avec ↑ et ↓). La carte reste cachée avec une seule IA connectée.
- Relais automatique : à chaque demande, l'application vérifie les IA dans l'ordre des préférences (outil trouvé, compte connecté) et fait appel à la première disponible ; si elle échoue avant de répondre (outil absent, compte déconnecté, quota, réseau, 90 s sans réponse), la suivante prend le relais et un message l'indique. Dans une conversation, l'IA qui prend le relais reçoit les échanges précédents. Chaque demande repart de l'IA préférée. Une génération qui a déjà écrit un fichier ne bascule pas.
- Tests automatisés de l'ordre des IA et du relais.
- « Soumettre ce cours » remplace « Proposer ce cours » : formulaire complet (fiche du cours, IA, modèle, effort, temps passé et ressources utilisées hors de l'application, pseudonyme facultatif, accord sur la licence CC BY-NC-ND 4.0), puis vérification locale étape par étape (fichiers, informations de génération, charte, quiz, ateliers, archive).
- Journal de génération (`ula-generation.json` dans le dossier du cours) : chaque quiz généré par l'IA y note l'IA, le modèle réellement utilisé, l'effort, la durée, le coût quand l'outil le donne, la demande, les ressources lues et les relais d'IA, sans aucun chemin local ni nom de profil. La soumission le reprend.
- Cadre de suivi en bas à droite : il glisse depuis le bas, montre chaque étape de la vérification avec une barre de progression, reste en place quand on change de page, se réduit en pastille et respecte « réduire les animations ».
- Soumissions suspendues : une vérification qui échoue ou ne peut pas tourner (Python absent) suspend la soumission, rien ne part ; l'utilisateur choisit de la faire corriger par son IA (puis revérification automatique), de corriger lui-même puis revérifier, ou d'annuler.
- Accueil › Mes soumissions : pour chaque soumission, son état, le détail de chaque vérification, les informations envoyées (mesurées ou déclarées) et l'historique complet daté.
- Tests automatisés de la vérification, des suspensions et de ce qui part.
- Envoi au service de soumission (`ula.romainpiau.dev`, Cloudflare) dès que la vérification locale réussit : l'archive et le manifeste partent avec une clé d'installation anonyme, le serveur refait ses propres contrôles (un refus suspend la soumission comme une vérification locale) et remet un numéro et un jeton de suivi. Sans réseau, la soumission reste prête et se renvoie d'un clic.
- Suivi chez l'administrateur : Mes soumissions et le cadre en bas à droite montrent l'état distant (reçue, en analyse, acceptée, refusée), le message de l'administrateur et l'historique du service ; l'état est relu toutes les 10 minutes ou à la demande.
- Dossier `cloudflare/` : le Worker du service de soumission (R2 pour les archives, D1 pour les états, limites par clé et par adresse, blocage d'une installation, routes d'administration protégées par jeton), avec ses tests.
- Soumissions reçues (administrateur du catalogue) : jeton d'administration du service rangé chiffré (Paramètres › Soumissions reçues, carte visible en mode dépôt ou après cinq clics sur la version), puis section de l'accueil avec la liste (à traiter, acceptées, refusées), le détail de chaque soumission, des analyses par l'IA choisie (Claude, ChatGPT ou Gemini, sans relais) pour une soumission, une sélection ou toutes celles à analyser, après les vérifications refaites sur le poste ; verdict (accepter, corriger, refuser), résumé, points précis et note envoyés au service. Accepter fait entrer le cours dans `explore/` en mode dépôt (`accepter-proposition` reconnaît les archives des soumissions) ; refuser demande un message pour l'auteur ; bloquer refuse les prochaines soumissions d'une installation. Rien n'est accepté sans décision.
- Tests automatisés de l'administration des soumissions.

## [2.8.0] - 2026-11-27

### Ajouts

- Paramètres › Dossier des données : « Déplacer… » emporte les données dans un autre dossier. Au démarrage suivant, avant le serveur local, le dossier est copié, la copie est vérifiée (mêmes fichiers et dossiers, mêmes tailles), et l'ancien dossier n'est supprimé qu'ensuite ; en cas d'échec, rien n'est effacé et l'application reste sur l'ancien dossier. Un dossier choisi qui n'est pas vide reçoit un sous-dossier `ULA`.
- Tests automatisés du déplacement du dossier des données et des règles de migration.

### Améliorations

- Le dossier des données (catalogue téléchargé et espaces des profils) quitte Documents : il est désormais par défaut dans `%LOCALAPPDATA%\Universal Learn Academy\donnees` (`~/.local/share/Universal Learn Academy/donnees` sous Linux), à côté de la copie locale des outils. Les paramètres restent dans `%APPDATA%`.
- Au premier lancement de la 2.8, un `Documents\ULA` existant y est déplacé de la même façon (copie, vérification, puis suppression), sauf si un dossier des données a été choisi dans les paramètres. Si le déplacement échoue, rien n'est effacé, l'application continue d'utiliser `Documents\ULA`, le signale et réessaie au lancement suivant. Un `Documents\ULA` qui est un dépôt Git (mode dépôt ou synchronisation Git) n'est pas déplacé : son chemin est noté comme dossier des données choisi.
- « Ouvrir le dossier » devient « Ouvrir le dossier des données ».

## [2.7.0] - 2026-11-27

### Ajouts

- Licence : CC BY-NC-ND 4.0 (`LICENSE`), déclarée dans `app/package.json` et recopiée vers le dépôt public ; les supports d'origine restent la propriété de leurs auteurs.
- README en anglais avec sa traduction française (`README.fr.md`), pour le dépôt de travail, le dépôt public et la documentation technique de l'application.
- Ce journal des modifications, en anglais et en français, recopié vers le dépôt public.
- Premiers tests automatisés (`npm test`, lanceur de tests intégré à Node) : règles des données personnelles et manifestes des packs et cursus du catalogue.
- Prettier et ESLint (`npm run format`, `npm run lint`), lancés en premier par `npm run check` ; le code de l'application (`app/`) et des outils (`_outils/`) est formaté.
- Intégration continue à chaque push et pull request (`npm ci`, `npm run check`, `npm test`), dans le dépôt de travail et dans le dépôt public.
- Les quiz peuvent faire appel à ChatGPT ou à Gemini à la place de Claude. Paramètres › Assistant IA choisit l'assistant ; les cartes « Connexion à ChatGPT » (Codex CLI) et « Connexion à Gemini » (Gemini CLI) fonctionnent comme celle de Claude : connexion par compte dans l'outil officiel (l'application ne voit jamais les identifiants) ou clé d'API chiffrée par le système, plus le modèle et le chemin de l'outil. Sans l'application, le dialogue des réglages des quiz propose le même choix.
- Le nom de l'assistant est un bouton partout où il apparaît (barre du haut des quiz, panneau de conversation, ateliers des TD) : un petit menu permet de passer de Claude à ChatGPT ou à Gemini, ou d'ouvrir les réglages de chacun. Les libellés des quiz et des TD suivent l'assistant choisi (« Demander à ChatGPT », « Gemini réfléchit… »).
- Bandeau de gauche repliable partout : pages des cours et des quiz (sommaire), documentation et paramètres. Le choix est retenu.
- Toute l'interface suit la langue choisie dans l'application (français ou anglais) : accueil, recherche, menus, pages d'erreur du serveur local, barre des cours (sommaire, boutons de copie), portail « Mes révisions », écrans des quiz (accueil, questions, corrections, résultats, panneau Claude, dialogues de génération et de suivi) et ateliers des TD (éditeurs, outils de dessin, contrôles, comparaison avec la solution, aide et correction de Claude). Claude répond en anglais quand l'application est en anglais. Le contenu des cours, quiz et TD reste pour l'instant dans sa langue d'origine.

### Améliorations

- La documentation s'ouvre comme les paramètres, par-dessus la page dans la fenêtre des cours (voile et panneau centré ; Échap, la croix ou un clic à côté la referment), et non plus dans une fenêtre à part. Un lien vers les paramètres les ouvre par-dessus elle.
- `.gitignore` ignore les fichiers d'environnement locaux (`.env`).
- Les messages des ateliers des TD ne tutoient plus (« la requête », « l'automate proposé », « l'arbre dessiné »…).
- Quiz : navigation libre entre les questions dans les deux modes. En entraînement aussi, les pastilles numérotées et les flèches ‹ › mènent à n'importe quelle question, « Passer » laisse une question pour y revenir plus tard (la réponse commencée est gardée), une question corrigée prend la couleur de son résultat, et « Terminer » corrige le reste après confirmation.
- Quiz : chaque question se comprend seule. Les quiz du catalogue ne renvoient plus à une autre question (« question précédente », « même urne », « avec le même code »…) : les données sont redonnées dans chaque énoncé. Le générateur de quiz l'exige, et `verifier_quiz.py` signale tout renvoi.

### Corrections

- Vérificateur de la charte (`verifier.py`) : il ne reconnaissait plus aucune matière depuis le passage de `cours.css` aux guillemets simples, et signalait donc une erreur sur chaque page.

## [2.6.2] - 2026-11-21

### Améliorations

- Les paramètres s'ouvrent dans la fenêtre des cours, par-dessus la page, comme ceux de Modding Manager : voile sombre et panneau centré au style de l'application (seul son contenu défile), fermés par la croix, Échap ou un clic à côté. Plus de fenêtre du système (réglage `fenetreParametres` retiré).

### Suppressions

- L'outil « Mon suivi » (TODO) n'est plus livré dans l'application installée, le catalogue ni le dépôt public : il reste dans le dépôt de travail, et ses liens (accueil, menu Aller) n'apparaissent que là où la page existe.

## [2.6.1] - 2026-11-16

### Corrections

- En-tête de la documentation adapté à la largeur de la fenêtre et à l'échelle : la recherche s'étire, le bouton « Paramétrage guidé » n'est jamais coupé et passe sous le titre si la place manque ; texte d'exemple de la recherche raccourci (« Rechercher… (Ctrl+F) »).

## [2.6.0] - 2026-11-16

### Ajouts

- Application en français et en anglais : langue choisie au premier lancement dans une petite fenêtre au style de l'application (langue du système proposée), modifiable dans Paramètres › Langue ; menus, paramètres, notifications, barre du haut des pages, accueil, documentation et guide traduits, changement appliqué tout de suite à toutes les fenêtres. Les cours, quiz et TD restent en français.
- Documentation intégrée (F1, bouton « ? », menu Aide, menu de l'icône, carte Aide) : guide d'utilisation et documentation technique en pages Markdown par langue, avec sommaire, recherche et liens vers les paramètres et le guide.
- Paramétrage guidé : les réglages un par un avec une courte explication (langue, profil et cursus exemple, Claude, échelle, fenêtre, fermeture, mises à jour, raccourcis, dossier des données, synchronisation), puis un récapitulatif.
- `npm run check` vérifie les dictionnaires (mêmes clés et variables dans les deux langues, aucune clé manquante) et la documentation (pages dans chaque langue, liens valides).

### Améliorations

- Accueil et paramètres au ton impersonnel ; l'accueil se recharge quand un profil est créé, choisi ou renommé depuis les paramètres ou le guide.

## [2.5.0] - 2026-11-16

### Ajouts

- Synchronisation automatique du dossier des données quand c'est un dépôt Git suivi : proposée une fois dans une fenêtre au style de l'application, puis au lancement, toutes les 30 minutes, au réveil du PC et en quittant (10 s au plus). Bouton nuage avec pastille d'état dans la barre des pages, entrée du menu de l'icône, carte Synchronisation des paramètres.
- Dans le dépôt d'ula, seule la progression écrite par l'application (tentatives aux quiz, travail des TD, liens du cursus, profils) est committée automatiquement ; ateliers d'un TD fusionnés un par un, tentative de quiz la plus récente gardée, autres conflits laissés à faire à la main. Jamais de `--force` ni de demande d'identifiants.
- L'accueil se recharge après un `git pull` fait à la main.

### Corrections

- Vérification de la synchronisation (`npm run check`) : fichiers comparés avec des fins de ligne ramenées à `\n`, Git for Windows (`core.autocrlf=true`) les réécrivant en CRLF après une fusion.

## [2.4.2] - 2026-11-15

### Corrections

- Carte Profil des paramètres au style des autres cartes (champs de saisie, liste des cursus, interrupteur de téléchargement), champs côte à côte qui passent l'un sous l'autre en carte étroite.
- Icône de la zone de notification de Windows prise dans le fichier `build/icon.ico` empaqueté au lieu d'être extraite de l'exécutable (elle ne s'affichait pas dans les icônes cachées).

## [2.4.1] - 2026-11-14

### Ajouts

- Bouton « Offrir un café » dans la barre du haut de l'application (Buy Me a Coffee), ouvert dans le navigateur du système ; tasse animée, immobile si le système réduit les animations, tasse seule en fenêtre étroite. Absent dans un navigateur.

## [2.4.0] - 2026-11-13

### Ajouts

- Arrière-plan comme Modding Manager : fermer la fenêtre garde l'application dans la zone de notification (instance unique, Quitter avec un avertissement si des générations de quiz sont en cours), avec un réglage pour le désactiver.
- Recherche des mises à jour toutes les 6 heures, au réveil et après que la fenêtre se cache, avec une notification et l'entrée « Redémarrer et installer » du menu de l'icône.
- Journal des gels (`gels.log`) dans le dossier des journaux de l'application.

### Améliorations

- Fenêtre des paramètres proportionnelle à l'écran et mémorisée, navigation sur le côté et cartes en 2 ou 3 colonnes sans trous ; échelle de l'interface appliquée aussi aux paramètres.
- Blocs de l'accueil sans trous : chaque dossier du cursus et chaque pack s'étend sur autant de colonnes qu'il a de cours, le dernier bloc d'une ligne s'élargit jusqu'au bord ; les dossiers sans cours ne prennent plus de bloc.

### Corrections

- Défilement sans gel : calcul des fenêtres masquées de Chromium désactivé sous Windows, plus aucun appel bloquant dans le processus principal, barre de recherche retirée à sa fermeture.
- Menu « ⋯ » des cours de l'accueil bien placé.

## [2.3.0] - 2026-11-13

### Ajouts

- Réglage « Échelle de l'interface » (Automatique ou 50 à 200 %), appliqué à toutes les fenêtres ; Ctrl+0 revient à l'échelle choisie.

### Améliorations

- Accueils pleine largeur dès 48rem, taille de base fluide de 15 à 16 px entre 768 et 1 440 px.
- Cursus et packs en blocs avec les cours en boutons (pastille de la matière, cours absent téléchargé au clic, actions dans un menu « ⋯ »).

## [2.2.0] - 2026-11-12

### Ajouts

- Cursus exemples (« Informatique » : packs Licence 1, 2 et 3 dans L1, L2, L3), proposés à la création d'un profil, avec la case « Télécharger les cours maintenant » ; téléchargements en arrière-plan avec progression et reprise, « à télécharger » et « Tout télécharger » dans le cursus.
- Outil du développeur pour les packs et cursus (`npm run catalogue -- pack-ajouter | pack-ajouter-cours | cursus-ajouter | cursus-ajouter-pack | verifier`), qui valide les ids et les doublons, lancé aussi par `npm run check` et à la publication. L'application ne fait que les lire.

## [2.1.0] - 2026-11-12

### Ajouts

- Packs par niveau d'étude (Licence 1, 2 et 3 informatique, toutes les matières de chaque année), publiés dans `catalogue.json` ; section « Packs » en tête du catalogue de l'accueil (téléchargement de tous les cours avec progression et reprise, rangement dans un dossier du cursus sans rien écraser).
- `npm run accepter-proposition -- --pack`.
- Toutes les matières du cursus ont leur cours dans le catalogue, même celles pas encore mises en forme ; nouveau domaine « Communication et projet ».

## [2.0.0] - 2026-11-12

### Ajouts

- Profils et cursus : nom d'utilisateur demandé au premier lancement (celui de la session proposé), plusieurs profils par poste, cours rangés librement sous forme de liens, progression toujours écrite dans l'espace du profil actif, jamais dans le catalogue.
- Catalogue en ligne : cours téléchargés à la demande depuis la release `catalogue`, empreinte vérifiée ; « Proposer ce cours » pour ses propres cours, acceptés par `npm run accepter-proposition`.
- Dossier des données (`Documents/ULA` ou un dépôt git d'ula), choisi dans les paramètres.
- Contrôles des paquets, archives du catalogue et propositions piégés, des espaces des profils et de la copie des outils dans `npm run check`.

### Améliorations

- Studies devient Universal Learn Academy. Même identifiant d'application : la mise à jour depuis 1.0.x est automatique, paramètres et raccourcis sont repris.
- L'installeur ne contient que l'application et ses outils (environ 100 Mo au lieu de 640) ; une copie locale des outils est mise à jour d'après un manifeste.

## [1.0.3] - 2026-11-12

### Améliorations

- Paramètres réunis sous une seule roue dentée dans l'application installée : les réglages de Claude des quiz (modèles par usage, chemin de Claude Code, exécution du code) passent dans les paramètres de l'application. Inchangé dans un navigateur.

## [1.0.2] - 2026-11-12

### Ajouts

- Bouton « Paramètres de l'application » dans la barre de toutes les pages, dans l'application installée seulement.

## [1.0.1] - 2026-11-12

### Ajouts

- Dépôt public `universal-learn-academy` : export du contenu publiable (`npm run public`) ; releases et mises à jour lues dans ce dépôt.

### Améliorations

- Fichiers de TP livrés sans le travail personnel, d'après une liste blanche (`app/tp-fournis.json`) qui donne la version d'origine de chaque fichier fourni ; le contrôle du paquet refuse tout fichier de TP absent de la liste ou modifié.

## [1.0.0] - 2026-11-12

### Ajouts

- Première application installable, nommée Studies (Electron, electron-builder, electron-updater) : mise à jour automatique au démarrage, fenêtre au lancement réglable, raccourcis Bureau, menu Démarrer ou dossier choisi, connexion à Claude par Claude Code ou par une clé d'API chiffrée. Installeur NSIS et AppImage avec leurs fichiers `.blockmap`, publiés par la GitHub CLI.
- Données personnelles exclues des exécutables, avec un contrôle qui fait échouer la construction.

[Unreleased]: https://github.com/WolfGang-PRoxa/universal-learn-academy/compare/v2.17.0...HEAD
[2.17.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.17.0
[2.16.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.16.0
[2.15.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.15.0
[2.14.2]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.14.2
[2.14.1]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.14.1
[2.14.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.14.0
[2.13.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.13.0
[2.12.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.12.0
[2.11.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.11.0
[2.10.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.10.0
[2.9.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.9.0
[2.8.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.8.0
[2.7.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.7.0
[2.6.2]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.6.2
[2.6.1]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.6.1
[2.6.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.6.0
[2.5.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.5.0
[2.4.2]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.4.2
[2.4.1]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.4.1
[2.4.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.4.0
[2.3.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.3.0
[2.2.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.2.0
[2.1.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.1.0
[2.0.0]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v2.0.0
[1.0.3]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v1.0.3
[1.0.2]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v1.0.2
[1.0.1]: https://github.com/WolfGang-PRoxa/universal-learn-academy/releases/tag/v1.0.1

# Architecture

Universal Learn Academy est une application **Electron**. Elle se compose d’un hôte, propre à l’application installée, et des outils, partagés avec les lanceurs sans installation.

## Vue d’ensemble

| Partie               | Emplacement                                       | Rôle                                                                                                           |
| -------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Hôte                 | `app/src/main/main.ts`                            | Dossier des données et des outils, paramètres, langue, Claude, mises à jour, synchronisation, fenêtres annexes |
| Programme des outils | `_outils/app/principal.ts`                        | Serveur local, fenêtres des cours, menu, recherche, impression                                                 |
| Serveur local        | `_outils/quiz/serveur/` et `_outils/ula/serveur/` | Sert les pages et l’API : quiz, TD, profils, cursus, catalogue                                                 |
| Pages                | `_outils/charte/`, `_outils/ula/`, `explore/`     | Charte commune (`cours.js`, `cours.css`), accueil, cours                                                       |

L’hôte publie `global.studiesHote` puis charge le programme des outils. Sans hôte (`lancer-app.bat`, navigateur avec `lancer.bat`), ce programme fonctionne seul, exactement comme avant : tout ce qui vient de l’hôte (paramètres, documentation, langue, synchronisation) en est absent, et l’interface reste en français.

## Fenêtres annexes

Les fenêtres propres à l’application sont des pages React de `app/src/renderer/`, ouvertes par l’hôte. Les paramètres, la documentation et le paramétrage guidé s’ouvrent par-dessus la page, dans la fenêtre des cours (`parametres-integres.ts`) : voile sombre et panneau centré, que la croix, Échap ou un clic sur le voile referment. Les deux autres sont des fenêtres du système, centrées sur la fenêtre des cours (`annexe.ts`) :

| Dossier        | Fenêtre                                 | Ouverture                 |
| -------------- | --------------------------------------- | ------------------------- |
| `parametres/`  | Paramètres                              | Dans la fenêtre des cours |
| `doc/`         | Documentation                           | Dans la fenêtre des cours |
| `guide/`       | Paramétrage guidé                       | Dans la fenêtre des cours |
| `langue/`      | Choix de la langue au premier lancement | Fenêtre du système        |
| `proposition/` | Proposition de synchronisation          | Fenêtre du système        |

Chacune passe par un script de préchargement (`app/src/preload/`) qui expose, par `contextBridge`, une API limitée (`window.studies`, `window.choixLangue`…) vers les canaux IPC de l’hôte ; les canaux, leurs arguments et leurs réponses sont typés dans `app/src/shared/api.ts`. Les pages ne chargent que leurs propres scripts (politique de sécurité `script-src 'self'`).

## Langues

| Textes                                       | Fichier                                               |
| -------------------------------------------- | ----------------------------------------------------- |
| Hôte, paramètres, documentation, guide       | `app/src/shared/i18n/fr.ts` et `en.ts`                |
| Menu, dialogues et notifications des outils  | `_outils/app/textes.ts`                               |
| Barre du haut des pages                      | `TEXTES_BARRE` dans `_outils/charte/assets/cours.ts`  |
| Accueil                                      | `_outils/ula/assets/textes.ts`                        |
| Portail « Mes révisions » et écrans des quiz | `_outils/quiz/assets/js/textes.ts`                    |
| Ateliers des TD (éditeurs, vues, contrôles)  | `tr("…", "…")` (`_outils/atelier/assets/js/noyau.ts`) |
| Messages du serveur local                    | `tr("…", "…")` (`_outils/quiz/serveur/lib/langue.ts`) |
| Pages de la documentation                    | `app/resources/doc/<langue>/`                         |

La langue est enregistrée dans `parametres.json` (`langue`). L’hôte l’annonce aux pages servies dans l’agent utilisateur (`StudiesApp/<version> ULA-langue/<code>`) ; à chaque changement, il appelle `window.ulaLangue(code)` dans les pages ouvertes, qui émettent l’événement `ula:langue`, et prévient les fenêtres annexes. Le serveur local répond dans la langue de la requête : agent utilisateur des pages, ou en-tête `X-ULA-Langue` des appels de l’hôte. Le français est la langue de référence : une clé absente d’une autre langue est prise en français.

## Documentation

`documentation.ts` lit `resources/doc/sommaire.json` et les pages Markdown de chaque langue (une page absente est prise en français). La page `doc/`, posée par-dessus la fenêtre des cours comme les paramètres (`parametres-integres.ts`), les met en forme avec `doc/markdown.ts` et reconnaît des liens particuliers :

| Lien                   | Effet                           |
| ---------------------- | ------------------------------- |
| `page:<id>#<ancre>`    | Autre page de la documentation  |
| `parametres:<section>` | Paramètres, à la section voulue |
| `guide:`               | Paramétrage guidé               |
| `https://…`            | Navigateur du système           |

/* Textes de l'hôte en français : la référence. Clés par espace :
   commun. (partout), p. (paramètres), g. (paramétrage guidé), d. (documentation),
   l. (fenêtre de langue), m. (processus principal : fenêtres, dialogues,
   notifications, icône de la zone de notification), s. (synchronisation),
   c. (Claude), r. (raccourcis), u. (mises à jour).
   Variables : {nom}. Pluriels : deux clés « .un » et « .plusieurs » (tn()).
   Ton impersonnel : jamais de tutoiement ni de vouvoiement appuyé. */

export const fr = {
  /* -- Commun ---------------------------------------------------------------- */
  'commun.annuler': 'Annuler',
  'commun.confirmer': 'Confirmer',
  'commun.enregistrer': 'Enregistrer',
  'commun.supprimer': 'Supprimer',
  'commun.actualiser': 'Actualiser',
  'commun.reessayer': 'Réessayer',
  'commun.chargement': 'Chargement…',
  'commun.plusTard': 'Plus tard',
  'commun.fermer': 'Fermer',
  'commun.afficherSommaire': 'Afficher le sommaire',
  'commun.masquerSommaire': 'Masquer le sommaire',
  'commun.precedent': 'Précédent',
  'commun.suivant': 'Suivant',
  'commun.passer': 'Passer',
  'commun.terminer': 'Terminer',
  'commun.erreurInconnue': 'erreur inconnue',
  'commun.guillemets': '« {texte} »',
  'commun.heures.un': '{n} heure',
  'commun.heures.plusieurs': '{n} heures',
  'commun.minutes.un': '{n} minute',
  'commun.minutes.plusieurs': '{n} minutes',

  /* -- Paramètres -------------------------------------------------------------- */
  'p.titreFenetre': 'Paramètres de Universal Learn Academy',
  'p.titre': 'Paramètres',
  'p.fermerAide': 'Fermer (Échap)',
  'p.developpement': '(développement)',

  'p.nav.aria': 'Sections',
  'p.nav.langue': 'Langue',
  'p.nav.aide': 'Aide',
  'p.nav.maj': 'Mises à jour',
  'p.nav.echelle': 'Affichage',
  'p.nav.arriere': 'Arrière-plan',
  'p.nav.fenetre': 'Fenêtre',
  'p.nav.raccourcis': 'Raccourcis',
  'p.nav.claude': 'Claude',
  'p.nav.modeles': 'Modèles',
  'p.nav.assistant': 'Assistant IA',
  'p.nav.preferees': 'IA préférées',
  'p.nav.chatgpt': 'ChatGPT',
  'p.nav.gemini': 'Gemini',
  'p.nav.profil': 'Profil',
  'p.nav.donnees': 'Données',
  'p.nav.synchro': 'Synchro',
  'p.nav.admin': 'Soumissions reçues',
  'p.nav.apropos': 'À propos',

  'p.langue.titre': 'Langue',
  'p.langue.description': 'Langue des menus, des paramètres, de l’accueil et de la documentation.',
  'p.langue.aide':
    'Le changement s’applique tout de suite à toutes les fenêtres. Les cours, les quiz et les TD restent dans la langue où ils ont été écrits.',

  'p.aide.titre': 'Aide',
  'p.aide.description': 'Documentation de l’application et réglage pas à pas.',
  'p.aide.guide': 'Paramétrage guidé',
  'p.aide.documentation': 'Ouvrir la documentation',
  'p.aide.raccourci':
    'Le paramétrage guidé présente les réglages un par un, avec une courte explication. La documentation s’ouvre aussi par la touche F1 ou le bouton « ? » de la barre des pages.',

  'p.maj.titre': 'Mises à jour',
  'p.maj.description': 'Version installée : {version}',
  'p.maj.recherche': 'Recherche d’une mise à jour…',
  'p.maj.disponible': 'Version {version} disponible.',
  'p.maj.telechargement': 'Téléchargement de la mise à jour : {pourcent} %',
  'p.maj.pret':
    'Version {version} prête : elle s’installera à la fermeture de Universal Learn Academy (icône de la zone de notification › Quitter), ou tout de suite avec « Redémarrer et installer ».',
  'p.maj.aJour': 'Universal Learn Academy est à jour.',
  'p.maj.aJourGh': 'Universal Learn Academy est à jour (dépôt privé, lu avec GitHub CLI).',
  'p.maj.erreur': 'Échec de la recherche : {message}',
  'p.maj.jamais': 'Aucune recherche depuis le lancement.',
  'p.maj.installer': 'Redémarrer et installer',
  'p.maj.noteActive': '{reglage} : activé',
  'p.maj.noteDesactive': '{reglage} : désactivé',
  'p.maj.auto': 'Rechercher les mises à jour automatiquement',
  'p.maj.autoAide': 'Au démarrage, au réveil du PC, puis à la fréquence choisie ci-dessous, même fenêtre fermée.',
  'p.maj.rechercher': 'Rechercher maintenant',
  'p.maj.versions': 'Voir les versions publiées',
  'p.maj.frequence': 'Fréquence de la recherche',
  'p.maj.toutesLes': 'Toutes les {duree}',
  'p.maj.toutesLesHeures': 'Toutes les heures',
  'p.maj.noteFrequenceHeure': 'Recherche toutes les heures',
  'p.maj.noteFrequence': 'Recherche toutes les {duree}',
  'p.maj.autoTelecharger': 'Télécharger automatiquement',
  'p.maj.autoTelechargerAide':
    'La nouvelle version se télécharge en arrière-plan. Sinon, une notification l’annonce et le bouton « Télécharger » la récupère.',
  'p.maj.installerFermeture': 'Installer à la fermeture',
  'p.maj.installerFermetureAide':
    'La version téléchargée s’installe quand on quitte Universal Learn Academy. Sinon, seulement avec « Redémarrer et installer ».',
  'p.maj.montrerNouveautes': 'Montrer les nouveautés après une mise à jour',
  'p.maj.montrerNouveautesAide': 'Au premier lancement d’une nouvelle version, une fois.',
  'p.maj.telecharger': 'Télécharger',
  'p.maj.voirNouveautes': 'Voir les nouveautés',
  'p.maj.nouveautesTitre': 'Nouveautés de Universal Learn Academy {version}',
  'p.maj.nouveautesVersion': 'Nouveautés de la version {version}',
  'p.maj.aucuneNouveaute': 'Aucune nouveauté notée pour cette version',
  'p.maj.derniere': 'Dernière recherche : {date}. {resultat}',
  'p.maj.derniereJamais': 'Aucune recherche pour l’instant.',
  'p.maj.aide':
    'Les versions sont publiées sur GitHub (WolfGang-PRoxa/universal-learn-academy). Tant que ce dépôt est privé, seule une session GitHub CLI connectée (gh auth login) permet de les lire. Aucun jeton n’est enregistré dans l’application.',

  'p.fenetre.titre': 'Fenêtre au lancement',
  'p.fenetre.description': 'Taille et position de la fenêtre de Universal Learn Academy à chaque ouverture.',
  'p.fenetre.cadreAide':
    'Déplacer le cadre bleu pour choisir la position, tirer ses bords ou ses coins pour choisir la taille (ou les flèches du clavier : Maj pour un grand pas, Alt pour la taille). Les valeurs sont en pixels du système, mise à l’échelle comprise.',
  'p.fenetre.cadreAria': 'Fenêtre de l’application (déplacer ou redimensionner)',
  'p.fenetre.ecran': 'Écran {n}',
  'p.fenetre.ecranPrincipal': 'Écran {n} (principal)',
  'p.fenetre.largeur': 'Largeur',
  'p.fenetre.hauteur': 'Hauteur',
  'p.fenetre.x': 'Position X',
  'p.fenetre.y': 'Position Y',
  'p.fenetre.reprendre': 'Reprendre la fenêtre actuelle',
  'p.fenetre.noteReprise': 'Taille et position de la fenêtre actuelle enregistrées',
  'p.fenetre.noteProchain': 'Réglage appliqué au prochain lancement',
  'p.fenetre.agrandie': 'Grande fenêtre',
  'p.fenetre.agrandieAide': 'Universal Learn Academy s’ouvre agrandi sur l’écran principal (réglage par défaut).',
  'p.fenetre.perso': 'Taille et position personnalisées',
  'p.fenetre.persoAide':
    'Universal Learn Academy s’ouvre exactement à l’endroit choisi ci-dessous ; si cet endroit n’est plus visible (écran débranché), il s’ouvre agrandi.',

  'p.arriere.titre': 'Arrière-plan',
  'p.arriere.description': 'Ce que fait la croix de la fenêtre.',
  'p.arriere.garder': 'Garder Universal Learn Academy en arrière-plan à la fermeture de la fenêtre',
  'p.arriere.aide':
    'La fenêtre se cache et se rouvre aussitôt, à la même page, par l’icône de la zone de notification (en bas à droite de l’écran) ou en relançant l’application. Le serveur local continue : une génération de quiz va à son terme. Pour quitter : clic droit sur l’icône, puis Quitter (ou Ctrl+Q).',
  'p.arriere.sansZone': 'Ce bureau n’a pas de zone de notification : la croix ferme l’application.',
  'p.arriere.noteGarde': 'La croix gardera Universal Learn Academy en arrière-plan',
  'p.arriere.noteQuitte': 'La croix quittera Universal Learn Academy',

  'p.echelle.titre': 'Affichage',
  'p.echelle.description':
    'Thème, taille des textes, des boutons et des fiches, défilement et infobulles, dans toutes les fenêtres, paramètres compris.',
  'p.theme.libelle': 'Thème',
  'p.theme.systemeWindows': 'Selon Windows',
  'p.theme.systeme': 'Selon le système',
  'p.theme.clair': 'Clair',
  'p.theme.sombre': 'Sombre',
  'p.theme.note': 'Thème : {nom}',
  'p.theme.aide':
    'S’applique à toutes les fenêtres : cours, accueil, paramètres et documentation. Le bouton soleil ou lune de la barre des cours bascule entre clair et sombre ; un appui long revient à « Selon Windows ».',
  'p.echelle.auto': 'Automatique (100 %)',
  'p.echelle.libelle': 'Échelle',
  'p.echelle.note': 'Échelle de l’interface : {v} %',
  'p.echelle.noteAuto': 'Échelle automatique (100 %)',
  'p.echelle.aide':
    'En automatique, les pages s’adaptent seules à la largeur de la fenêtre : les accueils occupent toute la largeur et tout grandit sur un grand écran. Un pourcentage agrandit ou réduit tout en plus, tout de suite et à chaque lancement. Ctrl + et Ctrl − (ou Ctrl et la molette) ajustent en plus, jusqu’à la fermeture ; Ctrl 0 revient à l’échelle choisie ici.',

  'p.scroll.libelle': 'Défilement',
  'p.scroll.off': 'Désactivé',
  'p.scroll.default': 'Défaut',
  'p.scroll.smooth': 'Fluide',
  'p.scroll.note': 'Défilement : {nom}',
  'p.scroll.aide':
    'Désactivé : la molette et les liens déplacent la page d’un coup. Défaut : le défilement habituel. Fluide : la page glisse avec un léger amorti à chaque cran de molette. Le pavé tactile garde son défilement naturel.',

  'p.infobulle.libelle': 'Délai d’apparition des infobulles',
  'p.infobulle.valeur': '{s} s',
  'p.infobulle.note': 'Infobulles après {v}',
  'p.infobulle.noteImmediat': 'Infobulles immédiates',
  'p.infobulle.aide':
    'Temps de survol avant que s’affiche le texte d’aide d’un bouton, dans les pages comme dans ces fenêtres. 0 s : tout de suite.',

  'p.racc.titre': 'Raccourcis',
  'p.racc.description': 'Ouvrir Universal Learn Academy depuis le Bureau, le menu Démarrer ou un dossier au choix.',
  'p.racc.bureau': 'Bureau',
  'p.racc.menuDemarrer': 'Menu Démarrer',
  'p.racc.menuApplications': 'Menu des applications',
  'p.racc.ok': 'Raccourci présent : {nom}.',
  'p.racc.autreNom': 'Un raccourci vers Universal Learn Academy existe déjà sous un autre nom : {nom}.',
  'p.racc.ancien':
    '{nom} ouvre une autre copie de Universal Learn Academy{cible}. Il peut être réparé pour ouvrir cette installation.',
  'p.racc.casse': '{nom} ne fonctionne plus : le programme qu’il ouvre n’existe plus{cible}.',
  'p.racc.etranger': 'Un fichier {nom} existe déjà, mais il ouvre un autre programme{cible}.',
  'p.racc.illisible': 'Un fichier {nom} existe déjà, mais ce n’est pas un raccourci lisible.',
  'p.racc.dossierAbsent': 'Dossier introuvable.',
  'p.racc.aucun': 'Aucun raccourci.',
  'p.racc.cree': 'Raccourci créé ({libelle}).',
  'p.racc.repare': 'Raccourci réparé ({libelle}) : il ouvre maintenant cette installation.',
  'p.racc.remplace': 'L’ancien fichier a été remplacé par un raccourci vers Universal Learn Academy ({libelle}).',
  'p.racc.deja': 'Un raccourci existe déjà ({libelle}, « {nom} ») : rien n’a été modifié.',
  'p.racc.supprime': 'Raccourci mis à la corbeille ({libelle}).',
  'p.racc.manquant': 'Il n’y a déjà plus de raccourci ({libelle}).',
  'p.racc.impossible': 'Opération impossible ({libelle}).',
  'p.racc.recherche': 'Recherche des raccourcis…',
  'p.racc.supprimerTitre': 'Supprimer le raccourci ?',
  'p.racc.supprimerTexte':
    '« {nom} » ({libelle}) sera mis à la corbeille. Universal Learn Academy n’est pas désinstallé.',
  'p.racc.remplacerTitre': 'Remplacer le fichier existant ?',
  'p.racc.remplacerTexte': 'Le remplacer par un raccourci vers Universal Learn Academy ?',
  'p.racc.remplacer': 'Remplacer',
  'p.racc.conserve': 'Le fichier existant a été conservé.',
  'p.racc.erreur': 'Raccourci : {message}',
  'p.racc.creer': 'Créer le raccourci',
  'p.racc.reparer': 'Réparer',
  'p.racc.afficher': 'Afficher',
  'p.racc.afficherTitre': 'Afficher dans l’explorateur de fichiers',
  'p.racc.oublier': 'Retirer de la liste',
  'p.racc.oublierTitre': 'Ne plus suivre ce dossier (le raccourci reste en place)',
  'p.racc.autres': 'Autres raccourcis vers Universal Learn Academy : {liste}.',
  'p.racc.nonPris': 'Les raccourcis ne sont disponibles que sous Windows et Linux.',
  'p.racc.piedDev': 'Version de développement : le raccourci lance Electron avec ce projet.',
  'p.racc.piedWindows':
    'Les raccourcis du Bureau et du menu Démarrer portent le nom de ceux de l’installeur : la désinstallation les retire aussi.',
  'p.racc.piedAppImage':
    'Le raccourci ouvre ce fichier AppImage : ne pas le déplacer ensuite, ou réparer le raccourci.',
  'p.racc.lecture': 'Lecture des raccourcis impossible : {message}',
  'p.racc.autreDossier': 'Créer un raccourci dans un autre dossier…',
  'p.racc.dossierChoisi': 'dossier choisi',

  'p.claude.titre': 'Connexion à Claude',
  'p.claude.description': 'Aide pendant les quiz, correction des réponses rédigées et génération de nouveaux quiz.',
  'p.claude.absent':
    'Claude Code n’est pas installé sur ce poste : les quiz s’affichent, mais l’aide, la correction et la génération par Claude ne fonctionneront pas.',
  'p.claude.installer': 'Installer Claude Code',
  'p.claude.reverifier': 'Vérifier à nouveau',
  'p.claude.connecteCompte': 'Connecté à Claude Code avec le compte {email}.',
  'p.claude.connecteAbonnement': 'Connecté à Claude Code avec le compte {email} (abonnement {abonnement}).',
  'p.claude.connecteAutre': 'Claude Code est connecté ({methode}{email}).',
  'p.claude.methodeInconnue': 'méthode inconnue',
  'p.claude.deconnecte': 'Claude Code n’est connecté à aucun compte.',
  'p.claude.changerCompte': 'Changer de compte…',
  'p.claude.seConnecter': 'Se connecter…',
  'p.claude.noteTerminal':
    'Un terminal s’est ouvert : la connexion se fait sur le site d’Anthropic. Revenir ensuite ici et « Vérifier ».',
  'p.claude.seDeconnecter': 'Se déconnecter',
  'p.claude.deconnecterTitre': 'Déconnecter Claude Code ?',
  'p.claude.deconnecterTexte':
    'Claude Code sera déconnecté sur ce poste, pour Universal Learn Academy comme pour les autres usages de Claude Code.',
  'p.claude.deconnecter': 'Déconnecter',
  'p.claude.noteDeconnecte': 'Claude Code est déconnecté.',
  'p.claude.verifier': 'Vérifier',
  'p.claude.cleActive': 'Clé d’API enregistrée et utilisée.',
  'p.claude.cleApresRedemarrage':
    'Clé d’API enregistrée : elle sera utilisée après le redémarrage de Universal Learn Academy.',
  'p.claude.cleIllisible': 'La clé enregistrée ne peut plus être déchiffrée sur ce poste : la saisir à nouveau.',
  'p.claude.cleAucune': 'Aucune clé d’API enregistrée.',
  'p.claude.sansChiffrement':
    'Le système ne peut pas chiffrer de secret (aucun trousseau) : la clé ne peut pas être enregistrée.',
  'p.claude.cleLibelle': 'Clé d’API Anthropic',
  'p.claude.cleAide':
    'La clé est vérifiée auprès d’Anthropic, puis chiffrée par le système (Windows ou le trousseau de Linux) ; elle ne quitte pas ce poste et n’est jamais réaffichée. L’usage est facturé au compte de la clé.',
  'p.claude.creerCle': 'Créer une clé dans la console Claude',
  'p.claude.enregistrerCle': 'Enregistrer la clé',
  'p.claude.collerCle': 'Coller d’abord une clé.',
  'p.claude.cleEnregistreeAvert': 'Clé enregistrée. {avertissement}',
  'p.claude.cleEnregistree': 'Clé vérifiée et enregistrée.',
  'p.claude.supprimerCle': 'Supprimer la clé',
  'p.claude.supprimerCleTitre': 'Supprimer la clé ?',
  'p.claude.supprimerCleTexte': 'La clé est effacée de ce poste.',
  'p.claude.cleSupprimee': 'Clé supprimée.',
  'p.claude.verification': 'Vérification de Claude Code…',
  'p.claude.modeCompte': 'Un compte Claude, via Claude Code',
  'p.claude.modeCompteAide':
    'La connexion à Claude Code se fait avec un abonnement Claude (Pro, Max…), sur le site d’Anthropic. Universal Learn Academy ne voit jamais les identifiants.',
  'p.claude.modeCle': 'Une clé d’API Anthropic',
  'p.claude.modeCleAide':
    'Pour utiliser Claude sans abonnement : l’usage est facturé à la clé. Claude Code reste nécessaire.',
  'p.claude.aide':
    'Anthropic n’autorise pas une application tierce à proposer la connexion avec un compte claude.ai ni à conserver ses identifiants : la connexion par compte passe donc par Claude Code, chez Anthropic.',

  'p.assistant.titre': 'Assistant IA des quiz',
  'p.assistant.description':
    'Assistant qui répond pendant les quiz, corrige les réponses rédigées, rédige les bilans et génère les nouveaux quiz.',
  'p.assistant.nom.claude': 'Claude',
  'p.assistant.nom.codex': 'ChatGPT',
  'p.assistant.nom.gemini': 'Gemini',
  'p.assistant.aide.claude': 'Par Claude Code : un compte Claude ou une clé d’API Anthropic.',
  'p.assistant.aide.codex': 'Par Codex CLI, l’outil d’OpenAI : un compte ChatGPT ou une clé d’API OpenAI.',
  'p.assistant.aide.gemini': 'Par Gemini CLI, l’outil de Google : un compte Google ou une clé d’API Gemini.',
  'p.assistant.note': 'Les quiz font désormais appel à {nom}.',
  'p.assistant.pret': '{outil} trouvé (version {version}).',
  'p.assistant.absent': '{outil} est introuvable sur ce poste : l’installer depuis la carte de connexion ci-dessous.',
  'p.assistant.reglagesClaude':
    'Connexion, modèle et effort pour chaque usage : cartes « Connexion à Claude » et « Modèles de Claude et exécution du code ».',
  'p.assistant.reglagesAutre':
    'Connexion et modèle : carte « Connexion à {nom} ». L’effort choisi pour chaque usage dans « Modèles de Claude et exécution du code » s’applique aussi à ChatGPT ; Gemini garde le sien.',

  'p.admin.intervalle': 'Vérification automatique',
  'p.admin.intervalleNote': 'Vérification automatique réglée.',
  'p.admin.intervalleInconnu': 'Intervalle non prévu.',
  'p.admin.toutes.30': 'Toutes les 30 min',
  'p.admin.toutes.60': 'Toutes les heures',
  'p.admin.toutes.120': 'Toutes les 2 h',
  'p.admin.toutes.360': 'Toutes les 6 h',
  'p.admin.toutes.720': 'Toutes les 12 h',
  'p.admin.toutes.1440': 'Toutes les 24 h',
  'p.admin.verifier': 'Vérifier maintenant',
  'p.admin.jamaisVerifie': 'Première vérification dans une minute.',
  'p.admin.verifAucune': 'Vérifié à {heure} : aucune soumission reçue pour l’instant.',
  'p.admin.verifRecues': 'Vérifié à {heure} : {n} soumission(s) à traiter, dont {nouvelles} nouvelle(s).',
  'p.admin.verifErreur': 'Vérification de {heure} impossible : {erreur}',
  'p.admin.notifTitre': 'Soumissions reçues',
  'p.admin.notifUne': 'Nouvelle soumission : « {titre} ».',
  'p.admin.notifPlusieurs': '{n} nouvelles soumissions à traiter.',
  'p.admin.titre': 'Soumissions reçues',
  'p.admin.description':
    'Administration du catalogue : les cours soumis par les utilisateurs, à analyser puis accepter ou refuser.',
  'p.admin.aide':
    'Coller le jeton d’administration du service de soumission (le secret ADMIN_JETON du Worker). Il est essayé auprès du service, puis gardé chiffré sur ce poste.',
  'p.admin.exemple': 'Jeton d’administration',
  'p.admin.enregistrer': 'Enregistrer',
  'p.admin.retirer': 'Retirer le jeton',
  'p.admin.ouvrir': 'Ouvrir les soumissions reçues',
  'p.admin.actif': 'Jeton enregistré : les soumissions reçues de {service} se gèrent dans l’accueil.',
  'p.admin.enregistre': 'Jeton enregistré.',
  'p.admin.retire': 'Jeton retiré.',
  'p.admin.refuse': 'Jeton refusé par le service de soumission.',
  'p.admin.injoignable': 'Service de soumission injoignable : vérifier la connexion.',
  'p.admin.statut': 'Le service de soumission a répondu {statut}.',
  'p.preferees.titre': 'IA préférées',
  'p.preferees.description':
    'Ordre dans lequel les quiz font appel à vos IA connectées. Si la première ne répond pas, la suivante prend le relais.',
  'p.preferees.aide':
    'Faites glisser les blocs, ou utilisez ↑ et ↓. À chaque nouvelle demande, l’application vérifie les IA dans cet ordre et reprend la première disponible, même si une autre a pris le relais la fois précédente.',
  'p.preferees.principale': 'IA principale',
  'p.preferees.relais': 'Relais n° {n}',
  'p.preferees.monter': 'Monter {nom}',
  'p.preferees.descendre': 'Descendre {nom}',
  'p.preferees.note': '{nom} passe en premier.',

  'p.ia.installer': 'Installer {outil}',
  'p.ia.connecte': '{outil} est connecté.',
  'p.ia.connecteEmail': '{outil} est connecté avec le compte {email}.',
  'p.ia.connecteCleOutil': '{outil} est connecté avec une clé d’API enregistrée dans l’outil lui-même.',
  'p.ia.deconnecte': '{outil} n’est connecté à aucun compte.',
  'p.ia.deconnecterTitre': 'Déconnecter {outil} ?',
  'p.ia.noteDeconnecte': '{outil} est déconnecté.',
  'p.ia.verification': 'Vérification de {outil}…',
  'p.ia.modele': 'Modèle (vide : modèle par défaut du compte)',
  'p.ia.chemin': 'Chemin de {outil} (vide : recherche automatique)',
  'p.ia.cheminExemple': 'Recherche automatique : PATH, installation npm…',
  'p.ia.noteReglages': 'Réglages de {nom} enregistrés.',

  'p.ia.codex.titre': 'Connexion à ChatGPT',
  'p.ia.codex.description': 'Pour utiliser ChatGPT dans les quiz, à la place de Claude, par Codex CLI.',
  'p.ia.codex.absent':
    'Codex CLI n’est pas installé sur ce poste. Il s’installe avec Node.js : « npm install -g @openai/codex ».',
  'p.ia.codex.noteTerminal':
    'Un terminal s’est ouvert sur « codex login » : la connexion se fait dans le navigateur, sur le site d’OpenAI. Revenir ensuite ici et « Vérifier ».',
  'p.ia.codex.deconnecterTexte':
    'Codex CLI sera déconnecté sur ce poste, pour Universal Learn Academy comme pour les autres usages de Codex.',
  'p.ia.codex.modeCompte': 'Un compte ChatGPT, via Codex CLI',
  'p.ia.codex.modeCompteAide':
    'La connexion se fait avec un abonnement ChatGPT (Plus, Pro…), sur le site d’OpenAI. Universal Learn Academy ne voit jamais les identifiants.',
  'p.ia.codex.modeCle': 'Une clé d’API OpenAI',
  'p.ia.codex.modeCleAide': 'Sans abonnement : l’usage est facturé à la clé. Codex CLI reste nécessaire.',
  'p.ia.codex.cleLibelle': 'Clé d’API OpenAI',
  'p.ia.codex.cleAide':
    'La clé est vérifiée auprès d’OpenAI, puis chiffrée par le système ; elle ne quitte pas ce poste et n’est jamais réaffichée.',
  'p.ia.codex.creerCle': 'Créer une clé sur la plateforme OpenAI',
  'p.ia.codex.modeleExemple': 'gpt-…',
  'p.ia.codex.modeleAide':
    'Le même modèle sert à tous les usages ; l’effort de raisonnement suit celui de chaque usage.',
  'p.ia.codex.aide':
    'Comme pour Claude, la connexion par compte passe par l’outil officiel (Codex CLI, chez OpenAI) : Universal Learn Academy ne recueille ni identifiant ni jeton.',

  'p.ia.gemini.titre': 'Connexion à Gemini',
  'p.ia.gemini.description': 'Pour utiliser Gemini dans les quiz, à la place de Claude, par Gemini CLI.',
  'p.ia.gemini.absent':
    'Gemini CLI n’est pas installé sur ce poste. Il s’installe avec Node.js : « npm install -g @google/gemini-cli ».',
  'p.ia.gemini.noteTerminal':
    'Un terminal s’est ouvert sur Gemini CLI : choisir « Sign in with Google » et se connecter dans le navigateur, puis fermer le terminal, revenir ici et « Vérifier ».',
  'p.ia.gemini.deconnecterTexte':
    'Les identifiants de Gemini CLI sont effacés de ce poste, pour Universal Learn Academy comme pour les autres usages de Gemini CLI.',
  'p.ia.gemini.connecteVertex': 'Gemini CLI est configuré pour Vertex AI (Google Cloud).',
  'p.ia.gemini.modeCompte': 'Un compte Google, via Gemini CLI',
  'p.ia.gemini.modeCompteAide':
    'La connexion se fait avec un compte Google (offre gratuite ou abonnement Google AI), sur le site de Google. Universal Learn Academy ne voit jamais les identifiants.',
  'p.ia.gemini.modeCle': 'Une clé d’API Gemini',
  'p.ia.gemini.modeCleAide':
    'Clé créée dans Google AI Studio : l’usage est décompté sur la clé. Gemini CLI reste nécessaire.',
  'p.ia.gemini.cleLibelle': 'Clé d’API Gemini',
  'p.ia.gemini.cleAide':
    'La clé est vérifiée auprès de Google, puis chiffrée par le système ; elle ne quitte pas ce poste et n’est jamais réaffichée.',
  'p.ia.gemini.creerCle': 'Créer une clé dans Google AI Studio',
  'p.ia.gemini.modeleExemple': 'gemini-…',
  'p.ia.gemini.modeleAide': 'Le même modèle sert à tous les usages.',
  'p.ia.gemini.aide':
    'Comme pour Claude, la connexion par compte passe par l’outil officiel (Gemini CLI, chez Google) : Universal Learn Academy ne recueille ni identifiant ni jeton.',

  'p.modeles.titre': 'Modèles de Claude et exécution du code',
  'p.modeles.description':
    'Modèle et effort pour l’aide, la correction, l’évaluation et la génération de quiz ; langages exécutables dans les questions de code.',
  'p.modeles.lecture': 'Lecture des réglages du serveur local…',
  'p.modeles.cheminExemple': 'Recherche automatique : PATH, extension VS Code…',
  'p.modeles.modeleAria': 'Modèle · {usage}',
  'p.modeles.effortAria': 'Effort · {usage}',
  'p.modeles.autre': 'Autre…',
  'p.modeles.effort': 'effort {x}',
  'p.modeles.effortDefaut': 'effort par défaut',
  'p.modeles.tester': 'Tester',
  'p.modeles.test': 'Enregistrement et test…',
  'p.modeles.quota': 'Abonnement : {detail}',
  'p.modeles.quota5h': '{p} % de la fenêtre de 5 h',
  'p.modeles.quotaSemaine': '{p} % de la semaine',
  'p.modeles.claudeCode': 'Claude Code utilisé par les quiz',
  'p.modeles.trouve': 'Trouvé : version {version} ({executable})',
  'p.modeles.chemin': 'Chemin de l’exécutable (vide : recherche automatique)',
  'p.modeles.parUsage': 'Modèle pour chaque usage',
  'p.modeles.parUsageAide':
    'Avec un abonnement Pro, Sonnet, Opus et Haiku sont inclus ; Fable demande des crédits en plus. Opus donne les meilleures réponses mais consomme le quota plus vite ; l’effort règle le temps de réflexion. Avec une clé d’API, chaque appel est facturé.',
  'p.modeles.noteEnregistre': 'Réglages de Claude enregistrés.',
  'p.modeles.recharger': 'Recharger',
  'p.modeles.execution': 'Exécution du code des questions',
  'p.modeles.indisponible': 'indisponible',
  'p.modeles.usage.aide': 'Aide pendant le quiz',
  'p.modeles.usage.aide.aide': 'Conversation ouverte depuis une question, ou question libre sur le cours.',
  'p.modeles.usage.correction': 'Correction des questions ouvertes',
  'p.modeles.usage.correction.aide': 'Note (0, ½ ou 1) et commentaire sur une réponse rédigée.',
  'p.modeles.usage.evaluation': 'Évaluation détaillée',
  'p.modeles.usage.evaluation.aide': 'Bilan complet d’une tentative et conseils de révision.',
  'p.modeles.usage.generation': 'Génération de quiz',
  'p.modeles.usage.generation.aide': 'Écriture d’un nouveau quiz par Claude Code (plusieurs minutes).',
  'p.modeles.modele.sonnet': 'Sonnet (dernière version)',
  'p.modeles.modele.opus': 'Opus (dernière version)',
  'p.modeles.modele.haiku': 'Haiku (rapide, économe)',
  'p.modeles.modele.fable': 'Fable (demande des crédits en plus de Pro)',
  'p.modeles.modele.defaut': 'Modèle par défaut du compte',

  'p.profil.titre': 'Profil',
  'p.profil.description': 'Qui travaille sur ce poste : la progression s’écrit dans le dossier du profil actif.',
  'p.profil.aucunCursus': 'Aucun : cursus composé à la main',
  'p.profil.cursusOption': '{titre} ({n} cours)',
  'p.profil.noteChoisi': 'Profil « {nom} » choisi : recharger les pages ouvertes.',
  'p.profil.actif': 'Profil actif : la progression s’écrit dans son dossier.',
  'p.profil.cree': 'Créé le {date}.',
  'p.profil.aucun': 'Aucun profil : en créer un pour enregistrer la progression.',
  'p.profil.nouveau': 'Nouveau profil (nom d’utilisateur)',
  'p.profil.cursusExemple': 'Cursus exemple',
  'p.profil.telecharger': 'Télécharger les cours maintenant',
  'p.profil.ajouter': 'Ajouter',
  'p.profil.renommerLibelle': 'Renommer « {nom} »',
  'p.profil.renommer': 'Renommer',
  'p.profil.noteRenomme': 'Profil renommé.',
  'p.profil.aide':
    'Chaque profil a son dossier dans le dossier des données : son cursus (dossiers libres et cours), ses tentatives, ses TD, ses TP et son suivi. Le profil choisi est mémorisé sur ce poste ; l’accueil permet aussi d’en changer.',
  'p.profil.noteCree': 'Profil créé et choisi.',
  'p.profil.noteCreeCursus': 'Profil créé : cursus « {titre} » rangé ({n} cours).',
  'p.profil.noteCreeCursusTelechargement':
    'Profil créé : cursus « {titre} » rangé ({n} cours), téléchargement en cours (suivi sur l’accueil).',

  'p.donnees.titre': 'Dossier des données',
  'p.donnees.description': 'Le catalogue téléchargé (explore) et les dossiers des profils.',
  'p.donnees.modeDepot':
    'Dépôt git d’ula : outils et catalogue sont ceux du dépôt (git pull et git push synchronisent tout).',
  'p.donnees.modeInstalle': 'Outils livrés avec l’application, copiés dans {dossier}.',
  'p.donnees.modeInstalleVersion':
    'Outils livrés avec l’application (version du {date}, {n} fichiers), copiés dans {dossier}.',
  'p.donnees.modeDev': 'Développement : outils du dépôt de l’application.',
  'p.donnees.actuel': 'En ce moment :',
  'p.donnees.choisir': 'Choisir un autre dossier…',
  'p.donnees.noteDepot': 'Dépôt d’ula reconnu.',
  'p.donnees.noteChoisi': 'Dossier choisi.',
  'p.donnees.defaut': 'Dossier par défaut',
  'p.donnees.noteDefaut': 'Dossier par défaut : {dossier}',
  'p.donnees.ouvrir': 'Ouvrir le dossier des données',
  'p.donnees.deplacer': 'Déplacer…',
  'p.donnees.noteDeplacer':
    'Les données seront déplacées dans {dossier} au prochain démarrage : copiées, vérifiées, puis retirées du dossier actuel.',
  'p.donnees.aide':
    'Par défaut : {dossier}. « Choisir un autre dossier » change de dossier sans rien copier ; « Déplacer… » emporte les données. Les cours se téléchargent depuis le catalogue de l’accueil ; une mise à jour d’un cours ne touche jamais au travail rangé dans le dossier d’un profil.',

  'p.synchro.titre': 'Synchronisation',
  'p.synchro.description': 'Retrouver ses cours et sa progression d’un PC à l’autre.',
  'p.synchro.enCours': 'Synchronisation en cours…',
  'p.synchro.bientot': 'Première synchronisation dans quelques secondes.',
  'p.synchro.jamais': 'Aucune synchronisation depuis le lancement.',
  'p.synchro.bilanCommit': 'progression committée',
  'p.synchro.bilanRecus.un': '{n} fichier reçu',
  'p.synchro.bilanRecus.plusieurs': '{n} fichiers reçus',
  'p.synchro.bilanEnvoyes.un': '{n} commit envoyé',
  'p.synchro.bilanEnvoyes.plusieurs': '{n} commits envoyés',
  'p.synchro.synchronise': 'Synchronisé le {quand} : {bilan}.',
  'p.synchro.aJour': 'À jour le {quand}.',
  'p.synchro.horsLigne': '{message} ({quand}) Nouvel essai au prochain cycle.',
  'p.synchro.noteActive': 'Synchronisation automatique activée',
  'p.synchro.noteDesactive': 'Synchronisation automatique désactivée',
  'p.synchro.maintenant': 'Synchroniser maintenant',
  'p.synchro.pasDepot': 'Le dossier des données n’est pas un dépôt Git suivi.',
  'p.synchro.commentFaire':
    'Pour synchroniser les cours entre plusieurs PC, le dossier des données doit être un dépôt Git relié à un dépôt distant (GitHub…). Le lier depuis l’application arrive dans une prochaine version ; en attendant : git init dans le dossier des données, un fichier .gitignore avec la ligne explore/ (le catalogue se retélécharge), git remote add origin <adresse>, un premier commit et git push -u origin main ; l’application le reconnaît au prochain lancement.',
  'p.synchro.sansGit':
    'Git n’est pas installé sur ce poste (git-scm.com) : la synchronisation par un dépôt Git n’est pas disponible.',
  'p.synchro.copie': 'copie :',
  'p.synchro.ignores.un': 'Fichier de plus de 50 Mo laissé de côté : {liste}.',
  'p.synchro.ignores.plusieurs': 'Fichiers de plus de 50 Mo laissés de côté : {liste}.',
  'p.synchro.depot': 'Dépôt :',
  'p.synchro.branche': '(branche {branche} → {distant}, Git {git}).',
  'p.synchro.perimetreProgression':
    'Dépôt d’ula : seule la progression faite dans l’application (quiz_results, td_results, liens du cursus) est committée automatiquement ; les autres modifications attendent un commit fait à la main. Les commits déjà faits sont envoyés avec elle. Un conflit sur un autre fichier arrête la fusion : elle est à faire à la main (git pull).',
  'p.synchro.perimetreTout':
    'Tout ce qui est dans les dossiers des profils est committé, jamais le catalogue (explore). Un fichier modifié sur deux postes entre deux synchros garde ses deux versions (« nom (conflit …) »), sauf la progression, fusionnée.',
  'p.synchro.auto': 'Synchroniser automatiquement',
  'p.synchro.autoAide':
    'Au lancement, toutes les 30 minutes (même fenêtre fermée), au réveil du PC et à la fermeture de Universal Learn Academy.',
  'p.synchro.ouvrirDonnees': 'Ouvrir le dossier des données',
  'p.synchro.aide':
    'Git utilise les identifiants déjà enregistrés sur ce poste (Git Credential Manager, GitHub CLI, clé SSH) : l’application n’en demande ni n’en garde aucun. Un git pull fait à la main pendant que l’application tourne est repéré, et l’accueil se recharge.',

  'p.apropos.titre': 'À propos',
  'p.apropos.versionInstallee': 'Universal Learn Academy {version}, Electron {electron}, version installée.',
  'p.apropos.versionDev': 'Universal Learn Academy {version}, Electron {electron}, version de développement.',
  'p.apropos.parametres': 'Paramètres :',
  'p.apropos.journaux': 'Journaux (universal-learn-academy.log, et gels.log pour les blocages de l’application) :',
  'p.apropos.ouvrirJournal': 'Ouvrir le journal',
  'p.apropos.signaler': 'Signaler un problème',
  'p.apropos.signalerAide':
    'Ouvre sur GitHub une issue préremplie (version, système et, si vous le voulez, la fin du journal, sans jetons ni clés), à compléter puis valider.',
  'p.apropos.ouvrirParametres': 'Ouvrir le dossier des paramètres',
  'p.apropos.ouvrirJournaux': 'Ouvrir le dossier des journaux',
  'p.apropos.redemarrer': 'Redémarrer Universal Learn Academy',

  'p.redemarrage.texte': 'Ce changement s’applique au prochain démarrage de Universal Learn Academy.',
  'p.redemarrage.maintenant': 'Redémarrer maintenant',

  /* -- Paramétrage guidé --------------------------------------------------------- */
  'g.titreFenetre': 'Paramétrage guidé · Universal Learn Academy',
  'g.compteurDebut': '{n} étapes, environ 2 minutes',
  'g.compteur': 'Étape {i} sur {n}',
  'g.compteurFin': 'Terminé',
  'g.commencer': 'Commencer',
  'g.quitter': 'Quitter le guide',
  'g.ou': 'Plus tard :',

  'g.bienvenue.titre': 'Paramétrage guidé',
  'g.bienvenue.explication': 'Les réglages utiles, un par un, avec une courte explication.',
  'g.bienvenue.texte': 'Chaque choix s’applique dès qu’il est fait. Au programme :',
  'g.bienvenue.aide':
    'Rien n’est définitif : tout reste modifiable dans les paramètres (Ctrl+,). « Quitter le guide » garde les choix déjà faits.',

  'g.langue.titre': 'Langue',
  'g.langue.explication':
    'Langue des menus, des paramètres, de l’accueil et de la documentation. Les cours restent dans leur langue d’origine.',

  'g.profil.titre': 'Profil',
  'g.profil.explication':
    'Le profil range la progression : cursus, tentatives de quiz, TD et TP, dans un dossier à son nom.',
  'g.profil.nom': 'Nom du profil',
  'g.profil.nomAide':
    'Prérempli avec le nom de la session. Il devient le nom du dossier de l’espace : éviter les caractères spéciaux.',
  'g.profil.actif': 'Profil actif',
  'g.profil.existant':
    'Plusieurs personnes sur ce poste ? Chacune peut avoir son profil : ajout et renommage dans les paramètres.',
  'g.profil.noteChoisi': 'Profil « {nom} » choisi.',
  'g.profil.serveur':
    'Le serveur local ne répond pas encore : réessayer dans quelques secondes (Précédent puis Suivant), ou régler le profil plus tard.',

  'g.cursus.titre': 'Cursus de départ',
  'g.cursus.explication':
    'Un cursus exemple range d’un coup des cours du catalogue dans des dossiers (L1, L2…). D’autres cours s’ajoutent ensuite depuis l’accueil.',
  'g.cursus.nombre': '{n} cours',
  'g.cursus.aucun': 'Aucun',
  'g.cursus.aucunAide': 'Cursus composé ensuite à la main, cours par cours, depuis le catalogue de l’accueil.',
  'g.cursus.horsLigne':
    'Le catalogue en ligne ne répond pas : le profil sera créé sans cursus, à compléter plus tard depuis l’accueil.',
  'g.cursus.telechargerAide':
    'En arrière-plan, l’application reste utilisable. Sinon, chaque cours se télécharge à la première ouverture.',

  'g.claude.titre': 'Claude',
  'g.claude.explication':
    'Claude aide pendant les quiz, corrige les réponses rédigées et génère de nouveaux quiz. Les cours et les quiz marchent aussi sans lui.',
  'g.claude.absent':
    'Claude Code n’est pas installé : il est nécessaire dans les deux cas. Cette étape peut être reprise après l’installation.',
  'g.claude.connecte': 'Connecté ({compte}).',
  'g.claude.connecteSimple': 'Connecté.',
  'g.claude.cleOk': 'Une clé d’API est enregistrée.',
  'g.claude.facultatif': 'Étape facultative : « Suivant » sans rien changer convient très bien.',

  'g.echelle.titre': 'Taille de l’interface',
  'g.echelle.explication':
    'Agrandir ou réduire textes et boutons dans toutes les fenêtres. Le changement se voit tout de suite.',
  'g.echelle.aide':
    'Automatique convient à la plupart des écrans. Ctrl + et Ctrl − ajustent aussi, jusqu’à la fermeture.',

  'g.fenetre.titre': 'Fenêtre au lancement',
  'g.fenetre.explication': 'Où et à quelle taille la fenêtre des cours s’ouvre.',
  'g.fenetre.agrandieAide': 'Agrandie sur l’écran principal.',
  'g.fenetre.actuelle': 'Comme maintenant',
  'g.fenetre.actuelleAide':
    'Reprend la taille et la position actuelles de la fenêtre des cours (réglage fin dans les paramètres).',

  'g.arriere.titre': 'Fermeture de la fenêtre',
  'g.arriere.explication': 'Ce que fait la croix de la fenêtre des cours.',
  'g.arriere.garder': 'Garder en arrière-plan',
  'g.arriere.garderAide':
    'La fenêtre se cache ; l’icône près de l’horloge la rouvre aussitôt. Une génération de quiz va à son terme.',
  'g.arriere.quitter': 'Quitter l’application',
  'g.arriere.quitterAide': 'La croix ferme tout, comme une application classique.',

  'g.maj.titre': 'Mises à jour',
  'g.maj.explication': 'Les nouvelles versions apportent corrections et fonctions.',
  'g.maj.auto': 'Automatiques',
  'g.maj.autoAide': 'Téléchargées en arrière-plan, installées à la fermeture de l’application.',
  'g.maj.manuel': 'À la demande',
  'g.maj.manuelAide': 'Seulement par « Rechercher maintenant » dans les paramètres.',
  'g.maj.dev': 'Version de développement : les mises à jour ne la concernent pas.',

  'g.raccourcis.titre': 'Raccourcis',
  'g.raccourcis.explication': 'Pour ouvrir l’application depuis le Bureau ou le menu des applications.',
  'g.raccourcis.present': 'Raccourci présent.',
  'g.raccourcis.absent': 'Pas de raccourci.',
  'g.raccourcis.aReparer': 'Raccourci à réparer ou à remplacer (détails dans les paramètres).',
  'g.raccourcis.creer': 'Créer',
  'g.raccourcis.aide': 'Un raccourci dans un autre dossier se crée dans les paramètres.',

  'g.donnees.titre': 'Dossier des données',
  'g.donnees.explication': 'Où sont rangés les cours téléchargés et les espaces des profils.',
  'g.donnees.aide':
    'Le dossier par défaut convient dans la plupart des cas. Un dossier déjà synchronisé (OneDrive, Google Drive…) ou un dépôt Git permet de retrouver son travail sur un autre PC. Le changement s’applique au redémarrage.',

  'g.synchro.titre': 'Synchronisation',
  'g.synchro.explication':
    'Le dossier des données est un dépôt Git relié à un dépôt distant : l’application peut le synchroniser seule.',
  'g.synchro.oui': 'Synchroniser automatiquement',
  'g.synchro.non': 'Synchroniser à la main',
  'g.synchro.nonAide': 'Par le bouton nuage de la barre des pages, ou git pull et git push.',

  'g.fin.titre': 'C’est prêt',
  'g.fin.explication': 'Voici les réglages retenus. Tout reste modifiable dans les paramètres.',
  'g.fin.parametres': 'Ouvrir les paramètres',
  'g.fin.documentation': 'Lire la documentation',

  /* -- Documentation -------------------------------------------------------------- */
  'd.titreFenetre': 'Documentation · Universal Learn Academy',
  'd.titre': 'Documentation',
  'd.sommaire': 'Sommaire',
  'd.rechercher': 'Rechercher dans la documentation',
  'd.rechercherIndice': 'Rechercher… (Ctrl+F)',
  'd.guide': 'Paramétrage guidé',
  'd.appelTitre': 'Régler l’application en deux minutes',
  'd.appelTexte': 'Le paramétrage guidé présente les choix un par un : langue, profil, Claude, affichage, raccourcis…',
  'd.appelBouton': 'Commencer',
  'd.surPage': 'Sur cette page',
  'd.resultats': 'Résultats pour « {texte} »',
  'd.aucunResultat': 'Aucune page ne contient ces mots.',

  /* -- Processus principal ---------------------------------------------------------- */
  'm.preparation.titre': 'Préparation des outils…',
  'm.preparation.texte': 'Copie des outils de cette version dans le dossier local.',
  'm.preparation.fichiers': '{fait} fichiers sur {total}',
  'm.deplacement.titre': 'Déplacement des données…',
  'm.deplacement.texte': 'Copie et vérification du dossier des données dans {cible}.',
  'm.deplacement.choisir': 'Déplacer les données vers…',
  'm.deplacement.echec':
    'Le dossier des données n’a pas pu être déplacé de {source} vers {cible}. Rien n’a été effacé : l’application continue d’utiliser {source}.',
  'm.deplacement.ancienRestant':
    'Les données ont été déplacées, mais l’ancien dossier n’a pas pu être entièrement supprimé : {dossier}. Il peut être effacé à la main.',
  'm.deplacement.raison.source-introuvable': 'Le dossier des données actuel est introuvable.',
  'm.deplacement.raison.cible-manquante': 'Aucun dossier de destination.',
  'm.deplacement.raison.cible-dans-source': 'La destination est à l’intérieur du dossier des données actuel.',
  'm.deplacement.raison.source-dans-cible': 'Le dossier des données actuel est à l’intérieur de la destination.',
  'm.deplacement.raison.cible-non-vide': 'Le dossier de destination n’est pas vide : {cible}',
  'm.deplacement.raison.verification': 'La copie ne correspond pas à l’original (fichiers ou tailles différents).',
  'm.deplacement.raison.copie': 'La copie a échoué.',
  'm.donnees.titre': 'Dossier des données',
  'm.donnees.detail':
    'Choisir le dossier des données (celui qui contient explore et les dossiers des profils), ou revenir au dossier par défaut ({dossier}).',
  'm.donnees.choisir': 'Choisir un dossier…',
  'm.donnees.defaut': 'Dossier par défaut',
  'm.donnees.quitter': 'Quitter',
  'm.serveurMuet': 'Le serveur local ne répond pas (il démarre avec la fenêtre des cours).',
  'm.serveurErreur': 'Erreur {statut} du serveur local.',
  'm.donnees.introuvable': 'Le dossier des données est introuvable : {dossier}',
  'm.maj.titre': 'Universal Learn Academy {version} est prête',
  'm.maj.texte':
    'Elle s’installera à la fermeture de l’application (icône de la zone de notification › Quitter), ou tout de suite : Paramètres › Mises à jour › Redémarrer et installer.',
  'm.maj.texteManuel': 'Pour l’installer : Paramètres › Mises à jour › Redémarrer et installer.',
  'm.maj.titreDisponible': 'Universal Learn Academy {version} est disponible',
  'm.maj.texteDisponible': 'Pour la télécharger : Paramètres › Mises à jour › Télécharger.',
  'm.icone.ouvrir': 'Ouvrir {nom}',
  'm.icone.installer': 'Redémarrer et installer la version {version}',
  'm.icone.maj': 'Rechercher les mises à jour',
  'm.icone.documentation': 'Documentation',
  'm.icone.quitter': 'Quitter {nom}',
  'm.bulle.titre': '{nom} reste ouvert en arrière-plan',
  'm.bulle.texte':
    'Il se rouvre aussitôt depuis son icône, en bas à droite de l’écran. Pour le quitter : clic droit sur l’icône, puis Quitter.',

  /* -- Erreurs et signalement (2.14.0) ------------------------------------------------- */
  'm.erreur.ok': 'OK',
  'm.erreur.copier': 'Copier les détails',
  'm.erreur.journal': 'Ouvrir le journal',
  'm.erreur.inconnue': 'Une erreur est survenue.',
  'm.erreur.imprevue': 'Universal Learn Academy a rencontré une erreur inattendue.',
  'm.erreur.imprevueAide':
    'Vous pouvez continuer à travailler. Si le problème revient, utilisez « Signaler un problème » (Paramètres › À propos, ou menu Aide) : la fin du journal peut y être jointe.',
  'm.erreur.preparation': 'Les outils de cette version n’ont pas pu être préparés.',
  'm.erreur.preparationAide':
    'Vérifiez qu’il reste de la place sur le disque et qu’aucun autre programme n’utilise le dossier local de l’application, puis relancez-la.',
  'm.erreur.outilsIntrouvables':
    'Les outils livrés avec l’application sont introuvables. Réinstallez la dernière version depuis la page des releases.',
  'm.erreur.outils': 'Le programme des cours n’a pas pu démarrer.',
  'm.erreur.outilsAide':
    'Relancez l’application. Si le problème revient, réinstallez la dernière version depuis la page des releases, ou signalez le problème.',
  'm.signaler.titre': 'Signaler un problème',
  'm.signaler.message': 'Signaler un problème sur GitHub',
  'm.signaler.detail':
    'Le navigateur va ouvrir une issue préremplie sur le dépôt public d’Universal Learn Academy, avec la version de l’application et du système. Décrivez ce qui s’est passé, puis validez sur GitHub (un compte GitHub est nécessaire). Rien n’est envoyé avant.',
  'm.signaler.joindre': 'Joindre la fin du journal (sans jetons ni clés)',
  'm.signaler.ouvrir': 'Ouvrir GitHub',
  'm.signaler.annuler': 'Annuler',

  /* -- Synchronisation ---------------------------------------------------------------- */
  's.pasDistant': 'Pas de dépôt distant.',
  's.dejaAJour': 'Déjà à jour.',
  's.remise': 'Synchro remise à plus tard : {raison}.',
  's.raison.sansGit': 'Git n’est pas installé sur ce poste.',
  's.raison.pasDepot': 'Le dossier des données n’est pas un dépôt Git.',
  's.raison.pasRacine': 'Le dossier des données n’est pas la racine d’un dépôt Git.',
  's.raison.detachee': 'Le dépôt n’est sur aucune branche (HEAD détachée).',
  's.raison.sansSuivi': 'La branche {branche} ne suit aucune branche d’un dépôt distant.',
  's.encours.commande': 'une commande Git est en cours',
  's.encours.fusion': 'une fusion est à terminer',
  's.encours.rebase': 'un rebase est à terminer',
  's.encours.cherryPick': 'un cherry-pick est à terminer',
  's.encours.revert': 'un revert est à terminer',
  's.regle.supprimeDeuxCotes': 'supprimé des deux côtés',
  's.regle.supprimeIci': 'supprimé ici, modifié sur l’autre poste : gardé',
  's.regle.supprimeAutre': 'supprimé sur l’autre poste, modifié ici : gardé',
  's.regle.ateliers': 'ateliers fusionnés, le plus récent de chacun',
  's.regle.tentativeAutre': 'tentative la plus récente (autre poste)',
  's.regle.tentativeIci': 'tentative la plus récente (ce poste)',
  's.regle.deuxGardees': 'les deux gardées',
  's.etape.lecture': 'Lecture de l’état du dépôt',
  's.etape.ajout': 'Ajout des fichiers',
  's.etape.commit': 'Commit de la progression',
  's.etape.finFusion': 'Fin de la fusion',
  's.etape.reception': 'Réception',
  's.etape.envoi': 'Envoi',
  's.erreur.delai': '{quoi} : le dépôt distant ne répond pas.',
  's.erreur.acces':
    '{quoi} : le dépôt distant refuse l’accès. Lancer une fois « git pull » à la main pour se reconnecter ({ligne}).',
  's.erreur.reseau': '{quoi} : pas de connexion au dépôt distant.',
  's.erreur.code': 'échec de git (code {code})',
  's.erreur.identite':
    'Git ne connaît pas l’auteur des commits sur ce poste : git config --global user.name "…" puis user.email "…", une fois.',
  's.erreur.stash':
    'Les modifications en cours n’ont pas pu être réappliquées après la fusion : elles sont dans « git stash list ».',
  's.erreur.conflitHors.un':
    'Conflit sur {n} fichier hors progression ({liste}) : fusion à faire à la main (git pull).',
  's.erreur.conflitHors.plusieurs':
    'Conflit sur {n} fichiers hors progression ({liste}) : fusion à faire à la main (git pull).',
  's.erreur.fusion': 'Fusion impossible. À faire à la main (git pull).',
  's.erreur.fusionLigne': 'Fusion impossible : {ligne}. À faire à la main (git pull).',
  's.erreur.comparaison': 'Comparaison avec la branche distante impossible.',
  's.notif.conflitTitre': 'Synchronisation : conflit résolu',
  's.notif.conflitTexte.un': '{n} fichier modifié sur deux postes : les deux versions sont gardées ({liste}).',
  's.notif.conflitTexte.plusieurs': '{n} fichiers modifiés sur deux postes : les deux versions sont gardées ({liste}).',
  's.notif.impossible': 'Synchronisation impossible',
  's.proposition.titre': 'Synchroniser automatiquement les cours ?',
  's.proposition.sousTitre': 'Pour retrouver cours et progression d’un PC à l’autre.',
  's.proposition.depot':
    'Le dossier des données est un dépôt Git relié à {depot}. Universal Learn Academy peut le synchroniser sans intervention :',
  's.proposition.lancement': 'au lancement',
  's.proposition.intervalle': 'toutes les 30 minutes, même fenêtre fermée',
  's.proposition.reveil': 'au réveil du PC',
  's.proposition.fermeture': 'à la fermeture de l’application',
  's.proposition.perimetreProgression':
    'Dépôt d’ula : seule la progression faite dans l’application (quiz, TD, cursus) est committée automatiquement. Les autres modifications attendent un commit fait à la main.',
  's.proposition.perimetreTout':
    'Tout ce qui est rangé dans les dossiers des profils est committé ; le catalogue (explore) ne l’est jamais.',
  's.proposition.aide': 'Modifiable à tout moment dans Paramètres › Synchronisation.',
  's.proposition.non': 'Non merci',
  's.proposition.plusTard': 'Plus tard',
  's.proposition.activer': 'Activer',

  /* -- Claude, raccourcis, mises à jour ------------------------------------------------ */
  'c.cleRefusee': 'Anthropic refuse cette clé (invalide ou révoquée).',
  'c.verificationStatut': 'Vérification impossible (réponse {statut} d’Anthropic).',
  'c.verificationReseau': 'Vérification impossible : pas de connexion à Anthropic.',
  'c.pasUneCle': 'Ce n’est pas une clé d’API Anthropic (elle commence par « sk-ant- »).',
  'c.sansTrousseau':
    'Le système ne peut pas chiffrer la clé (aucun trousseau disponible) : elle n’est pas enregistrée.',
  'c.absent': 'Claude Code n’est pas installé sur ce poste.',
  'c.sansTerminal': 'Aucun terminal trouvé : lancer « claude auth login » dans un terminal.',
  'c.deconnexionEchec': 'La déconnexion a échoué.',
  'ia.inconnu': 'Assistant inconnu.',
  'ia.cleRefusee': '{editeur} refuse cette clé (invalide ou révoquée).',
  'ia.verificationStatut': 'Vérification impossible (réponse {statut} de {editeur}).',
  'ia.verificationReseau': 'Vérification impossible : pas de connexion à {editeur}.',
  'ia.pasUneCle.codex': 'Ce n’est pas une clé d’API OpenAI (elle commence par « sk- »).',
  'ia.pasUneCle.gemini':
    'Ce n’est pas une clé d’API Gemini (une suite d’au moins 30 lettres et chiffres, souvent « AIza… »).',
  'r.inconnu': 'Emplacement de raccourci inconnu.',
  'r.ecriture': 'Le raccourci n’a pas pu être écrit dans {dossier}.',
  'r.verification': 'Le raccourci a été écrit, mais il n’ouvre pas l’application.',
  'r.choisirTitre': 'Dossier où créer le raccourci Universal Learn Academy',
  'u.aucuneVersion': 'aucune version publiée n’a été trouvée sur GitHub (dépôt privé ou aucune release).',
  'u.refus': 'GitHub refuse l’accès aux releases (jeton invalide ou sans droit de lecture).',
  'u.connexion': 'connexion à GitHub impossible.',
  'u.seulementInstallee': 'Les mises à jour ne concernent que la version installée de l’application.',
  'u.appImage': 'Les mises à jour automatiques sous Linux demandent la version AppImage.',
};

/** Clé d'un texte de l'hôte. */
export type CleTexte = keyof typeof fr;

/** Clé d'un texte au pluriel, sans « .un » ni « .plusieurs » (tn()). */
export type ClePluriel = CleTexte extends infer K ? (K extends `${infer Base}.un` ? Base : never) : never;

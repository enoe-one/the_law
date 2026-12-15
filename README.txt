SITE THE LAW (empire) : https://enoe-one.github.io/the_law/    |    Capital City : https://enoe-one.github.io/capital-city/

=== CE QUI EXISTE ===
Pages publiques : accueil, histoire, gouvernement, lois, Capital City, fort des villageois, actualités, services (Craftstor, Aéroport du Grand Canal), recrutement, confidentialité.
Liens directs : site de l'ONU (https://mrmarchtin.github.io/Site-de-l-ONU), site de Capital City, boutique, aéroport.

COMPTES ET RÔLES (4 niveaux)
- Membre (tout compte avec email vérifié + pseudo Minecraft) : espace membres, canaux #Général et #Annonces (lecture), documents internes "membres", candidatures, suivi de statut + message du staff, suppression de son compte.
- Diplomate : + canal privé #Diplomatie (avec l'état-major) + documents "diplomatie".
- Grand général (état-major) : + espace staff (candidatures, notes, message au candidat, export CSV ; comptes : recherche, suspension, nommer/retirer des diplomates ; actualités ; documents ; journal), canal #État-major, écriture dans #Annonces, modération des messages.
- Empereur (admin complet) : + réglages du site (recrutement, postes, bandeau), nomination des généraux et des empereurs, canal #Empereurs, documents "empereurs", sauvegarde JSON, suppression de candidatures.
Le premier empereur (Enoe.pro@gmail.com) est reconnu automatiquement à sa première connexion avec cet email VÉRIFIÉ (règle Firestore). Pour le second empereur : soit ajoute son email dans firestore.rules (fonction emailEmpereur), soit nomme-le depuis Comptes et rôles.

=== À FAIRE UNE FOIS : ACTIVER LES COMPTES (Firebase, offre gratuite Spark) ===
1. Authentication > Sign-in method : active "Adresse e-mail/Mot de passe" et "Google".
2. Authentication > Settings > Domaines autorisés : ajoute  enoe-one.github.io  (sans https:// ni chemin).
3. Firestore Database : base en MODE PRODUCTION, région européenne.
4. Firestore > Règles : colle TOUT le contenu de firestore.rules (fichier fourni À PART, il contient ton email : ne le mets pas sur GitHub) puis Publier.
5. Paramètres du projet > Vos applications > Web : copie apiKey, authDomain, projectId, appId dans config.js (THELAW.firebase). config.js est le seul fichier de réglages : garde ta version lors des mises à jour.
6. Va sur le site > Connexion > "Continuer avec Google" avec Enoe.pro@gmail.com (ou crée un compte avec cet email et vérifie-le) : tu deviens empereur automatiquement. Ouvre ensuite Mon espace > Espace staff.
7. Conseil : Google Cloud Console > API et services > Identifiants > restreins la clé d'API aux référents HTTP : enoe-one.github.io/*

=== GITHUB ET LA CLÉ FIREBASE ===
- La clé "apiKey" d'un site web Firebase n'est PAS secrète : config.js peut être publié sur GitHub.
- Ce qui protège les données : les règles Firestore PUBLIÉES dans la console, les domaines autorisés et la restriction de clé.
- NE JAMAIS publier : fichier "service account" (.json), clé privée Admin SDK, webhook Discord, firestore.rules (email des admins).

=== MISE EN LIGNE / MISE À JOUR (GitHub Pages) ===
Envoie le contenu de ce dossier à la racine du dépôt "the_law" (sans écraser config.js une fois rempli). Quelques minutes après, le site est à jour.

=== VIE DU SITE ===
- Questions du recrutement : haut de recrutement.js. Canaux et niveaux de documents : haut de fb.js (CANAUX, NIVEAUX) ; si tu en ajoutes, mets aussi à jour firestore.rules.
- Documents internes : Espace staff > Documents. Annonces aux membres : canal #Annonces.
- Supprimer un compte : le joueur le fait seul dans Mon espace (s'il n'a aucun rôle). Sinon : Authentication > Users, puis Firestore (users/{uid}, candidatures de ce uid, notesStaff).
- Images : img/capitale/, img/fort/, img/skins/.

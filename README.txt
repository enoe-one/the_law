SITE THE LAW (empire) : https://enoe-one.github.io/the_law/
Lié au site Capital City : https://enoe-one.github.io/capital-city/

=== CONTENU ===
Pages publiques : accueil, histoire (chronique), gouvernement, lois (+ tomes), Capital City, fort des villageois, actualités, services (boutique officielle et aéroport, liens dans build : services.html), recrutement, confidentialité.
Comptes : connexion.html (email + Google, email de vérification), espace.html (profil, mes candidatures, retirer une candidature, supprimer mon compte).
Espace staff (admin.html) : candidatures (filtres, statistiques, notes privées, export CSV), comptes (suspendre, nommer/retirer du staff),
actualités (publier / dépublier / supprimer), réglages (recrutement ouvert/fermé, postes ouverts/fermés, bandeau d'annonce sur tout le site), journal des actions du staff.
Qui peut quoi : tout membre connecté gère son profil et ses candidatures ; le staff (général ou empereur) traite candidatures, comptes, actualités, réglages ; seuls les empereurs nomment ou retirent le staff.

=== MISE EN LIGNE / MISE À JOUR (GitHub Pages) ===
Envoie le contenu de ce dossier à la racine du dépôt "the_law" (pas le dossier lui-même). Quelques minutes après, https://enoe-one.github.io/the_law/ est à jour.
Réglages (IP, Discord, version, lien Capital City, Firebase) : haut de site.js.

=== FIREBASE (offre gratuite Spark) : À FAIRE UNE FOIS ===
1. Authentication > Sign-in method : active "Adresse e-mail/Mot de passe" et "Google".
2. Authentication > Settings > Domaines autorisés : ajoute  enoe-one.github.io  (sans https:// ni chemin).
3. Firestore Database : base en MODE PRODUCTION, région européenne.
4. Firestore > Règles : colle TOUT le contenu de firestore.rules puis Publier. (À refaire à chaque mise à jour des règles : cette version en contient de nouvelles.)
5. Paramètres du projet > Vos applications > Web : copie apiKey, authDomain, projectId, appId dans site.js (THELAW.firebase).
6. Crée ton compte sur le site, vérifie ton email. Puis premier empereur : Authentication > Users > copie ton "User UID" ;
   Firestore > Démarrer une collection "staff" > ID du document = ton UID, champ role (texte) = empereur. Les autres membres se nomment depuis admin.html > Comptes.
7. Conseil : Google Cloud Console > API et services > Identifiants > restreins la clé d'API aux référents HTTP : enoe-one.github.io/*
Tant que Firebase n'est pas configuré, le recrutement propose de copier la candidature pour un ticket Discord.

=== GITHUB ET LA CLÉ FIREBASE ===
- La clé "apiKey" d'un site web Firebase n'est PAS secrète : tu peux publier site.js sur GitHub.
- Ce qui protège les données : les règles Firestore PUBLIÉES dans la console (le fichier firestore.rules n'est qu'une copie), les domaines autorisés et la restriction de clé.
- NE JAMAIS publier : fichier "service account" (.json), clé privée Admin SDK, webhook Discord.

=== VIE DU SITE ===
- Questions du recrutement : haut de recrutement.js (POSTES et COMMUNES).
- Histoire, gouvernement, lois : textes dans les pages .html (ou demande-moi de les mettre à jour).
- Supprimer un compte à la demande d'un joueur : il peut le faire seul dans Mon espace. Sinon : Authentication > Users (supprimer), puis Firestore : users/{uid}, candidatures dont l'ID commence par son uid, notesStaff correspondantes.
- Images : img/capitale/ (Capital City), img/fort/ (fort des villageois), img/skins/.

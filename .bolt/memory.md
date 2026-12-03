# Project memory

## Product intent & audience

- App d'simulation moteur : compte-tours interactif avec son de moteur, bibliothèque de 41 moteurs (recherche, filtres par catégorie, favoris, écoute), réglages (audio, rapports, calibration, connexion capteurs).
- Modes d'utilisation : connexion à des capteurs réels ou « mode démo » sans capteurs (moteur virtuel qui accélère, passe les rapports, revient au ralenti).
- Public visé : passionnés d'automobile, priorité desktop responsive tout en conservant le mobile.

## Brand personality & voice

- Univers sportif/automobile ; ton de réponse direct et concret, en français.

## Visual design & UX direction

- Layout desktop : compte-tours à gauche (~520 px max) et panneau de contrôle à droite (statut audio/turbo/accélérateur, fiche moteur, Démarrer/Arrêter, mode démo) ; mobile empilé conservé.
- Nouveau : courbe de puissance/couple (ch / Nm) sous les commandes, calculée depuis le caractère du moteur, avec affichage des sommets (« 730 ch @ 8k ») — change selon le moteur sélectionné.
- Bibliothèque : grille responsive de cartes (3/2/1 colonnes), recherche centrée, filtres, bouton d'écoute et favoris.
- Réglages : deux colonnes desktop, largeur max centrée.
- Typographie : Barlow Condensed pour les chiffres du compte-tours (look sportif).

## Decisions, constraints & rationale

- Stack : Expo (build web vérifié, typecheck sans erreur).
- Crash initial corrigé (mauvais import d'un composant d'illustration).
- Synthèse sonore par moteur : 44 valeurs en base (par moteur, par famille) — pulsation cylindre par cylindre selon la fréquence d'allumage, saturation par famille (muscle cars sales, Ferrari/Porsche propres, diesel rugueux), formant d'échappement (V8 ~130 Hz, F1 ~560 Hz, W16 grave).
- Consigne forte : sons vraiment différenciés par moteur ; toute évolution audio doit préserver cette identité.
- Ajouts de réalisme (build vérifié) :
  - **Son de passage de rapport** : « clunk » mécanique + souffle de décompression à chaque rapport du mode démo, caractère variable par famille (lourd/sourd sur V8 US, sec sur les sportives).
  - **Limiteur de régime** : coupures par à-coups (« brp-brp ») en zone rouge à fond, avec détonation admission ; turbo plus agressif.
  - **Ralenti instable** : ondulation irrégulière du régime au ralenti, cadence selon la cylindrée ; disparaît à l'accélération.
  - **Bruit d'admission** : souffle d'air proportionnel à l'accélérateur et à la gourmandise du moteur.

## Open questions & assumptions

- Mécanisme exact de connexion capteurs non documenté (Bluetooth ? autre ?).
- Catégories de moteurs et persistance des favoris à confirmer.
# HedgehogStore

Site statique + fonctions Vercel (dossier `api/`). Paiement Mobile Money via Flutterwave.

Prix : `config.js` (affichage) et `api/_catalog.js` (montants réellement facturés). Gardez-les identiques.

Vercel : preset "Other", sans commande de build. Variable d'environnement obligatoire : `FLW_SECRET_KEY` (jamais dans le code ni sur GitHub). Redéployer après l'avoir ajoutée.

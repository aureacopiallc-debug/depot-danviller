# Dépôt de Danviller

Commandes au fournil, invendus du soir et contrôle de caisse pour le
dépôt de pain. Une page, un code par vendeuse, aucun compte à créer.

## Le principe

Chaque jour, la boutique commande pour le lendemain, en deux créneaux :
livraison du matin, livraison de l'après-midi. La commande part sur
WhatsApp ou Telegram d'un appui, déjà rédigée.

Le soir, la vendeuse compte ce qui reste. L'application en déduit ce qui
a été vendu et la recette que la caisse devrait afficher. L'écart entre
cette recette et la caisse réelle est le contrôle.

## Rôles et circuit (janvier 2027)

- **Vente** (Danviller) : Commander, Réception, Le soir, Bilan.
- **Production** (fournil de Longuyon : Annaëlle pâtisserie, Christophe boulangerie-viennoiserie, Noah tourier) : onglet Fournil, rapport filtrable par poste (Boulangerie, Viennoiserie, Pâtisserie + gâteaux), chargement en lecture seule.
- **Livreur** (Ludovic) : onglet Fournil, coche et valide le chargement du matin.
- **Direction** : tout, et peut corriger après validation.

Heures limites réglables (Équipe) : pain avant 12 h et pâtisserie avant 19 h la veille ; gâteaux 48 h à l'avance. Passé l'heure, la commande se ferme pour la vente.

Le livré = réception validée à Danviller, sinon chargement validé au fournil, sinon commande. C'est la base de la facture Adrien Tarnus → Margot Tarnus.

## Données

Collections Firestore, partagées avec le Cahier du Labo :

- `depot_acces` — `nom`, `code`, `role` (`direction` ou `vente`), `ordre`
- `depot_produits` — `nom`, `prix`, `ordre`, `nature` (pain, patisserie, gateau : décide la commande), `poste` (boulangerie, viennoiserie, patisserie : décide qui produit), `cible`
- `depot_jours/<date>` — `d`, `cmd_pain`, `cmd_patis`, `cmd_gateau`, `charge`, `livre`,
  `invendu` (chacun une table produit → quantité), `note_gateau`, `caisse`,
  `envoi_*` (heure d'envoi), `livraison` et `reception` ({par, h})
- `depot_reglages/general` — `telWa`, `nomDepot`

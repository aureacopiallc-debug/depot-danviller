# Ajouts au Dépôt de Danviller — ouverture de Margot Tarnus le 04/01/2027

Décidé avec Adrien le 25/12/2026 : la Société Adrien Tarnus (fournil de Longuyon) **facture le livré** à la SAS Margot Tarnus (dépôt de Danviller), à un **pourcentage global** du prix de vente (taux à valider avec Charlotte, NBCA).

## Avant le 4 janvier (indispensable)

> Points 1 à 3 codés et testés le 25/12/2026 (bon de livraison chargement + réception, gâteaux 48 h, écran Fournil). Heures limites : pain avant 12 h, pâtisserie avant 19 h, la veille ; livreur : Ludo, chaque matin.

1. **Bon de livraison validé à la réception.** Aujourd'hui, le « livré » vaut la commande sauf correction. Comme on facture le livré, la vendeuse de Danviller confirme chaque livraison (produit par produit, écarts possibles) et le livreur de Longuyon signe d'un code. Le bon validé est la seule base de la facture.
2. **Gâteaux à 48 h.** Troisième nature de produit, « gâteau », commandable seulement pour J+2 et au-delà, avec une date de retrait. Une commande de gâteau à moins de 48 h est refusée avec un message clair.
3. **Rapport de production pour Longuyon.** Vue « Fournil » (rôle production) : pour demain, total par produit (pain du matin, pâtisserie), et pour après-demain les gâteaux. Imprimable, et envoyé automatiquement au groupe du fournil à l'heure limite de commande.
4. **Feuille de livraison.** Ce qui part de Longuyon, par tournée (matin / après-midi), à cocher au chargement — elle devient le bon de livraison de l'étape 1.
5. **Reports distincts des invendus.** Le soir, chaque produit restant est classé : invendu (perte), reporté au lendemain (revendu), donné ou cassé. Le report réduit la commande du lendemain et n'est pas compté deux fois dans la recette attendue.
6. **Saisie de la caisse Flatpay du soir** (montant du Z) dans « Le soir », pour l'écart recette attendue / caisse réelle — et alerte à Adrien si l'écart dépasse un seuil (par ex. 5 % ou 20 €) ou penche du même côté trois jours de suite.

## Dans le mois de janvier (pour la compta)

7. **Prix de cession** dans les réglages : taux global (%) appliqué au prix de vente de chaque produit ; historique des taux avec date d'effet.
8. **Relevé hebdomadaire de facturation** : du lundi au dimanche, quantités livrées validées × prix × taux = montant HT, TVA 5,5 % (pâtisserie : vérifier le taux selon le produit). Export CSV/PDF repris par l'agent compta d'Adrien Tarnus pour créer la facture Pennylane à Margot Tarnus.
9. **Verrouillage** : une semaine facturée ne se modifie plus (toute correction passe par un avoir), pour que facture et livraisons restent identiques.
10. **Traçabilité** : chaque saisie garde qui l'a faite et à quelle heure (commande, livraison, invendus, caisse).

## Contrôles faits par Jarvis chaque semaine

- Livraisons validées = lignes de la facture Adrien Tarnus → Margot Tarnus.
- Facture reçue dans le Pennylane de Margot Tarnus = facture émise.
- Virement de Margot Tarnus reçu sur le compte d'Adrien Tarnus (vérifié sur la banque, pas seulement dans Pennylane).
- Recette attendue vs caisse Flatpay de Danviller, cumul de la semaine.

## Catalogue (25/12/2026)

Repris de la caisse Flatpay de Longuyon (`catalogue_flatpay_longuyon_2026-12-25.csv`) : **94 produits en base** (26 fiches de septembre mises à jour, 68 ajoutées) — pains 28, viennoiseries 21, pâtisserie 26 (éclairs gardés par parfum), snacking 16, gâteaux 3. Exclus : prix libres, anti-gaspi, lot 3+1, sac, formules/menus, photo alimentaire, gâteau sur devis, boissons, Noël.
- **Snacking** : fabriqué à Longuyon, commandé la veille **avant 12 h** avec le pain ; poste « Snacking » dans le rapport du fournil.
- **Poste « Fait à Danviller »** : pour ce qui sera produit sur place plus tard. Le produit reste dans la commande, le soir, la recette attendue et le bilan, mais sort du rapport du fournil, du chargement, de la réception — donc de la facture intragroupe. Il suffit de changer le poste dans l'onglet Produits.
- **Grandes tartes** (tarte citron meringuée, flan entier, tarte aux pommes, tarte aux fruits, tropézienne entière) : **48 h** comme les gâteaux (Adrien, 25/12).
- **Gâteau urgent < 48 h** : seulement si Danviller appelle et que Longuyon accepte. Saisi par la production (ou la direction) dans l'écran Fournil, pour aujourd'hui ou demain ; tracé dans les précisions gâteaux « URGENT … validé par [nom] à [heure] ». Les vendeuses ne peuvent pas passer outre les 48 h.
- **Boissons, sachets, emballages** : stock propre de Danviller, hors application. En cas de dépannage, Longuyon fournit et établit une **facture à part** (Pennylane Adrien Tarnus → Margot Tarnus), en plus du relevé hebdomadaire des livraisons.
- 3 merveilleux de septembre (hors caisse Flatpay) : gardés, à juger en réel.

## Questions encore ouvertes

- Taux de cession (Charlotte).
- Les gâteaux sur commande d'un client particulier passent-ils aussi par l'application (nom du client, acompte) ?
- Seuil d'alerte d'écart de caisse.
- Parts de gâteau / layer cake / pièce montée : mis en 48 h — à confirmer.

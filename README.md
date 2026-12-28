# Une journée en Europe

**Chaque jour, neuf lois européennes tirées pour toi, à essayer du réveil au coucher.**

### [Ouvrir le site](https://ewan-angoujard.github.io/une-journee-en-europe/) ou [chercher dans toutes les lois](https://ewan-angoujard.github.io/une-journee-en-europe/lois.html)

[![Aperçu du site](images/apercu.png)](https://ewan-angoujard.github.io/une-journee-en-europe/)

[![Vérification](https://github.com/ewan-angoujard/une-journee-en-europe/actions/workflows/verifier.yml/badge.svg)](https://github.com/ewan-angoujard/une-journee-en-europe/actions/workflows/verifier.yml)
[![Veille des lois](https://github.com/ewan-angoujard/une-journee-en-europe/actions/workflows/veille.yml/badge.svg)](https://github.com/ewan-angoujard/une-journee-en-europe/actions/workflows/veille.yml)

## Le principe

Tu suis une journée ordinaire, de 7 h à 23 h. À chaque étape, un objet cache une loi : le chargeur du téléphone, l’eau du robinet, le bouchon de la bouteille, l’avion en retard…

1. Tu **manipules** l’objet pour comprendre la règle.
2. Tu lis un argument **pour** et un argument **contre**.
3. Tu **choisis** : garder, changer ou supprimer.

À la fin, tes choix sont rangés sur trois étagères. Ils s’ajoutent jour après jour, restent dans ton navigateur et ne sont envoyés nulle part.

## Un tirage différent pour chacun

Chaque visiteur reçoit chaque jour deux tirages au hasard qui lui sont propres :

1. **Neuf lois illustrées**, une par moment de la journée, parmi 36 expliquées et dessinées à la main.
2. **Neuf autres lois**, tirées du catalogue complet : tous les règlements, directives et décisions de l’Union en vigueur, soit plus de 34 000 textes. Un bouton permet d’en tirer d’autres tout de suite.

- Le tirage reste le même toute la journée et change le lendemain.
- Aucune loi ne revient avant que toutes celles de son tirage soient passées.
- Dans le catalogue, les lois qui ont un résumé officiel passent en premier.
- Un jour sans visite ne fait rien perdre.

Il n’y a ni compte ni serveur : le tirage est gardé dans le navigateur. Un autre appareil, ou une navigation privée, a donc son propre tirage. Deux personnes peuvent avoir quelques lois en commun le même jour, mais presque jamais les neuf.

## Ce qui se met à jour tout seul

| Quoi | Quand |
| --- | --- |
| Tes neuf lois | Chaque jour |
| Le catalogue complet : nouvelles lois, lois abrogées, résumés | Chaque lundi |
| La liste des dernières lois votées | Chaque lundi |
| L’état de chaque loi : en vigueur, modifiée ou abrogée | Chaque lundi |
| Le lien vers la bonne version du texte officiel | Le jour où elle s’applique |
| Les textes préparés à l’avance, comme la réforme des vols du 23 octobre 2027 | Le jour prévu |

**Les explications ne sont jamais réécrites par un robot**, car une erreur sur une loi peut tromper quelqu’un. Quand une loi change, le site affiche un avertissement et une [alerte](https://github.com/ewan-angoujard/une-journee-en-europe/issues) s’ouvre pour qu’une personne relise le texte.

Le détail est dans [docs/AUTOMATISATION.md](docs/AUTOMATISATION.md).

## Essayer chez toi

Il n’y a rien à installer : télécharge le projet (**Code**, puis **Download ZIP**), décompresse-le et double-clique sur `index.html`.

Pour lancer les contrôles, il faut [Node.js](https://nodejs.org) 20 ou plus :

```bash
node scripts/verifier.mjs   # le contenu est-il complet ?
node --test                 # les calculs sont-ils justes ?
node scripts/veille.mjs     # mettre à jour le suivi des lois illustrées
node scripts/catalogue.mjs  # mettre à jour le catalogue complet
```

## Où trouver quoi

| Fichier | À quoi il sert |
| --- | --- |
| [donnees/lois.js](donnees/lois.js) | **Tous les textes du site.** C’est ici qu’on corrige une phrase |
| [donnees/veille.js](donnees/veille.js) | Les données officielles, écrites par le robot |
| [donnees/catalogue/](donnees/catalogue/) | Toutes les lois en vigueur, une année par fichier, écrites par le robot |
| [donnees/resumes/](donnees/resumes/) | Les extraits des résumés officiels, écrits par le robot |
| [index.html](index.html) | Le squelette de l’accueil |
| [lois.html](lois.html) | La page de recherche dans toutes les lois |
| [css/style.css](css/style.css) | L’apparence |
| [js/dessins.js](js/dessins.js) | Les illustrations |
| [js/jeux.js](js/jeux.js) | Ce qu’on peut manipuler à chaque étape |
| [js/regles.js](js/regles.js) | Les calculs : dates, indemnités, état des lois |
| [js/tirage.js](js/tirage.js) | Le tirage quotidien de chaque visiteur |
| [js/app.js](js/app.js) | L’assemblage de l’accueil |
| [js/catalogue.js](js/catalogue.js), [js/fiches.js](js/fiches.js) | Les règles et l’affichage du catalogue |
| [js/suite.js](js/suite.js) | Les neuf autres lois du jour |
| [js/recherche.js](js/recherche.js) | La recherche |
| [scripts/](scripts/) | La veille et les contrôles |
| [tests/](tests/) | Les tests des calculs |
| [.github/](.github/) | Les tâches automatiques de GitHub |

## Participer

Une erreur, une idée ? [Ouvre un signalement](https://github.com/ewan-angoujard/une-journee-en-europe/issues/new/choose) ou lis [CONTRIBUTING.md](CONTRIBUTING.md), qui explique comment corriger un texte ou ajouter une loi.

## Sources et limites

Les données viennent de l’[Office des publications de l’Union européenne](https://op.europa.eu/), et chaque étape renvoie au texte sur [EUR-Lex](https://eur-lex.europa.eu/). Les résumés du catalogue sont des extraits des [synthèses de la législation de l’UE](https://eur-lex.europa.eu/browse/summaries.html), © Union européenne, sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Les liens et certains passages ont été retirés.

Le catalogue ne contient ni les traités, ni les accords internationaux, ni les lois nationales.

Ce site simplifie la loi et ne remplace pas un conseil juridique. Il n’est pas un site officiel de l’Union européenne.

## Licence

Le code et les textes écrits pour ce site sont sous [licence MIT](LICENSE) : tu peux l’utiliser, le modifier et le partager, à condition de garder la mention de l’auteur et le texte de la licence.

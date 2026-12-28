# Participer

## Corriger un texte

Tous les textes des lois sont dans [donnees/lois.js](donnees/lois.js). Sur GitHub, ouvre ce fichier, clique sur le crayon, corrige, puis propose la modification. Les contrôles se lancent tout seuls.

Garde les guillemets simples `'` autour des textes et utilise l’apostrophe courbe `’` à l’intérieur.

## Les champs d’une loi

| Champ | Contenu |
| --- | --- |
| `id` | Un mot en minuscules, sans accent. Il relie la loi à son jeu |
| `at`, `name` | Le moment de la journée et le nom court. `at` doit être l’un des neuf moments déjà utilisés |
| `art`, `sky`, `text1` | Le dessin, la couleur du fond et, sur fond sombre, celle du texte |
| `title`, `text` | Le titre et l’explication |
| `pro`, `con` | Un argument pour et un argument contre, de longueur proche |
| `law`, `url` | Le nom et l’adresse du texte officiel |
| `celex` | Son numéro sur EUR-Lex, par exemple `32019L0904` |
| `relu` | La date de la dernière relecture humaine |
| `more` | Facultatif : un second texte à citer |
| `evolutions` | Facultatif : des champs qui changent à partir de la date `des` |

## Répondre à une alerte « À relire »

1. Ouvre le lien de l’alerte et regarde ce qui change.
2. Corrige l’explication dans `donnees/lois.js` si nécessaire. Si le changement s’applique plus tard, ajoute-le dans `evolutions`.
3. Mets la date du jour dans `relu`, puis ferme l’alerte. L’avertissement disparaît du site.

## Ajouter une loi

1. Ajoute-la dans `donnees/lois.js`, à l’un des neuf moments existants. Elle entrera toute seule dans le tirage des visiteurs.
2. Dessine son objet dans [js/dessins.js](js/dessins.js).
3. Crée son jeu dans [js/jeux.js](js/jeux.js), avec le même `id`. Trois modèles sont prêts : `press` (un bouton), `pick` (plusieurs choix) et `glisser` (un curseur).
4. Lance `node scripts/veille.mjs`, puis `node scripts/verifier.mjs`.
5. Corrige le nombre total de lois dans `README.md`.

## Trois règles

- Chaque fait doit pouvoir être vérifié sur EUR-Lex.
- Le site ne prend pas parti : les deux arguments doivent être aussi solides l’un que l’autre.
- On écrit simplement, avec des phrases courtes.

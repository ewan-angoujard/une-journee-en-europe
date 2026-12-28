# Comment le site se met à jour

Chaque lundi matin, GitHub lance la tâche [veille.yml](../.github/workflows/veille.yml). Elle est gratuite et n’utilise ni clé ni mot de passe à fournir.

1. [scripts/veille.mjs](../scripts/veille.mjs) interroge la base de l’Office des publications de l’UE.
2. Il réécrit [donnees/veille.js](../donnees/veille.js) : état des lois, versions, modifications et dernières lois votées.
3. [scripts/catalogue.mjs](../scripts/catalogue.mjs) relit la liste de toutes les lois en vigueur et ne télécharge que les résumés nouveaux ou modifiés.
4. [scripts/verifier.mjs](../scripts/verifier.mjs) et les tests contrôlent le résultat.
5. Si tout est bon, le site est republié.
6. Si une loi illustrée a changé, une alerte s’ouvre dans l’onglet **Issues**.

## Si quelque chose tombe en panne

Le script réessaie plusieurs fois. S’il échoue, rien n’est modifié : le site garde ses dernières bonnes données et affiche leur date en bas de page.

## Lancer la veille tout de suite

Onglet **Actions**, puis **Veille des lois**, puis **Run workflow**.

## Ce que l’automatisation ne fait pas

- Elle ne réécrit pas les explications. Une personne doit relire chaque changement.
- Le catalogue contient les règlements, directives, décisions et décisions-cadres en vigueur. Les traités, les accords internationaux, les projets en discussion, les lois nationales et les décisions de justice lui échappent.
- Quelques informations n’ont pas de suivi automatique, comme la liste des pays de l’étape « Le téléphone à l’étranger ».

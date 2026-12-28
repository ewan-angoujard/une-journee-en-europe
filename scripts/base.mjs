// Pose une question à la base officielle de l’UE (gratuite, sans clé) et réessaie si elle ne répond pas.
const BASE = 'https://publications.europa.eu/webapi/rdf/sparql';

export async function demander(requete, essai = 1) {
  try {
    const r = await fetch(BASE, {
      method: 'POST',
      headers: { accept: 'application/sparql-results+json', 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ query: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> ${requete}` }),
      signal: AbortSignal.timeout(45000),
    });
    if (!r.ok) throw new Error(`réponse ${r.status} : ${(await r.text()).slice(0, 200)}`);
    return (await r.json()).results.bindings.map(l => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v.value])));
  } catch (e) {
    if (essai >= 4) throw e;
    await new Promise(ok => setTimeout(ok, essai * 2000));
    return demander(requete, essai + 1);
  }
}

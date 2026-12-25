# Audit performance — Nexus Draft

- **Date :** 24 décembre 2026
- **Périmètre :** build de production (`npm run build`) servi en local, plus les en-têtes du site en ligne.
- **Méthode :** traces Chrome DevTools (bureau, puis mobile émulé en « Slow 4G » avec processeur ralenti 4 fois), mesures d'images par seconde et de temps de rendu dans la page, chronométrage du moteur dans Node, pesée des fichiers.

**Ce que fait le projet :** une page statique ; tout le calcul se fait dans le navigateur.

**Charge supposée :** un joueur par onglet, sur ordinateur ou téléphone, pendant un draft. Pas de montée en charge côté serveur à étudier.

## Suivi

**P2, P3 et P4 sont traités.** P2 et P4 le 24 décembre 2026 ; P3 le 25, par une autre voie que celle de l'audit : le fond continue de tourner. Un commit par point, sur la branche `perf/audit-p2-p4` (pas encore sur `master`, donc pas encore en ligne). `npm run check` passe à chaque commit (173 tests).

| Point | Commit | Statut |
| --- | --- | --- |
| P1 | — | à faire |
| P2 | `949b7d6` | ✅ traité : portraits de 1,07 Mo à 0,41 Mo |
| P3 | `00d44af` | ✅ traité le 25 décembre 2026 : fonds dessinés par de vrais éléments, 46 → 120 images/s en CPU ÷4, sans rien figer |
| P4 | `0aee496` | ✅ traité : plus aucune vignette re-rendue au survol |
| P5 | — | rien à faire (conseillé) |
| P6 | — | à faire |
| P7 | `c0a741f`, `8a947fd`, `fd42698` | ✅ traité le 25 décembre 2026 : première ouverture du picker de 184–200 ms à 88–104 ms en CPU ÷4 |
| P8 | — | à faire : animations des vortex sur le fil principal (ajouté le 25 décembre 2026) |

**P3, historique.** La pause du fond sous le picker (`9c86391`, 24 décembre) a été annulée le 25 décembre par `ea5f7ad` : le fond s'arrêtait à l'écran. Elle est remplacée par `00d44af`. La branche entière peut maintenant partir sur `master`.

**✅ Analyse Core Web Vitals faite le 24 décembre 2026, après ces trois points.** Résultats dans la section « Analyse Core Web Vitals après P2, P3 et P4 », en fin de fichier.

**✅ Analyse Core Web Vitals refaite le 25 décembre 2026, avec le correctif P7.** Résultats dans la section « Re-test Core Web Vitals avec le correctif P7 », en fin de fichier.

**✅ Deuxième passe sur l'ouverture du picker faite le 25 décembre 2026** (`8a947fd`, `fd42698`), mesurée avant/après dans la même session. Résultats dans la section « P7, suite : picker préparé d'avance, groupes hors écran ignorés », en fin de fichier.

## Mesures

| Mesure | Valeur |
| --- | --- |
| JavaScript (un seul fichier) | 357 Ko, 110 Ko compressé |
| CSS | 46 Ko, 11 Ko compressé |
| LCP bureau, local | 130 ms |
| LCP mobile émulé (Slow 4G, CPU ÷4), local | 2,17 s (seuil « bon » : 2,5 s) |
| CLS (décalages de mise en page) | 0 |
| `engine.options` (note 91 héros) | 0,5 ms |
| `engine.recommend` (score + échanges des 5 places) | 3,1 ms |
| Picker ouvert | 94 vignettes, ≈ 2 400 nœuds DOM |
| Survol d'une vignette | 9 ms ; 45 ms avec CPU ÷4 |
| Vider la recherche (re-rendu de 94 vignettes) | 35 ms ; 144 ms avec CPU ÷4 |
| Images/s au repos, page de draft, CPU ÷4 | 118 |
| Images/s au repos, picker ouvert, CPU ÷4 | 38 |
| Portraits | 91 fichiers, 1,07 Mo |
| Cartes | 15 fichiers, 376 Ko |
| Voix | 16 MP3, 6,7 Mo, chargées au clic seulement |

Le LCP est le moment où le plus gros élément visible s'affiche. Les mesures locales n'incluent pas la latence réelle de GitHub Pages.

## Ce qui est sain

- **Le moteur n'est pas un goulot.** 0,5 à 3 ms par calcul ; `recommend` est mémoïsé dans `useDraft`.
- **Bundle raisonnable.** 110 Ko compressés, deux dépendances. Pas besoin de découpage de code.
- **Aucun décalage de mise en page.** CLS à 0 sur bureau et mobile.
- **Animations respectueuses.** 14 fichiers CSS coupent le mouvement avec `prefers-reduced-motion`. La page de draft tient 118 images/s même avec un processeur 4 fois plus lent.
- **Les voix ne pèsent rien au chargement.** `new Audio()` n'est créé qu'au clic (`useVoice.ts:32`).

## À améliorer

**P1. Les polices Google retardent le premier affichage** (`frontend/index.html:7-12`)
- **Ce que c'est :** une feuille de style chargée chez Google, puis les fichiers de police sur un second domaine.
- **Problème :** deux connexions à ouvrir avant de peindre la page. Sur mobile émulé, la trace estime à 1,1 s le gain possible sur le premier affichage en levant les requêtes bloquantes (cette feuille et le CSS de l'app).
- **Correction :** héberger les `woff2` dans le site avec `font-display: swap` et un `<link rel="preload">` pour Marcellus. Vérifier au passage si la graisse 400 de Barlow sert encore : le texte courant est en 500. Même correction que S4 dans l'audit sécurité. Environ 30 minutes.
- **Si on ne fait rien :** environ une seconde de page vide en plus sur un réseau mobile moyen.

**P2. Les portraits pèsent le double du nécessaire** (`frontend/public/heroes/*.jpg`)
- **Ce que c'est :** 91 JPEG de 92 × 92 pixels, 11,8 Ko en moyenne, jusqu'à 24 Ko.
- **Problème :** à l'ouverture du picker, le navigateur télécharge les 91 d'un coup : 1,07 Mo. Test sur `jaina.jpg` : 13,7 Ko devient 6,8 Ko en JPEG qualité 80. La trace signale 80 à 128 Ko gaspillés sur les seules images de l'écran d'accueil.
- **Correction :** une passe unique de ré-encodage sur le dossier (`sips`, ou `cwebp` qui est installé). En restant en JPEG, aucun changement de code. Gain : au moins 0,5 Mo. Environ 15 minutes.
- **Si on ne fait rien :** la première ouverture du picker en 4G coûte 1 Mo et plusieurs secondes de portraits vides.
- **Statut :** ✅ traité le 24 décembre 2026, commit `949b7d6`. Les 91 portraits passent de 1 075 343 à 409 468 octets (−62 %), en JPEG qualité 90, sans différence visible à l'échelle 3. Qualité 80 laissait du grain dans les aplats. Correction de l'audit : 90 portraits font 92 × 92, `xalatath.jpg` fait 96 × 96. Gain en temps plus faible qu'annoncé : voir l'analyse en fin de fichier.

**P3. Le fond animé coûte cher dès que le picker est ouvert** (`frontend/src/assets/styles/global.css:32-57`)
- **Ce que c'est :** deux grandes images de fond (vortex et étoiles) qui tournent en permanence derrière l'app.
- **Problème :** avec un processeur 4 fois plus lent, picker ouvert, la page tombe à 38 images/s au repos et 29 pendant le défilement de la liste. En mettant ces deux animations en pause : 121 images/s. Sur une machine rapide, rien ne se voit.
- **Correction :** `body:has(.picker-open)::before, body:has(.picker-open)::after { animation-play-state: paused; }`. Trois lignes, testées en direct. Sur téléphone le picker couvre tout l'écran : le fond est invisible de toute façon.
- **Si on ne fait rien :** liste de héros saccadée et batterie qui chauffe sur les petites machines.
- **Statut :** ✅ **traité le 25 décembre 2026, commit `00d44af`, par une autre correction.** La pause proposée ci-dessus figeait le fond à l'écran : elle a été annulée (`ea5f7ad`). Le fond tourne toujours ; il est maintenant dessiné par deux vrais éléments de `index.html` (`.backdrop-vortex`, `.backdrop-stars`) au lieu des pseudo-éléments `body::before` et `body::after`. Cause trouvée : une animation sur un pseudo-élément de `body` fait recalculer les styles de toute la page à chaque image, donc d'autant plus cher que la page est grosse ; le picker y ajoute 2 100 nœuds. Mesuré picker ouvert : 46 → 120 images/s en CPU ÷4 ; fil principal occupé 552 → 168 ms par seconde sans ralentissement, soit exactement ce que donnait la pause. Rendu comparé pixel à pixel avec l'ancien : identique. Détail dans « P3 : la cause et la nouvelle correction », en fin de fichier.

## Confort

**P4. Chaque survol re-rend toute la page** (`useDraft.ts:40`, `HeroPicker.tsx:69-79`)
- **Ce que c'est :** l'état `preview` (le héros survolé) vit dans `useDraft`. Le changer re-rend `DraftPage`, le graphe et les 94 vignettes du picker.
- **Problème :** 9 ms par survol sur cette machine, 45 ms avec CPU ÷4. Et comme `onClose` est une nouvelle fonction à chaque rendu, l'écouteur clavier du picker est retiré puis remis à chaque survol.
- **Correction :** `memo(HeroPicker)` avec trois fonctions stables (`useCallback`), ou descendre `preview` dans un état que seul `TeamGraph` lit.
- **Si on ne fait rien :** rien de visible sur un ordinateur récent ; le tactile n'a pas de survol.
- **Statut :** ✅ traité le 24 décembre 2026, commit `0aee496`. L'état `preview` vit maintenant dans `TeamGraph`, seul composant qui l'affiche. Mesuré en CPU ÷4 sur 30 survols : 0 vignette re-rendue (94 avant), 0 écouteur clavier ré-attaché (29 avant), survol à l'image suivante en 13 ms (26 ms avant).

**P7. La première ouverture du picker dépasse 200 ms en CPU ÷4** (`frontend/src/features/draft/components/HeroPicker.tsx`) — ajouté le 25 décembre 2026
- **Ce que c'est :** le clic sur une place monte d'un coup les 93 vignettes du picker (environ 2 100 nœuds), alors que 22 seulement tiennent à l'écran en 1280 × 800.
- **Problème :** c'est la pire interaction de la page, donc celle qui fixe l'INP. Mesuré en CPU ÷4, avec de vrais clics :

  | Ouverture | Total | Attente | JavaScript | Affichage |
  | --- | --- | --- | --- | --- |
  | Première (code jamais exécuté) | 276 à 296 ms | 11 à 19 ms | 184 à 186 ms | 81 à 92 ms |
  | Suivantes | 128 à 144 ms | 3 à 4 ms | 68 à 75 ms | 57 à 65 ms |

  Le temps passe dans le rendu React des 93 vignettes, pas dans le CSS. La mise au point du champ de recherche force en plus un calcul de mise en page de 35 ms à l'intérieur du clic.
- **Correction :** afficher d'abord les trois premiers groupes, puis les autres juste après dans une transition React, qui ne bloque pas les clics : `const [whole, setWhole] = useState(typeof document === 'undefined')`, `useEffect(() => startTransition(() => setWhole(true)), [])`, et `groups.slice(0, whole ? undefined : FIRST_GROUPS)`. Le test `typeof document` garde le rendu statique complet : sans lui, `HeroPicker.test.tsx` ne voit plus que trois groupes et un de ses tests échoue.
- **Essayé, sans effet notable :** retirer les ombres CSS des vignettes (136 à 144 ms), retirer l'animation d'entrée (144 à 152 ms). `content-visibility: auto` posé sur chaque vignette donnait peu (120 ms au lieu de 128 à 144) ; posé sur les groupes, il donne nettement plus et a été retenu, voir « P7, suite ».
- **Fait ensuite :** pré-rendre le picker caché avec `<Activity mode="hidden">` de React 19 (`8a947fd`). Il remplace l'affichage en deux temps. Voir « P7, suite ».
- **Si on ne fait rien :** sur une machine lente, la première ouverture du picker répond en un quart de seconde. Rien de visible sur un ordinateur récent.
- **Statut :** ✅ traité le 25 décembre 2026, en deux passes. Première passe (`c0a741f`, affichage en deux temps) : 216 à 256 ms → 184 à 200 ms, détail dans « Re-test Core Web Vitals avec le correctif P7 ». Deuxième passe (`8a947fd`, `fd42698`) : 184 à 200 ms → 88 à 104 ms, détail dans « P7, suite ». `npm run check` passe à chaque commit (173 tests).

**P8. Les vortex des places vides s'animent sur le fil principal** (`frontend/src/shared/components/nexus/Vortex.css:14-24`) — ajouté le 25 décembre 2026
- **Ce que c'est :** chaque place vide montre un vortex dont deux groupes SVG tournent en continu.
- **Problème :** Chrome refuse de confier ces rotations à la carte graphique (motif lu dans la trace : « transform cannot be accelerated on target », même pour un `<g>` nu). Tant qu'un vortex est à l'écran, le fil principal produit donc une image à chaque rafraîchissement : 168 ms de travail par seconde picker ouvert, contre 19 ms vortex en pause.
- **Correction :** faire tourner des éléments HTML (ou des `<svg>` entiers) plutôt que des `<g>` internes au graphe. Changement de structure de `Vortex`, non essayé.
- **Si on ne fait rien :** rien de visible aujourd'hui : après P3, la page tient 120 images/s en CPU ÷4. C'est le poste restant si on vise les très petites machines ou la batterie.

**P5. Cache de 10 minutes sur tout le site** (en-têtes en ligne : `cache-control: max-age=600`)
- **Ce que c'est :** le réglage fixe de GitHub Pages, y compris pour les fichiers au nom haché. Compression gzip, pas de brotli.
- **Problème :** après 10 minutes, chaque fichier est revalidé. Peu coûteux pour le JS et le CSS, mais ce sont 91 allers-retours pour les portraits.
- **Correction :** impossible sur GitHub Pages. Un CDN devant le domaine (Cloudflare gratuit) le permettrait. Je conseille de ne rien faire.
- **Si on ne fait rien :** quelques centaines de millisecondes à la réouverture du picker, pas plus.

**P6. Voix encodées à 128 kb/s en mono** (`frontend/public/voices/*.mp3`, 300 à 630 Ko pièce)
- **Ce que c'est :** 38 secondes de parole par fichier.
- **Problème :** la voix parlée passe très bien à 64 kb/s. Le fichier se télécharge au clic, donc le son démarre en retard sur un réseau lent.
- **Correction :** `ffmpeg -i in.mp3 -b:a 64k out.mp3` sur le dossier. Divise le poids par deux.
- **Si on ne fait rien :** une à deux secondes d'attente avant la voix en 4G.

## Bilan

- **Verdict :** sain. Rien de bloquant pour la charge visée. Les trois gains qui valent leur prix : polices hébergées (P1), portraits ré-encodés (P2), fond en pause sous le picker (P3) — moins d'une heure au total. *Mise à jour du 25 décembre 2026 : P3 est mis de côté, son gain ne s'est pas reproduit ; le point qui prend sa place est P7.*
- **Laissé tel quel, à raison :** `hots.json` (91 Ko, dont 40 Ko de répliques) reste dans le bundle principal ; un seul fichier JS ; pas de service worker. À cette taille, les découper ajouterait du code pour un gain invisible.
- **Non vérifié :** les performances réelles sur un téléphone physique, les Core Web Vitals de terrain (aucune donnée CrUX pour ce site), Safari et Firefox.

## Analyse Core Web Vitals après P2, P3 et P4

**✅ Faite le 24 décembre 2026**, une fois les trois points commités (`9c86391`).

- **Avant :** build de `306529a` (l'état de `master`). **Après :** build de `9c86391` (branche `perf/audit-p2-p4`), donc avec P3. P3 a depuis été mis de côté ; comme il ne changeait aucune mesure, les chiffres « après » valent aussi sans lui.
- **Méthode :** les deux builds servis par `vite preview` sur le même port, mesurés dans la même session Chrome DevTools, cache vidé. Mobile émulé : 390 × 844, densité 2, « Slow 4G », processeur ralenti 4 fois.
- **Données de terrain :** aucune. Le site n'a pas de données CrUX ; tout ce qui suit est mesuré en laboratoire.

### Les trois indicateurs

| Indicateur | Avant | Après | Seuil « bon » |
| --- | --- | --- | --- |
| LCP bureau | 123 ms | 112 ms | 2,5 s |
| LCP mobile émulé | 2,07 s | 2,07 s | 2,5 s |
| LCP mobile émulé, site en ligne (`306529a`) | 2,08 s | — | 2,5 s |
| CLS bureau et mobile | 0 | 0 | 0,1 |
| INP en CPU ÷4 (pire interaction : ouvrir le picker) | 216 ms | 240 à 256 ms | 200 ms |

- **LCP :** bon, inchangé. C'était attendu : P2, P3 et P4 touchent le picker, pas le premier affichage. Sur mobile, 0,56 s d'attente du serveur puis 1,5 s avant l'affichage. La trace estime toujours 1,1 s à gagner en levant les requêtes bloquantes : c'est P1 (les polices).
- **CLS :** bon, inchangé. Aucun décalage de mise en page.
- **INP :** l'INP est le temps entre une action et l'image qui y répond ; on retient la pire. Elle n'a pas bougé : l'écart de 216 à 256 ms est du bruit (une mesure par build, résolution de 8 ms). Aucun des trois points ne visait l'ouverture du picker.

### Détail des interactions (bureau, CPU ÷4, vrais clics et touches)

| Interaction | Avant | Après |
| --- | --- | --- |
| Ouvrir le picker (clic sur une place vide) | 216 ms | 240 à 256 ms |
| Taper une lettre dans la recherche | 64 ms | 48 ms |
| Vider la recherche (94 vignettes) | 120 ms | 112 ms |
| Tab vers une vignette, trois fois (aperçu dans le graphe) | 96, 56, 48 ms | 40, 32, 32 ms |
| Entrée : choisir le héros | 128 ms | 96 ms |

### Effet de chaque point

| Point | Mesure | Avant | Après |
| --- | --- | --- | --- |
| P2 | Poids des 91 portraits | 1 050 Ko | 400 Ko |
| P2 | Les télécharger tous, mobile émulé | 11,3 s | 10,2 s |
| P3 | Images/s, picker ouvert, CPU ÷4 | 121 | 121 |
| P3 | Images/s, picker ouvert, CPU ÷20 | 22 à 24 | 24 |
| P4 | Vignettes re-rendues par 30 survols | 94 | 0 |
| P4 | Écouteurs clavier ré-attachés par 30 survols | 29 | 0 |
| P4 | Survol à l'image suivante, médiane, CPU ÷4 | 26 ms | 13 ms |

### Ce que l'analyse apprend

- **P4 tient sa promesse.** Le survol et la navigation au clavier dans le picker sont deux fois plus rapides en CPU ÷4.
- **P2 allège, mais ne raccourcit presque pas l'attente.** Le poids baisse de 62 % ; le temps de 10 % seulement. En « Slow 4G » émulé, c'est le délai de chacune des 91 requêtes qui domine, pas leur poids. Même ordre de grandeur sur le site en ligne (12,3 s avant). L'émulation de DevTools pénalise beaucoup les petites requêtes parallèles ; un vrai réseau en HTTP/2 fera sans doute mieux, je ne l'ai pas mesuré.
- **P3 ne montre aucun gain aujourd'hui** (*conclusion corrigée le 25 décembre 2026, voir « P3 : la cause et la nouvelle correction »*)**.** Le coût du fond animé mesuré dans l'audit (38 images/s) ne s'est pas reproduit. En CPU ÷20, mettre en pause *toutes* les animations de la page fait passer de 24 à 120 images/s ; mettre en pause les deux fonds seuls ne change rien. Le coût vient donc des autres animations : les vortex des places vides (`Vortex.css`), les cadres de rôle qui tournent (`RoleFrame.css`), le sceau de waveclear (`WaveSeal.css`).
- **Nouveau point, non traité : ouvrir le picker dépasse 200 ms en CPU ÷4.** C'est la pire interaction de la page (monter 94 vignettes, environ 2 400 nœuds). Sur une machine rapide elle reste sous le seuil ; je ne l'ai pas chronométrée sans ralentissement. Analysé le 25 décembre 2026 : voir P7.

### Non vérifié

- Un vrai téléphone, Safari, Firefox.
- L'INP sans ralentissement du processeur, et sur plusieurs passes : une seule mesure par build, deux pour l'ouverture du picker après.
- La vitesse de chargement des portraits sur un vrai réseau mobile.
- Le site en ligne après ces changements : ils ne sont pas encore déployés.

## Re-test Core Web Vitals avec le correctif P7

**✅ Fait le 25 décembre 2026**, correctif P7 appliqué dans l'arbre de travail (non commité).

- **Avant :** build de `9c86391`. **Après :** le même, plus le correctif P7. Les deux contiennent P3, qui ne change aucune mesure.
- **Méthode :** la même que le 24 décembre, les deux builds mesurés l'un après l'autre dans la même session. Trois chargements à froid par build pour l'ouverture du picker ; une passe pour le reste.

### Les trois indicateurs

| Indicateur | Avant | Après | Seuil « bon » |
| --- | --- | --- | --- |
| LCP bureau | 146 ms | 157 ms | 2,5 s |
| LCP mobile émulé | 2,10 s | 2,11 s | 2,5 s |
| CLS bureau et mobile | 0 | 0 | 0,1 |
| INP en CPU ÷4 (première ouverture du picker, bureau) | 216, 248, 256 ms | 184, 184, 200 ms | 200 ms |
| La même, mobile émulé | 216 ms | 168 ms | 200 ms |

- **INP :** la première ouverture du picker passe sous le seuil, de peu : médiane de 248 à 184 ms, une passe sur trois à 200 ms exactement. Le gain est dans le JavaScript du clic : 138 à 187 ms avant, 108 à 126 ms après.
- **LCP et CLS :** inchangés, comme attendu : le picker n'existe pas au chargement. L'arrivée des derniers groupes ne décale rien (CLS mesuré à 0 après l'ouverture).

### Détail des interactions (bureau, CPU ÷4, vrais clics et touches)

| Interaction | Avant | Après |
| --- | --- | --- |
| Première ouverture du picker | 216 à 256 ms | 184 à 200 ms |
| Ouverture suivante, un héros déjà choisi | 192 ms | 120 ms |
| Taper une lettre dans la recherche | 64 ms | 56 ms |
| Vider la recherche | 128 ms | 128 ms |
| Tab vers une vignette, trois fois | 48, 40, 40 ms | 40, 32, 32 ms |
| Entrée : choisir le héros | 112 ms | 104 ms |

### Vérifié en draft classée (après seulement)

- Première ouverture du picker au premier ban : 128 ms, 101 vignettes présentes, focus sur la recherche.
- Recherche « jai », Tab, Entrée : Jaina est bannie, le picker reste ouvert sur le tour suivant avec tous ses groupes.
- **Valider un ban ou un pick en classée : 176 ms** (une mesure). Le picker reste ouvert et re-rend toutes ses vignettes pour le tour suivant. Le correctif n'y change rien ; c'est maintenant l'interaction la plus lente après la première ouverture.

### Non vérifié

- Le rendu en deux temps n'a pas de test automatique : Vitest n'a pas de DOM, et le rendu statique des tests reçoit tous les groupes d'un coup.
- La draft classée avant le correctif, dans la même session : pas de comparaison pour ses chiffres.
- Un vrai téléphone, Safari, Firefox, l'INP sans ralentissement du processeur.

## P3 : la cause et la nouvelle correction

**✅ Fait le 25 décembre 2026**, commits `ea5f7ad` (annule la pause) et `00d44af` (nouvelle correction).

- **Demande :** garder le fond animé quand le picker est ouvert, et trouver une autre optimisation.
- **Méthode :** page de draft classée, picker ouvert, 1280 × 800, build servi par `vite preview`. Traces Chrome au repos, puis ancien et nouveau fonds comparés en alternance dans la même page.

### Ce qui coûtait

Travail du fil principal, picker ouvert, sans ralentissement, écran à 120 Hz :

| Situation | Fil principal occupé |
| --- | --- |
| Fonds en pseudo-éléments de `body` (avant) | 552 ms par seconde |
| Les mêmes, en pause (la correction P3 d'origine) | 168 ms par seconde |
| Fonds en vrais éléments, toujours animés (maintenant) | 168 ms par seconde |
| Vortex des places vides en pause, fonds animés | 19 ms par seconde |

- **La taille des fonds n'y est pour rien.** Les réduire à 100 px, retirer leur image ou les rendre invisibles ne change pas le coût. Seul compte le fait qu'une animation tourne sur un pseudo-élément de `body`, de `html` ou de `.app`.
- **Le coût suit la taille de la page.** Picker fermé (269 nœuds) : aucun écart. Picker ouvert (2 400 nœuds) : 3,9 ms par image au lieu de 0,95. C'est pourquoi l'audit le voyait « dès que le picker est ouvert ».
- **Le même fond sur un vrai élément ne coûte rien de mesurable** : Chrome l'anime sur la carte graphique sans repasser par la page.

### Résultat (ancien et nouveau fonds alternés deux fois, même page)

| Mesure, picker ouvert | Avant | Après |
| --- | --- | --- |
| Images/s en CPU ÷4 | 46 | 120 |
| Temps de rendu par image en CPU ÷4 | 21 ms | 4,4 ms |
| Temps de rendu par image sans ralentissement | 3,9 ms | 0,95 ms |
| INP, première ouverture du picker en CPU ÷4 | 144 ms | 144 à 152 ms |

- **L'INP ne bouge pas** : le gain porte sur la fluidité et le processeur consommé pendant que le picker reste ouvert, pas sur le temps de réponse d'un clic.
- **Rendu identique.** Ancien et nouveau fonds figés au même instant, comparés pixel à pixel : écart maximal de 1 sur 255 picker fermé, de 5 sur 255 dans la zone des fonds picker ouvert.
- **Piège évité :** les étoiles passent aussi devant l'illustration de la carte choisie. Elles doivent donc rester le dernier élément de `body`, après `#root`, comme l'était `body::after` ; placées avant, elles disparaissaient derrière la carte.

### Correction de l'analyse du 24 décembre

- J'écrivais que le gain de P3 ne se reproduisait pas (121 images/s avec ou sans pause) et que les deux fonds seuls ne changeaient rien. **Le coût est bien réel et se reproduit aujourd'hui** : 46 images/s en CPU ÷4, proche des 38 de l'audit. Je n'explique pas la mesure du 24 décembre.
- Les chiffres « avant » de l'INP ci-dessus (144 ms) sont plus bas que ceux du re-test P7 (184 à 200 ms) pour le même code : d'une session à l'autre, l'écart atteint 40 ms. Seules les comparaisons faites dans une même session sont fiables.

### Non vérifié

- Safari et Firefox : la cause a été établie dans Chrome seulement ; je n'y ai rien mesuré, ni gain ni perte.
- Un vrai téléphone ; l'affichage mobile n'a pas été re-comparé pixel à pixel (le CSS des fonds n'a pas changé, seuls leurs sélecteurs).

## P7, suite : picker préparé d'avance, groupes hors écran ignorés

**✅ Fait le 25 décembre 2026.** Deux commits sur `perf/audit-p2-p4`, poussés : `8a947fd` et `fd42698`. `npm run check` passe (173 tests).

- **Avant :** build de `c0a741f` (affichage en deux temps). **Après :** build de `fd42698`. Les deux servis côte à côte et mesurés en alternance dans la même session.
- **Méthode :** Chrome 1280 × 800, CPU ÷4, vrais clics et touches, durées lues par l'API Event Timing (pas de 8 ms).

### Ce qui a changé

1. **Le picker reste rendu quand il est fermé** (`DraftPage.tsx`, `<Activity mode={pickerOpen ? 'visible' : 'hidden'}>`). React le prépare en tâche de fond après le premier affichage de la page ; le clic n'a plus qu'à le montrer. L'affichage en deux temps de `c0a741f` disparaît.
2. **Un groupe de héros hors écran n'est ni mis en page ni peint** (`HeroPicker.css`, `content-visibility: auto` sur chaque `section`). C'était le plus gros poste restant : la mise au point du champ de recherche forçait la mise en page des 93 vignettes à l'intérieur du clic.

### Résultat (CPU ÷4)

| Ouverture du picker | Avant (`c0a741f`) | Après (`fd42698`) |
| --- | --- | --- |
| Première, équipe vide | 184, 192, 200 ms | 88, 88, 104 ms |
| Suivantes, équipe vide | 104 à 120 ms | 64 à 80 ms |
| Première, un héros déjà choisi | 184 ms | 128 ms |
| Suivantes, un héros déjà choisi | 128, 136 ms | 80, 80 ms |
| Première, premier ban en classée | 144, 160, 184 ms | 96, 96, 96 ms |
| Première, mobile émulé (390 × 844) | 136 ms | 80 ms |
| Suivantes, mobile émulé | 88, 88 ms | 48, 48 ms |

Chaque levier seul, sur l'ouverture équipe vide : le picker préparé d'avance donne 144 ms à la première ouverture et rien sur les suivantes (112 à 120 ms) ; les groupes hors écran ignorés donnent 144 ms à la première et 80 ms aux suivantes. Les deux s'additionnent.

### Ce qui ne bouge pas

- **Valider un ban en classée, picker ouvert : 160 à 200 ms avant, 160 à 176 ms après.** Toujours l'interaction la plus lente ; elle re-rend toutes les vignettes pour le tour suivant. Non traitée : ce n'est pas l'ouverture.
- Taper dans la recherche : 80 → 56 ms pour la première lettre, 128 → 112 ms pour l'effacer (une mesure chacune) ; les autres touches restent entre 24 et 48 ms.
- **LCP mobile émulé (Slow 4G, CPU ÷4), 4 mesures de chaque :** 2,00 à 2,30 s avant, 2,03 à 2,12 s après. Pas d'écart mesurable : le bruit entre deux mesures du même code atteint 300 ms. Mesuré sur le picker préparé d'avance, sans la règle CSS de `fd42698`.
- Coût d'une image, picker fermé (page classée) : 3,10 ms avant, 3,10 ms après. Les 2 100 nœuds cachés ne coûtent rien tant qu'ils sont cachés.

### Vérifié

- **Rendu identique.** Captures avant/après comparées pixel à pixel dans le picker : 6 à 77 pixels s'écartent de plus de 8 sur 255 (lissage du texte), en partie rapide, en classée et en mobile.
- **Contour du focus intact.** `content-visibility` rogne ce qui dépasse du groupe : le contour doré d'une vignette en bord de liste était coupé. Corrigé par une marge intérieure de 8 px, annulée par une marge négative.
- **Comportement à la réouverture :** recherche vidée, liste revenue en haut (Chrome gardait sinon la position de défilement d'un élément caché), animation d'entrée rejouée, focus sur la recherche, Échap ferme.
- **Draft classée :** ouverture au premier ban, recherche « jai », Tab, Entrée : Jaina est bannie, le picker reste ouvert sur le tour suivant. Console vide.

### Ce que ça coûte

- **Les 91 portraits se chargent dès l'arrivée sur la page**, plus à la première ouverture du picker. Même volume qu'avant pour qui ouvre le picker ; en trop pour qui repart sans l'ouvrir. En local ils partent au moment du LCP, pas avant.
- **Un clic plus rapide que la préparation** rend toute la liste d'un coup, sans l'affichage en deux temps. Non mesuré ; noté dans le code (`shortcut:`).
- Avant d'être affiché une première fois, un groupe hors écran compte pour 400 px de haut : la barre de défilement peut s'ajuster pendant le premier défilement. Non observé pendant les tests.

### Non vérifié

- Safari et Firefox : rien n'y a été mesuré ni regardé. Un navigateur sans `content-visibility` garde l'ancien comportement.
- Un vrai téléphone, l'INP sans ralentissement du processeur, des données de terrain.
- En ligne (HTTP/2), l'ordre entre les portraits et les polices peut différer du test local (HTTP/1.1) : le LCP n'a pas été mesuré sur le site déployé.
- La fermeture et la réouverture n'ont pas de test automatique : Vitest n'a pas de DOM.

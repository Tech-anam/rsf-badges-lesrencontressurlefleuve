# Badges · Les Rencontres sur le Fleuve 2026

Application de création et de contrôle des badges de la 11ᵉ édition (12–18 décembre 2026, à bord du Bou El Mogdad).

| Page | Adresse | Pour qui |
|---|---|---|
| Gestion des badges | `/admin` | Organisation : liste, fiches, import Excel, export PDF, impression |
| Scanner | `/scan` | Équipe d'accueil : caméra du téléphone, pointage, mode hors ligne |
| Vérification | `/v/<code>` | S'ouvre quand on scanne un badge avec n'importe quel téléphone |
| Passages | `/api/checkins.csv` | Export Excel (CSV) de tous les passages |

## Comment marche le QR code

Chaque badge porte un lien du type `https://votre-domaine/v/RSF26-051-lpGUTkcpvH-v`.
La fin du code est une **signature** calculée avec la clé secrète du serveur :
un QR code fabriqué ou recopié avec un autre numéro est refusé (« Badge non reconnu »).

- Scanné avec l'appareil photo d'un téléphone : la page de vérification s'ouvre (valide / désactivé / non reconnu, nom, catégorie, derniers passages).
- Scanné depuis `/scan` : le passage est enregistré avec le point de contrôle choisi (Embarquement Saint-Louis, À bord, Podor, Dagana, Richard-Toll…).
- Un badge perdu se **désactive** dans la fiche du participant : il est alors refusé au scan. On peut en imprimer un nouveau (bouton « Dupliquer » puis désactiver l'ancien).
- Le même badge au même point de contrôle n'est compté qu'une fois par 30 minutes.

## Hors ligne (sur le fleuve)

Le scanner garde en mémoire la liste des participants à chaque connexion.
Sans réseau, il continue de vérifier les badges et met les passages en attente ; ils sont envoyés automatiquement au retour de la connexion.
**Ouvrez `/scan` au moins une fois avec du réseau sur chaque téléphone avant le départ.**

## Déploiement sur Coolify

1. Mettez ce dossier dans un dépôt Git **privé** (GitHub, GitLab…) : il contient la liste des participants.
2. Dans Coolify : *New Resource* → *Private Repository* (ou *Public* si vous l'avez rendu public) → choisissez le dépôt.
3. *Build Pack* : **Dockerfile**. *Ports Exposes* : **3000**.
4. *Storages* → ajoutez un volume persistant monté sur **`/data`**.
   C'est là que sont gardés la liste, les passages et la clé de signature. **Sans ce volume, tout est perdu à chaque redéploiement et les badges imprimés deviennent invalides.**
5. *Environment Variables* (recommandé) :
   - `SECRET` : une longue chaîne aléatoire (par exemple le résultat de `openssl rand -hex 32`). Si vous ne la mettez pas, elle est générée au premier démarrage et gardée dans `/data/secret`.
6. Donnez un domaine en **https** (Coolify s'occupe du certificat). La caméra du téléphone ne fonctionne qu'en https.
7. *Deploy*. Le contrôle de santé est sur `/healthz`.

Variable à mettre aussi :
   - `PUBLIC_URL` : l'adresse exacte du site, ici `https://invitations.lesrencontressurlefleuve.com`. Les QR codes pointent toujours vers elle, même si l'admin est ouvert depuis une autre adresse.

Variables facultatives : `PORT` (3000 par défaut), `DATA_DIR` (`/data` dans l'image Docker).

### À ne pas faire après l'impression

- Changer `SECRET` ou supprimer le volume `/data` : **tous les badges imprimés deviennent invalides.**
- Changer de domaine : les QR codes pointent vers l'ancien domaine (le scanner `/scan` les lit quand même, mais les téléphones ordinaires ouvriront l'ancienne adresse).

Faites une copie de `/data` (`people.json`, `checkins.json` et `secret`) de temps en temps.

## Accès

Il n'y a **pas de mot de passe** : toute personne qui connaît l'adresse peut modifier la liste et enregistrer des passages.
Ne diffusez que les liens `/v/…` (via les badges) et gardez l'adresse de `/admin` pour l'équipe.

## Lancer en local

```bash
node server.js
```

Puis ouvrir http://localhost:3000/admin (Node 18 ou plus, aucune dépendance à installer).

# Crowdin Translator par Ollama

Un petit outil web qui traduit les chaînes de Crowdin avec un modèle local Ollama. Il fonctionne avec Node.js et sert une interface utilisateur statique.

## Prérequis

- Node.js 18 ou supérieur
- Ollama en cours d'exécution localement (URL par défaut : `http://localhost:11434`)
- Un jeton d'accès personnel Crowdin avec les scopes `project.source.string` (lecture) et `project.translation` (lecture/écriture)

## Installation

### 1. Télécharger l'utilisatateur

Créez un dossier vide, puis téléchargez `start.js` dans ce dossier à l'aide de la commande suivante :

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Exécuter l'utilisatateur

```bash
node start.js
```

Le programme de mise à jour télécharge l'application dans le même dossier et conserve votre fichier config.json et secret.key.

### 3. Configurer Ollama

```bash
# Démarrer Ollama
ollama serve

# Tirer un modèle de traduction (recommandé)
ollama pull translategemma:4b
```

### 4. Configurer l'application


Vous pouvez également configurer tout cela via le **panneau Paramètres** dans l'interface utilisateur. Les champs principaux sont :

| Champ | Description | Valeur par défaut |
|---|---|---|
| `crowdinTokenEnc` | Jeton Crowdin chiffré avec AES-256-GCM (définie via l'UI) | — |
| `ollamaUrl` | URL du serveur Ollama | `http://localhost:11434` |
| `model` | Nom du modèle Ollama | `translategemma:4b` |
| `targetLang` | Code de langue Crowdin | `tr` |

### 5. Démarrer le serveur

```bash
node start.js
# ou sur Windows:
start.bat
```

### 6. Ouvrir l'interface utilisateur

Ouvrez **http://127.0.0.1:3000**. Le serveur affiche l'URL locale au démarrage. Définissez `HOST=0.0.0.0` pour également afficher l'URL du LAN.

## Utilisation

1. Sélectionnez un projet dans la barre latérale.
2. Une fois un projet sélectionné, les onglets et la pagination de mode apparaissent.
3. Filtrez les chaînes par mode (non traduites, non approuvées, toutes) et par texte de recherche.
4. Traduisez les chaînes visibles ou des chaînes individuelles ; les résultats sont ajoutés à la file d'attente d'approbation.
5. Écrivez les traductions approuvées dans Crowdin depuis la page d'approbation.

## Mise à jour

Exécutez à nouveau l'utilisatateur pour vérifier les nouveaux commits :

```bash
node start.js
```

L'utilisatateur compare les ID de commit et saute le téléchargement si rien ne s'est changé. Il conserve `config.json` et `secret.key`.

## Notes

- Crowdin est en lecture seule : les traductions existantes ne sont pas écrasées ; une erreur 409 est affichée si quelqu'un d'autre a déjà traduit une chaîne.
- Le jeton est stocké chiffré ; la clé est dans `secret.key` (ne la committez pas).
- La langue de l'interface utilisateur suit le `targetLang` configuré.

## Licence

MIT

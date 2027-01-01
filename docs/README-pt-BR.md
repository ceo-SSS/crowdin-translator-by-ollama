# Crowdin Translator por Ollama

Uma pequena ferramenta web que traduz as strings da fonte Crowdin usando um modelo local Ollama. Ele é executado em Node.js e serve uma interface de usuário estática.

## Pré-requisitos

- Node.js 18 ou superior
- Ollama em execução localmente (URL padrão: `http://localhost:11434`)
- Um Token de Acesso Pessoal do Crowdin com os escopos `project.source.string` (leitura) e `project.translation` (leitura/escrita)

## Instalação

### 1. Baixe o atualizador

Crie uma pasta vazia, e então baixe o arquivo `start.js` para dentro dela usando este comando:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Execute o atualizador

```bash
node start.js
```

O atualizador baixa a aplicação para a mesma pasta e mantém o seu arquivo config.json e secret.key.

### 3. Configure o Ollama

```bash
# Inicie o Ollama
ollama serve

# Baixe um modelo de tradução (recomendado)
ollama pull translategemma:4b
```

### 4. Configure a aplicação


Você também pode configurar tudo no painel **Configurações** na interface do usuário. Os campos principais são:

| Campo | Descrição | Padrão |
|---|---|---|
| `crowdinTokenEnc` | Token do Crowdin criptografado com AES-256-GCM (definido via UI) | — |
| `ollamaUrl` | URL do servidor Ollama | `http://localhost:11434` |
| `model` | Nome do modelo Ollama | `translategemma:4b` |
| `targetLang` | Código de idioma do Crowdin | `tr` |

### 5. Inicie o servidor

```bash
node start.js
# ou no Windows:
start.bat
```

### 6. Abra a interface do usuário

Abra **http://127.0.0.1:3000**. O servidor imprime a URL local ao iniciar. Defina `HOST=0.0.0.0` para exibir também a URL da LAN.

## Uso

1. Selecione um projeto na barra lateral.
2. Após a seleção de um projeto, os painéis e a paginação de modo aparecem.
3. Filtre as strings por modo (não traduzidas, não aprovadas, todas) e por texto de pesquisa.
4. Traduza as strings visíveis ou uma única string; os resultados vão para a fila de revisão.
5. Escreva as traduções aprovadas no Crowdin a partir da página de revisão.

## Atualização

Execute o atualizador novamente para verificar se há novos commits:

```bash
node start.js
```

O atualizador compara os IDs de commit e pula o download quando nada mudou. Ele preserva `config.json` e `secret.key`.

## Notas

- O Crowdin é apenas para escrita: as traduções existentes não são substituídas; um erro 409 é exibido quando outra pessoa já traduziu a string.
- O token é armazenado criptografado; a chave está em `secret.key` (não a comprometa).
- A linguagem da interface do usuário segue o `targetLang` configurado.

## Licença

MIT

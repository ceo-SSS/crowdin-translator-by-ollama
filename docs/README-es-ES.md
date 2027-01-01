# Crowdin Translator por Ollama

Una pequeña herramienta web que traduce las cadenas de Crowdin utilizando un modelo local de Ollama. Se ejecuta en Node.js y sirve una interfaz de usuario estática.

## Requisitos previos

- Node.js 18 o superior
- Ollama en ejecución local (URL predeterminada: `http://localhost:11434`)
- Un token de acceso personal de Crowdin con los ámbitos `project.source.string` (lectura) y `project.translation` (lectura/escritura)

## Instalación

### 1. Descargar el actualizador

Crea una carpeta vacía, y luego descarga `start.js` en ella utilizando este comando:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Ejecutar el actualizador

```bash
node start.js
```

El instalador descarga la aplicación en la misma carpeta y mantiene tu archivo config.json y secret.key.

### 3. Configurar Ollama

```bash
# Iniciar Ollama
ollama serve

# Recuperar un modelo de traducción (recomendado)
ollama pull translategemma:4b
```

### 4. Configurar la aplicación


También puedes configurar todo desde el panel **Settings** en la IU. Los campos principales son:

| Campo | Descripción | Valor predeterminado |
|---|---|---|
| `crowdinTokenEnc` | Token de Crowdin cifrado con AES-256-GCM (establecido a través de la IU) | — |
| `ollamaUrl` | URL del servidor Ollama | `http://localhost:11434` |
| `model` | Nombre del modelo de Ollama | `translategemma:4b` |
| `targetLang` | Código de idioma de Crowdin | `tr` |

### 5. Iniciar el servidor

```bash
node start.js
# o en Windows:
start.bat
```

### 6. Abrir la IU

Abre **http://127.0.0.1:3000**. El servidor imprime la URL local al inicio. Establece `HOST=0.0.0.0` para mostrar también la URL de la red local.

## Uso

1. Selecciona un proyecto en la barra lateral.
2. Después de seleccionar un proyecto, aparecen las pestañas y la paginación.
3. Filtra las cadenas por modo (sin traducir, no aprobadas, todas) y por texto de búsqueda.
4. Traduce las cadenas visibles o cadenas individuales; los resultados se envían a la cola de revisión.
5. Escribe las traducciones aprobadas en Crowdin desde la página de revisión.

## Actualización

Ejecuta el actualizador nuevamente para comprobar si hay nuevas confirmaciones:

```bash
node start.js
```

El actualizador compara los ID de confirmación y omite la descarga cuando no hay cambios. Preserva `config.json` y `secret.key`.

## Notas

- Crowdin es de solo escritura: las traducciones existentes no se sobrescriben; se muestra un conflicto 409 cuando otra persona ya ha traducido una cadena.
- El token se almacena cifrado; la clave está en `secret.key` (no la commits).
- El idioma de la IU sigue el idioma configurado `targetLang`.

## Licencia

MIT

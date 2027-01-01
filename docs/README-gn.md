# Crowdin Translator por Ollama

Una pequeña herramienta web que traduce las cadenas de Crowdin utilizando un modelo local de Ollama. Funciona con Node.js y sirve una interfaz de usuario estática.

## Requisitos

- Node.js versión 18 o superior
- Ollama corriendo localmente (URL predeterminada: `http://localhost:11434`)
- Un Token de Acceso Personal de Crowdin con los permisos `project.source.string` (lectura) y `project.translation` (lectura/escritura)

## Instalación

### 1. Descargar el actualizador

एक खाली फ़ोल्डर बनाएं, फिर `start.js` फ़ाइलটিকে इस कमांड का उपयोग करके उस में डाउनलोड करें:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Ejecutar el actualizador

```bash
node start.js
```

अपडेटर एप्लिकेशन को उसी फोल्डर में डाउनलोड करता है और आपके config.json और secret.key को बरकरार रखता है।

### 3. Configurar Ollama

```bash
# Iniciar Ollama
ollama serve

# Descargar un modelo de traducción (recomendado)
ollama pull translategemma:4b
```

### 4. Configurar la aplicación


También puede configurar todo desde el panel "**Settings**" en la interfaz de usuario. Los campos principales son:

| Campo | Descripción | Valor predeterminado |
|---|---|---|
| `crowdinTokenEnc` | Token de Crowdin cifrado con AES-256-GCM (establecido a través de la interfaz de usuario) | — |
| `ollamaUrl` | URL del servidor Ollama | `http://localhost:11434` |
| `model` | Nombre del modelo de Ollama | `translategemma:4b` |
| `targetLang` | Código de idioma de Crowdin | `tr` |

### 5. Iniciar el servidor

```bash
node start.js
# o en Windows:
start.bat
```

### 6. Abrir la interfaz de usuario

Abra **http://127.0.0.1:3000**. El servidor imprime la URL local al iniciar. Establezca `HOST=0.0.0.0` para mostrar también la URL de la red local.

## Uso

1. Seleccione un proyecto en la barra lateral.
2. Después de seleccionar un proyecto, aparecen las pestañas y la paginación.
3. Filtre las cadenas por modo (sin traducir, sin aprobar, todas) y por texto de búsqueda.
4. Traduzca las cadenas visibles o cadenas individuales; los resultados van a la cola de revisión.
5. Escriba las traducciones aprobadas en Crowdin desde la página de revisión.

## Actualización

Ejecute el actualizador nuevamente para verificar si hay nuevas confirmaciones:

```bash
node start.js
```

El actualizador compara los IDs de confirmación y omite la descarga cuando no haya habido cambios. Preserva `config.json` y `secret.key`.

## Notas

- Crowdin es solo de escritura: las traducciones existentes no se sobrescriben; se muestra un error 409 de conflicto cuando otra persona ya ha traducido la cadena.
- El token se almacena cifrado; la clave está en `secret.key` (no la comite).
- El idioma de la interfaz de usuario sigue el idioma configurado `targetLang`.

## Licencia

MIT

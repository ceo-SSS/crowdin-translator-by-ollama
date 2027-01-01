# 由 Ollama 提供的 Crowdin 翻译工具

一个小型 Web 工具，使用本地的 Ollama 模型翻译 Crowdin 源代码字符串。它基于 Node.js，并提供静态 UI。

## 先决条件

- Node.js 18 或更高版本
- 本地安装的 Ollama (默认 URL `http://localhost:11434`)
- 一个 Crowdin 个人访问令牌，具有 `project.source.string` (读取) 和 `project.translation` (读取/写入) 权限

## 安装

### 1. 下载更新器

建立一個空的資料夾，然後使用以下指令將 `start.js` 下載到該資料夾中：

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. 运行更新器

```bash
node start.js
```

更新器會將應用程式下載到相同的資料夾，並保留您的 config.json 和 secret.key 檔案。

### 3. 设置 Ollama

```bash
# 启动 Ollama
ollama serve

# 拉取一个翻译模型 (推荐)
ollama pull translategemma:4b
```

### 4. 配置应用程序


您也可以通过 UI 的 **设置** 面板配置所有内容。 主要字段包括：

| 字段 | 描述 | 默认值 |
|---|---|---|
| `crowdinTokenEnc` | 使用 AES-256-GCM 加密的 Crowdin 令牌 (通过 UI 设置) | — |
| `ollamaUrl` | Ollama 服务器 URL | `http://localhost:11434` |
| `model` | Ollama 模型名称 | `translategemma:4b` |
| `targetLang` | Crowdin 语言代码 | `tr` |

### 5. 启动服务器

```bash
node start.js
# 或者在 Windows 上：
start.bat
```

### 6. 打开 UI

打开 **http://127.0.0.1:3000**。 服务器启动时会打印本地 URL。 设置 `HOST=0.0.0.0` 以显示 LAN URL。

## 使用方法

1. 在侧边栏中选择一个项目。
2. 在选择项目后，会出现模式标签和分页。
3. 根据模式（未翻译、未批准、全部）和搜索文本过滤字符串。
4. 翻译可见的字符串或单个字符串；结果会发送到审查队列。
5. 从审查页面将批准的翻译写入 Crowdin。

## 更新

再次运行更新器以检查新的提交：

```bash
node start.js
```

更新器会比较提交 ID，并在没有更改时跳过下载。 它会保留 `config.json` 和 `secret.key`。

## 注意事项

- Crowdin 仅支持写入：现有的翻译不会被覆盖；如果其他人已经翻译了该字符串，会显示 409 冲突。
- 令牌存储为加密形式；密钥位于 `secret.key` 中 (请勿提交)。
- UI 的语言遵循配置的 `targetLang`。

## 许可证

MIT

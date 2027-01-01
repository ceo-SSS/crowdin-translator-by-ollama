# Ollama를 사용한 Crowdin 번역기

로컬 Ollama 모델을 사용하여 Crowdin 소스 문자열을 번역하는 작은 웹 도구입니다. Node.js에서 실행되며 정적 UI를 제공합니다.

## 사전 요구 사항

- Node.js 18 이상
- 로컬에서 Ollama 실행 (기본 URL: `http://localhost:11434`)
- `project.source.string` (읽기) 및 `project.translation` (읽기/쓰기) 범위가 있는 Crowdin 개인 액세스 토큰

## 설치

### 1. 업데이트 도구 다운로드

빈 폴더를 만들고, 다음 명령을 사용하여 `start.js`를 해당 폴더에 다운로드합니다:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. 업데이트 도구 실행

```bash
node start.js
```

업데이트 프로그램은 애플리케이션을 동일한 폴더에 다운로드하고, config.json 및 secret.key 파일을 보존합니다.

### 3. Ollama 설정

```bash
# Ollama 시작
ollama serve

# 번역 모델 가져오기 (권장)
ollama pull translategemma:4b
```

### 4. 애플리케이션 구성


또한 UI의 **설정** 패널에서 모든 설정을 구성할 수도 있습니다. 주요 필드는 다음과 같습니다:

| 필드 | 설명 | 기본값 |
|---|---|---|
| `crowdinTokenEnc` | AES-256-GCM으로 암호화된 Crowdin 토큰 (UI를 통해 설정) | — |
| `ollamaUrl` | Ollama 서버 URL | `http://localhost:11434` |
| `model` | Ollama 모델 이름 | `translategemma:4b` |
| `targetLang` | Crowdin 언어 코드 | `tr` |

### 5. 서버 시작

```bash
node start.js
# 또는 Windows에서:
start.bat
```

### 6. UI 열기

**http://127.0.0.1:3000**를 엽니다. 서버는 시작 시 로컬 URL을 출력합니다. LAN URL을 표시하려면 `HOST=0.0.0.0`을 설정합니다.

## 사용법

1. 사이드바에서 프로젝트를 선택합니다.
2. 프로젝트가 선택되면 모드 탭과 페이지네이션이 나타납니다.
3. 모드 (번역되지 않음, 승인되지 않음, 모두) 및 검색 텍스트별로 문자열을 필터링합니다.
4. 문자열을 번역하거나 개별 문자열을 번역합니다. 결과는 검토 큐로 이동합니다.
5. 검토 페이지에서 승인된 번역을 Crowdin으로 작성합니다.

## 업데이트

새 커밋을 확인하기 위해 업데이트 도구를 다시 실행합니다:

```bash
node start.js
```

업데이트 도구는 커밋 ID를 비교하고 변경 사항이 없으면 다운로드를 건너뜁니다. `config.json` 및 `secret.key`는 유지됩니다.

## 참고 사항

- Crowdin은 쓰기만 가능: 기존 번역은 덮어쓰지 않습니다. 다른 사람이 이미 번역한 문자열인 경우 409 충돌이 표시됩니다.
- 토큰은 암호화되어 저장됩니다. 키는 `secret.key`에 있습니다 (커밋하지 마세요).
- UI 언어는 구성된 `targetLang`에 따라 설정됩니다.

## 라이선스

MIT

# CLAUDE.md — trpl-sticker-library

After Effects 스크립트 독 패널 **TRPL Sticker**(CEP)와, 패널의 "TRPL Online Script" 목록에 노출되는 스크립트·익스프레션 저장소.
이 파일은 Claude(채팅·Claude Code 로컬·클라우드)가 작업을 시작할 때 따르는 규칙이다.

## 시작할 때

- 계정에 `ae-script-dev`, `ovcos-dev-guidelines`, `karpathy-guidelines` 스킬이 있으면 먼저 로드한다.
- 작업 환경을 먼저 탐색하고, 이미 가능한 방법이 있으면 그걸로 진행한다. (예: 사용자 PC의 `gh` 로그인 상태, 설치된 도구) "안 된다"고 하기 전에 확인한다.
- 응답은 한국어, 결론 먼저. 확인 안 된 내용은 추측이라고 명시한다.
- 코드 작성 전에 접근 방식을 짧게 확인받고, 수정은 필요한 부분만 한다. (전체 재작성 금지)

## 저장소 구조

```
scripts/       ← .jsx / .jsxbin  (Online Script 목록에 그대로 노출)
expressions/   ← .js / .txt      (파일 내용 전체가 익스프레션으로 적용)
README.md      ← 사용자용 설치·사용 안내
CLAUDE.md      ← 이 파일
sticker/TRPL_Sticker/  ← 패널(CEP) 소스
```

- `main` 브랜치가 기준. 목록 이름 = 파일명(확장자 제외).
- `dist` 브랜치: 릴리즈 자동화용. 빌드된 `TRPL_Sticker.zip`만 둔다. `main`과 무관.
- 스크립트·익스프레션의 기준 소스는 이 저장소다. claude.ai 프로젝트 문서 등 다른 사본보다 여기 최신본을 우선한다.

## 스크립트 작성 규칙 (scripts/)

- ExtendScript(ES3): `let/const`, 화살표 함수, 템플릿 리터럴, `forEach/map/filter/indexOf`, `JSON` 사용 금지. 필요하면 파일 안에 폴리필.
- 전체를 IIFE `(function(){ ... })();`로 감싼다. (독에서 같은 엔진으로 여러 스크립트가 실행됨)
- 수정 작업은 `app.beginUndoGroup` / `app.endUndoGroup`을 try/finally로. 독은 Undo 그룹을 만들지 않으므로 각 스크립트가 직접 관리한다.
- 속성 접근은 표시 이름이 아니라 matchName.
- 선택 검증 먼저: 활성 컴프 없음 / 레이어 미선택 / 대상 속성 없음 → 짧은 `alert()` 후 종료.
- 사용자에게 보이는 텍스트는 한국어. 파일은 UTF-8. (패널이 내려받을 때 `.jsx`에 BOM을 자동 보정)
- 외부 파일 의존 없이 단일 파일로 완결. UI가 필요하면 `Window("palette")` 또는 `Window("dialog")`.
- 파일 상단 헤더 주석: 이름, 버전, 한 줄 설명, 사용법.
- 주의: `15_SRT2TXT.jsx`는 소스에 `\uFEFF` **이스케이프 문자열 자체**가 들어 있어야 한다. 편집 도구가 실제 BOM 문자로 바꾸지 않았는지 커밋 전 확인한다.

## 익스프레션 규칙 (expressions/)

- JavaScript 엔진 기준. 적용 대상 속성 타입(1D/2D/3D/색상/경로)을 주석으로 명시.

## 커밋·푸시

- 변경 내용을 사용자에게 확인받은 뒤 `main`에 바로 push한다. (브랜치/PR 없음)
- 파일 수정 후 GitHub 캐시로 패널 반영까지 수 분 걸릴 수 있다.

## TRPL Sticker 패널 (CEP)

- 패널 소스: `sticker/TRPL_Sticker/` (zip 최상위 `TRPL_Sticker/`와 동일 구조). 릴리즈 zip은 이 폴더를 그대로 압축해 만든다.
- `sticker/`는 Online Script 목록에 노출되지 않는다. (`js/online.js`가 `scripts/`, `expressions/`만 읽음)
- 식별자는 `TRPL_Sticker`로 통일. (구 이름 `trpl_AEdock` 사용 금지)
- 버전: `CSXS/manifest.xml`의 `ExtensionBundleVersion`(3곳) = 릴리즈 태그(`v` 제외) = `CHANGELOG.md` 최상단.
- 자동 업데이트(v1.0.2+): 패널이 `releases/latest`의 `TRPL_Sticker.zip`을 받아 manifest 버전이 태그와 같은지 검증한 뒤 교체한다. 태그와 manifest 버전이 다르면 설치가 거부된다.
- zip 구조: 최상위에 `TRPL_Sticker/` 폴더, 그 안에 `CSXS/manifest.xml`.
- 배포 기본값(`defaults/`)은 관리자 PC에서 "현재 구성을 배포 기본값으로 저장"으로 만든다. 관리자 표시는 `%APPDATA%\TRPL_Sticker\admin.txt` 파일 유무로 판단.

## 릴리즈 절차

사용자가 "릴리즈해줘"라고 하면 확인 단계 없이 끝까지 진행한다.

### 로컬 Claude Code (사용자 Windows PC)

```
gh release create v<버전> TRPL_Sticker.zip --repo ovcos-dev/trpl-sticker-library --target main --title "TRPL Sticker v<버전>" --notes-file <노트> --latest
```

### 클라우드 세션 (claude.ai 채팅 / Claude Code 클라우드)

클라우드의 GitHub 프록시는 릴리즈 생성·수정을 막는다(HTTP 403). 사용자 PC의 `gh`(ovcos-dev 로그인)를 쓴다.

1. 빌드한 zip을 `dist` 브랜치에 push.
2. After Effects MCP의 `eval.run`에서 `system.callSystem`으로 PowerShell을 `-EncodedCommand`(UTF-16LE base64)로 실행.
   - `callSystem`의 반환값이 비어 오므로 결과는 `%TEMP%` 파일로 쓰고 ExtendScript `File`로 읽는다.
   - gh 경로: `C:\Program Files\GitHub CLI\gh.exe`
3. PC에서 `gh api -H Accept:application/vnd.github.raw "repos/ovcos-dev/trpl-sticker-library/contents/TRPL_Sticker.zip?ref=dist"`로 zip을 `%TEMP%\trpl_dist\`에 받고 SHA256을 대조.
4. 일치하면 위 `gh release create` 실행. 노트는 `--notes-file` 또는 `--notes`.
5. GitHub API로 latest 태그, 첨부 파일 크기·digest 확인.

- 이 방식은 After Effects가 켜져 있어야 한다.

### 확인용 설치 · 배포 기본값 가져오기 (클라우드 세션, AE 경유)

- 확인용 설치: 빌드 zip을 `dist` 브랜치 `test/TRPL_Sticker.zip`에 push → PC에서 gh로 받아 SHA 대조 → `%APPDATA%\Adobe\CEP\extensions\TRPL_Sticker`를 `%TEMP%\trpl_backup_<시각>`에 백업 → 덮어쓰기. 패널·설정 창을 다시 열면 적용(manifest가 바뀌면 AE 재시작).
- 배포 기본값: 사용자가 PC에서 "배포 기본값으로 저장"하면 설치 폴더의 `defaults/`에 저장된다. PC에서 `defaults` 폴더를 zip으로 묶어 `gh api -X PUT repos/.../contents/test/defaults.zip`(branch `dist`)로 올리고, 받아서 `sticker/TRPL_Sticker/defaults/`를 통째로 교체한다.
- 끝나면 `dist`의 `test/`는 지운다.
- 이미 릴리즈한 버전 번호로 다시 올리지 않는다. 자동 업데이트는 버전이 올라가야 받으므로, 수정이 있으면 다음 번호로 릴리즈한다.

## 저장소 밖 데이터 (참고)

```
%APPDATA%\Adobe\CEP\extensions\TRPL_Sticker\   ← 설치된 패널
%APPDATA%\TRPL_Sticker\                         ← config.json, icons\, online\, update.json, admin.txt
```

# TRPL Sticker — After Effects 스크립트 독과 수록 스크립트 정리

After Effects에서 자주 쓰는 스크립트와 익스프레션을 **아이콘 버튼 하나로 실행**하기 위해 만든 CEP 패널 `TRPL Sticker`와, GitHub 저장소(`ovcos-dev/trpl-sticker-library`)로 배포 중인 스크립트 16개·익스프레션 2개를 정리했습니다.

| 구분 | 내용 |
|---|---|
| 지원 환경 | Windows 10/11, After Effects 2025(25.0) 이상, CEP 12 |
| 다운로드 | [TRPL_Sticker.zip 최신 버전](https://github.com/ovcos-dev/trpl-sticker-library/releases/latest/download/TRPL_Sticker.zip) |
| 수록 스크립트 | 저장소 `scripts/` 16개, `expressions/` 2개 |
| 되돌리기 | 모든 실행은 **Ctrl+Z 한 번**으로 원복 |

---

## 1. TRPL Sticker를 만든 이유

- 직접 만든 AE 스크립트가 늘어나면서 `File > Scripts` 메뉴를 매번 찾아 들어가는 것이 번거로워졌습니다.
- Motion Tools 패널처럼 **아이콘 버튼으로 바로 실행**하고, 편집 모드에서 버튼을 추가·삭제·정렬하는 독을 목표로 만들었습니다.
- 스크립트는 GitHub 저장소에 올려 두고, 패널에서 목록으로 불러와 **팀원 누구나 같은 스크립트를 최신 버전으로** 쓰도록 했습니다.

## 2. 패널 사용법

![TRPL Sticker 패널](img/01_panel.jpg)

| 기능 | 방법 |
|---|---|
| 실행 | 버튼 클릭 |
| 편집 모드 시작 | 패널에 마우스를 올리면 나타나는 `+` 클릭, 또는 `≡` 메뉴 → 편집 모드 |
| 편집 모드 종료 | 패널의 빈 영역 클릭 |
| 순서 변경 / 삭제 | 편집 모드에서 드래그 / 버튼의 ✕ |
| 새 버튼 추가 | 편집 모드에서 `+` → Script / Expression 선택 |

![패널 메뉴](img/03_menu.jpg)

![편집 모드 — 버튼마다 ✕ 표시, 마지막 칸에 +](img/04_editmode.jpg)

`+`를 누르면 추가할 버튼 유형을 고릅니다.

- **Script**: 코드를 직접 입력하거나 `.jsx` 파일을 연결
- **Expression**: 선택한 속성에 익스프레션을 적용 (기존 익스프레션은 덮어씀)
- Expression 버튼은 파란 톤으로 표시되어 Script 버튼과 구분됩니다.

![버튼 유형 선택](img/05_add_type.jpg)

실행 중 오류가 나면 패널 하단에 말풍선으로 5초간 표시됩니다.

## 3. 설정 창

설정 창은 **왼쪽(패널 미리보기 + 목록) | 오른쪽(버튼 설정)** 2열로 구성됩니다. 가운데 구분선을 드래그해 폭을 조절할 수 있고, 열 폭과 창 크기는 다음에 열 때 그대로 복원됩니다.

| 영역 | 내용 |
|---|---|
| 패널 미리보기 (왼쪽 위) | 실제 버튼 크기로 표시. 버튼을 클릭하면 편집, 드래그하면 순서 변경 (패널에 바로 반영) |
| 목록 (왼쪽 아래) | 패널 설정 / Github (Script · Expression) / Add Script / Add Expression. 목록을 스크롤해도 미리보기와 검색창은 위에 고정 |
| 버튼 설정 (오른쪽) | 선택한 버튼의 이름·아이콘·색·크기·설명·도움말을 한 줄씩 편집 |

### 패널 설정

모든 버튼에 공통으로 적용되는 버튼 크기·아이콘 크기·폰트 크기, 자동 업데이트, GitHub 저장소 주소를 지정합니다.

![패널 설정](img/06_panel_settings.jpg)

맨 아래 **배포 기본값 (관리자용)**은 관리자 PC에서만 보입니다. 현재 Github 버튼 구성을 확장 폴더에 저장해 두면, 처음 설치한 사용자가 같은 구성으로 시작합니다.

![배포 기본값](img/07_panel_settings_deploy.jpg)

### 버튼 설정

목록이나 패널 미리보기에서 버튼을 고르면 오른쪽에 설정이 열립니다.

- **표시**: 표시 이름, 아이콘, 배경·테두리·아이콘 색, 아이콘·폰트 크기 (색은 프리셋을 한 번 클릭해 바로 적용)
- **동작**: 실행할 파일 또는 코드, 설명, 도움말
- 바꾼 내용은 **저장**을 눌러야 반영됩니다. 저장하지 않은 변경이 있으면 위쪽에 표시되고, **되돌리기**로 마지막 저장 상태로 돌아갑니다.

![버튼 설정](img/08_button_settings.jpg)

아이콘은 📁 버튼으로 파일을 지정하거나 🔍 버튼으로 **Iconify 아이콘을 검색**해 고를 수 있습니다.

![Iconify 아이콘 검색](img/10_icon_search.jpg)

### Github (Online Script)

목록의 **Github**에서 Script / Expression을 펼치고, 항목 오른쪽 체크 칸을 클릭하면 패널에 추가됩니다. 다시 클릭하면 패널에서 빠집니다. 뺐다가 다시 추가해도 이름·아이콘·색·설명은 그대로 복원됩니다.

![Github 목록 — 체크된 항목이 패널에 추가된 상태](img/11_online_list.jpg)

- 저장소 파일이 수정되면 패널 버튼 우측 상단에 **파란 점**이 표시되고, 목록의 **업데이트**로 최신 버전으로 교체합니다. (이름·아이콘·색상 설정은 유지)
- 내려받은 스크립트는 PC에 저장되므로 **인터넷 없이도 실행**됩니다.
- 목록은 AE 실행 시 자동 갱신되며, GitHub 요청 제한 때문에 10분에 한 번만 갱신합니다. ⟳로 수동 새로고침할 수 있습니다.

### Add Script / Add Expression (내 스크립트)

저장소에 올리지 않은 개인 스크립트는 **Add Script**, 익스프레션은 **Add Expression**의 `+`로 추가합니다. Script는 코드를 직접 붙여넣거나 **파일 연결**을 켜서 PC의 `.jsx`를 연결합니다.

![Add Script 편집 화면](img/12_execute_script.jpg)

---

## 4. 수록 스크립트 한눈에 보기

| 파일 | 한 줄 설명 | 실행 전 선택 |
|---|---|---|
| 00_Reveal Layer in Project | 레이어의 원본을 프로젝트 패널에서 찾기 | 레이어 |
| 00_Reveal and Reload | 원본 찾기 + 푸티지 다시 불러오기 | 레이어 |
| 02-Layer Chain Script | 선택 순서대로 부모 체인 연결 | 레이어 2개 이상 |
| 03-Move_Anchor_To_Parent | 자식 앵커를 부모 앵커 위치로 이동 | 자식 레이어 |
| 04-Constant_Keyframe_remover | 값이 같은 중간 키프레임 삭제 | 레이어 (또는 속성) |
| 05_num_count_01 | 텍스트에 정수 카운터 연결 | 텍스트 레이어 |
| 06_num_count_02 | 접두·접미어, 자릿수, 소수점 옵션 카운터 | 텍스트 레이어 |
| 07_SmartTimeRemap | 변화 없는 구간에 Time Remap Hold 적용 | 프리컴프 레이어 |
| 08_Simple_Curve | 두 점을 잇는 베지어 커브 + 컨트롤러 생성 | 없음 (또는 Null 1개) |
| 09_interpolation_info | 키프레임 2개의 값·시간·이징 정보 표시 | 키프레임 2개 |
| 10_Lottie_Name_Fixer | Lottie 그라디언트 컬러 꼬임 이름 검사·정돈 | 컴프 |
| 11_fake_mono_spacer | 숫자 폭을 고정해 모노스페이스처럼 표시 | 텍스트 레이어 |
| 12_OffsetToStroke | Offset Paths를 같은 두께의 Stroke로 변환 | Shape 레이어 |
| 13_Ease_Copy / 14_Ease_Paste | 키프레임 이징 복사·붙여넣기 | 키프레임 |
| 15_SRT2TXT | SRT 자막 파일을 줄별 텍스트 레이어로 배치 | 컴프 (활성화) |
| loopOut_cycle (Expression) | `loopOut("cycle")` 적용 | 속성 |
| Wiggle_Loop (Expression) | 3초마다 이어지는 반복 wiggle | 속성 |

---

## 5. 스크립트별 설명

### 00_Reveal Layer in Project / 00_Reveal and Reload

- **개발 이유**: 타임라인 레이어의 원본 소스를 프로젝트 패널에서 찾는 메뉴를 버튼 한 번으로 실행하기 위해 만들었습니다. 외부에서 수정한 푸티지를 바로 갱신해야 할 때는 Reload까지 한 번에 실행하는 버전을 씁니다.
- **사용법**: 레이어를 선택하고 실행합니다.
  - `Reveal Layer in Project`: 원본 위치만 찾아 줍니다.
  - `Reveal and Reload`: 찾은 뒤 `Reload Footage`까지 실행합니다.

![실행 후 — 프로젝트 패널에서 원본(Orange Solid)이 선택됨](img/57_reveal_after.jpg)

### 02-Layer Chain Script

- **개발 이유**: 여러 레이어를 줄줄이 부모로 연결할 때 Parent 드롭다운을 하나씩 지정하는 반복 작업을 없애기 위해 만들었습니다.
- **사용법**: 레이어를 **연결하고 싶은 순서대로** 2개 이상 선택하고 실행합니다. 먼저 선택한 레이어가 다음 레이어의 자식이 됩니다.

![실행 전 — Parent 모두 None](img/20_chain_before.jpg)

![실행 결과 알림](img/21_chain_alert.jpg)

![실행 후 — Box1→Box2→Box3→Box4로 체인 연결](img/22_chain_after.jpg)

### 03-Move_Anchor_To_Parent

- **개발 이유**: 리깅할 때 자식 레이어의 회전 축을 부모의 앵커 위치에 맞추는 작업을 화면 위치 변화 없이 한 번에 하기 위해 만들었습니다.
- **사용법**: 부모가 연결된 자식 레이어를 선택하고 실행합니다. 앵커 포인트가 부모의 앵커 위치로 이동하고, 포지션이 함께 보정되어 화면상 위치는 그대로입니다. 키프레임이 있으면 모든 키에 같은 보정이 적용됩니다.

![실행 전 — 파란 자식 레이어의 앵커가 자기 중심에 있음](img/23_anchor_before.jpg)

![실행 후 — 자식 레이어의 앵커가 부모(주황) 중심으로 이동](img/24_anchor_after.jpg)

### 04-Constant_Keyframe_remover

- **개발 이유**: 익스프레션을 베이크하면 값이 같은 키프레임이 대량으로 생겨 Lottie 출력 용량이 커집니다. 이 중복 키를 지워 용량을 줄이기 위해 만들었습니다.
- **사용법**: 레이어(또는 특정 속성)를 선택하고 실행합니다.
  1. 익스프레션이 있는 속성은 먼저 키프레임으로 변환
  2. 앞뒤 키와 값이 같은(오차 0.01 이내) 중간 키프레임 삭제
  3. 남은 익스프레션 삭제

![실행 전 — 중간에 값이 같은 키 3개가 포함된 13개 키](img/25_constkey_before.jpg)

![실행 결과 알림](img/26_constkey_alert.jpg)

![실행 후 — 값이 변하지 않는 구간의 중간 키 삭제](img/27_constkey_after.jpg)

### 05_num_count_01

- **개발 이유**: 숫자가 올라가는 카운트 애니메이션을 만들 때마다 슬라이더와 익스프레션을 직접 연결하던 작업을 자동화했습니다.
- **사용법**: 텍스트 레이어를 선택하고 실행하면 Slider Control이 추가되고, 텍스트가 슬라이더 값의 **정수**로 표시됩니다. 슬라이더에 키프레임을 주면 카운트 애니메이션이 됩니다.

![실행 전](img/28_count01_before.jpg)

![실행 후 — 슬라이더 1250.4 → 텍스트 1250](img/29_count01_after.jpg)

### 06_num_count_02 (A Text Controller)

- **개발 이유**: 05번의 확장판입니다. 퍼센트·통화 기호, 자릿수 맞춤(00, 000), 소수점 표시가 필요한 경우를 하나의 창에서 처리하기 위해 만들었습니다.
- **사용법**: 텍스트 레이어를 선택하고 실행하면 설정 창이 열립니다.
  - `Prefix` / `Suffix`: 숫자 앞뒤에 붙일 문자 (예: `$`, `%`)
  - `Zero Padding`: 자릿수 맞춤 (None / 00 / 000 / 0000)
  - `Decimals`: 소수점 자릿수 (0~3)
  - 옵션을 정하고 **Apply to Selected**를 누르면 선택한 텍스트 레이어 전체에 적용됩니다.

![A Text Controller 창 — Suffix %, Decimals 1](img/30_count02_ui.jpg)

![적용 후 — 슬라이더 42.5 → 42.5%](img/31_count02_after.jpg)

### 07_SmartTimeRemap

- **개발 이유**: 프리컴프 안에서 아무것도 움직이지 않는 구간도 매 프레임 렌더되어 시간이 낭비됩니다. 변화가 없는 구간을 Time Remap Hold로 고정해 **렌더 시간을 줄이기** 위해 만들었습니다.
- **사용법**: 프리컴프 레이어를 선택하고 실행합니다.
  - 내부의 키프레임·익스프레션 속성을 분석해 변화 없는 구간을 찾습니다.
  - 중첩 프리컴프도 안쪽부터 재귀적으로 처리합니다.
  - 이미 Time Remap이 켜진 레이어, 숨긴 레이어, 가이드 레이어는 건너뜁니다.

![실행 전 — 0~1초, 3~4초에만 움직임이 있는 프리컴프](img/32_timeremap_before.jpg)

![실행 결과 알림](img/33_timeremap_alert.jpg)

![실행 후 — 정지 구간에 Hold 키프레임이 생성된 Time Remap](img/34_timeremap_after.jpg)

### 08_Simple_Curve

- **개발 이유**: 팔·다리(limb)처럼 두 점을 휘어진 선으로 이어야 할 때, 커브와 컨트롤러를 매번 직접 만드는 대신 한 번에 생성하기 위해 만들었습니다. (아직 개선 중인 스크립트입니다.)
- **사용법**: 컴프를 열고 실행하면 `Curve` Shape 레이어와 `pointStart` / `pointEnd` Null 2개가 생성됩니다.
  - 두 Null을 움직이면 커브가 따라옵니다.
  - `Center`, `Handle`, `Vertical`, `Angle` 슬라이더로 휘는 정도와 방향을 조절합니다.
  - Null 하나를 선택하고 실행하면 그 Null을 `pointEnd`로 쓸지 묻습니다.
  - 여러 번 실행해도 레이어 이름이 겹치지 않게 번호가 붙습니다.

![실행 후 — 생성된 커브와 컨트롤 이펙트, 양 끝의 Null](img/35_curve_after.jpg)

![생성되는 레이어 — pointStart, pointEnd, Curve](img/35b_curve_layers.jpg)

![두 Null을 옮기면 커브가 따라옴](img/36_curve_moved.jpg)

### 09_interpolation_info (Keyframe Info)

- **개발 이유**: 개발자에게 모션 스펙을 전달할 때 필요한 값 변화, 시간(ms), 이징 정보를 키프레임에서 바로 읽어 오기 위해 만들었습니다. 반대로 cubic-bezier 값을 받아 AE 키프레임에 적용하는 기능도 넣었습니다.
- **사용법**: 키프레임 2개를 선택하고 창의 **가져오기**를 누릅니다. `속성 : 시작값 → 끝값 / ms / 이징` 형식으로 표시됩니다.
  - `px` ↔ `dp`: DPI 기준으로 단위 변환
  - `실제값` ↔ `상대값`: 절대값 또는 변화량 표시
  - `xy 생략` ↔ `xy 표시`: 위치 속성의 값 표시 여부
  - `Bezier` 칸에 `[x1, y1, x2, y2]`를 입력하고 **적용**하면 선택한 키에 이징이 적용됩니다.

![Keyframe Info 창](img/37_interp_ui.jpg)

![가져오기 결과 — Position X : 200px → 800px / 1000ms / Sine.InOut80](img/38_interp_read.jpg)

**설정**에서 DPI, 상대값 표시 형식, 이징 이름을 표시할 때 참조할 프리셋(easings.net / Flutter)을 고릅니다.

![설정 창](img/39_interp_settings.jpg)

### 10_Lottie_Name_Fixer

- **개발 이유**: Bodymovin은 그라디언트 컬러를 읽을 때 레이어·그룹·그라디언트 **이름을 부분 문자열로 검색**합니다. 그래서 한 이름이 다른 이름 안에 통째로 포함되면(예: `Radial_Gradient Fill 1`과 `Radial_Gradient Fill 12`) 엉뚱한 그라디언트 색을 읽어 Lottie 결과물의 색이 꼬입니다. 이 문제를 출력 전에 검사하고 정돈하기 위해 만들었습니다.
- **사용법**: 검사할 컴프를 열거나 프로젝트 패널에서 컴프를 선택하고 실행합니다. 안에 들어 있는 프리컴프까지 함께 검사합니다.
  - 충돌이 없으면 "문제 없음"으로 끝납니다.
  - 충돌이 있으면 목록과 정돈 방식을 보여 줍니다.
    - **안전 정돈(기본)**: 충돌한 이름 뒤에만 `[01]` 번호 추가
    - **랜덤 이름**: 그라디언트 경로의 이름 전체를 랜덤으로 변경
  - 정돈 후 **프로젝트를 저장한 다음** Bodymovin으로 출력합니다. (Bodymovin은 저장된 .aep에서 그라디언트를 읽습니다.)
- **주의**: 이름을 참조하는 익스프레션이 있으면 연결이 깨질 수 있습니다.

![충돌이 없을 때](img/40_lottie_ok.jpg)

![충돌 목록과 정돈 방식 선택](img/41_lottie_ui.jpg)

![정돈 완료 알림](img/42_lottie_done.jpg)

![정돈 후 — 충돌한 그룹 이름 뒤에 [01] 추가](img/43_lottie_after.jpg)

### 11_fake_mono_spacer

- **개발 이유**: 숫자 카운트에 쓰는 폰트가 고정폭(모노스페이스)이 아니면 숫자가 바뀔 때마다 글자 폭이 달라져 텍스트가 흔들립니다. 일반 폰트로도 **전체 폭이 일정하게 유지**되도록 모노스페이스를 흉내 내기 위해 만들었습니다.
- **사용법**: 기준이 될 텍스트 레이어를 선택하고 실행합니다.
  - 원본은 `TEXT_BASE`로 이름이 바뀌고 숨겨지며, `Value`(숫자)와 `Target Width`(목표 폭) 슬라이더가 추가됩니다.
  - 화면에 보이는 `TEXT_OUTPUT` 레이어가 생성되고, 자간(Tracking)이 자동 조절되어 항상 `Target Width` 폭을 유지합니다.
  - 숫자는 `Value` 슬라이더로 바꿉니다. (기본 3자리 0 채움)

![실행 전 — 기준 텍스트 1111](img/44_mono_before.jpg)

![Value 111](img/45_mono_111.jpg)

![Value 808 — 숫자가 바뀌어도 전체 폭 동일](img/46_mono_808.jpg)

### 12_OffsetToStroke

- **개발 이유**: Figma에서 가져온 스트로크가 AE에서 `Offset Paths`로 처리되는 경우가 있습니다. 이런 도형을 일반적인 `Stroke`로 바꾸기 위해 만들었습니다. (자주 쓰지는 않습니다.)
- **사용법**: Shape 레이어를 선택하고 실행합니다. Offset Paths를 직접 선택하면 선택한 것만 변환합니다.
  - Stroke 두께 = Offset Amount × 2
  - Stroke 색 = 같은 그룹의 Fill 색 (없으면 흰색)
  - Amount 키프레임은 값 ×2로 이징까지 복사
  - Amount가 음수면 건너뛰고 알림

![실행 전 — Offset Paths 1](img/47_offset_before.jpg)

![실행 결과 알림](img/48_offset_alert.jpg)

![실행 후 — Stroke 1로 대체, 화면상 모양은 동일](img/49_offset_after.jpg)

### 13_Ease_Copy / 14_Ease_Paste

- **개발 이유**: 한 레이어에 맞춘 이징을 다른 레이어 키프레임에 그대로 옮기기 위해 만들었습니다. 처음에는 독 기본 기능으로 넣으려 했으나, 개별 스크립트 2개로 분리해 저장소에서 업데이트하는 방식으로 정했습니다.
- **사용법**
  1. 원본 속성 **1개**에서 키프레임을 선택하고 `13_Ease_Copy` 실행
  2. 대상 키프레임을 선택하고 `14_Ease_Paste` 실행 (여러 속성 가능)
- **동작 방식**
  - interpolation 타입, speed, influence, continuous, auto bezier를 복사합니다.
  - speed는 구간 평균 속도 대비 비율로 저장하므로, 값 범위가 다른 속성에 붙여도 커브 모양이 유지됩니다.
  - 복사한 값은 AE 설정에 저장되어 **AE를 재시작해도 유지**됩니다.
  - 선택한 키 개수가 복사한 개수와 다른 속성이 하나라도 있으면 경고 후 전체 중단합니다.

![실행 전 — Eased(아래)는 이징 키, Linear(위)는 선형 키](img/51_ease_before.jpg)

![붙여넣기 후 — Linear 레이어 키도 이징 키로 변경](img/52_ease_after.jpg)

![키프레임 개수가 다를 때의 경고](img/53_ease_mismatch.jpg)

### 15_SRT2TXT

- **개발 이유**: SRT 자막(가사) 파일의 타이밍대로 텍스트 레이어를 하나씩 만들고 배치하는 반복 작업을 줄이기 위해 만들었습니다.
- **사용법**
  1. 텍스트를 넣을 컴프를 열어 활성화
  2. `15_SRT2TXT` 실행 → SRT 파일 선택
- **동작 방식**
  - 자막 한 줄(블록)마다 텍스트 레이어를 1개씩 만들고, 레이어 시작·끝을 SRT의 시작·끝 시간에 맞춥니다.
  - 여러 줄 자막은 한 레이어 안에서 줄바꿈으로 유지합니다.
  - 글자 크기 64, 흰색, 가운데 정렬, 위치 (960, 900)으로 만들고 앞뒤 0.3초 페이드 인/아웃 키를 넣습니다. (자막 길이가 짧으면 페이드 길이를 자동으로 줄임)
  - SRT 파일은 UTF-8로 읽습니다. 자막을 찾지 못하면 형식·인코딩 확인 안내를 띄웁니다.
  - 생성 전체가 Undo 1회로 되돌려집니다.

### Expression: loopOut_cycle

- **개발 이유**: 가장 자주 쓰는 반복 익스프레션을 타이핑 없이 버튼 하나로 넣기 위해 등록했습니다.
- **사용법**: 키프레임이 있는 속성을 선택하고 `LO/C` 버튼을 누르면 `loopOut("cycle")`이 적용됩니다. 기존 익스프레션은 덮어씁니다.

![실행 전 — Rotation 선택](img/54_loop_before.jpg)

![실행 후 — loopOut("cycle") 적용](img/55_loop_after.jpg)

### Expression: Wiggle_Loop

- **개발 이유**: 일반 `wiggle()`은 반복되지 않아 루프 영상에서 끝과 처음이 튑니다. 정해진 주기마다 자연스럽게 이어지는 wiggle이 필요해 만들었습니다.
- **사용법**: 속성을 선택하고 적용합니다. 코드 상단 값을 바꿔 조절합니다.
  - `freq`: 초당 흔들림 횟수 (기본 2)
  - `amp`: 진폭 (기본 20)
  - `loopTime`: 반복 주기(초) (기본 3)

```javascript
freq = 2;
amp = 20;
loopTime = 3;
t = time % loopTime;
w1 = wiggle(freq, amp, 1, 0.5, t);
w2 = wiggle(freq, amp, 1, 0.5, t - loopTime);
linear(t, 0, loopTime, w1, w2);
```

---

## 6. 설치 요약

1. `TRPL_Sticker.zip`을 내려받아 압축을 풉니다.
2. 폴더 안의 `enable_debug_mode.reg`를 실행합니다. (서명되지 않은 CEP 확장 허용, 최초 1회)
3. AE를 완전히 종료하고 `TRPL_Sticker` 폴더를 `%APPDATA%\Adobe\CEP\extensions\`에 복사합니다.
4. AE에서 **Window > Extensions > TRPL Sticker**를 엽니다.

버튼 구성·아이콘·내려받은 스크립트는 `%APPDATA%\TRPL_Sticker\`에 저장되므로, 새 버전으로 업데이트해도 유지됩니다.

v1.0.2부터는 **자동 업데이트**를 지원합니다. GitHub에 새 버전이 올라오면 AE를 실행할 때 자동으로 설치되고, 설정 창 → 패널 설정 → 업데이트에서 끄면 패널 알림을 눌러 직접 설치합니다.

자세한 설치·문제 해결은 [저장소 README](https://github.com/ovcos-dev/trpl-sticker-library)를 참고하세요.

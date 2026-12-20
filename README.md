# Beyond Frame — 이서현 Seohyun Lee 포트폴리오

Geometric Editorial × Swiss Graphic Design × Interactive Archive 콘셉트의 정적 웹사이트입니다.
HTML / CSS / JavaScript만 사용했고, 외부 라이브러리·백엔드·빌드 과정이 없어 GitHub Pages에 그대로 올리면 작동합니다.

```
portfolio/
├─ index.html      ← 화면의 뼈대 (거의 수정할 일 없음)
├─ style.css       ← 디자인 (맨 위 변수로 색상/폰트/속도 변경)
├─ script.js       ← 동작 (캐러셀, 전환, 영상 플레이어, 전체화면 감상 모드 등)
├─ projects.js     ← ★ 내용 (제목, 작품, 프로필, 연락처) — 주로 이 파일만 수정
├─ README.md
└─ assets/
   ├─ projects/
   │  ├─ 001-feel-the-music/        video.mp4, cover.webp
   │  ├─ 002-code-sugar/            video.mp4, cover.webp
   │  ├─ 003-sugar-archive/         01-cover, 02-interface, 03-specimen (.webp)
   │  ├─ 004-character-collection/  01-nula, 02-lula (.webp)
   │  ├─ 005-soma/                  01~07 Basic System 페이지 (.webp), thumb.webp, brand-manual.pdf
   │  └─ 006-typo-object/           01-cover, 02-keyring, 03-design, 04-production-design (.webp, .pdf)
   ├─ images/      ← 프로필 사진 등 (선택)
   └─ fonts/       ← 직접 쓸 폰트 파일 (선택)
```

---

## 1. 작품 파일 (모두 포함되어 있어요)

| 작품 | 파일 | 메모 |
|---|---|---|
| 001 FEEL THE MUSIC | `video.mp4` (20MB), `cover.webp` | 원본 그대로 사용 (이미 웹용 H.264/AAC). `cover.webp`는 영상 6.8초의 타이틀 장면 |
| 002 CODE:SUGAR | `video.mp4` (24MB), `cover.webp` | 원본 68MB → H.264/AAC로 다시 압축 (화질 유사도 98.8%). `cover.webp`는 마지막 로고 장면 |
| 003 SUGAR ARCHIVE | `01-cover`, `02-interface`, `03-specimen` | 받은 파일 그대로 |
| 004 CHARACTER COLLECTION | `01-nula`, `02-lula` | 받은 파일 그대로 |
| 005 SOMA | `01-symbol-mark` ~ `07-graphic-motif`, `thumb.webp`, `brand-manual.pdf` | 매뉴얼 4·5·8·10·16·21·24쪽(Basic System)을 이미지로 추출. 썸네일은 심볼마크만 담은 16:9 이미지 |
| 006 TYPO OBJECT | `01-cover`, `02-keyring`, `03-design`, `04-production-design.webp/.pdf` | PDF 도안을 원본 비율 그대로 이미지로 변환해 갤러리 4번째에 배치, PDF 원본은 버튼으로 열람 |

**영상**
- 사이트 안의 HTML5 영상 플레이어로 재생돼요. (외부 이동·다운로드 없음, 자동재생 없음)
- 재생/일시정지, 재생 위치, 음량/음소거, 전체화면 버튼이 있고, 영상 원본 비율이 유지돼요.
- 키보드: 플레이어 안에서 `스페이스` 재생/정지, `M` 음소거, `F` 전체화면
- 다른 작품으로 이동하거나, 상세 화면을 닫거나, ABOUT/CONTACT로 가면 자동으로 일시정지돼요.
- 모든 영상과 PDF는 GitHub 웹 업로드 제한(파일당 25MB) 안에 들어가요.

**새 이미지를 추가할 때**
- 가로 1600~2400px, 장당 1MB 이하 권장 → [Squoosh](https://squoosh.app)로 압축
- 이미지 확장자는 `.jpg / .png / .webp` 어느 것이든 돼요. 이름만 맞추면 자동으로 찾아요.
- 파일 이름에는 영문 소문자, 숫자, `-`, `_`만 쓰세요. (한글·공백 ❌, GitHub Pages는 대소문자 구분)
- 파일이 없으면 그 자리에 `FILE NOT FOUND — 경로`가 보여요.

## 2. 내용 바꾸기 (projects.js)

| 바꾸고 싶은 것 | projects.js 위치 |
|---|---|
| 제목, 이름, 부제, 키워드, 로고 | `owner` |
| 카테고리 버튼 | `categories` |
| 연계 프로젝트 설명 | `universes` |
| 작품 정보 | `projects` |
| ABOUT 페이지 | `profile` |
| CONTACT 링크 | `contacts` |

- 정보가 없는 항목은 `""`로 비워 두면 화면에서 자동으로 숨겨져요. (예: 제작 과정 `process: []`)
- **연락처 추가**: `contacts`의 각 항목에 `value`와 `href`를 채우세요. (아래 3번 참고)
- **프로필 사진**: `assets/images/profile.jpg`를 넣고 `profile.photo: "assets/images/profile.jpg"`로 바꾸세요. 비워 두면 사진 칸 없이 소개글이 넓게 배치돼요.
- **사용 프로그램(TOOLS)**: `profile.tools`에 예시 형식대로 추가하면 ABOUT에 섹션이 생겨요.
- **SOMA, TYPO OBJECT의 AI 활용 여부**: 아직 정보가 없어서 비워 두었어요. 알려주시면 `ai: { label: "...", note: "..." }`로 채우면 돼요.
- 저장 후 브라우저를 새로고침하면 바로 반영돼요. 화면이 까맣게만 나오면 대부분 쉼표나 따옴표가 빠진 경우예요. `F12` → Console 탭에 빨간 오류 줄 번호가 나와요.

## 3. 디자인 바꾸기 (style.css 맨 위)

```css
--bg: #F7F7F4;        /* 배경 */
--ink: #242424;       /* 글자 */
--accent: #FF633F;    /* 오렌지 — 활성 메뉴, 삼각형, 선택 표시, 화살표 */
--grid: #D8D8D5;      /* 그리드 선 */
--cols: 12;           /* 화면 그리드 칸 수 (휴대폰은 자동으로 4칸) */
--fs-hero: ...;       /* HOME 제목 크기 */
--fs-page: ...;       /* ABOUT · CONTACT 큰 제목 크기 */
--autoplay: 4200;     /* 갤러리가 한 칸씩 넘어가는 간격(ms). 0이면 자동 넘김 없음 */
```

- 화면 전체에 12단 그리드(세로선)와 구조선(가로선)이 깔려 있어요. 정렬 기준은 세 개예요.
  - **1칸 선**: 이름, 메타 정보, 제목 첫 줄, 첫 번째 작품
  - **3칸 선**: 제목 둘째 줄(Frame. / CONNECT. / Profile.), 카테고리 필터, ABOUT 본문
  - **9칸 선**: 메뉴, 소개 문구, 작품 설명
- 오렌지 삼각형은 사이트의 작은 시그니처 심볼이에요. 제목 둘째 줄(Frame. / CONNECT. / Profile.) 앞에 24~34px 크기로 붙고, 같은 모양이 활성 메뉴·필터·작품 선택 표시·라벨에도 반복돼요. 크기는 style.css의 `--tri-w`로 바꿀 수 있어요.
- 갤러리는 멈춰 있을 때 항상 그리드 선에 맞춰 서고, 약 4초마다 한 칸씩 넘어가요. 드래그한 뒤에도 가장 가까운 칸에 맞춰져요.
- 둥근 모서리, 그림자, 그라데이션은 쓰지 않아요.

**갤러리 썸네일 (16:9)**
- `projects.js`에서 작품마다 `thumbFit: "cover"`(기본, 꽉 차게) 또는 `"contain"`(잘리지 않게), `thumbPos`, `thumbBg`로 조절해요.

**CONTACT 연락처 입력**
- `projects.js` 맨 아래 `contacts`에 Email, Instagram, GitHub 세 칸이 있어요.
- `value`(보이는 글자)와 `href`(주소)를 둘 다 채운 항목만 클릭할 수 있는 링크가 되고, 비어 있으면 "To be added"로 표시돼요.

## 4. 내 컴퓨터에서 미리보기

영상·폰트까지 정확히 보려면 로컬 서버로 여는 걸 추천해요.
- VS Code: 확장 프로그램 **Live Server** 설치 → `index.html` 우클릭 → *Open with Live Server*

## 5. GitHub Pages로 배포하기

**처음 올릴 때**
1. [github.com](https://github.com) 로그인 → 오른쪽 위 **+** → **New repository**
2. 이름 입력 (예: `portfolio`) → **Public** → **Create repository**
3. **uploading an existing file** 클릭
4. `portfolio` 폴더 **안의 내용물**(index.html, style.css, script.js, projects.js, README.md, assets 폴더)을 전부 드래그해서 올리기
   - `index.html`이 저장소 맨 위(루트)에 있어야 해요.
   - 파일이 많으면 나눠서 올려도 돼요. (예: 코드 파일 먼저 → assets 폴더)
   - 영상과 PDF가 커서 업로드에 몇 분 걸릴 수 있어요. 진행 막대가 끝날 때까지 기다린 뒤 Commit 하세요.
5. **Commit changes** 클릭
6. **Settings** → 왼쪽 **Pages** → Source: **Deploy from a branch** → Branch: **main**, **/(root)** → **Save**
7. 1~3분 뒤 주소가 나타나요: `https://아이디.github.io/portfolio/`

**기존 저장소의 파일을 교체할 때**
1. 저장소에서 **Add file → Upload files**
2. 새 `index.html`, `style.css`, `script.js`, `projects.js`, `README.md`와 `assets` 폴더를 드래그 → **Commit changes**
   - 같은 이름의 파일은 자동으로 덮어써져요.
3. 예전 임시 파일(`assets/images/001-1.svg` 같은 것)은 저장소에서 파일을 열고 **…** → **Delete file**로 지우세요. (남아 있어도 사이트에는 영향 없어요.)
4. 1~2분 뒤 반영돼요. 안 보이면 `Ctrl+Shift+R`(Mac: `Cmd+Shift+R`)로 강력 새로고침하세요.

## 6. 사이트 기능 요약

- 최초 접속 인트로 (같은 탭에서는 한 번만, 클릭/아무 키로 건너뛰기)
- 메인 갤러리(무한 순환): 16:9 썸네일, 한 칸씩 자동 넘김(그리드에 맞춰 정렬), 드래그, 관성, 휠, 스와이프, 하단 진행선과 좌우 버튼 (작품 6개를 화면 너비만큼 시각적으로만 반복, 필터 결과가 1~2개면 반복 없이 정렬). 상세 화면에서는 작은 크기로 부드럽게 줄어듦
- 카테고리 필터 ALL / MOTION / INTERACTIVE / BRANDING / GRAPHIC
- 썸네일 → 상세 이미지 확대 전환, 텍스트 순차 등장, 상세 화면에서 캐러셀 자동 숨김
- **전체화면 감상 모드**: 이미지 클릭 또는 우측 하단 확대 아이콘 → 제자리에서 확대, ← → / 스와이프 이동, ESC / CLOSE로 닫기, 닫으면 마지막으로 본 이미지 위치 유지
- 영상: 차분한 커스텀 HTML5 플레이어 (playsinline, preload="metadata", 자동재생 없음), 재생·일시정지·재생 위치·음량·음소거·전체화면, 감상 모드로 전환해도 재생 위치·음량 유지, 다른 화면으로 가면 자동 일시정지
- 연계 프로젝트(RELATED PROJECTS): CODE:SUGAR 세계관 3개 작품을 사이트 안에서 바로 이동
- 실제 웹사이트 / 브랜드 매뉴얼 PDF는 새 탭에서 열기
- 작품별 주소 (`#work-003`), 브라우저 뒤로 가기 지원
- 키보드 탐색, 포커스 표시, 스크린리더 라벨, `prefers-reduced-motion` 지원

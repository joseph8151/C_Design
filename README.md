# CERTO DESIGN — Homepage

Creative Design Studio / Brand Experience Studio 홈페이지.
빌드 도구 없이 동작하는 정적 사이트입니다. (HTML + CSS + Vanilla JS)

브랜드의 아이디어를 **캐릭터 → 오브제 → 공간 → 경험**으로 확장하는 스튜디오라는 인상을
사이트 전체가 하나의 전시(Digital Gallery)처럼 전달하도록 구성했습니다.

---

## 실행

빌드 과정이 없습니다. 웹 서버로 폴더를 열기만 하면 됩니다.

```bash
python3 -m http.server 8000
# http://localhost:8000
```

> `index.html` 을 파일로 직접 열어도(file://) 대부분 동작하지만,
> 브라우저 보안 정책상 `data/*.json` 을 읽지 못해 통계 숫자는 내장 기본값으로 표시되고
> 프로젝트 상세 페이지(`project.html`)는 열리지 않습니다. 반드시 웹 서버로 확인하세요.

## 배포

### GitHub Pages (정식 배포)

`.github/workflows/deploy.yml` 이 작업 브랜치에 푸시될 때마다 저장소 루트를 그대로 게시합니다.
**최초 1회만 저장소 설정이 필요합니다.**

1. **Settings → Pages → Build and deployment → Source: `GitHub Actions`**
2. **Settings → Actions → General → Workflow permissions: `Read and write permissions`**
3. Actions 탭에서 `Deploy to GitHub Pages` 워크플로 **Re-run**

이후 주소: `https://joseph8151.github.io/C_Design/`

> 설정 전에는 워크플로가 `Resource not accessible by integration` 으로 실패합니다.
> 사이트 빌드 문제가 아니라 게시 권한 문제이며, 위 설정 후 정상 동작합니다.

배포 전에 워크플로가 `tools/make_artwork.py` 를 다시 실행해 커밋된 SVG와 생성기가
일치하는지 검증합니다. 이미지를 실제 사진으로 교체하면 이 단계는 제거하세요.

### 단일 파일 번들

CSS·JS·이미지·데이터를 하나의 HTML로 합칩니다. 파일 하나만 올릴 수 있는 환경이나
공유용 프리뷰에 사용합니다.

```bash
python3 tools/build_bundle.py              # dist/certo-design.html
python3 tools/build_bundle.py --fragment   # 문서 셸을 호스트가 제공하는 경우
```

번들에서는 두 가지가 달라집니다.

- 한글 폰트가 Pretendard(jsDelivr) → **Gothic A1**(Google Fonts)로 교체됩니다.
  번들은 Google Fonts 외 외부 호스트를 참조하지 않습니다.
- 파일이 하나뿐이라 프로젝트 상세 링크가 `#work` 로 대체됩니다.
  상세 페이지가 필요하면 정식 배포본을 사용하세요.

## 파일 구조

```
index.html              메인 홈페이지 (전 섹션)
project.html            프로젝트 상세 템플릿 (?slug=... 로 data/works.json 을 읽음)
assets/css/base.css     디자인 토큰 · 타이포그래피 · 공통 컴포넌트
assets/css/sections.css 섹션별 레이아웃
assets/js/app.js        인터랙션 전체
assets/img/works/       프로젝트 이미지
assets/img/system/      파비콘
data/site.json          ★ 관리자 편집: 숫자 · 연락처
data/works.json         ★ 관리자 편집: 프로젝트 상세 데이터
tools/make_artwork.py   임시 이미지 생성기 (실제 사진으로 교체 시 불필요)
tools/build_bundle.py   단일 파일 번들러 (dist/ 로 출력, git 추적 안 함)
.github/workflows/      GitHub Pages 자동 배포
```

---

## 관리자가 직접 고치는 항목

### 1. 숫자 영역 — `data/site.json`

**현재 숫자는 실제 실적이 아니라 임시 표시값(placeholder)입니다.**
실제 수치를 확인한 뒤 아래 값을 바꾸고 `statsArePlaceholders` 를 `false` 로 변경하세요.

```json
{
  "statsArePlaceholders": true,
  "stats": [
    { "value": "120+", "label": "Projects" },
    { "value": "45+",  "label": "Brands" },
    { "value": "15+",  "label": "Industries" },
    { "value": "10+",  "label": "Years Experience" }
  ]
}
```

- `value` 를 `""` 로 두면 화면에 `—` 로 표시됩니다 (숫자를 아직 확정하지 못했을 때).
- `statsArePlaceholders: true` 인 동안에는 브라우저 콘솔에 교체 안내가 출력됩니다.
- 파일을 읽지 못하는 환경을 대비해 `assets/js/app.js` 상단 `FALLBACK_STATS` 에 같은 값이
  들어 있습니다. 숫자를 바꿀 때 두 곳을 함께 수정하면 어떤 상황에서도 동일하게 보입니다.

### 2. 프로젝트 — `data/works.json`

프로젝트 상세 페이지의 내용입니다. `slug` 는 `index.html` 의 링크(`project.html?slug=...`)와
일치해야 합니다. **클라이언트명은 실제 고객사가 아닌 임시 표기(예: "Global Beauty Brand")이므로
실제 프로젝트로 교체하세요.** 메인 페이지의 프로젝트 목록은 편집 레이아웃이 프로젝트마다
다르게 짜여 있어 `index.html` 에서 직접 수정합니다.

### 3. 연락처

`index.html` 과 `project.html` 의 `hello@certodesign.com`, 전화번호, 주소를 실제 정보로 바꾸세요.

### 4. 문의 폼 연동

기본 상태에서는 메일 앱으로 내용을 전달합니다(전송 실패 없음). 실제 서버로 받으려면
`index.html` 의 `<form class="form" data-form ...>` 에 엔드포인트를 추가하세요.

```html
<form class="form" data-form data-endpoint="https://api.example.com/inquiry" novalidate>
```

지정하면 폼 내용을 JSON(`POST`)으로 전송하고, 성공/실패 메시지를 폼 하단에 표시합니다.

---

## 이미지 교체

`assets/img/works/` 의 이미지는 실제 사진이 준비되기 전까지 사용하는 **아트디렉션된 임시
이미지**입니다. 스톡 사진 대신 사이트의 컬러·톤에 맞춘 추상 컴포지션으로 생성했습니다.

**같은 파일명 · 같은 비율**로 실제 사진(JPG/WebP 권장)을 넣으면 코드 수정 없이 반영됩니다.
`index.html` 의 `src` 확장자와 `width`/`height` 속성만 실제 파일에 맞춰 바꿔 주세요
(레이아웃 흔들림 방지를 위해 두 속성은 반드시 유지).

| 파일 | 비율 | 쓰이는 곳 |
|---|---|---|
| `hero-popup` | 3:4 | 히어로 리드 이미지 |
| `hero-character` / `hero-object` | 1:1 | 히어로 |
| `hero-tree` | 2:3 | 히어로 |
| `hero-space` | 4:3 | 히어로 |
| `hero-exhibition` | 16:9 | 히어로 |
| `d-*` | 3:4 | What We Create 호버 프리뷰 (8종) |
| `w-01` ~ `w-12` | 개별 (아래 HTML 참조) | Selected Works |
| `f-popup` / `f-seasonal` | 21:9 | 섹션 대형 비주얼 |
| `f-seasonal-2` / `f-seasonal-3` | 3:4 | 시즌 갤러리 |
| `f-about` | 3:4 | About |
| `j-*` | 5:4 | 캐릭터 확장 4단계 |
| `p-01` ~ `p-06` | 4:3 | 프로세스 6단계 |

임시 이미지를 다시 만들거나 색을 조정하려면:

```bash
python3 tools/make_artwork.py
```

생성 결과는 결정적(deterministic)이라 여러 번 실행해도 동일한 이미지가 나옵니다.

---

## 디자인 시스템

| | |
|---|---|
| 배경 | `#F7F5F0` `#EFECE5` `#FFFFFF` |
| 텍스트 | `#191919` `#333333` |
| 포인트 | `#FF5C35` `#FFCE3A` `#5B5FF5` |
| 다크 챕터 | Forest `#10241C` · Burgundy `#2A0F16` · Ink `#191919` |
| 영문 | Manrope (Neue Haas / Neue Montreal 계열 그로테스크) |
| 한글 | Pretendard |

포인트 컬러는 UI 전반에 뿌리지 않고 **이미지와 최소한의 강조(호버, 인덱스, CTA)에만** 사용합니다.
큰 영문 타이포(최대 ~15rem)와 작은 한글 본문(~0.9rem)의 대비가 전체 톤을 만듭니다.

모든 값은 `assets/css/base.css` 상단 CSS 변수로 모여 있습니다. 색·간격·타입 스케일은
그 블록만 수정하면 사이트 전체에 반영됩니다.

## 섹션 구성

1. Hero — 비대칭 콜라주 + 패럴랙스
2. Ticker — 분야 스크롤 띠
3. What We Create — 대형 타이포 8분야, 호버 시 이미지 전환
4. Selected Works — 크기가 모두 다른 에디토리얼 그리드 + 가로 스크롤 레일
5. Pop-up — 대형 비주얼 + 01–06 프로세스
6. Character — Character → Object → Space → Experience
7. Seasonal — 다크 그린 챕터
8. From Sketch to Reality — 01–06 단계별 이미지
9. One Studio. Endless Possibilities. — 단어 회전 인터랙션
10. Who We Work With / Project Scale / Numbers
11. About / Project Inquiry / Footer

## 인터랙션

Smooth scroll · 이미지 wipe reveal · 텍스트 라인 reveal · 패럴랙스 · 가로 드래그 스크롤 ·
호버 이미지 프리뷰 · 마그네틱 버튼 · 커스텀 커서 · 호버 줌 · 스크롤 연동 네비게이션 ·
모바일 고정 문의 버튼.

WebGL이나 무거운 애니메이션 라이브러리는 사용하지 않았습니다. 외부 의존성은 웹폰트 2종뿐입니다.

- 모든 애니메이션은 `transform` / `opacity` / `clip-path` 기반이며 `requestAnimationFrame` 으로 제한됩니다.
- `prefers-reduced-motion` 을 켠 사용자에게는 모든 모션이 즉시 비활성화됩니다.
- JS가 실행되지 않아도 전체 콘텐츠가 그대로 읽힙니다 (숨김 시작 상태는 모두 `.js` 스코프).
- 커스텀 커서 · 마그네틱 버튼 · 드래그는 정밀 포인터(마우스) 환경에서만 활성화됩니다.

## 브라우저 지원

최신 Chrome / Safari / Edge / Firefox. `IntersectionObserver`, CSS `clamp()`, `aspect-ratio`,
`:focus-visible` 를 사용합니다. 미지원 브라우저에서는 애니메이션 없이 정적으로 표시됩니다.

## 접근성

시맨틱 헤딩 구조, 본문 바로가기 링크, 키보드 포커스 스타일, `aria-expanded` 상태 관리,
장식 이미지 `alt=""` 처리, 폼 라벨 연결, 한글 오류 메시지를 적용했습니다.

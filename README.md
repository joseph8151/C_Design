# CERTO DESIGN — Homepage

Creative Design Studio / Brand Experience Studio 홈페이지.
빌드 도구 없이 동작하는 정적 사이트입니다. (HTML + CSS + Vanilla JS)

브랜드의 아이디어를 **캐릭터 → 오브제 → 공간 → 경험**으로 확장하는 스튜디오라는 인상을
사이트 전체가 하나의 전시(Digital Gallery)처럼 전달하도록 구성했습니다.

---

## 실행

```bash
npm install
npm run dev          # http://localhost:8787
```

`wrangler dev` 는 배포 환경과 동일하게 동작합니다 — 정적 파일, `_headers`, `_redirects`,
404 페이지, 문의 API(`/api/inquiry`)까지 그대로 실행됩니다.

정적 화면만 빠르게 보려면 아래도 가능하지만, 문의 폼 API는 동작하지 않습니다.

```bash
python3 -m http.server 8000 --directory public
```

## 배포 — Cloudflare Workers

저장소를 Cloudflare Workers(Workers Builds)에 연결해 배포합니다. 대시보드가
`npx wrangler versions upload` 를 실행하고, wrangler 가 `wrangler.jsonc` 를 읽습니다.

```jsonc
{
  "name": "certo-design",
  "main": "src/worker.js",        // 문의 API 라우팅
  "assets": {
    "directory": "./public",      // 사이트 전체
    "binding": "ASSETS",
    "not_found_handling": "404-page"
  }
}
```

정적 파일이 `public/` 안에만 있으므로 `tools/`, `README.md`, 설정 파일 등은
공개 주소로 노출되지 않습니다.

`src/worker.js` 는 `/api/inquiry` 만 직접 처리하고 나머지는 전부 정적 자산으로 넘깁니다.
`public/_headers`(캐시·보안 헤더)와 `public/_redirects`(별칭 주소)도 자동 적용됩니다.

> **배포 명령 확인이 필요합니다.** 대시보드의 deploy command 가
> `npx wrangler versions upload` 로 되어 있으면 새 *버전만 업로드*되고 실제 주소에는
> 반영되지 않습니다. 빌드는 성공하는데 사이트가 그대로라면
> **Settings → Build → Deploy command** 를 `npx wrangler deploy` 로 바꾸거나,
> Deployments 에서 업로드된 버전을 직접 배포(promote)하세요.

> Workers는 `.html` 주소를 확장자 없는 주소로 307 리다이렉트합니다
> (`/contact.html` → `/contact`). 쿼리스트링은 유지되므로 프로젝트 상세 링크도
> 정상 동작합니다.

> GitHub Pages 자동 배포는 제거했습니다. Pages에서는 `/api/inquiry` 가 없어 문의 폼이
> 동작하지 않는데, 같은 사이트가 두 주소에서 서비스되면 혼란스럽고 검색에도 불리합니다.
> 정적 미러가 필요하시면 다시 넣어 드리겠습니다.
> (기존 `joseph8151.github.io` 주소를 완전히 내리려면 GitHub **Settings → Pages** 에서
> Source 를 `None` 으로 바꾸세요.)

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

## 문의 폼 수신 설정 — 이메일 (중요)

**환경 변수를 설정하기 전까지 폼은 접수되지 않습니다.** 설정이 없으면 서버가 성공을
가장하지 않고 `503` 과 함께 "이메일로 보내달라"는 안내를 반환합니다.

Cloudflare Workers 환경에서는 SMTP를 직접 쓸 수 없어 이메일 API가 필요합니다.
[Resend](https://resend.com) 무료 플랜(하루 100통 / 월 3,000통)으로 설정합니다.

### 1단계 — Resend 가입 후 API 키 발급

1. [resend.com](https://resend.com) 가입 (**문의를 받을 이메일 주소로 가입하세요**)
2. **API Keys → Create API Key** → 생성된 `re_...` 키 복사

### 2단계 — Cloudflare에 환경 변수 등록

Cloudflare 대시보드 → 해당 Workers 프로젝트 → **Settings → Variables and Secrets**
에 추가 (`RESEND_API_KEY` 는 **Secret** 유형 권장):

| 변수 | 값 |
|---|---|
| `RESEND_API_KEY` | 1단계에서 복사한 `re_...` 키 |
| `INQUIRY_TO` | 문의를 받을 이메일 주소 |

> ⚠️ **환경 변수를 추가한 뒤 반드시 재배포해야 적용됩니다.**
> Deployments 탭에서 최신 배포를 **Retry** 하거나, 아무 커밋이나 새로 푸시하세요.

이 상태에서 바로 문의가 이메일로 들어옵니다. 받은 메일에 **그대로 회신하면 문의자에게
전달**되도록 `Reply-To` 가 설정되어 있습니다.

### 3단계 (선택) — 자기 도메인으로 발송

2단계까지만 하면 발신 주소가 Resend 기본값(`onboarding@resend.dev`)이고,
**Resend 계정 소유자 이메일로만 수신**됩니다. 개인 도메인을 쓰고 다른 주소로도 받으려면:

1. Resend → **Domains** 에서 도메인 추가 후 안내대로 DNS 레코드 등록
   (Cloudflare에서 도메인을 관리 중이므로 DNS 추가가 간단합니다)
2. 환경 변수 추가:

| 변수 | 값 예시 |
|---|---|
| `INQUIRY_FROM` | `CERTO DESIGN <hello@yourdomain.com>` |
| `INQUIRY_AUTOREPLY` | `true` — 문의자에게 접수 확인 메일 자동 발송 |

`INQUIRY_AUTOREPLY` 는 도메인 인증을 마친 뒤에만 동작합니다. 자동 회신이 실패해도
문의 접수 자체는 정상 처리됩니다.

### 보조 설정 (선택)

| 변수 / 바인딩 | 설명 |
|---|---|
| `INQUIRY_WEBHOOK_URL` | Slack·Discord 등으로도 동시에 알림을 받고 싶을 때 |
| KV 바인딩 `INQUIRIES` | **Settings → Bindings → KV namespace** 에서 `INQUIRIES` 로 등록하면 모든 접수 건이 저장되어, 메일 발송이 실패해도 기록이 남습니다. 권장. |

### 폼이 처리하는 것

- 필수값(이름·이메일)과 이메일 형식 검증 — 클라이언트와 서버 양쪽
- **개인정보 수집·이용 동의 체크박스** — 미동의 시 서버에서도 거부
- 봇 차단용 honeypot 필드 (사람에게는 보이지 않음)
- 입력 길이 제한 (설명 5,000자 등)
- 메일 본문의 사용자 입력은 HTML 이스케이프 처리

### 문제가 생기면

Cloudflare 대시보드 → Workers 프로젝트 → **Logs (Observability)** 에서
`inquiry delivery failed:` 로그를 확인하세요. Resend가 거절한 이유(키 오류,
도메인 미인증 등)가 그대로 기록됩니다.

## 파일 구조

```
public/                 배포되는 사이트 전체 (Workers assets)
  index.html            메인 홈페이지
  contact.html          상담 신청 페이지
  project.html          프로젝트 상세 템플릿 (?slug=...)
  404.html              없는 페이지 안내
  _headers              캐시 · 보안 헤더
  _redirects            별칭 주소
  assets/css/base.css   디자인 토큰 · 타이포그래피 · 공통 컴포넌트
  assets/css/sections.css  섹션별 레이아웃
  assets/js/app.js      인터랙션 전체
  assets/img/works/     프로젝트 이미지
  data/site.json        ★ 관리자 편집: 숫자
  data/works.json       ★ 관리자 편집: 프로젝트 상세 데이터
src/worker.js           요청 라우팅 (API 외 전부 정적 자산)
src/inquiry.js          문의 접수 · 이메일 발송
wrangler.jsonc          Cloudflare 배포 설정
tools/make_artwork.py   임시 이미지 생성기
tools/build_bundle.py   단일 파일 번들러 (dist/ 출력, git 추적 안 함)
```

---

## 관리자가 직접 고치는 항목

### 1. 숫자 영역 — `public/data/site.json`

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
- 파일을 읽지 못하는 환경을 대비해 `public/assets/js/app.js` 상단 `FALLBACK_STATS` 에 같은 값이
  들어 있습니다. 숫자를 바꿀 때 두 곳을 함께 수정하면 어떤 상황에서도 동일하게 보입니다.

### 2. 프로젝트 — `public/data/works.json`

프로젝트 상세 페이지의 내용입니다. `slug` 는 `index.html` 의 링크(`project.html?slug=...`)와
일치해야 합니다. **클라이언트명은 실제 고객사가 아닌 임시 표기(예: "Global Beauty Brand")이므로
실제 프로젝트로 교체하세요.** 메인 페이지의 프로젝트 목록은 편집 레이아웃이 프로젝트마다
다르게 짜여 있어 `index.html` 에서 직접 수정합니다.

### 3. 연락처 · 사업자 정보

법적 표기가 필요한 정보이므로 JS 없이도 보이도록 **각 페이지의 푸터 HTML에 직접** 적혀 있습니다
(`public/index.html`, `public/contact.html`, `public/project.html`). `public/data/site.json` 에는 중복해서 두지 않았습니다.

현재 반영된 사업자 정보:

| | |
|---|---|
| 상호 | 체르토 드라이브 |
| 대표 | 김형기 |
| 사업자등록번호 | 654-60-00645 |
| 주소 | 서울특별시 서초구 강남대로8길 39-26, 2층 A9호 (양재동) |

> ⚠️ **이메일과 전화번호는 아직 임시값입니다.** `hello@certodesign.com` 과
> `+82 (0)0 0000 0000` 을 실제 정보로 바꿔 주세요. 3개 페이지에 모두 있습니다.
>
> 사업자등록증의 상호는 **체르토 드라이브**이고 사이트 브랜드명은 **CERTO DESIGN** 입니다.
> 푸터에는 법인 상호를, 그 외에는 브랜드명을 쓰고 있습니다. 다르게 표기하시려면 알려주세요.
> 생년월일 등 개인정보는 사이트에 넣지 않았습니다.

### 4. 문의 폼

홈페이지 하단 문의 폼과 `contact.html` 상담 폼 모두 `/api/inquiry` 로 전송됩니다.
수신 설정은 **문의 폼 수신 설정 — 이메일** 항목을 참고하세요.

다른 서비스(예: Formspree)로 바꾸려면 `public/index.html` 과 `public/contact.html` 의
`data-endpoint` 값만 교체하면 됩니다.

```html
<form class="form" data-form data-endpoint="https://example.com/f/xxxx" novalidate>
```

---

## 이미지 교체

`public/assets/img/works/` 의 이미지는 실제 사진이 준비되기 전까지 사용하는 **아트디렉션된 임시
이미지**입니다. 스톡 사진 대신 사이트의 컬러·톤에 맞춘 추상 컴포지션으로 생성했습니다.

**같은 파일명 · 같은 비율**로 실제 사진(JPG/WebP 권장)을 넣으면 코드 수정 없이 반영됩니다.
`public/index.html` 의 `src` 확장자와 `width`/`height` 속성만 실제 파일에 맞춰 바꿔 주세요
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

모든 값은 `public/assets/css/base.css` 상단 CSS 변수로 모여 있습니다. 색·간격·타입 스케일은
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

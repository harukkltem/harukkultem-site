# 하루꿀템 — 상품 모음 사이트

유튜브 채널 **하루꿀템(@하루꿀템-f6y)** 프로필에 연결하는 상품 모음 정적 웹사이트입니다.
빌드 도구 없이 HTML/CSS/JS와 `products.json`만으로 동작하며, GitHub Pages에 그대로 배포할 수 있습니다.

## 파일 구조

```text
harukkultem-site/
├── index.html                  # 페이지 뼈대
├── styles.css                  # 크림/코랄 톤 모바일 퍼스트 스타일
├── app.js                      # 상품 렌더링 · 검색 · 카테고리 필터
├── products.json               # ★ 상품 목록 (매일 추가하는 파일)
├── aliexpress/                 # 알리익스프레스 전용 페이지 (/aliexpress/)
│   ├── index.html              # 알리 전용 페이지 뼈대 (쿠팡 문구·링크 없음)
│   ├── app.js                  # 알리 전용 렌더링 · 검색 · 필터
│   ├── products.json           # ★ 알리 상품 목록 (#22~)
│   └── images/
├── images/
│   ├── 01-bibigo-mandu.jpg
│   ├── 02-hanwoomul-japchae.jpg
│   ├── 03-bibigo-soup10.jpg
│   ├── 04-comet-roller.png
│   ├── 05-markg-hanger.jpg
│   ├── 06-spray-mop.jpg
│   └── brand/
│       ├── harukkultem-profile.png
│       └── favicon-96.png
├── .nojekyll                   # GitHub Pages에서 Jekyll 처리 건너뛰기
└── README.md
```

## 새 상품 추가하기 (#07, #08 …)

1. 정사각형 상품 사진을 `images/` 폴더에 넣습니다. (640×640 권장, 파일명 예: `07-product-name.jpg`)
2. `products.json` 배열의 **맨 끝**에 아래 형식의 객체를 하나 추가합니다. 화면에는 상품 번호(`number`)가 높은 **최신 상품이 맨 위**, 오래된 상품이 아래로 표시됩니다(배열에 끝에 추가만 하면 자동으로 맨 위에 올라옵니다).

```json
{
  "number": "07",
  "category": "생활템",
  "name": "상품명 (용량×수량)",
  "point": "카드에 표시할 한 줄 포인트",
  "price": 12900,
  "image": "images/07-product-name.jpg",
  "imageAlt": "상품 사진 설명",
  "url": "https://link.coupang.com/a/xxxxxxx",
  "optionNote": null,
  "keywords": ["검색어1", "검색어2"]
}
```

### 필드 설명

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `number` | 예 | 상품 번호. `"07"`처럼 문자열로 적으면 카드에 `#07`로 표시됩니다. 중복되지 않게 넣어 주세요. |
| `category` | 예 | `"간편식"` 또는 `"생활템"`. 새 카테고리명을 쓰면 필터 칩이 자동으로 추가됩니다. |
| `name` | 예 | 상품명. 검색과 카드 제목에 사용됩니다. |
| `point` | 권장 | 한 줄 소개 문구. 모바일에서는 최대 2줄로 보입니다. |
| `price` | 예 | 숫자만 입력 (`12900`). 화면에 `약 12,900원`으로 자동 표시됩니다. |
| `image` | 예 | `images/` 기준 상대 경로. 대소문자를 정확히 맞춰 주세요. |
| `imageAlt` | 권장 | 이미지 설명(접근성·이미지 로드 실패 시 표시). |
| `url` | 예 | 쿠팡 파트너스 링크. 카드 전체와 사진을 누르면 새 창으로 열립니다. |
| `optionNote` | 선택 | 옵션 안내가 필요할 때만 입력. 예: `"20개/40개 옵션 선택"`. 없으면 `null`. |
| `keywords` | 선택 | 상품명에 없는 검색어(동의어, 특징 등)를 추가로 등록합니다. |

> `products.json`을 수정한 뒤에는 쉼표(`,`)와 따옴표(`"`)가 올바른지 확인해 주세요.
> 마지막 객체 뒤에는 쉼표를 넣지 않습니다.

## 로컬에서 미리보기

`products.json`을 불러오므로 `file://`로 직접 여는 대신 아래처럼 간단한 HTTP 서버로 확인합니다.

```bash
cd harukkultem-site
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 열기
```

## GitHub Pages 배포 (GitHub 연결 후)

이 폴더의 내용을 GitHub 저장소 루트에 그대로 푸시한 뒤,
저장소 **Settings → Pages → Build and deployment**에서
**Deploy from a branch → `main` / `/ (root)`**를 선택하면 됩니다.
모든 이미지·스크립트 경로가 상대 경로이고 `.nojekyll`이 포함되어 있어 별도 설정 없이 동작합니다.

## 알리익스프레스 전용 페이지 (`/aliexpress/`)

알리익스프레스 어필리에이트 상품은 메인(쿠팡 전용) 페이지와 `products.json`에 넣지 않고
`aliexpress/products.json`에만 추가합니다. 알리 페이지에는 쿠팡 파트너스 문구·쿠팡 상품·쿠팡 링크·"쿠팡" 단어를
넣지 않으며(메인으로 돌아가는 헤더 탭 1개는 플랫폼명 없이 `전체 상품 (홈)`으로 표기), 상단·하단에 아래 알리 고지 문구를 유지합니다.

`이 포스팅은 알리익스프레스 어필리에이트 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.`

알리익스프레스 공식 로고·배너 이미지는 사전 승인 없이 사용하지 않습니다(텍스트 표기만).

## 꼭 유지할 것

- 상단과 하단에 있는 **쿠팡 파트너스 대가성 문구**를 삭제하지 마세요.
  `이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.`
- 가격은 참고 금액입니다. 상품 가격·옵션이 바뀌면 `products.json`의 `price`와 문구도 함께 업데이트해 주세요.

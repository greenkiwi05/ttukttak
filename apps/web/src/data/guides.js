// 가이드 글 목록. 글 본문은 src/pages/guides/{slug}.astro, 목록·관련 글은 여기서 나온다.
// tools: 글에서 소개하는 도구 slug (tools.js에 live로 있어야 함 — 테스트가 검사)

/**
 * @typedef {Object} Guide
 * @property {string} slug
 * @property {string} title       페이지 제목 (검색어를 담은 질문형)
 * @property {string} description meta description (70~100자)
 * @property {string} date        처음 쓴 날 (YYYY-MM-DD)
 * @property {string} [updated]   고친 날
 * @property {string[]} tools     관련 도구 slug
 */

/** @type {Guide[]} */
export const GUIDES = [
  {
    slug: 'iphone-files-on-windows',
    title: '아이폰 사진·동영상이 윈도우에서 안 열릴 때 (HEIC·HEVC)',
    description: '아이폰 사진(HEIC)과 동영상(HEVC)이 윈도우 PC나 사이트에서 안 열리는 이유와, JPG·MP4로 바꾸는 방법, 처음부터 호환되게 찍는 설정을 정리했어요.',
    date: '2026-11-30',
    tools: ['heic-to-jpg', 'video-to-mp4', 'image-compress'],
  },
  {
    slug: 'korean-age-types',
    title: '만 나이·연 나이·세는 나이, 무엇이 다를까?',
    description: '만 나이, 연 나이, 세는 나이의 차이와 계산법을 예시로 정리했어요. 만 나이 통일 이후 어디에 어떤 나이를 쓰는지, 빠른년생 이야기까지 담았어요.',
    date: '2026-11-30',
    tools: ['korean-age', 'graduation-year', 'lunar-calendar'],
  },
  {
    slug: 'send-id-copy-safely',
    title: '신분증 사본, 안전하게 보내는 법',
    description: '신분증·통장 사본을 사진으로 보낼 때 개인정보를 지키는 방법을 정리했어요. 워터마크 넣기, 위치정보 지우기, PDF 비밀번호 걸기까지 순서대로 알려드려요.',
    date: '2026-11-30',
    tools: ['id-watermark', 'exif-remove', 'jpg-to-pdf', 'pdf-password'],
  },
  {
    slug: 'image-size-basics',
    title: '사진 용량은 왜 클까? 화질 지키며 줄이는 원리',
    description: '사진 용량을 정하는 해상도·압축 품질·형식의 차이를 쉽게 정리했어요. 1MB·500KB 제한에 맞출 때 무엇부터 줄이면 화질 손해가 적은지 알려드려요.',
    date: '2026-11-30',
    tools: ['image-compress', 'image-convert', 'heic-to-jpg'],
  },
  {
    slug: 'pdf-everyday-tasks',
    title: 'PDF 자주 하는 작업 총정리 (합치기·나누기·용량·변환)',
    description: 'PDF 합치기, 나누기, 용량 줄이기, 이미지·한글 변환, 비밀번호 걸기까지 자주 하는 작업을 상황별로 정리했어요. 프로그램 설치 없이 하는 방법도 알려드려요.',
    date: '2026-11-30',
    tools: ['pdf-merge-split', 'pdf-compress', 'pdf-to-jpg', 'jpg-to-pdf', 'pdf-to-hwp', 'pdf-password'],
  },
  {
    slug: 'percent-mistakes',
    title: '퍼센트 계산, 자주 틀리는 5가지',
    description: '중복 할인, 올랐다 내린 가격, 퍼센트와 퍼센트포인트, 할인 전 가격 역산처럼 퍼센트 계산에서 자주 틀리는 경우를 예시와 함께 정리했어요.',
    date: '2026-11-30',
    tools: ['percent', 'savings-interest'],
  },
  {
    slug: 'savings-vs-deposit',
    title: '적금 이자는 왜 생각보다 적을까? 예금과 비교',
    description: '연 4% 적금의 이자가 생각보다 적은 이유를 계산으로 보여드려요. 예금과 적금의 차이, 단리와 복리, 세금까지 이자를 볼 때 알아 둘 점을 정리했어요.',
    date: '2026-11-30',
    tools: ['savings-interest', 'loan-repayment', 'percent'],
  },
  {
    slug: 'photo-location-privacy',
    title: '사진 한 장으로 집 위치가 드러날 수 있어요 (EXIF)',
    description: '휴대폰 사진에 담기는 위치·촬영 정보(EXIF)가 무엇인지, 어떤 경우에 남는지, 올리기 전에 확인하고 지우는 방법과 미리 막는 설정을 정리했어요.',
    date: '2026-11-30',
    tools: ['exif-remove', 'id-watermark', 'image-compress'],
  },
  {
    slug: 'fair-random-picks',
    title: '공정하게 뽑는 법: 사다리·제비뽑기·돌림판 비교',
    description: '사다리타기, 제비뽑기, 돌림판은 언제 무엇을 쓰면 좋을까요? 상황별로 어울리는 방법과, 모두가 결과를 믿을 수 있게 뽑는 요령을 정리했어요.',
    date: '2026-11-30',
    tools: ['ladder', 'random-pick', 'wheel', 'what-to-eat'],
  },
  {
    slug: 'date-counting-rules',
    title: '날짜 계산이 하루씩 틀리는 이유 (시작일·영업일·개월)',
    description: '두 날짜 사이 일수, 디데이, 영업일, 개월 수를 셀 때 하루씩 어긋나는 이유를 정리했어요. 시작일 포함, 말일 처리, 공휴일까지 예시로 알려드려요.',
    date: '2026-11-30',
    tools: ['days-between', 'd-day', 'business-days', 'couple-anniversary'],
  },
  {
    slug: 'annual-leave-planning',
    title: '연차 쓰기 좋은 날 고르는 법 (2027년 연휴 계산)',
    description: '공휴일과 주말 사이에 낀 평일을 골라 연차 하루로 4~5일 쉬는 방법을 정리했어요. 2027년 공식 공휴일로 설·추석·5월·10월 연휴를 계산해 두었어요.',
    date: '2026-11-30',
    tools: ['holidays', 'business-days', 'days-between'],
  },
  {
    slug: 'neis-byte-tips',
    title: '생기부 바이트 제한 맞추는 요령 (나이스 글자수)',
    description: '나이스 생기부 입력에서 한글·영문·엔터·특수문자가 몇 바이트인지, 제한에 맞게 줄이는 요령과 복사할 때 숨은 바이트를 줄이는 방법을 정리했어요.',
    date: '2026-11-30',
    tools: ['neis-byte', 'char-count'],
  },
  {
    slug: 'apartment-area-terms',
    title: '전용면적·공급면적·평형, 집 크기 제대로 읽는 법',
    description: '전용·공급·계약면적과 서비스면적의 차이, 34평형이 왜 전용 84㎡인지, 전용률로 집 크기를 비교하는 법을 정리했어요. 평과 ㎡ 바꾸는 법도 담았어요.',
    date: '2026-11-30',
    tools: ['pyeong', 'loan-repayment'],
  },
  {
    slug: 'overseas-card-vs-cash',
    title: '해외여행, 환전·카드·트래블카드 뭐가 나을까?',
    description: '해외여행에서 현금 환전, 카드 결제, 트래블카드에 돈이 어디서 더 붙는지 비교했어요. 원화 결제(DCC)를 피하는 법과 환전 금액 정하는 순서도 정리했어요.',
    date: '2026-11-30',
    tools: ['travel-payment', 'exchange-rate', 'yen-exchange-rate'],
  },
  {
    slug: 'qr-code-scams',
    title: 'QR코드 피싱(큐싱) 피하는 법',
    description: '가짜 QR코드로 개인정보를 빼 가는 큐싱이 어떻게 일어나는지, 열기 전에 확인할 주소 유형과 QR을 열지 않고 내용만 보는 법, 피해 났을 때 할 일을 정리했어요.',
    date: '2026-11-30',
    tools: ['qr-scan', 'qr-code'],
  },
  {
    slug: 'year-end-greetings',
    title: '연말연시 인사말, 단체 문자처럼 안 보이게 쓰는 법',
    description: '상사, 거래처, 동료, 친구에게 보낼 연말·새해 인사를 관계별로 정리했어요. 보내는 때, 단체 문자처럼 안 보이게 쓰는 요령, 예시 문구와 자주 하는 실수까지 담았어요.',
    date: '2026-11-30',
    tools: ['greeting-message', 'signature-maker', 'holidays'],
  },
  {
    slug: 'video-size-basics',
    title: '동영상 용량은 왜 클까? 화질 지키며 줄이는 원리',
    description: '동영상 용량이 비트레이트와 길이로 정해지는 원리, 해상도·화질·소리 중 무엇을 줄이면 좋은지, 25MB 같은 목표 용량에 맞추는 계산법을 정리했어요.',
    date: '2026-11-30',
    tools: ['video-compress', 'video-to-mp4', 'video-to-gif', 'video-to-mp3'],
  },
  {
    slug: 'hwp-file-wont-open',
    title: '한글(HWP) 파일이 안 열릴 때, 상황별 해결법',
    description: '맥·휴대폰·한글 없는 PC에서 HWP 파일이 안 열릴 때 읽기만, 인쇄·전달, 고쳐서 제출하기 등 상황별로 가장 빠른 방법을 정리했어요. HWPX 차이도 담았어요.',
    date: '2026-12-02',
    tools: ['hwp-viewer', 'hwp-to-pdf', 'pdf-to-hwp'],
  },
  {
    slug: 'gpa-basics',
    title: '학점 평점 계산법, 4.5와 4.3 환산까지',
    description: '평점 평균, 전공 평점, 누적 평점이 어떻게 계산되는지 예시로 보여드려요. P/F 과목 처리, 목표 학점 역산, 4.5·4.3 만점 환산 때 주의할 점도 정리했어요.',
    date: '2026-12-02',
    tools: ['gpa-calculator'],
  },
  {
    slug: 'self-id-photo-tips',
    title: '증명사진 셀프로 찍는 요령 (집에서 휴대폰으로)',
    description: '집에서 휴대폰으로 증명사진을 찍을 때 배경, 빛, 카메라 거리, 자세를 어떻게 하면 좋은지 정리했어요. 반명함·여권·비자 규격에 맞춰 자르는 법도 담았어요.',
    date: '2026-12-03',
    tools: ['id-photo', 'driver-license-photo', 'us-visa-photo', 'image-compress'],
  },
  {
    slug: 'passport-english-name',
    title: '여권 영문 이름 정하기 전에 알아 둘 것',
    description: '처음 여권을 만들 때 영문 이름을 정하는 기본 규칙, 성씨 표기를 가족과 맞추는 이유, 헷갈리는 이름 예시, 항공권·카드와 철자를 맞추는 법을 정리했어요.',
    date: '2026-12-03',
    tools: ['name-romanize', 'id-photo'],
  },
  {
    slug: 'travel-time-difference',
    title: '해외여행 시차 계산하는 법 (서머타임·도착 시각까지)',
    description: '도쿄·방콕·파리·뉴욕 등 주요 여행지와 서울의 시차, 서머타임 기간, 비행기 도착 현지 시각 계산법, 날짜변경선, 시차 적응 요령까지 정리했어요.',
    date: '2026-12-09',
    tools: ['world-time', 'exchange-rate', 'd-day'],
  },
  {
    slug: 'text-from-image',
    title: '사진·캡처 속 글자 뽑아내는 법 (휴대폰·PC·스캔 PDF)',
    description: '사진, 화면 캡처, 스캔한 PDF 속 글자를 복사하는 방법을 정리했어요. 아이폰·갤럭시 기본 기능, PC 캡처 붙여 넣기, 잘 읽히게 하는 요령까지 담았어요.',
    date: '2026-12-14',
    tools: ['image-to-text', 'pdf-to-jpg', 'char-count'],
  },
];

export const getGuide = (slug) => GUIDES.find((g) => g.slug === slug);

/** 이 도구를 소개하는 가이드 글 */
export const guidesForTool = (toolSlug) => GUIDES.filter((g) => g.tools.includes(toolSlug));

/** 같은 도구를 다루는 글을 먼저, 나머지는 목록 순서대로 */
export function relatedGuides(slug, n = 3) {
  const me = getGuide(slug);
  if (!me) return [];
  const score = (g) => g.tools.filter((t) => me.tools.includes(t)).length;
  return GUIDES.filter((g) => g.slug !== slug)
    .map((g, i) => ({ g, s: score(g), i }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, n)
    .map((x) => x.g);
}

// 도구 레지스트리: 홈 화면, 카테고리, "다른 도구" 추천이 모두 이 목록을 쓴다.
// 새 도구를 만들면 여기에 한 줄 추가하고 status를 'live'로 바꾼다.

export const CATEGORIES = {
  file: { label: '파일 변환', emoji: '📁', desc: 'HEIC를 JPG로, 사진을 PDF로, 이미지 용량 줄이기와 PDF 합치기까지. 설치 없이 바로 쓰고, 파일은 서버로 올라가지 않고 내 브라우저 안에서만 처리돼요.' },
  photo: { label: '사진', emoji: '📷', desc: '증명사진을 반명함·여권 규격으로 자르고, 사진 속 위치정보(EXIF)를 확인해 지워요. 사진은 서버로 올라가지 않고 브라우저 안에서만 처리돼요.' },
  date: { label: '날짜', emoji: '📅', desc: '만 나이, D-day, 커플 기념일, 두 날짜 사이 기간, 음력 양력 변환까지. 날짜 계산을 설치 없이 바로 끝내요. 날짜는 숫자로 바로 입력할 수 있어요.' },
  calc: { label: '생활 계산', emoji: '🧮', desc: '평수 변환, 퍼센트·할인율, 대출 상환, 적금 이자, 환율, 해외 결제 수수료처럼 자주 하는 생활 계산을 바로 해요. 환율은 오늘 고시 환율을 불러와요.' },
  text: { label: '글자·문구', emoji: '✍️', desc: '자기소개서 글자수 세기, 링크·와이파이 QR코드 만들기, 경조사·명절 인사 문구까지. 글과 관련된 일을 바로 끝내요. 입력한 글은 저장되지 않아요.' },
  fun: { label: '뽑기·게임', emoji: '🎲', desc: '온라인 사다리타기, 제비뽑기, 팀 나누기, 순서 정하기처럼 공정하게 정해야 할 때 바로 써요. 브라우저의 보안 난수로 누구에게도 유리하지 않게 섞어요.' },
  device: { label: '기기 테스트', emoji: '🖥️', desc: '웹캠, 마이크, 스피커 좌우, 모니터 불량화소, 키보드·마우스 입력을 설치 없이 바로 확인해요. 카메라 화면과 마이크 소리는 어디에도 저장되거나 전송되지 않아요.' },
};

/**
 * @typedef {Object} Tool
 * @property {string} slug    URL 경로 (/tools/{slug}/)
 * @property {string} title   페이지 제목 = 주 검색 키워드
 * @property {string} short   카드에 보이는 한 줄 설명
 * @property {string} [keywords] 검색용 별칭 (사람들이 실제로 치는 말, 쉼표 구분)
 * @property {keyof typeof CATEGORIES} category
 * @property {'live'|'planned'} status
 * @property {string} [parent] 같은 도구의 검색용 변형 페이지(통화별 환율 등)면 원래 도구 slug. 홈·카테고리·메뉴·추천 카드에서는 빼고, 사이트 검색·사이트맵에는 넣는다
 */

/** @type {Tool[]} */
export const TOOLS = [
  // 날짜
  { slug: 'korean-age', title: '만 나이 계산기', short: '생년월일로 만 나이와 연 나이를 바로 계산', keywords: '나이 계산, 만나이, 연나이, 세는나이, 몇살, 생년월일, 띠', category: 'date', status: 'live' },
  { slug: 'd-day', title: '디데이 계산기 (D-day)', short: '목표일까지 남은 날, 지난 날 계산', keywords: '디데이, 디데이 계산, 며칠 남았는지, 수능, 카운트다운, 날짜, 디데이 계산기, d-day 계산기', category: 'date', status: 'live' },
  { slug: 'couple-anniversary', title: '커플 기념일 계산기', short: '사귄 날로 100일·1000일·주년 날짜 한눈에', keywords: '커플, 100일, 1000일, 기념일, 사귄날, 연애, 주년', category: 'date', status: 'live' },
  { slug: 'lunar-calendar', title: '음력 양력 변환', short: '음력 생일을 양력으로, 양력 날짜를 음력으로', keywords: '음력, 양력, 음력생일, 윤달, 설날, 추석, 간지, 달력', category: 'date', status: 'live' },
  { slug: 'work-hours', title: '근무시간 계산기', short: '출퇴근 시각으로 하루·주간 근무시간 합계', keywords: '근무시간, 알바, 아르바이트, 출퇴근, 시급, 주간근무, 시간계산', category: 'date', status: 'live' },
  { slug: 'time-calculator', title: '시간 계산기 (24시간제 오전·오후 변환)', short: '몇 시간 뒤 몇 시, 두 시각 사이, 오전·오후 변환', keywords: '시간 계산, 시간 더하기, 시간 빼기, 몇시간 후, 시간 합계, 분 계산, 공부 시간, 오전 오후 변환, 24시간제, 12시간제, 몇시, 20시 몇시, 오후 몇시, 자정, 정오', category: 'date', status: 'live' },
  { slug: 'holidays', title: '공휴일 달력 (빨간날·연휴)', short: '올해·내년 공휴일, 연휴, 연차 쓰기 좋은 날', keywords: '공휴일, 빨간날, 대체공휴일, 임시공휴일, 연휴, 2026 공휴일, 2027 공휴일, 명절, 설날, 추석, 연차, 달력', category: 'date', status: 'live' },
  { slug: 'solar-terms', title: '24절기 달력', short: '올해 절기 날짜·절입 시각, 다음 절기 D-day', keywords: '24절기, 절기, 입춘, 하지, 동지, 춘분, 추분, 경칩, 입동, 절입시각, 오늘 절기', category: 'date', status: 'live' },
  { slug: 'exam-schedule', title: '자격증 시험일정 (기사·기능사 시험 일정)', short: '기사·기능사 회차별 접수·시험·발표일, 종목 검색', keywords: '자격증 시험일정, 자격증 시험 일정, 2027 자격증 시험일정, 국가기술자격 시험일정, 큐넷 시험일정, 기사 시험일정, 산업기사 시험일정, 기능사 시험일정, 기능장, 기술사, 원서접수, 필기 실기 일정, 상시시험, 정보처리기사 시험일정, 전기기능사 시험일정, 지게차 시험일정, 한식조리기능사 시험일정, 분야별 자격증', category: 'date', status: 'live' },
  { slug: 'business-days', title: '영업일 계산기 (근무일수 계산)', short: '주말·공휴일 빼고 영업일 수, N영업일 뒤 날짜', keywords: '영업일, 영업일 계산, 근무일, 평일 계산, 처리 기한, 영업일 기준, 공휴일 제외, 며칠 영업일, 근무일수 계산기, 근무일수 계산', category: 'date', status: 'live' },
  { slug: 'world-time', title: '세계 시간·시차 계산기', short: '세계 도시 지금 시간, 서울과의 시차, 서머타임 반영', keywords: '세계 시간, 시차, 시차 계산, 미국 시간, 뉴욕 시간, 런던 시간, 현지 시간, 서머타임, 시간대 변환, 해외 시간', category: 'date', status: 'live' },
  { slug: 'days-between', title: '일수 계산기 (날짜 사이 며칠·며칠 후 날짜)', short: '두 날짜 사이 일수, 30일·100일·6개월 후 날짜', keywords: '일수 계산기, 며칠, 기간, 날짜 차이, 날짜 계산, 날짜 계산기, 평일 수, 날짜 더하기, 며칠 후, 몇일 뒤, 30일 후, 100일 후, 6개월 후, 1년 후, 며칠 전, 몇박 몇일, 몇박몇일 계산, 일자 계산', category: 'date', status: 'live' },
  { slug: 'graduation-year', title: '졸업년도 계산기', short: '출생연도로 초·중·고·대학 입학·졸업 연도', keywords: '졸업년도 계산기, 졸업년도계산기, 졸업 연도, 입학 연도, 초등학교 졸업년도, 중학교 졸업년도, 고등학교 졸업년도, 학번 계산, 빠른년생, 이력서 학력, 몇 학년', category: 'date', status: 'live' },
  { slug: 'discharge-date', title: '전역일 계산기', short: '입대일로 전역일·복무율·남은 날 계산', keywords: '전역일 계산기, 전역일계산기, 전역일, 군대 전역일, 소집해제일, 복무율, 군대 디데이, 입대일, 전역 d-day, 군대 남은 날, 사회복무요원 소집해제', category: 'date', status: 'live' },
  // 생활 계산
  { slug: 'calculator', title: '공학용 계산기', short: 'sin·log·제곱근까지, 식을 한 번에 계산', keywords: '계산기, 일반 계산기, 온라인 계산기, 공학 계산기, 삼각함수, 로그, 제곱근', category: 'calc', status: 'live' },
  { slug: 'slope', title: '경사도 계산기 (경사 % 각도 변환)', short: '높이·거리로 경사 %, 각도, 1:N 비율 계산', keywords: '경사도 계산, 경사도 계산기, 경사도, 경사각, 경사각 계산, 기울기, 경사로 기울기, 퍼센트 경사, 경사 퍼센트, 경사 각도 변환, 1:12, 구배, 구배 계산, 경사로 길이', category: 'calc', status: 'live' },
  { slug: 'pyeong', title: '평수 계산기 (평 ↔ ㎡)', short: '평과 제곱미터를 바로 변환', keywords: '평, 제곱미터, ㎡, 면적, 아파트, 평형, 84', category: 'calc', status: 'live' },
  { slug: 'percent', title: '퍼센트(%)·할인율 계산기', short: '할인가, 증감률, 비율 계산', keywords: '%, 퍼센트, 백분율, 할인, 할인율, 증감률, 비율', category: 'calc', status: 'live' },
  { slug: 'loan-repayment', title: '대출 원리금 상환 계산기', short: '원리금균등·원금균등 상환표', keywords: '대출, 이자, 원리금균등, 원금균등, 주택담보대출, 상환표, 월 상환액', category: 'calc', status: 'live' },
  { slug: 'dutch-pay', title: '더치페이 계산기', short: '1차·2차 참여자별 N빵 정산, 정산 문구 복사', keywords: 'N빵, 엔빵, 정산, 회식비, 나눠내기, 1차 2차, 총무', category: 'calc', status: 'live' },
  { slug: 'unit-convert', title: '단위 변환기', short: '인치·파운드·화씨·갤런 등 단위 바로 변환', keywords: '단위, 인치, cm, 파운드, kg, 화씨, 섭씨, 갤런, 온도, 길이, 무게', category: 'calc', status: 'live' },
  { slug: 'exchange-rate', title: '환율 계산기', short: '오늘 고시 환율로 외화↔원화 바로 계산', keywords: '환율, 오늘 환율, 달러 환율, 엔화 환율, 유로 환율, 엔화 계산기, 달러 계산기, 위안화, 매매기준율, 송금 환율, 환전', category: 'calc', status: 'live' },
  { slug: 'exchange-rate-history', title: '과거 환율 조회', short: '날짜별 환율, 기간별 추이 그래프·월평균', keywords: '과거 환율, 날짜별 환율, 환율 조회, 환율 추이, 환율 그래프, 월평균 환율, 환율 차트, 기준환율 조회, 매매기준율 조회, 작년 환율', category: 'calc', status: 'live' },
  { slug: 'gold-calculator', title: '금값 계산기 (금 한돈 가격, 18K·14K)', short: '금 1돈·g·냥 가격, 18K·14K 금값 계산', keywords: '금값 계산기, 금 한돈 가격, 금한돈가격, 금 1돈 가격, 금1돈시세, 순금 1돈 가격, 18k 금시세, 14k 금시세, 24k 금값, 금 1돈 몇 그램, 돈 그램 환산, 금 한냥, 돌반지, 금 팔때, 금시세 계산', category: 'calc', status: 'live' },
  { slug: 'fuel-cost', title: '주유비 계산기 (기름값 계산)', short: '거리·연비로 주유비, 오늘 평균 기름값 자동', keywords: '주유비, 기름값, 유류비, 연비, 휘발유, 경유, LPG, 유가, 오늘 유가, 주유비 계산, 교통비, 여행 경비, 기름값 계산기, 기름값 계산', category: 'calc', status: 'live' },
  { slug: 'travel-payment', title: '해외 결제 수수료 계산기', short: '여행지 카드 결제, 실제 원화 청구액 계산', keywords: '해외결제, 카드 수수료, 환율, 여행, 발리, 루피아, 일본 여행, 엔화, 미국 팁, 달러, 태국, 베트남, 유럽, DCC, 트래블카드, 트래블월렛, 트래블로그', category: 'calc', status: 'live' },
  { slug: 'savings-interest', title: '적금·예금 이자 계산기', short: '단리·월복리, 세전·세후 이자', keywords: '적금, 예금, 이자, 세후, 단리, 복리, 만기', category: 'calc', status: 'live' },
  // 파일 변환
  { slug: 'heic-to-jpg', title: 'HEIC JPG 변환 (아이폰 사진)', short: '아이폰 사진(HEIC)을 JPG로, 서버 업로드 없이', keywords: '아이폰 사진, heic, jpg, 사진 변환, 이미지 변환', category: 'file', status: 'live' },
  { slug: 'image-compress', title: '사진 용량 줄이기 (이미지 용량)', short: '"2MB 이하"처럼 목표 용량에 맞춰, 여러 장 한 번에', keywords: '사진 용량, 이미지 용량, 압축, 용량 줄이기, jpg 용량, kb, mb, 사진 용량 줄이기, 이미지 용량 줄이기, 사진 크기 줄이기, 사진 파일 용량', category: 'file', status: 'live' },
  { slug: 'pdf-merge-split', title: 'PDF 합치기·나누기 (병합·분할)', short: 'PDF 여러 개 합치기, 페이지 나누기', keywords: 'pdf 병합, pdf 합치기, pdf 나누기, pdf 분할, 페이지 추출, pdf 페이지 삭제, pdf파일 합치기, 피디에프 합치기', category: 'file', status: 'live' },
  { slug: 'jpg-to-pdf', title: 'JPG PDF 변환 (사진 PDF 변환)', short: '사진 여러 장을 PDF 하나로, 서버 업로드 없이', keywords: '사진 pdf, 이미지 pdf, jpg pdf, 사진을 pdf로, 스캔, 사진 pdf 변환, 이미지 pdf 변환', category: 'file', status: 'live' },
  { slug: 'image-convert', title: 'PNG JPG 변환·이미지 크기 조절', short: 'PNG·JPG·WEBP 변환, 픽셀·비율로 크기 조절', keywords: '이미지 크기, 사진 크기, 해상도, png, jpg, webp, 리사이즈, 픽셀', category: 'file', status: 'live' },
  { slug: 'video-to-mp3', title: '동영상 MP3 변환 (소리 추출)', short: '영상에서 소리만 MP3로, 구간 자르기, 서버 업로드 없이', keywords: 'mp4 mp3 변환, 동영상 mp3, 소리 추출, 오디오 추출, 영상 음원 추출, mp3 변환, 벨소리 만들기, m4a, wav', category: 'file', status: 'live' },
  { slug: 'video-to-gif', title: 'GIF 만들기 (동영상 GIF 변환)', short: '영상 구간을 잘라 움짤로, 서버 업로드 없이', keywords: 'gif 만들기, 동영상 gif 변환, 움짤 만들기, mp4 gif, 짤 만들기, gif 변환, 영상 gif', category: 'file', status: 'live' },
  { slug: 'video-to-mp4', title: '동영상 MP4 변환 (MOV MP4 변환)', short: 'MOV·MKV·WEBM을 MP4로, 서버 업로드 없이', keywords: '동영상 mp4 변환, mp4 변환, mov mp4 변환, 동영상 변환, 동영상 파일 변환, 아이폰 동영상 변환, mkv mp4 변환, webm mp4 변환, hevc 변환, 영상 변환', category: 'file', status: 'live' },
  { slug: 'video-compress', title: '동영상 용량 줄이기', short: '화질·목표 용량을 골라 영상 압축, 서버 업로드 없이', keywords: '동영상 용량, 영상 압축, 동영상 압축, mp4, 영상 용량, 비디오', category: 'file', status: 'live' },
  { slug: 'pdf-password', title: 'PDF 암호 설정 (비밀번호 걸기)', short: 'PDF를 비밀번호로 잠그기, 서버 업로드 없이', keywords: 'pdf 암호 설정, pdf 비밀번호 설정, pdf 비밀번호 걸기, pdf 암호 걸기, pdf 잠금, pdf 잠그기, pdf 보안, pdf 비밀번호 변경', category: 'file', status: 'live' },
  { slug: 'pdf-compress', title: 'PDF 용량 줄이기', short: '스캔·사진 PDF를 작게, 서버 업로드 없이', keywords: 'pdf 압축, pdf 용량, pdf 파일 용량 줄이기, pdf 크기 줄이기, pdf 줄이기', category: 'file', status: 'live' },
  { slug: 'pdf-to-jpg', title: 'PDF JPG 변환', short: 'PDF 페이지를 이미지로, 서버 업로드 없이', keywords: 'pdf 이미지, pdf jpg, pdf png, pdf를 사진으로', category: 'file', status: 'live' },
  { slug: 'pdf-to-hwp', title: 'PDF 한글 변환 (HWP)', short: 'PDF를 한글 문서(HWPX)로, 글자 편집 가능', keywords: 'pdf 한글 변환, pdf hwp, pdf hwpx, pdf를 한글로, pdf 편집, 한글 파일 만들기, pdf 글자 수정, pdf파일 한글변환, pdf 한글로 변환', category: 'file', status: 'live' },
  { slug: 'hwp-viewer', title: '한글 뷰어 (HWP 파일 열기)', short: '한글 프로그램 없이 HWP·HWPX 바로 보기', keywords: '한글 뷰어, hwp 뷰어, 한컴 뷰어, 한글파일 뷰어, hwpx 뷰어, hwp 열기, 한글 파일 열기, 한글 파일 안 열림, 휴대폰 hwp, 맥 hwp', category: 'file', status: 'live' },
  { slug: 'hwp-to-pdf', title: '한글(HWP) PDF 변환', short: '한글 파일을 설치 없이 열고 PDF로 저장', keywords: '한글 파일, hwp, hwpx, 한글 pdf, 한글 뷰어, 한컴, 한글 pdf 변환, 한글파일 pdf 변환, hwp pdf 변환', category: 'file', status: 'live' },
  // 사진
  { slug: 'driver-license-photo', title: '운전면허증 사진 규격 (3.5×4.5cm)', short: '운전면허 갱신·재발급 사진 3.5×4.5cm로 자르기', keywords: '운전면허 사진, 운전면허증 사진 규격, 운전면허 갱신 사진, 면허증 사진, 적성검사 사진, 운전면허 사진 크기, 3.5x4.5', category: 'photo', status: 'live' },
  { slug: 'us-visa-photo', title: '미국 비자 사진 규격 (2×2인치)', short: 'DS-160 비자 사진 600×600px 정사각형으로', keywords: '미국 비자 사진, 미국비자사진규격, ds-160 사진, 2x2 사진, 비자 사진 크기, 미국 여권 사진, esta 사진', category: 'photo', status: 'live' },
  { slug: 'id-photo', title: '여권사진 규격 맞추기 (증명사진)', short: '여권·주민등록증·운전면허·반명함 사이즈로 자르기', keywords: '증명사진, 여권사진, 반명함, 이력서 사진, 사진 규격, 운전면허 사진, 민증 사진, 여권사진 규격, 여권사진 사이즈, 증명사진 규격, 증명사진 사이즈, 반명함 사이즈, 반명함 여권사진, 여권사진 해상도, 여권사진 사이즈 변경, 운전면허증 사진 규격', category: 'photo', status: 'live' },
  { slug: 'image-to-text', title: '사진 글자 추출 (이미지 텍스트 변환)', short: '사진·캡처 속 글자를 텍스트로, 서버 업로드 없이', keywords: '이미지 텍스트 추출, 사진 글자 추출, ocr, 글자 인식, 캡처 글자 복사, 텍스트 변환, 이미지 글자 복사', category: 'photo', status: 'live' },
  { slug: 'image-merge', title: '사진 합치기', short: '여러 장을 세로·가로로 한 장에 이어 붙이기', keywords: '사진 합치기, 이미지 합치기, 캡처 이어붙이기, 사진 붙이기', category: 'photo', status: 'live' },
  { slug: 'id-watermark', title: '신분증 사본 워터마크 (사진에 글자 넣기)', short: '사본에 제출처·용도 워터마크, 서버 업로드 없이', keywords: '신분증 워터마크, 신분증 사본 워터마크, 통장 사본 워터마크, 사진 워터마크 넣기, 워터마크 만들기, 사진에 글자 넣기, 그 외 사용 금지, 용도 외 사용 금지, 신분증 사본, 제출용', category: 'photo', status: 'live' },
  { slug: 'exif-remove', title: '사진 위치정보(EXIF) 지우기', short: '사진 속 GPS·촬영 정보(EXIF) 확인하고 삭제', keywords: '위치정보, gps, exif, 메타데이터, 개인정보, 사진 정보', category: 'photo', status: 'live' },
  { slug: 'photo-mosaic', title: '사진 모자이크 (개인정보 가리기)', short: '이름·번호·얼굴을 모자이크·흐리게·검은 칸으로', keywords: '사진 모자이크, 모자이크 처리, 모자이크 사이트, 사진 가리기, 개인정보 가리기, 캡처 가리기, 얼굴 모자이크, 번호판 가리기, 주민번호 가리기, 송장 가리기, 블러, 사진 블러 처리, 흐리게, 검은 칸', category: 'photo', status: 'live' },
  // 글자·문구
  { slug: 'dollar-exchange-rate', title: '달러 환율 계산기', short: '오늘 달러 환율로 USD ↔ 원화 계산', keywords: '달러 환율, 달러환율계산기, 달러 환율 계산, 미국 환율, 원달러 환율, usd 환율, 1달러 원화, 달러 원화', category: 'calc', status: 'live', parent: 'exchange-rate' },
  { slug: 'yen-exchange-rate', title: '엔화 환율 계산기 (100엔)', short: '오늘 엔화 환율로 JPY ↔ 원화 계산', keywords: '엔화 환율, 일본 환율, 일본환율계산기, 엔화 계산, 100엔, 1만엔, jpy, 엔 원화, 엔환율', category: 'calc', status: 'live', parent: 'exchange-rate' },
  { slug: 'euro-exchange-rate', title: '유로 환율 계산기', short: '오늘 유로 환율로 EUR ↔ 원화 계산', keywords: '유로 환율, 유로 계산, eur 환율, 유럽 환율, 1유로 원화', category: 'calc', status: 'live', parent: 'exchange-rate' },
  { slug: 'yuan-exchange-rate', title: '위안화 환율 계산기', short: '오늘 위안화 환율로 CNH ↔ 원화 계산', keywords: '위안화 환율, 중국 환율, 인민폐 환율, 위안 환율, cny, cnh, 1위안 원화', category: 'calc', status: 'live', parent: 'exchange-rate' },
  { slug: 'baht-exchange-rate', title: '태국 바트 환율 계산기', short: '오늘 바트 환율로 THB ↔ 원화 계산', keywords: '태국 환율, 바트 환율, 태국 바트, thb, 태국 돈, 1바트 원화', category: 'calc', status: 'live', parent: 'exchange-rate' },
  { slug: 'aud-exchange-rate', title: '호주 달러 환율 계산기', short: '오늘 호주 달러 환율로 AUD ↔ 원화 계산', keywords: '호주 환율, 호주 달러, 호주달러 환율, aud, 워홀 환율, 호주 송금', category: 'calc', status: 'live', parent: 'exchange-rate' },
  { slug: 'gpa-calculator', title: '학점 계산기 (평점 계산)', short: '4.5·4.3 만점 평점 평균, 전공·누적 학점', keywords: '학점 계산기, 학점계산기, 평점 계산기, 평점 평균, gpa 계산, 전공 학점, 누적 학점, 학점 변환, 학점 환산, 4.5 4.3 변환, 목표 학점, 대학 성적', category: 'calc', status: 'live' },
  { slug: 'my-ip', title: '내 IP 확인', short: '지금 접속한 공인 IP 주소·통신사 바로 보기', keywords: '내 ip, 아이피 확인, 내 아이피, ip 주소 확인, 공인 ip, 내 ip 주소, what is my ip, ipv6', category: 'calc', status: 'live' },
  { slug: 'char-count', title: '글자수 세기 (글자수 계산기)', short: '공백 포함·제외 글자수, 바이트, 원고지 매수', keywords: '글자수, 자소서, 자기소개서, 바이트, 공백 제외, 원고지, 글자수 계산기, 글자수 계산, 글자수 확인', category: 'text', status: 'live' },
  { slug: 'neis-byte', title: '나이스 바이트 계산기 (생기부 글자수)', short: '생활기록부 글자수를 나이스 기준 바이트로', keywords: '나이스 바이트 계산기, 나이스 바이트, 나이스 글자수, 생기부 글자수, 생기부 바이트, 생활기록부 글자수 세기, 세특 글자수, 행특 글자수, 학교생활기록부 바이트, neis 바이트, 교사, 세특 바이트, 여러 명 바이트, 반 전체 바이트, 엑셀 바이트, 엑셀 파일 바이트, 세특 엑셀', category: 'text', status: 'live' },
  { slug: 'word-count', title: '단어 수 세기 (영어 단어 수)', short: '영어 에세이 단어 수·문장 수, 자주 쓴 단어', keywords: '단어 수 세기, 단어수세기, 영어 단어 수 세기, 영어단어수세기, word count, 워드 카운트, 에세이 단어 수, 영어 에세이, 문장 수, 단어 수 계산', category: 'text', status: 'live' },
  { slug: 'korean-english-typo', title: '한영 오타 변환기 (영타 ↔ 한글, 초성 추출)', short: 'dkssud → 안녕, 한/영 안 바꾸고 친 글 되돌리기', keywords: '한영 변환, 한영 변환기, 한영타 변환, 영타 한글 변환, 한글 영어 자판 변환, 한영키 오타, 영어로 친 한글, dkssud, 한글 자판 변환, 초성 추출, 초성 변환, 초성 추출기, 초성 퀴즈', category: 'text', status: 'live' },
  { slug: 'text-cleaner', title: '텍스트 정리기 (줄바꿈 제거·공백 정리)', short: 'PDF 복사 글 줄바꿈 잇기, 공백·중복 줄 정리', keywords: '줄바꿈 제거, 줄바꿈 없애기, 엔터 제거, 개행 제거, 공백 제거, 띄어쓰기 정리, 빈 줄 제거, 중복 제거, 중복 줄 제거, 텍스트 정렬, 가나다순 정렬, pdf 복사 줄바꿈, 텍스트 정리, 한 줄로 만들기', category: 'text', status: 'live' },
  { slug: 'qr-scan', title: 'QR코드 스캔 (사진·캡처 큐알코드 인식)', short: '카메라·캡처 사진으로 QR코드·바코드 읽기', keywords: 'qr코드 스캔, 큐알코드 스캔, 사진 큐알 인식, 사진 큐알코드 스캔, 사진 qr코드 인식, qr 스캔, qr코드 인식, 큐알코드 인식, qr코드 읽기, qr 스캐너, qr 리더기, 바코드 스캔, 바코드 인식, 캡처 qr, 이미지 qr, 카메라 안됨', category: 'text', status: 'live' },
  { slug: 'qr-code', title: 'QR코드 만들기 (큐알코드 무료 생성)', short: '링크·와이파이·연락처 QR코드 무료 생성', keywords: 'qr, 큐알코드, 큐알코드 만들기, qr코드 만들기, qr 만들기, qr코드 생성, 와이파이, 링크, qr 생성', category: 'text', status: 'live' },
  { slug: 'greeting-message', title: '경조사 문구 생성기', short: '축하·조의·감사·명절 인사 문구를 상황에 맞게', keywords: '축하 문구, 조의, 결혼, 명절 인사, 감사 인사, 경조사', category: 'text', status: 'live' },
  { slug: 'name-romanize', title: '영어 이름 변환기 (한글 이름 영문 표기)', short: '여권·서류용 영문 이름 표기, 성 표기 고르기', keywords: '영어이름, 영문이름, 이름 영어로, 로마자 표기, 여권 영문, 영문 성, 영어이름 변환기, 영어 이름 변환, 영문 변환', category: 'text', status: 'live' },
  { slug: 'stamp-maker', title: '도장 만들기 (온라인 도장)', short: '이름으로 원형·사각 도장 이미지, 투명 PNG', keywords: '도장, 온라인 도장, 무료 도장 만들기, 전자 도장, 인감, 직인', category: 'text', status: 'live' },
  { slug: 'signature-maker', title: '사인 만들기 (서명 이미지)', short: '손글씨 사인 이미지, 한글·영문, 투명 PNG', keywords: '사인, 서명, 싸인, 전자서명, 이메일 서명, 손글씨', category: 'text', status: 'live' },
  // 뽑기·게임
  { slug: 'what-to-eat', title: '오늘 뭐 먹지 (점심 메뉴 추천)', short: '점심·저녁 메뉴 랜덤 추천, 근처 식당 지도 검색', keywords: '오늘 뭐 먹지, 오늘뭐먹지, 점심 메뉴 추천, 점심메뉴추천, 저녁 메뉴 추천, 메뉴 추천, 메뉴 고르기, 점심 뭐 먹지, 저녁 뭐 먹지, 메뉴 룰렛, 음식 추천, 혼밥 메뉴, 해장 메뉴', category: 'fun', status: 'live' },
  { slug: 'ladder', title: '사다리타기 (온라인 사다리 게임)', short: '참가자와 결과를 넣고 공정하게 사다리 타기', keywords: '사다리, 사다리게임, 내기, 당첨, 뽑기', category: 'fun', status: 'live' },
  { slug: 'lotto-results', title: '로또 당첨번호 조회', short: '회차별 당첨번호·당첨금, 내 번호 등수 확인', keywords: '로또 당첨번호, 로또 번호 조회, 이번주 로또, 로또 당첨 확인, 로또 회차, 로또 당첨금, 로또 결과, 내 번호 확인', category: 'fun', status: 'live' },
  { slug: 'lotto-stats', title: '로또 번호 통계', short: '번호별 당첨 횟수, 많이·오래 안 나온 번호', keywords: '로또 통계, 로또 많이 나온 번호, 로또 번호 분석, 로또 미출현 번호, 로또 홀짝, 로또 번호 빈도', category: 'fun', status: 'live' },
  { slug: 'lotto', title: '로또 번호 생성기', short: '6/45 번호 무작위 뽑기, 고정수·제외수', keywords: '로또, 로또번호, 번호 생성, 자동번호, 6/45', category: 'fun', status: 'live' },
  { slug: 'wheel', title: '돌림판 (룰렛 돌리기)', short: '항목 넣고 돌려서 공정하게 하나 고르기', keywords: '돌림판, 룰렛, 룰렛 돌리기, 점심 메뉴 추천, 메뉴 정하기, 벌칙, 랜덤 돌림판, 원판', category: 'fun', status: 'live' },
  { slug: 'random-pick', title: '제비뽑기·랜덤 뽑기', short: '당첨자 뽑기, 팀 나누기, 순서 정하기', keywords: '제비뽑기, 추첨, 랜덤, 팀 나누기, 순서 정하기, 당첨자', category: 'fun', status: 'live' },
  { slug: 'seat-arrangement', title: '자리 배치 프로그램 (교실 자리 바꾸기)', short: '명단 넣고 랜덤 자리 배치, 짝·빈자리·고정 자리', keywords: '자리배치, 자리 배치 프로그램, 자리바꾸기, 자리 바꾸기, 랜덤 자리배치, 교실 자리배치, 짝 정하기, 짝 바꾸기, 자리 뽑기, 좌석 배치, 학급 자리, 자리배치표, 교사', category: 'fun', status: 'live' },
  { slug: 'time-sense-test', title: '10초 맞추기 (시간 감각 테스트)', short: '시계 없이 속으로 10초 세서 멈추기, 오차 겨루기', keywords: '10초 맞추기, 10초 게임, 시간 감각 테스트, 시간 맞추기 게임, 타이머 게임, 10초 챌린지, 초시계 게임, 벌칙 게임, 모임 게임', category: 'fun', status: 'live' },
  { slug: 'color-test', title: '다른 색 찾기 (색감 테스트)', short: '살짝 다른 색 칸 하나 찾기, 몇 단계까지 갈까', keywords: '다른 색 찾기, 색감 테스트, 색깔 찾기 게임, 색 구분 테스트, 색감 게임, 다른 색깔 찾기, 눈 테스트 게임, 컬러 테스트', category: 'fun', status: 'live' },
  { slug: 'chosung-quiz', title: '초성 퀴즈 만들기', short: '정답만 넣으면 초성 퀴즈 화면 완성, 타이머·힌트', keywords: '초성 퀴즈, 초성 퀴즈 만들기, 초성 게임, 초성 문제, 초성 퀴즈 사이트, 레크리에이션 게임, 모임 게임, 수업 퀴즈, 단어 퀴즈', category: 'fun', status: 'live' },
  // 기기 테스트
  { slug: 'webcam-test', title: '웹캠 테스트 (카메라 확인)', short: '카메라 화면·해상도·초당 프레임 바로 확인', keywords: '웹캠 테스트, 카메라 테스트, 웹캠 확인, 노트북 카메라 테스트, 화상카메라 테스트, 캠 테스트, 웹캠 해상도, 줌 카메라 테스트, 카메라 안 켜짐', category: 'device', status: 'live' },
  { slug: 'mic-test', title: '마이크 테스트 (녹음 확인)', short: '소리 크기 막대, 5초 녹음해서 다시 듣기', keywords: '마이크 테스트, 마이크 확인, 마이크 녹음 테스트, 헤드셋 마이크 테스트, 이어폰 마이크 테스트, 노트북 마이크, 마이크 소리 안들림, 마이크 음량', category: 'device', status: 'live' },
  { slug: 'speaker-test', title: '스피커 좌우 테스트 (이어폰 왼쪽 오른쪽)', short: '왼쪽·오른쪽·양쪽 소리를 따로 들어보기', keywords: '스피커 테스트, 스피커 좌우 테스트, 이어폰 좌우 테스트, 이어폰 테스트, 헤드폰 테스트, 왼쪽 오른쪽 소리, 좌우 소리 확인, 스테레오 테스트, 사운드 테스트', category: 'device', status: 'live' },
  { slug: 'mosquito-sound-test', title: '모기 소리 테스트 (고주파 들리는지 확인)', short: '8kHz~20kHz 높은 소리 어디까지 들리나', keywords: '모기 소리 테스트, 모기소리 테스트, 고주파 테스트, 고주파 소리, 가청 주파수 테스트, 귀 나이 테스트, 17khz, 높은 소리 테스트, 이어폰 고음 테스트', category: 'device', status: 'live' },
  { slug: 'dead-pixel-test', title: '모니터 불량화소 테스트 (데드픽셀 확인)', short: '전체 화면 단색으로 튀는 점(불량화소) 찾기', keywords: '불량화소 테스트, 데드픽셀 테스트, 모니터 불량화소, 불량화소 확인, 데드픽셀 확인, 핫픽셀, 휘점, 모니터 테스트, 노트북 화면 테스트, 액정 테스트', category: 'device', status: 'live' },
  { slug: 'keyboard-test', title: '키보드 테스트 (키 입력 확인)', short: '모든 키가 눌리는지, 두 번 입력되는 키 찾기', keywords: '키보드 테스트, 키보드 입력 테스트, 키보드 확인, 키 입력 확인, 키보드 채터링, 키보드 두번 입력, 키 안눌림, 노트북 키보드 테스트, 키보드 고장 확인, 키 테스트', category: 'device', status: 'live' },
  { slug: 'mouse-test', title: '마우스 더블클릭 테스트 (클릭 확인)', short: '버튼별 클릭, 한 번 눌렀는데 두 번 눌림 확인', keywords: '마우스 테스트, 마우스 더블클릭 테스트, 더블클릭 현상, 마우스 채터링, 마우스 클릭 테스트, 마우스 버튼 테스트, 마우스 고장 확인, 클릭 테스트, 휠 테스트, 마우스 옆버튼', category: 'device', status: 'live' },
];

export const liveTools = () => TOOLS.filter((t) => t.status === 'live');
/** 카테고리별 공개 도구. planned(준비 중)는 홈·카테고리·메뉴 어디에도 보이지 않는다 */
/** 많이 찾는 도구 (네이버 검색·블로그 유입 기준, 많이 찾는 순). 홈 맨 위에 보이고, 카테고리 안에서도 앞에 온다 */
export const POPULAR = ['neis-byte', 'id-photo', 'qr-scan', 'gold-calculator', 'exchange-rate', 'gpa-calculator', 'seat-arrangement', 'holidays'];
const rank = (slug) => { const i = POPULAR.indexOf(slug); return i < 0 ? POPULAR.length : i; };
export const popularTools = () => POPULAR.map(getTool).filter((t) => t && t.status === 'live');
export const toolsIn = (cat) => TOOLS.filter((t) => t.category === cat && t.status === 'live' && !t.parent).sort((a, b) => rank(a.slug) - rank(b.slug));
export const getTool = (slug) => TOOLS.find((t) => t.slug === slug);

/** 같은 카테고리 우선, 그다음 다른 live 도구 */
export function relatedTools(slug, limit = 4) {
  const me = getTool(slug);
  const others = liveTools().filter((t) => t.slug !== slug && !t.parent);
  const same = others.filter((t) => t.category === me?.category);
  const rest = others.filter((t) => t.category !== me?.category);
  return [...same, ...rest].slice(0, limit);
}

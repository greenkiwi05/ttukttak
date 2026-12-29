// 도구 결과 바로 아래 "이어서 쓰면 좋은 도구" (도구마다 2개, [slug, 이럴 때]).
// 이 도구를 쓴 사람이 다음에 할 법한 일로 고른다. 통화별 환율처럼 parent가 있는 도구는 따로 없으면 parent 것을 쓴다.
// 모든 live 도구가 들어 있어야 한다 (테스트가 검사).

/** @type {Record<string, [string, string][]>} */
export const NEXT_TOOLS = {
  // 날짜
  'korean-age': [['graduation-year', '이력서에 쓸 입학·졸업 연도도 계산해요'], ['lunar-calendar', '음력 생일을 양력으로 바꿔요']],
  'd-day': [['days-between', '두 날짜 사이 기간을 주·개월로도 봐요'], ['business-days', '주말·공휴일 빼고 남은 영업일을 세요']],
  'couple-anniversary': [['d-day', '다음 기념일까지 남은 날을 세요'], ['lunar-calendar', '음력 기념일을 양력으로 바꿔요']],
  'lunar-calendar': [['korean-age', '생년월일로 만 나이를 계산해요'], ['solar-terms', '올해 24절기 날짜를 봐요']],
  'work-hours': [['time-calculator', '시각 더하기·빼기, 시간 합계를 계산해요'], ['business-days', '이번 달 근무일 수를 세요']],
  'time-calculator': [['work-hours', '출퇴근 시각으로 근무시간을 더해요'], ['world-time', '해외 도시 시간과 시차를 봐요']],
  holidays: [['business-days', '공휴일 빼고 영업일을 계산해요'], ['d-day', '다음 연휴까지 남은 날을 세요']],
  'solar-terms': [['lunar-calendar', '음력·양력 날짜를 바꿔요'], ['holidays', '올해 공휴일과 연휴를 봐요']],
  'exam-schedule': [['d-day', '시험날까지 남은 날을 세요'], ['id-photo', '원서 접수용 증명사진을 규격에 맞춰요']],
  'business-days': [['holidays', '올해 공휴일과 연휴를 확인해요'], ['days-between', '주말 포함 전체 일수를 세요']],
  'world-time': [['exchange-rate', '여행지 환율을 계산해요'], ['time-calculator', '비행 시간을 더해 도착 시각을 계산해요']],
  'days-between': [['d-day', '목표일까지 남은 날을 세요'], ['business-days', '주말·공휴일 빼고 영업일만 세요']],
  'graduation-year': [['korean-age', '만 나이도 함께 확인해요'], ['gpa-calculator', '이력서에 쓸 학점 평점을 계산해요']],
  'discharge-date': [['d-day', '휴가·전역까지 남은 날을 세요'], ['days-between', '복무한 날짜 수를 세요']],
  // 생활 계산
  calculator: [['percent', '할인율·증감률을 바로 계산해요'], ['unit-convert', '길이·무게·온도 단위를 바꿔요']],
  slope: [['unit-convert', '인치·피트 같은 길이 단위를 바꿔요'], ['calculator', '삼각함수가 들어간 식을 계산해요']],
  pyeong: [['loan-repayment', '집 살 때 대출 상환액을 계산해요'], ['unit-convert', '다른 단위도 바꿔요']],
  percent: [['dutch-pay', '할인받은 금액을 사람 수대로 나눠요'], ['savings-interest', '예금·적금 이자를 계산해요']],
  'loan-repayment': [['savings-interest', '적금 만기 이자도 계산해요'], ['pyeong', '아파트 평수와 ㎡를 바꿔요']],
  'dutch-pay': [['percent', '할인 금액을 먼저 계산해요'], ['random-pick', '총무나 계산할 사람을 뽑아요']],
  'unit-convert': [['pyeong', '평과 ㎡를 바꿔요'], ['calculator', '바꾼 값으로 식을 계산해요']],
  'exchange-rate': [['travel-payment', '해외 카드 결제 청구액을 계산해요'], ['exchange-rate-history', '지난 환율 흐름을 그래프로 봐요']],
  'exchange-rate-history': [['exchange-rate', '오늘 환율로 계산해요'], ['travel-payment', '해외 결제 청구액을 계산해요']],
  'gold-calculator': [['percent', '금값이 몇 % 올랐는지 계산해요'], ['exchange-rate', '달러 환율도 확인해요']],
  'fuel-cost': [['dutch-pay', '주유비를 사람 수대로 나눠요'], ['unit-convert', '갤런·마일 같은 단위를 바꿔요']],
  'travel-payment': [['exchange-rate', '오늘 환율로 환전 금액을 계산해요'], ['world-time', '여행지 현지 시간과 시차를 봐요']],
  'savings-interest': [['loan-repayment', '대출 상환액도 계산해요'], ['percent', '수익률을 %로 계산해요']],
  'gpa-calculator': [['char-count', '자기소개서 글자수를 세요'], ['graduation-year', '이력서에 쓸 입학·졸업 연도를 계산해요']],
  'my-ip': [['qr-code', '와이파이 정보를 QR코드로 만들어요'], ['image-compress', '사진 용량을 줄여요']],
  // 파일 변환
  'heic-to-jpg': [['image-compress', '바꾼 사진의 용량을 줄여요'], ['jpg-to-pdf', '사진 여러 장을 PDF 하나로 묶어요']],
  'image-compress': [['image-convert', '사진 크기(픽셀)나 형식을 바꿔요'], ['jpg-to-pdf', '사진을 PDF로 묶어 제출해요']],
  'pdf-merge-split': [['pdf-compress', '합친 PDF의 용량을 줄여요'], ['pdf-password', 'PDF에 비밀번호를 걸어요']],
  'jpg-to-pdf': [['pdf-compress', '만든 PDF의 용량을 줄여요'], ['pdf-merge-split', '다른 PDF와 합쳐요']],
  'image-convert': [['image-compress', '목표 용량에 맞춰 줄여요'], ['image-merge', '사진 여러 장을 한 장으로 붙여요']],
  'video-to-mp3': [['video-compress', '영상 용량을 줄여요'], ['video-to-gif', '짧은 장면을 GIF로 만들어요']],
  'video-to-gif': [['video-compress', '영상 용량을 줄여요'], ['video-to-mp4', '영상을 MP4로 바꿔요']],
  'video-to-mp4': [['video-compress', '바꾼 영상의 용량을 줄여요'], ['video-to-mp3', '영상에서 소리만 꺼내요']],
  'video-compress': [['video-to-mp4', '잘 안 열리는 영상을 MP4로 바꿔요'], ['video-to-gif', '짧은 장면을 GIF로 만들어요']],
  'pdf-password': [['pdf-compress', 'PDF 용량을 줄여요'], ['id-watermark', '신분증 사본에 워터마크를 넣어요']],
  'pdf-compress': [['pdf-merge-split', 'PDF를 합치거나 나눠요'], ['pdf-password', 'PDF에 비밀번호를 걸어요']],
  'pdf-to-jpg': [['image-compress', '바꾼 사진의 용량을 줄여요'], ['image-to-text', '사진 속 글자를 텍스트로 꺼내요']],
  'pdf-to-hwp': [['hwp-viewer', '바꾼 한글 파일을 열어 봐요'], ['pdf-merge-split', 'PDF를 합치거나 나눠요']],
  'hwp-viewer': [['hwp-to-pdf', '한글 파일을 PDF로 바꿔요'], ['pdf-to-hwp', 'PDF를 한글 파일로 바꿔요']],
  'hwp-to-pdf': [['pdf-merge-split', '다른 PDF와 합쳐요'], ['pdf-compress', 'PDF 용량을 줄여요']],
  // 사진
  'driver-license-photo': [['id-photo', '여권·반명함 사진도 만들어요'], ['image-compress', '제출 용량에 맞춰 줄여요']],
  'us-visa-photo': [['id-photo', '여권사진 규격도 맞춰요'], ['name-romanize', '서류에 쓸 영문 이름을 확인해요']],
  'id-photo': [['image-compress', '제출 용량에 맞춰 줄여요'], ['name-romanize', '여권에 쓸 영문 이름을 확인해요']],
  'image-to-text': [['text-cleaner', '뽑은 글의 줄바꿈·공백을 정리해요'], ['char-count', '꺼낸 글의 글자수를 세요']],
  'image-merge': [['image-compress', '합친 사진의 용량을 줄여요'], ['jpg-to-pdf', '사진을 PDF로 묶어요']],
  'id-watermark': [['exif-remove', '사진 속 위치정보를 지워요'], ['pdf-password', 'PDF로 보낸다면 비밀번호를 걸어요']],
  'photo-mosaic': [['exif-remove', '다른 사진의 위치정보도 지워요'], ['id-watermark', '신분증 사본에 워터마크를 넣어요']],
  'exif-remove': [['id-watermark', '신분증 사본에 워터마크를 넣어요'], ['image-compress', '사진 용량을 줄여요']],
  // 글자·문구
  'char-count': [['neis-byte', '생기부 바이트 수를 세요'], ['word-count', '영어 단어 수를 세요']],
  'korean-english-typo': [['char-count', '바꾼 글의 글자수를 세요'], ['keyboard-test', '키보드가 제대로 눌리는지 확인해요']],
  'text-cleaner': [['char-count', '정리한 글의 글자수를 세요'], ['image-to-text', '사진 속 글자를 텍스트로 꺼내요']],
  'neis-byte': [['char-count', '공백 포함·제외 글자수를 세요'], ['seat-arrangement', '교실 자리를 무작위로 바꿔요']],
  'word-count': [['char-count', '한글 글자수를 세요'], ['image-to-text', '사진 속 영어 지문을 텍스트로 꺼내요']],
  'qr-scan': [['qr-code', '내 QR코드를 만들어요'], ['image-to-text', '사진 속 글자를 텍스트로 꺼내요']],
  'qr-code': [['qr-scan', '만든 QR코드가 잘 읽히는지 확인해요'], ['my-ip', '내 인터넷 IP를 확인해요']],
  'greeting-message': [['holidays', '명절·연휴 날짜를 확인해요'], ['signature-maker', '카드에 넣을 서명을 만들어요']],
  'name-romanize': [['id-photo', '여권사진 규격을 맞춰요'], ['us-visa-photo', '미국 비자 사진을 만들어요']],
  'stamp-maker': [['signature-maker', '서명 이미지도 만들어요'], ['jpg-to-pdf', '도장 찍은 서류를 PDF로 묶어요']],
  'signature-maker': [['stamp-maker', '도장 이미지도 만들어요'], ['pdf-password', '서명한 PDF에 비밀번호를 걸어요']],
  // 기기 테스트
  'webcam-test': [['mic-test', '마이크도 함께 확인해요'], ['speaker-test', '스피커 좌우 소리도 확인해요']],
  'mic-test': [['webcam-test', '카메라도 함께 확인해요'], ['speaker-test', '스피커·이어폰 좌우를 확인해요']],
  'speaker-test': [['mic-test', '이어폰 마이크도 확인해요'], ['dead-pixel-test', '모니터 불량화소를 확인해요']],
  'dead-pixel-test': [['keyboard-test', '키보드 입력도 확인해요'], ['mouse-test', '마우스 더블클릭도 확인해요']],
  'keyboard-test': [['mouse-test', '마우스 클릭도 확인해요'], ['dead-pixel-test', '모니터 불량화소를 확인해요']],
  'mouse-test': [['keyboard-test', '키보드 입력도 확인해요'], ['dead-pixel-test', '모니터 불량화소를 확인해요']],
  'mosquito-sound-test': [['speaker-test', '이어폰 왼쪽·오른쪽도 확인해요'], ['mic-test', '마이크도 함께 확인해요']],
  // 뽑기·게임
  'time-sense-test': [['color-test', '색감 테스트로 한 판 더 해요'], ['ladder', '진 사람 벌칙을 사다리로 정해요']],
  'color-test': [['time-sense-test', '10초 맞추기로 한 판 더 해요'], ['chosung-quiz', '초성 퀴즈도 만들어 봐요']],
  'chosung-quiz': [['random-pick', '팀을 무작위로 나눠요'], ['time-sense-test', '10초 맞추기로 벌칙을 정해요']],
  'what-to-eat': [['wheel', '후보를 넣고 돌림판으로 정해요'], ['dutch-pay', '밥값을 나눠 계산해요']],
  ladder: [['random-pick', '당첨자 뽑기·팀 나누기를 해요'], ['wheel', '돌림판으로 하나를 골라요']],
  'lotto-results': [['lotto-stats', '많이 나온 번호를 봐요'], ['lotto', '이번 주 번호를 만들어요']],
  'lotto-stats': [['lotto', '번호를 무작위로 만들어요'], ['lotto-results', '회차별 당첨번호를 확인해요']],
  lotto: [['lotto-results', '지난 당첨번호를 확인해요'], ['lotto-stats', '번호별 통계를 봐요']],
  wheel: [['ladder', '사다리타기로 정해요'], ['random-pick', '여러 명을 한 번에 뽑아요']],
  'seat-arrangement': [['random-pick', '모둠·팀을 무작위로 나눠요'], ['neis-byte', '생기부 글이 나이스 글자수에 맞는지 세요']],
  'random-pick': [['ladder', '사다리타기로 정해요'], ['wheel', '돌림판으로 하나를 골라요']],
};

/** 이 도구 다음에 보여 줄 도구 [{ tool, why }]. 없으면 parent 것을 쓰고, 자기 자신은 뺀다 */
export function nextFor(slug, getTool) {
  const me = getTool(slug);
  const list = NEXT_TOOLS[slug] ?? (me?.parent ? NEXT_TOOLS[me.parent] : null) ?? [];
  return list.filter(([s]) => s !== slug).map(([s, why]) => ({ tool: getTool(s), why })).filter((x) => x.tool?.status === 'live');
}

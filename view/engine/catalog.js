/* 선택지 · 기본값 · 모듈 종류 사전
 * 업자 피드백으로 가장 자주 바뀌는 파일. 새 색상/상판/가전/모듈 종류는 여기에 추가한다.
 * 양식(kitchen-form.html)의 선택지 이름과 글자 하나까지 같아야 연결된다. */
(function(KD){
KD.VERSION = '0.37';

/* 업자 기본 치수. 양식의 '기본 높이 · 깊이'가 있으면 그 값이 우선 */
KD.DEFAULT_STD = {baseH:850, toe:100, upH:750, mold:60, ctrD:600, upD:300, ceil:2300};
KD.FIXED = {ctrT:20, door:20, gap:3, toeInset:50, overhang:20, aisle:1100,
  baseOver:90, upDrop:45, ledgeUp:100}; // ledgeUp: 보조대가 상판보다 높은 만큼 (확인 필요) // 하부 문 위 찬넬 70 + 상판 20 (외간1길: 850 = 걸레받이 150 + 문 610 + 90) · 상부 문 내림 45

/* 도어 마감 */
/* 2026-11-29 피드백: 색 차이가 눈에 잘 안 띔 → 백 / 연그레이 / 진그레이 명도 간격을 벌리고, 유광은 반사를 더 강하게 */
KD.FIN = {
  wg:{name:'백색 유광', color:'#f8f8f6', rough:.04, cc:1, gloss:true},
  wm:{name:'백색 무광', color:'#ecebe6', rough:.9, cc:0},
  gg:{name:'연그레이 유광', color:'#a4a8ab', rough:.04, cc:1, gloss:true},
  gm:{name:'연그레이 무광', color:'#9da1a3', rough:.9, cc:0},
  dg:{name:'진그레이 유광', color:'#43474a', rough:.04, cc:1, gloss:true},
  dm:{name:'진그레이 무광', color:'#404346', rough:.9, cc:0}
};
/* 손잡이: 양식 이름 → 그리는 방식 */
KD.HANDLES = {'없음 (푸시)':'none','J자 · 찬넬':'channel','바 손잡이':'bar'};
KD.HANDLE_NAME = {channel:'J자 · 찬넬', bar:'바 손잡이', none:'없음 (푸시)'};
KD.PRESETS = [
  {up:'wg',low:'gg',name:'상 백색 · 하 연그레이 유광'},{up:'wg',low:'dg',name:'상 백색 · 하 진그레이 유광'},
  {up:'wm',low:'dm',name:'상 백색 · 하 진그레이 무광'},{up:'wg',low:'wg',name:'전체 백색 유광'},
  {up:'gm',low:'gm',name:'전체 연그레이 무광'},{up:'dm',low:'dm',name:'전체 진그레이 무광'}
];

/* 2026-11-29 피드백: 밝은 상판끼리 구분이 안 됨 → 바탕 톤(따뜻한 백 · 순백 · 베이지 · 연회색)과 알갱이 대비를 벌림 */
/* 상판. form 값은 'LX 스톤파우더'처럼 브랜드 약칭 + 이름 → name 포함 여부로 찾는다 */
KD.COUNTERS = [
  {id:'scadi',name:'스카디',brand:'라이온켐텍',base:'#eeebe3',chips:[['#bdb9ae',1400,.8,2.2],['#9d998f',260,1.4,3.2]]},
  {id:'concord',name:'콩코드',brand:'라이온켐텍',base:'#b6b6b2',chips:[['#2c2c2e',1500,1,3.2],['#f4f4f2',1500,1,3.4],['#7b7b78',900,1,2.6]]},
  {id:'stonepowder',name:'스톤파우더',brand:'LX하우시스',base:'#e6e7e6',chips:[['#2e2f33',1100,.9,2.8],['#8f9196',1300,.8,2.4]]},
  {id:'blackbird',name:'블랙버드',brand:'LX하우시스',base:'#15161a',chips:[['#cfd1d6',700,.4,1.1],['#393b41',900,.8,2]]},
  {id:'milkyway',name:'밀키웨이',brand:'LX하우시스',base:'#8e9095',chips:[['#1c1d20',1800,1,3],['#e9eaec',1600,1,3],['#5b5d62',900,1,2.4]]},
  {id:'grayonyx',name:'그레이오닉스',brand:'LX하우시스',base:'#4c525b',chips:[['#c8cbd1',1000,.8,2.6],['#212429',1200,1,3]]},
  {id:'crystalbasic',name:'크리스탈베이직',brand:'LX하우시스',base:'#e9e1cd',chips:[['#c7b994',1200,1,3],['#faf6ec',600,1,3]]},
  {id:'easyisland',name:'이지아일랜드',brand:'LX하우시스',base:'#dccdb0',chips:[['#b39d74',1000,1,3.2],['#efe5d2',500,1,2.6]]},
  {id:'artic',name:'아틱',brand:'LX하우시스',base:'#f7f7f4',chips:[['#e1e2df',500,.8,2]]},
  {id:'smog',name:'스모그',brand:'LX하우시스',base:'#cfd1d2',chips:[['#26272a',1300,.8,2.4],['#8a8c90',900,.8,2.2]]}
];

/* 냉장고: 양식 이름 → 기본 규격과 문 구성(style) */
KD.FRIDGES = {
  '4도어':{name:'4도어 (LG 오브제형)', w:912, d:730, h:1860, style:'4door'},
  '양문형':{name:'양문형 2도어', w:912, d:730, h:1790, style:'side'},
  '일반 2도어':{name:'일반 2도어 (위 냉동)', w:700, d:700, h:1790, style:'top2'},
  '고객 기존 제품':{name:'고객 기존 냉장고', w:912, d:730, h:1860, style:'4door'}
};
KD.KIMCHI = {name:'스탠드 김치냉장고', w:640, d:720, h:1850, style:'kimchi'};
KD.FRC = {
  white:{name:'화이트',color:'#ecebe6',metal:0}, beige:{name:'베이지',color:'#ddd3c1',metal:0},
  silver:{name:'실버',color:'#c3c7ca',metal:.7}, dgray:{name:'진그레이',color:'#4f5356',metal:.2}
};

/* 후드: 양식 이름 → 그리는 방식 */
KD.HOODS = {'슬림후드':'slim','매립형':'builtin','침니후드':'chimney','아일랜드 후드':'chimney'};
KD.HOOD_NAME = {slim:'슬림후드', builtin:'매립형 후드', chimney:'침니후드'};

/* 아일랜드 식탁 (2026-11-30 사용자 요청: 양식에 없어도 생성기에서 기본 아일랜드를 넣어볼 수 있게)
 * 주방 쪽은 수납장(문), 반대쪽은 의자가 들어가는 오버행. 높이 = 하부장 높이, 상판 = 주방 상판과 같은 것 */
KD.ISLANDS = {
  none:{name:'없음'},
  small:{name:'작게 1400 × 800', w:1400, d:800},
  std:{name:'기본 1800 × 900', w:1800, d:900},
  large:{name:'크게 2400 × 1000', w:2400, d:1000}
};
KD.ISLAND = {gap:1000, sideGap:900, bodyD:600, topT:40, stoolGap:600};
/* 양식 선택지 → 크기 */
KD.ISLAND_FORM = {'없음':'none','작게 (1400 × 800)':'small','기본 (1800 × 900)':'std','크게 (2400 × 1000)':'large'};
KD.COOKTOPS = {'가스 2구':{kind:'gas',n:2},'가스 3구':{kind:'gas',n:3},'인덕션 3구':{kind:'ind',n:3},'하이브리드':{kind:'ind',n:3}};
KD.FAUCETS = {'거위목':'goose','일반 원홀':'basic','풀다운 (샤워)':'pull','벽수전':'wall','폭포수':'basic'}; /* 폭포수 = 낮고 넓은 토수구, 3D는 일반 원홀 모양 (2026-12-28) */ // 벽수전 = 벽에서 나옴 (거제 2026-12-02)

/* 서랍 높이 비율 (위 → 아래). 실제처럼 맨 위 서랍은 얕게 (2026-11-29 피드백: 서랍 구성 디테일) */
KD.DRAWER_RATIO = {1:[1], 2:[.5,.5], 3:[.24,.38,.38], 4:[.19,.19,.31,.31]};
KD.TOP_DRAWER = .24; // '서랍 1 + 문'의 위 서랍 비율

/* 가전장 칸 높이 (바닥에서 mm) */
KD.APPLIANCE = {riceZ:750, microZ:1100};

/* 모듈 종류: 양식 선택지 이름 → 렌더러 type
 * tall:true = 바닥~상부장 높이까지 올라가는 장 (하부 목록에 적지만 상부장 자리를 차지) */
KD.BASE_TYPES = {
  '문 1짝':{type:'door',n:1}, '문 2짝':{type:'door',n:2},
  '서랍 2단':{type:'drawer',n:2}, '서랍 3단':{type:'drawer',n:3}, '서랍 4단':{type:'drawer',n:4}, '서랍 1 + 문':{type:'drawerdoor'},
  '싱크장':{type:'sink'}, '쿡탑장 (서랍)':{type:'cooktop',mode:'drawer',n:3}, '쿡탑장 (서랍 2단)':{type:'cooktop',mode:'drawer',n:2}, '쿡탑장 (문)':{type:'cooktop',mode:'door'},
  '양념장':{type:'spice'}, '코너장':{type:'corner'}, '식세기 자리':{type:'dish'}, '오븐장':{type:'oven'},
  '로봇청소기장':{type:'robot',tall:true}, '오픈 · 빈칸':{type:'gap'}, '휠라':{type:'filler'}, 'EP (마감판)':{type:'ep'},
  '냉장고장':{type:'fridge',tall:true}, '김치냉장고장':{type:'kimchi',tall:true},
  '가전장 (밥솥 · 렌지)':{type:'appliance',tall:true}, '키큰장 (수납)':{type:'door',tall:true}
};
KD.UPPER_TYPES = {
  '문 1짝':{type:'door',n:1}, '문 2짝':{type:'door',n:2}, '플랩 (위로 열림)':{type:'flap'},
  '후드장':{type:'hood'}, '가스관 통과장':{type:'door',d:210}, '오픈 선반':{type:'shelf'},
  '그릇 건조대장':{type:'door'}, '코너장':{type:'corner'}, '휠라':{type:'filler'}, 'EP (마감판)':{type:'ep'}
};
})(window.KD = window.KD || {});
/* 로봇청소기장 (2026-12-28 손도면 ㅁ자): 키큰장(상하부 구분 없는 긴 장). 아래는 바닥부터 비움(걸레받이 없음), 위는 선반 + 문. 빈 높이는 확인 필요 */
KD.ROBOT_OPEN = 250;

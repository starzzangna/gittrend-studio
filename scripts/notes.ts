import type { Field } from '../shared/model.ts'

// 저장소 소개와 문서 발췌가 일치할 때만 적용하는 한국어 편집 정보입니다.
export type Note = {
  match: string
  category: string
  summary: string
  facts?: Partial<Record<Field, [string, string]>>
}
export const notes: Record<string, Note> = {
  'magnitudedev/magnitude': {
    match: 'GPU, RAM, and SSD',
    category: '로컬 추론',
    summary: 'GPU와 메모리, SSD에 모델을 나눠 실행하는 로컬 추론 엔진',
    facts: {
      install: ['Docker container installs', '컨테이너에 설치할 때는 별도 Docker 설치 안내를 따릅니다.'],
      input: ['streams experts', 'GPU뿐 아니라 RAM과 SSD에 저장한 모델의 전문가 모듈을 읽습니다.'],
    },
  },
  'mksglu/context-mode': {
    match: 'tool output',
    category: '에이전트 도구',
    summary: '도구 실행 결과를 로컬에 저장하고 필요한 부분만 에이전트에 전달',
    facts: {
      input: ['SQLite index', '파일을 읽거나 명령을 실행하고 웹 페이지를 조회한 결과를 받습니다.'],
      output: ['SQLite index', '전체 결과를 로컬 SQLite에 색인하고 요청한 부분만 반환합니다.'],
      install: ['Node 24.15.0 or later', 'Node.js 24.15.0 이상이 필요합니다.'],
      caution: [
        'Git for Windows',
        'Windows에서는 셸 도구가 Git Bash를 사용하므로 Git for Windows도 설치해야 합니다.',
      ],
    },
  },
  'langbot-app/langbot': {
    match: 'agents that work in your chats',
    category: '챗봇 운영',
    summary: '메신저에 에이전트와 업무 워크플로를 연결하는 챗봇 플랫폼',
    facts: {
      input: ['plug in existing apps', 'Dify, Coze, n8n, Langflow에서 만든 앱을 연결할 수 있습니다.'],
      install: [
        'do not need to install Python',
        '런처에서 시작·중지·업그레이드할 수 있으며 이 경로는 Python이나 Docker를 따로 설치할 필요가 없습니다.',
      ],
      caution: ['macOS or Windows', 'macOS와 Windows에서는 데스크톱 앱 사용을 권장합니다.'],
    },
  },
  'rindig/icm-architect': {
    match: 'ICM workspace',
    category: '에이전트 도구',
    summary: '업무 절차나 기존 폴더를 에이전트용 ICM 작업 공간으로 재구성',
    facts: {
      input: ['ICM workspace', '업무 절차, 아이디어 또는 기존 폴더와 저장소를 받습니다.'],
      output: ['ICM workspace', '폴더 구조가 에이전트의 작업 방식을 정의하는 ICM 작업 공간을 만듭니다.'],
      install: ['SKILL.md', 'SKILL.md를 읽는 에이전트에서 사용할 수 있습니다.'],
      caution: ['Put the icm-architect/ folder', '에이전트마다 스킬 폴더를 놓는 위치가 다릅니다.'],
    },
  },
  'bittersecurity/decepticon': {
    match: 'Red Team',
    category: '보안',
    summary: '레드팀을 위한 보안 평가 에이전트',
  },
  'jesdga95/basalt': {
    match: 'NVIDIA Blackwell',
    category: '로컬 추론',
    summary: 'NVIDIA Blackwell GPU에 최적화한 로컬 추론 엔진',
    facts: {
      install: [
        'prebuilt archive',
        '배포 압축 파일을 푼 뒤 해당 폴더에서 uv로 서버의 Python 환경을 만듭니다.',
      ],
      caution: [
        'AVX2',
        '문서에 명시된 환경은 AVX2 지원 Linux x86-64 또는 Windows 10 1903 이상 x64와 Blackwell GPU입니다.',
      ],
    },
  },
  'koala73/worldmonitor': {
    match: 'global intelligence dashboard',
    category: '데이터 시각화',
    summary: '지정학·물류 등 세계 정세를 실시간으로 시각화하는 대시보드',
    facts: {
      install: [
        'self-host the full stack',
        'Docker로 대시보드, Redis, AIS 중계기를 함께 호스팅할 수 있습니다.',
      ],
      caution: [
        'timeout command',
        '초기 데이터 적재 시 timeout이 없으면 시간 제한이 적용되지 않습니다. macOS에는 기본 제공되지 않습니다.',
      ],
    },
  },
  'stablyai/orca': {
    match: 'fleet of bots',
    category: '챗봇 운영',
    summary: '기존 구독 계정으로 여러 봇을 함께 관리하는 실행 환경',
    facts: {
      install: [
        'AppImage',
        'macOS용 Apple Silicon·Intel 빌드, Windows 실행 파일, Linux AppImage를 제공합니다.',
      ],
    },
  },
  'niko1221/strata': {
    match: 'Strata inference engine',
    category: '로컬 추론',
    summary: '일반 PC에서 대형 모델을 실행하도록 돕는 추론 엔진',
    facts: {
      install: [
        'Terminal includes Python',
        'Terminal에는 Python이 포함되며 컴퓨터에 맞는 엔진을 내려받습니다.',
      ],
      caution: ['private paths', '로그를 공유하기 전에 API 키와 개인 경로를 제거해야 합니다.'],
    },
  },
  'purpledoubled/locally-uncensored': {
    match: 'image and video generation',
    category: '콘텐츠 제작',
    summary: '채팅과 이미지·영상 생성, 코딩을 지원하는 로컬 데스크톱 앱',
  },
  'zhouxiaoka/autoclip': {
    match: 'AI clipping',
    category: '콘텐츠 제작',
    summary: '로컬 환경에서 동영상 클립을 자동으로 만드는 편집 도구',
  },
  'kunkundi/crossdesk': {
    match: 'remote desktop',
    category: '원격 데스크톱',
    summary: '여러 운영체제에서 사용할 수 있는 경량 원격 데스크톱',
  },
  'voltagent/awesome-design-md': {
    match: 'DESIGN.md',
    category: '디자인 시스템',
    summary: '브랜드별 디자인 시스템을 DESIGN.md 파일로 정리한 모음',
  },
  'thesysdev/openui': {
    match: 'Generative UI',
    category: '웹 애플리케이션 프레임워크',
    summary: '생성형 사용자 인터페이스를 위한 개방형 표준',
  },
}

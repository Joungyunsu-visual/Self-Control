# jngys.log (셀프 컨트롤 앱)

정윤수 개인용 일정·루틴·수면·지출 기록 웹앱. 폰(아이폰 홈 화면 PWA)에서 주로 쓴다.
사용자는 한 명(본인)이지만 로그인은 반드시 붙인다 (데이터 보호).

## 먼저 읽을 것
- `docs/SPEC.md` — 화면, 기능, 데이터 규칙, 단계별 작업 계획 (작업 전 반드시 읽기)
- `supabase/schema.sql` — DB 스키마 + RLS
- `design/*.dc.html` — Claude Design에서 만든 화면 시안. 마크업의 인라인 스타일이 디자인 기준이다.
  (`{{ }}`, `<sc-for>`, `<sc-if>`, `DCLogic`은 시안 도구 문법이라 그대로 쓰지 말고 React로 옮긴다)

## 스택
- Vite + React + TypeScript, React Router (HashRouter — GitHub Pages 404 방지)
- Supabase (Auth: 이메일 매직링크, Postgres, Edge Functions)
- vite-plugin-pwa (홈 화면 설치, 오프라인 셸)
- 스타일: CSS Modules 또는 순수 CSS + CSS 변수. UI 라이브러리 쓰지 않는다.
- 차트: 직접 SVG/div로 그린다 (시안과 동일하게). 차트 라이브러리 추가하지 않는다.
- 배포: GitHub Pages (GitHub Actions). `vite.config.ts`의 `base`는 `/<저장소이름>/`.

## 디자인 토큰 (시안 기준, 바꾸지 말 것)
```
--bg: #0F1012;  --surface: #1A1C1F;  --nav: #131416;  --line: #2A2D31;
--text: #F2F2F0;  --sub: #9A9EA6;  --muted-border: #5A5F66;
--accent: #C6F36B;   /* 달성·완료·주요 버튼 */
--sleep: #8FB4FF;    /* 수면 */
--warn: #FFB45C;     /* 목표 초과·늦음 */
--holiday: #FF8A7A;  --payment-bg: #3A3550;  --payment-fg: #D9D2FF;  --date: #FF8AB8;
font: 'Noto Sans KR' (본문), 'Space Grotesk' (숫자)
radius: 카드 16px, 버튼 12px / 카드 padding 14px 16px / 화면 padding 20px
```
- 다크 모드 단일 테마. 이모지 금지, 아이콘은 인라인 stroke SVG.
- 터치 영역 최소 44px. 하단 탭 5개: 오늘 / 수면 / 캘린더 / 지출 / 기록.

## 규칙
- UI 문구는 전부 한국어. 금액은 `toLocaleString('ko-KR')` + "원".
- 시간대는 항상 Asia/Seoul. **하루 경계는 새벽 05:00** (새벽 2시에 체크한 루틴은 전날 것).
- 비밀값(.env.local)은 절대 커밋하지 않는다. Supabase URL과 anon(publishable) key만 클라이언트에 쓴다.
  service_role 키는 Edge Function 환경변수에만.
- 모든 테이블은 `user_id = auth.uid()` RLS. 새 테이블 만들 때도 똑같이.
- 단계(Phase) 하나 끝날 때마다: `npm run build` 통과 확인 → 커밋 → 사용자에게 확인 요청.
- 커밋 메시지는 한국어 한 줄 요약.

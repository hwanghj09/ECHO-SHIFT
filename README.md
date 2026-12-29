# ECHO SHIFT · 에코 시프트

[브라우저에서 플레이](https://hwanghj09.github.io/ECHO-SHIFT/)

도시의 시간이 멈추기 전, 세 번의 습격을 버티고 옥상에 나타난 시간의 파수꾼을 쓰러뜨리세요. 전투 사이마다 능력을 하나씩 고를 수 있습니다.

## 조작법

| 동작 | 키보드 | 터치 |
| --- | --- | --- |
| 이동 | A / D 또는 ← / → | 좌우 화살표 |
| 2단 점프 | Space, W 또는 ↑ | 위쪽 화살표 |
| 검 공격 | J 또는 Z | 검 |
| 에코 시프트 | Shift, K 또는 X | 되감기 |
| 일시 정지 | Esc 또는 P | 일시 정지 버튼 |
| 소리 켜기·끄기 | M | 스피커 버튼 |

공격을 길게 누르면 가까운 적에게 검기를 계속 날립니다. 적의 탄환이 닿기 직전에 검을 휘두르면 튕겨낼 수 있습니다. 붉은 레이저는 직접 피하세요.

빛을 모아 게이지를 채우면 최대 4초 전 위치로 되돌아갑니다. 체력 하나를 회복하고, 잔상이 지난 움직임과 공격을 재현하는 동안 함께 싸울 수 있습니다. 최고 기록과 음소거 설정은 브라우저에 저장됩니다.

## 개발 및 빌드

Node.js 22 이상으로 별도 의존성 설치 없이 테스트하고 빌드할 수 있습니다.

```sh
node --test
node build.mjs --offline
python3 -m http.server 3000 --directory dist
```

- `dist/`에 배포용 정적 사이트가 생성됩니다. [로컬 게임 열기](http://localhost:3000/)
- `--offline` 옵션을 주면 미디어와 폰트까지 포함한 `offline/ECHO-SHIFT.html`도 생성됩니다.
- `main`에 게임 변경 사항을 푸시하면 [GitHub Actions](https://github.com/hwanghj09/ECHO-SHIFT/actions)에서 테스트와 빌드를 실행한 뒤 GitHub Pages에 배포합니다.

시뮬레이션은 초당 60단계로 실행됩니다. `combat.js`에서 전투와 잔상 녹화를, `render.js`에서 장면과 이펙트를, `game.js`에서 입력과 메뉴를 처리합니다.

## 제작 자료

이 게임을 위해 만든 배경 일러스트, 픽셀 캐릭터, 음악과 효과음을 사용했습니다. 한글 글꼴 [갈무리](https://galmuri.quiple.dev/)는 이민서(quiple)가 제작했으며 [SIL Open Font License 1.1](assets/LICENSE.txt)이 적용됩니다.

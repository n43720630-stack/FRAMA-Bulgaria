# FRAMA

Сайт на Next.js + React Three Fiber + GSAP + Lenis.

    npm install
    npm run dev

## Къде се сменя какво

| Какво | Къде |
|---|---|
| Телефон, град | `src/lib/site.ts` |
| Текстовете и моментите на всяка сцена | `src/data/scenes.ts` |
| Имената на услугите | `src/data/services.ts` |
| Проекти и „преди и след“ | `src/data/projects.ts` |
| Страниците на услугите | `src/data/service-pages.ts` |
| Снимка, в която преминава 3D сцена | файл в `public/images/<папка>/`, после `src` в `src/data/scene-photos.ts` |
| Кадри от заваряването (H1) | `public/media/h1/desktop/001–120.webp`, `public/media/h1/phone/001–060.webp`; последният кадър е плътно `#FFFAF0` |
| Подредби на 40-те профила | `src/scene/layouts.ts` |
| Моменти в сценария | `src/scene/timing.ts` |
| Път на камерата (компютър и телефон) | `src/scene/timeline.ts` |

Позициите на профилите и камерата са чиста функция на скрола (`profileAt`, `cameraAt`), затова движението е еднакво напред и назад.

Материалите от Higgsfield са в `media-src/` (оригинали) и `public/media/` (готови за сайта):

    python3 scripts/frames.py desktop media-src/h1-video-16x9.mp4
    python3 scripts/frames.py phone media-src/h1-video-9x16.mp4
    python3 scripts/loop.py media-src/h2-iskri.mp4
    python3 scripts/textures.py media-src/h3-shlifovana.webp media-src/h3-valcovana.webp media-src/h3-cvetove.webp

`scripts/preview.sh` прави статично копие за преглед в `preview/`. С `DRAFT=1` показва и заместителите за снимки.

## Как е пуснат сега

Сайтът е в GitHub Pages, без сървър: клонът `gh-pages` съдържа готовите файлове от `scripts/pages.sh`. Моделите се въртят с мишка или пръст. 3D версията тръгва винаги, когато браузърът я поддържа. Сайтът няма форма: всички бутони водят до обаждане. Галерията, „преди и след“ и снимките в 3D сцените се показват сами, щом в `src/data/projects.ts` и `src/data/scene-photos.ts` се добавят истински файлове.

## Преди пускане

- `NEXT_PUBLIC_SITE_URL` с домейна. Докато го няма, `robots.txt` не допуска търсачките.
- Данните в [скоби]: търсете `\[` в `src/data`.
- Истински снимки вместо заместителите. Записите без снимка в `projects.ts` да се махнат.

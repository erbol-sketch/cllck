# CLICK — 3D-презентация (Next.js)

## Запуск
    npm install
    npm run dev      # http://localhost:3000
    # или: npm run build && npm start

## Управление
Стрелки / пробел / колесо мыши / свайп / точки внизу.

## Настройка
- Тексты и камеры: `lib/slides.ts` (`cam` — где камера, `target` — куда смотрит, `side` — сторона панели).
- Отладка: `?s=5` — открыть слайд, `?cam=x,y,z,tx,ty,tz` — своя точка обзора, `?fx=0` — без эффектов (слабые ПК).
- Модель: `public/models/lab.glb` (сжата Draco, декодер в `public/draco`).
- Скорость перелёта: `DURATION` в `components/Scene.tsx`.

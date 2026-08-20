/*
  Початкова структура LifeOS — цифрова копія мапи «Що я хочу?».
  Кожна сфера має колір з мапи, кут та радіус розміщення на карті,
  цілі (великі бажання) та метрики (те, що ми реально міряємо щодня/щотижня).
*/

export const CENTER_LABEL = 'Що я хочу?';

export const AREA_BLUEPRINT = [
  {
    key: 'health',
    title: 'Здоров’я\nСпорт',
    color: '#F04422',
    angle: 256,
    radius: 300,
    size: 210,
    weight: 1.2,
    goals: [
      { key: 'teeth', title: 'Зуби', status: 'active', progress: 20 },
      { key: 'basketball', title: 'Баскетбол', status: 'active', progress: 35 },
    ],
    metrics: [
      { key: 'basketball-sessions', title: 'Баскетбол', unit: 'тренувань', kind: 'count', period: 'week', target: 2, goalKey: 'basketball' },
      { key: 'workouts', title: 'Тренування', unit: 'сесій', kind: 'count', period: 'week', target: 3 },
      { key: 'steps', title: 'Активність', unit: 'хв руху', kind: 'minutes', period: 'day', target: 40 },
    ],
  },
  {
    key: 'finance',
    title: 'Фінанси\nІнвестиції',
    color: '#FBC02D',
    angle: 219,
    radius: 355,
    size: 205,
    weight: 1.2,
    goals: [
      { key: 'flat', title: 'Купити квартиру', status: 'idea', progress: 10 },
      { key: 'car-buy', title: 'Купити авто', status: 'idea', progress: 5 },
      { key: 'inzhur', title: 'Inzhur', status: 'active', progress: 30 },
    ],
    metrics: [
      { key: 'savings', title: 'Накопичення', unit: '₴', kind: 'money', period: 'month', target: 25000, goalKey: 'flat' },
      { key: 'inzhur-in', title: 'Внесок Inzhur', unit: '₴', kind: 'money', period: 'month', target: 10000, goalKey: 'inzhur' },
      { key: 'spend-review', title: 'Перегляд витрат', unit: 'разів', kind: 'count', period: 'week', target: 1 },
    ],
  },
  {
    key: 'travel',
    title: 'Відпочинок\nПодорожі',
    color: '#45CFC0',
    angle: 299,
    radius: 320,
    size: 195,
    weight: 0.9,
    goals: [
      { key: 'bakota', title: 'Бакота', status: 'idea', progress: 15 },
      { key: 'lviv', title: 'Львів', status: 'idea', progress: 25 },
    ],
    metrics: [
      { key: 'rest-days', title: 'Дні відпочинку', unit: 'днів', kind: 'count', period: 'month', target: 4 },
      { key: 'trips', title: 'Поїздки', unit: 'поїздок', kind: 'count', period: 'month', target: 1 },
    ],
  },
  {
    key: 'relationship',
    title: 'Стосунки\nСтворення сім’ї',
    color: '#EE29A8',
    angle: 344,
    radius: 350,
    size: 215,
    weight: 1.3,
    goals: [{ key: 'anya', title: 'Аня', status: 'active', progress: 55 }],
    metrics: [
      { key: 'time-together', title: 'Час разом', unit: 'год', kind: 'hours', period: 'week', target: 12, goalKey: 'anya' },
      { key: 'dates', title: 'Побачення', unit: 'разів', kind: 'count', period: 'week', target: 1, goalKey: 'anya' },
    ],
  },
  {
    key: 'home',
    title: 'Побут\nПес\nАвто',
    color: '#F7941E',
    angle: 33,
    radius: 320,
    size: 200,
    weight: 0.9,
    goals: [
      { key: 'vet', title: 'Ветеринар: укачування пса', status: 'active', progress: 40 },
      { key: 'village-house', title: 'Будинок в селі', status: 'idea', progress: 10 },
      { key: 'car-fix', title: 'Ремонт авто', status: 'active', progress: 45 },
    ],
    metrics: [
      { key: 'dog-walks', title: 'Прогулянки з псом', unit: 'разів', kind: 'count', period: 'day', target: 2 },
      { key: 'home-tasks', title: 'Побутові справи', unit: 'справ', kind: 'count', period: 'week', target: 3 },
    ],
  },
  {
    key: 'work',
    title: 'Робота\nDelta',
    color: '#2D9CF0',
    angle: 82,
    radius: 310,
    size: 200,
    weight: 1.1,
    goals: [{ key: 'design-system', title: 'Створення дизайн системи', status: 'active', progress: 30 }],
    metrics: [
      { key: 'focus-hours', title: 'Фокус-години', unit: 'год', kind: 'hours', period: 'day', target: 5 },
      { key: 'ds-components', title: 'Компоненти дизайн-системи', unit: 'шт', kind: 'count', period: 'week', target: 2, goalKey: 'design-system' },
    ],
  },
  {
    key: 'hobby',
    title: 'Хоббі\nРозвиток',
    color: '#43BE60',
    angle: 134,
    radius: 340,
    size: 210,
    weight: 1.1,
    goals: [
      { key: 'english', title: 'Англійська', status: 'active', progress: 35 },
      { key: 'life-os', title: 'Life OS', status: 'active', progress: 25 },
      { key: 'portfolio', title: 'Портфоліо', status: 'active', progress: 15 },
    ],
    metrics: [
      { key: 'english-minutes', title: 'Англійська', unit: 'хв', kind: 'minutes', period: 'day', target: 30, goalKey: 'english' },
      { key: 'lifeos-minutes', title: 'Life OS', unit: 'хв', kind: 'minutes', period: 'week', target: 240, goalKey: 'life-os' },
      { key: 'portfolio-minutes', title: 'Портфоліо', unit: 'хв', kind: 'minutes', period: 'week', target: 120, goalKey: 'portfolio' },
      { key: 'reading', title: 'Читання', unit: 'хв', kind: 'minutes', period: 'day', target: 20 },
    ],
  },
  {
    key: 'social',
    title: 'Соціальні зв’язки\nСім’я\nДрузі',
    color: '#7B3FF2',
    angle: 180,
    radius: 340,
    size: 205,
    weight: 1,
    goals: [{ key: 'friends-meet', title: 'Зустріч з друзями', status: 'active', progress: 30 }],
    metrics: [
      { key: 'friend-meetings', title: 'Зустрічі з друзями', unit: 'разів', kind: 'count', period: 'month', target: 2, goalKey: 'friends-meet' },
      { key: 'family-calls', title: 'Дзвінки родині', unit: 'разів', kind: 'count', period: 'week', target: 2 },
    ],
  },
];

export const GOAL_STATUSES = [
  { value: 'idea', label: 'Ідея' },
  { value: 'active', label: 'В роботі' },
  { value: 'paused', label: 'На паузі' },
  { value: 'done', label: 'Готово' },
];

export const METRIC_KINDS = [
  { value: 'count', label: 'Кількість' },
  { value: 'minutes', label: 'Хвилини' },
  { value: 'hours', label: 'Години' },
  { value: 'money', label: 'Гроші' },
  { value: 'scale', label: 'Оцінка 1–10' },
];

export const METRIC_PERIODS = [
  { value: 'day', label: 'на день' },
  { value: 'week', label: 'на тиждень' },
  { value: 'month', label: 'на місяць' },
];

import { palette } from './art.js';
import { defaultConfig, limits } from './car.js';

export const models = {
  coupe: {
    name: 'GR Supra RZ',
    body: '双门轿跑',
    make: 'Toyota',
    year: 2019,
    image: 'toyota-gr-supra-rz-19',
    length: 4380,
  },
  porsche: {
    name: '911 Turbo S',
    fullName: '911 Turbo S (992)',
    body: '跑车',
    make: 'Porsche',
    year: 2020,
    image: 'porsche-911-turbo-s-992-20',
    length: 4534,
  },
  wagon: {
    name: '240 SE Estate',
    body: '旅行车',
    make: 'Volvo',
    year: 1993,
    image: 'volvo-240-se-estate-93',
    length: 4790,
  },
  hatch: {
    name: 'Golf VII GTI',
    body: '三门掀背',
    make: 'Volkswagen',
    year: 2014,
    image: 'volkswagen-golf-vii-gti-14',
    length: 4275,
  },
  pickup: {
    name: 'F-150 SVT Raptor',
    body: '皮卡',
    make: 'Ford',
    year: 2011,
    image: 'ford-f-150-svt-raptor-11',
    length: 5603,
  },
  sedan: {
    name: 'Lancer Evo IX MR',
    fullName: 'Lancer Evolution IX MR GSR',
    body: '四门轿车',
    make: 'Mitsubishi',
    year: 2006,
    image: 'mitsubishi-lancer-evolution-ix-mr-gsr-06',
    length: 4491,
  },
  suv: {
    name: 'Jimny Sierra JC',
    body: '越野车',
    make: 'Suzuki',
    year: 2018,
    image: 'suzuki-jimny-sierra-jc-18',
    length: 3551,
  },
};
export function reference(type, rear = false) {
  return !rear && type === 'porsche'
    ? 'https://www.gran-turismo.com/images/c/i181zooVeKQrsSH.jpg'
    : 'https://cdn.gtdb.io/gtdb/gt7/cars/' + models[type].image + (rear ? '-2-02.jpg' : '-2-01.jpg');
}
export const paints = palette.slice(0, 8);
export const families = {
  mix: ['自由混搭', palette.slice(0, 13)],
  classic: ['复古街景', palette.slice(13, 21)],
  sport: ['街头运动', palette.slice(21, 29)],
  wild: ['户外越野', palette.slice(29, 37)],
};
export function initialFleet() {
  return Object.keys(models).map((type) => defaultConfig(type));
}
function choose(array) {
  return array[Math.floor(Math.random() * array.length)];
}
function shuffle(items) {
  const remaining = items.slice(),
    result = [];
  while (remaining.length)
    result.push(...remaining.splice(Math.floor(Math.random() * remaining.length), 1));
  return result;
}
export function generate(family = 'mix') {
  const colors = shuffle(families[family][1]);
  const types =
    family === 'wild'
      ? ['suv', 'pickup', 'wagon', 'suv', 'pickup', 'wagon', 'suv']
      : family === 'sport'
        ? ['coupe', 'sedan', 'hatch', 'coupe', 'sedan', 'hatch', 'porsche']
        : Object.keys(models);
  return shuffle(types).map((type, i) => {
    const car = defaultConfig(type);
    const sporty = family === 'sport',
      tall = family === 'wild';
    car.color = colors[i];
    car.style = choose(['mesh', 'star', 'disc']);
    car.kit = sporty
      ? 'sport'
      : tall
        ? 'trail'
        : family === 'classic'
          ? 'street'
          : choose(['street', 'sport', 'trail']);
    car.stripe = sporty || Math.random() < 0.42;
    car.face = choose(
      family === 'classic'
        ? ['round', 'twin', 'square']
        : sporty
          ? ['slim', 'twin']
          : ['round', 'square', 'slim', 'twin'],
    );
    car.roofColor = choose(sporty ? ['black', 'body'] : ['body', 'body', 'ivory', 'black']);
    for (const [key, delta] of Object.entries({
      wheelbase: 0.126,
      width: 0.09,
      height: 0.061,
      radius: 0.018,
    })) {
      const [min, max] = limits[key];
      const bias =
        (sporty ? -0.026 : tall ? 0.036 : 0) * (key === 'height' ? 1 : 0) +
        (tall && key === 'radius' ? 0.025 : 0);
      car[key] = +Math.min(max, Math.max(min, car[key] + bias + (Math.random() * 2 - 1) * delta)).toFixed(
        3,
      );
    }
    return car;
  });
}

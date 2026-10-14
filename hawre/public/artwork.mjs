// Neutral question scenes: decorative context, never the creator's chosen answer.
const scenes = {
  meal: [101,132,148], voice: [102,127,136], cafe: [103,161],
  laughter: [105,163], messages: [107,164,195], friends: [108,111,138,189],
  music: [109,177], wardrobe: [112,155,168,180,200], tea: [113,151,182],
  phone: [114,122,192], outing: [116,134,144], photos: [117],
  sleep: [118,124,154], bread: [119], cinema: [120,128,173,196],
  fries: [121], plans: [123,162], bag: [125], morning: [129],
  games: [131,133], rain: [135,165], light: [143], shoes: [145],
  kitchen: [147], sandwich: [160], scents: [167], shopping: [171], drink: [193],
};
export const QUESTION_ART = Object.freeze(Object.fromEntries(Object.entries(scenes).flatMap(([scene, ids]) => ids.map(id => [`P${id}`, `./assets/questions/${scene}.svg`]))));

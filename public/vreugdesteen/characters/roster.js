// Keep the order of each champion's values aligned with the stat labels.
export const statLabels = ['Magic', 'Protection', 'Might'];
export const champions = [
  {id: 'mahesh', name: 'Mahesh Shenoy', label: 'Mahesh', portrait: 'mahesh.png', stats: [15, 8, 5]},
  {id: 'bearwolf', name: 'Valeria Alekseyevna Vasilevskaya', label: 'Valeria', portrait: 'valeria.png', stats: [6, 10, 15]},
  {id: 'mo-mo', name: "Mo Mo O'Brien", label: "Mo'Mo", portrait: 'mo-mo.png', stats: [8, 6, 8]},
  {id: 'alex', name: 'Alex Apollonov', label: 'Alex', portrait: 'alex.png', stats: [10, 12, 10]}
];

export function portraitUrl(champion) {
  return new URL(champion.portrait, import.meta.url).href;
}

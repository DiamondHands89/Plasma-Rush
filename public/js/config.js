// Rename the game here: every screen, the page title and the store read from this.
export const GAME = {
  title: 'Hollow Gale',
  tagline: 'The bells that calmed the storms have started ringing wrong.',
  saveKey: 'hollow-gale-save-v1',
  tokenKey: 'hollow-gale-account-v1',
};
export const TILE = 40;
export const STEP = 1 / 60;
export const DIFFICULTY = {
  breeze:  { name: 'Breeze',  enemyDmg: 0.6,  enemyHp: 0.85, pay: 0.9, note: 'Story first' },
  gale:    { name: 'Gale',    enemyDmg: 1,    enemyHp: 1,    pay: 1,   note: 'The intended fight' },
  tempest: { name: 'Tempest', enemyDmg: 1.5,  enemyHp: 1.3,  pay: 1.3, note: 'For veterans, +30% cinders' },
};

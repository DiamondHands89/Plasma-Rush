// Five acts, five missions each. Speakers: J = Juniper Vane (you), O = Odalys (balloon pilot), B = the bells.
// goal: reach | relays | purge | hold | boss
export const ACTS = [
  { id: 'marsh', name: 'Saltmarsh Terraces', blurb: 'Tidal farms and a silent harbour.' },
  { id: 'glass', name: 'The Glasshouses', blurb: 'Greenhouses that grew without their gardeners.' },
  { id: 'foundry', name: 'Underpeal Foundry', blurb: 'Where every bell was poured, and still is.' },
  { id: 'range', name: 'Whitewire Range', blurb: 'Signal pylons strung across the snow.' },
  { id: 'tower', name: 'The High Carillon', blurb: 'The tower at the eye of the storm.' },
];
const r1 = { L: ['toller', 'toller', 'jingle'], M: ['toller', 'clapper'], H: ['dome'], F: ['ting'], T: ['yoke'], K: ['toller'] };
const r2 = { L: ['toller', 'jingle', 'clapper'], M: ['clapper', 'dome', 'peal'], H: ['dome', 'bourdon'], F: ['ting', 'ting', 'hum'], T: ['yoke'], K: ['knell'] };
const r3 = { L: ['toller', 'clapper', 'jingle'], M: ['peal', 'clapper', 'dome'], H: ['bourdon'], F: ['ting', 'tolldrop'], T: ['yoke'], K: ['knell', 'peal'] };
const r4 = { L: ['toller', 'clapper'], M: ['dome', 'peal', 'knell'], H: ['bourdon'], F: ['tolldrop', 'ting', 'hum'], T: ['yoke'], K: ['knell'] };
const r5 = { L: ['clapper', 'toller', 'dome'], M: ['peal', 'dome', 'bourdon'], H: ['bourdon'], F: ['tolldrop', 'hum', 'ting'], T: ['yoke'], K: ['knell'] };
const M = (act, name, goal, chunks, roster, par, brief, o = {}) => ({ act, name, goal, chunks: ['start', ...chunks, 'end'], roster, par, brief, ...o });
export const MISSIONS = [
  M(0, 'Wind Without Weather', 'reach', ['flats', 'pitjump', 'stairsUp', 'arenaSmall'], { ...r1, L: ['toller'], M: ['toller'] }, 130,
    [['O', 'Morning, Juniper. Any idea why the marsh bells rang all night with nobody pulling the ropes?'], ['J', 'I deliver the mail, Odalys. I don\'t ring the bells.'], ['O', 'Well, something is walking the terraces with a bell for a head, and it has your mailbag.']],
    { signs: [[0, 6, 'A / D to run. W or Space to jump, again in the air to double jump.', 'Left stick to run. Tap Jump, and again in the air to double jump.'], [1, 3, 'Aim with the mouse, hold left click to fire. Heads ring loudest.', 'Push the right stick to aim, all the way to fire. Heads ring loudest.'], [2, 3, 'Shift or right click to dash. Hold jump while falling to glide.', 'Tap Dash to dodge through shots. Hold Jump while falling to glide.'], [4, 5, 'Q slows the world while you have gale left.', 'Tap Lull to slow the world while you have gale left.']],
      radio: [[2, 'O', 'They tip over like crockery. Aim for the bell.'], [4, 'O', 'Gates down on both sides. They want you to stay a while.']], outro: 'The mailbag is empty. Every letter in it was addressed to the harbour.' }),
  M(0, 'The Quiet Pier', 'reach', ['bridge', 'flats', 'drop', 'bunker', 'pitjump'], r1, 150,
    [['O', 'Harbour hasn\'t answered a hail in two days. Boats are all in. Nobody on them.'], ['J', 'Then who\'s lighting the pier lamps?']],
    { radio: [[1, 'O', 'Mind the water. The tide has gone sour.'], [4, 'J', 'They built walls. Automatons don\'t build walls.']], outro: 'The pier lamps blink in a pattern. It is not a warning. It is a tune.' }),
  M(0, 'Three Lamps Out', 'relays', ['relayPerch', 'towers', 'relayRoom', 'flats', 'relayPerch'], r1, 190,
    [['O', 'I\'ve got it. The bells are being conducted. Chime relays, three of them, passing the tune along.'], ['J', 'So I break three lamps and the marsh goes quiet?'], ['O', 'Break three relays. Leave the lamps, people need those.']],
    { radio: [[1, 'O', 'There, the brass thing that\'s humming. Hit it until it stops.']], outro: 'With the relays dark, the harbour falls silent. Something large turns to look.' }),
  M(0, 'Hold the Boathouse', 'hold', ['corridor', 'hold', 'stairsUp'], r1, 200,
    [['O', 'I can put the balloon down behind the boathouse, but I need a minute of clear air.'], ['J', 'How long is a minute?'], ['O', 'About as long as you can stand.']],
    { holdTime: 55, radio: [[2, 'O', 'Coming down now. Keep them off the roof!']], outro: 'Odalys lands badly and denies it. Now there are two of you.' }),
  M(0, 'The Harbormaster', 'boss', ['pitjump', 'bossA'], r1, 150,
    [['O', 'That crane on the breakwater. It wasn\'t there yesterday.'], ['J', 'It\'s wearing the harbour bell.'], ['O', 'And it\'s standing on our only way inland.']],
    { boss: 'harbormaster', outro: 'Inside the wreck is a maker\'s plate: UNDERPEAL FOUNDRY, POURED LAST TUESDAY.' }),

  M(1, 'Broken Panes', 'reach', ['gardens', 'ventShaft', 'corridor', '~flats', 'arena'], r2, 190,
    [['O', 'The Glasshouses fed four cities. Now the doors are welded from the inside.'], ['J', 'Good thing the roof isn\'t.']],
    { signs: [[2, 7, 'Warm vents push you upward. Hold jump to ride them higher.']], radio: [[1, 'J', 'It\'s warm in here. The vents are still running.']], outro: 'The seedlings are thriving. Someone has been watering them on schedule.' }),
  M(1, 'Pollen Count', 'purge', ['thorns', 'gardens', 'doubleDeck', 'overlook'], r2, 230,
    [['O', 'The filters are clogged with those little flyers. Clear every last one or the balloon chokes.'], ['J', 'Every last one. Got it.']],
    { radio: [[2, 'O', 'I count more on the upper beds. Look up.']], outro: 'The air clears. From above, the planting beds spell out a bar of music.' }),
  M(1, 'Root Cellar', 'relays', ['~drop', 'relayCellar', 'twoWays', 'relayRoom', 'relayCellar'], r2, 250,
    [['O', 'Relays are underground this time. Someone learned from the marsh.'], ['J', 'So they\'re listening.'], ['O', 'Juniper, they\'re bells. Listening is most of what they do.']],
    { radio: [[3, 'J', 'There\'s writing on the wall. It says "steady, now" over and over.']], outro: '"Steady, now." It is what bell-keepers say before a storm.' }),
  M(1, 'Glass Ceiling', 'hold', ['ventShaft', 'cratehall', 'hold', '~stairsUp'], r2, 240,
    [['O', 'The main dome control is up top. It takes a while to crank open.'], ['J', 'And it will be loud.'], ['O', 'Extremely.']],
    { holdTime: 65, radio: [[3, 'O', 'Dome\'s moving! Stay by the crank!']], outro: 'The dome opens. For the first time in weeks the gardens feel rain.' }),
  M(1, 'Mother Trellis', 'boss', ['gardens', 'bossB'], r2, 180,
    [['J', 'Something is hanging from the central beam.'], ['O', 'That\'s the gardener. The old one. They built it to look after things.'], ['J', 'I don\'t think it stopped.']],
    { boss: 'trellis', outro: 'Its last act is to close the vents so the seedlings won\'t get cold.' }),

  M(2, 'Tapping Out', 'reach', ['~climb', 'corridor', 'thorns', 'gauntlet', 'arena'], r3, 220,
    [['O', 'Underpeal. Every bell on the continent came out of this hole.'], ['J', 'It\'s still hot.'], ['O', 'It\'s been closed for thirty years.']],
    { radio: [[2, 'J', 'The moulds are full. They\'re still pouring.']], outro: 'The order book is open on the desk. The customer\'s name is the foundry\'s own.' }),
  M(2, 'Slag Run', 'reach', ['chasm', 'bunker', 'descent', 'thorns', '~overlook', 'towers'], r3, 260,
    [['O', 'The main hoist is out. You\'ll have to cross the slag channels on foot.'], ['J', 'On foot. Over the slag.'], ['O', 'Mostly over it, yes.']],
    { radio: [[1, 'O', 'Use the exhaust. It lifts more than you\'d think.']], outro: 'On the far side the machines have hung their broken ones in rows, like laundry.' }),
  M(2, 'Break the Moulds', 'relays', ['doubleDeck', 'relayRoom', 'gauntlet', 'relayCellar', 'climb', 'relayPerch'], r3, 300,
    [['O', 'Three master moulds. No moulds, no new bells.'], ['J', 'They\'ll defend them.'], ['O', 'Wouldn\'t you?']],
    { radio: [[4, 'B', 'STEADY. NOW.'], [4, 'J', 'Odalys. One of them just spoke.']], outro: 'The pouring stops. In the quiet, one bell far to the north keeps time.' }),
  M(2, 'Shift Change', 'purge', ['cratehall', 'arena', 'twoWays', 'bunker', '~nest'], r3, 280,
    [['O', 'There\'s a night shift. It never clocked out.'], ['J', 'I\'ll let them go early.']],
    { radio: [[2, 'O', 'Careful around the drums. They\'re full.']], outro: 'The time clock punches itself. Shift over.' }),
  M(2, 'The Crucible', 'boss', ['corridor', 'bossC'], r3, 200,
    [['J', 'The ladle is moving on its own.'], ['O', 'That isn\'t a ladle. That\'s the foreman.']],
    { boss: 'crucible', outro: 'It cools into the shape of a hand, open.' }),

  M(3, 'Whitewire', 'reach', ['nest', 'chasm', '~stairsUp', 'overlook', 'bridge'], r4, 260,
    [['O', 'The balloon won\'t take this cold. You\'re walking until the ridge.'], ['J', 'What are the wires for?'], ['O', 'Used to be so the towers could talk to one another. They got on well.']],
    { radio: [[1, 'O', 'Long guns on the ridge. If you see a line of light, move.']], outro: 'You put your ear to a wire. It is a conversation, and it is about you.' }),
  M(3, 'Line Fault', 'relays', ['relayPerch', '~bridge', 'relayRoom', 'nest', 'towers', 'relayCellar'], r4, 310,
    [['O', 'Cut the line in three places and the tower goes deaf.'], ['J', 'And if it panics?'], ['O', 'Then we\'ll have learned that it can.']],
    { radio: [[5, 'B', 'WHO RINGS WHEN WE STOP?']], outro: 'The tower asks its question on every wire at once. Nobody has an answer.' }),
  M(3, 'Avalanche Drill', 'hold', ['climb', 'gauntlet', 'hold', 'drop'], r4, 280,
    [['O', 'The shelter at the pass still has people in it, Juniper. Living ones.'], ['J', 'Then I\'m standing in front of the door.']],
    { holdTime: 80, radio: [[3, 'O', 'They\'re out the back and moving. Keep the noise up here!']], outro: 'Forty-one people. One of them is the last bell-keeper.' }),
  M(3, 'Cold Shoulder', 'purge', ['overlook', 'doubleDeck', '~chasm', 'arena', 'bunker'], r4, 310,
    [['O', 'The keeper says the bells were never told what weather was. Only to keep it calm.'], ['J', 'And we\'re what\'s making noise.'], ['O', 'We are, rather.']],
    { radio: [[4, 'J', 'They\'re not attacking the town. They\'re attacking the sound.']], outro: 'The keeper gives you a tuning fork. "It only needs to hear it was a good job."' }),
  M(3, 'Stillwater', 'boss', ['nest', 'bossD'], r4, 200,
    [['J', 'There\'s one on the lake. It isn\'t moving.'], ['O', 'That one was built to guard the keepers. It was very, very good at it.']],
    { boss: 'stillwater', outro: 'It kneels before it falls. The ice does not break.' }),

  M(4, 'Eye of It', 'reach', ['~climb', 'arena', 'gauntlet', 'chasm', '~doubleDeck', 'climb'], r5, 320,
    [['O', 'That\'s the High Carillon. Every bell in the world hangs off that tower\'s say-so.'], ['J', 'How do I get up?'], ['O', 'The same way as everything else in here. Angrily.']],
    { radio: [[3, 'B', 'YOU ARE LOUD.']], outro: 'Below you, the storm turns like a millstone.' }),
  M(4, 'Counterpoint', 'relays', ['relayRoom', 'twoWays', 'relayCellar', 'thorns', 'bunker', 'relayPerch'], r5, 340,
    [['O', 'Three voices still answer the First Bell. Take them out of the chord.']],
    { radio: [[3, 'B', 'THE STORMS WERE SO LOUD. WE MADE THEM STOP.']], outro: 'The chord thins to a single note.' }),
  M(4, 'Full Peal', 'hold', ['gauntlet', 'arena', 'hold', '~stairsUp'], r5, 320,
    [['J', 'They\'re all coming, aren\'t they.'], ['O', 'Every one that can walk. The lift needs ninety seconds.']],
    { holdTime: 90, radio: [[3, 'O', 'Lift\'s moving. Whatever you\'re doing, do more of it!']], outro: 'The lift doors close on a great deal of broken crockery.' }),
  M(4, 'The Long Rope', 'purge', ['climb', 'overlook', 'chasm', 'doubleDeck', '~nest', 'arena'], r5, 380,
    [['O', 'Last landing before the belfry. I can\'t follow you past this.'], ['J', 'You never follow me. You hover.'], ['O', 'Then I\'ll hover as close as I can.']],
    { radio: [[5, 'B', 'STEADY. NOW. STEADY.']], outro: 'One rope goes up into the dark. It is worn smooth by hands.' }),
  M(4, 'The First Bell', 'boss', ['corridor', 'bossE'], r5, 260,
    [['J', 'It\'s only a bell.'], ['O', 'It\'s the only bell. It has been holding back the sky for two hundred years with nobody to tell it to rest.'], ['J', 'Then I\'d better deliver the message.']],
    { boss: 'firstbell', outro: 'You strike the tuning fork. The First Bell answers, once, softly, and stops. Then, for the first time in two hundred years, there is weather.' }),
];
MISSIONS.forEach((m, i) => { m.id = i; m.seed = 101 + i * 37; m.pay = 260 + i * 38; });
export const GOAL_TEXT = { reach: 'Reach the signal flare', relays: 'Destroy the chime relays', purge: 'Silence every automaton', hold: 'Hold your ground', boss: 'Defeat' };
export const ENDLESS = act => ({ id: 'endless', act, name: 'Stormwatch', goal: 'hold', endless: true, holdTime: Infinity, seed: 5, par: 0, pay: 0, chunks: ['start', 'hold', 'end'], roster: [r1, r2, r3, r4, r5][act], brief: [['O', 'No plan, no exit. Just see how long you can keep them busy.']], outro: '' });
export const SPEAKER = { J: 'Juniper', O: 'Odalys', B: 'The bells' };

/**
 * The scenes of the albums. Each has pictures of its sky, far and near parts, which start out faded.
 *
 * A task costs stars. It restores the color of some layers and adds objects, placed in percent of
 * the scene: `x` is their middle, `y` their lower edge.
 */
export const LAYERS = ['sky', 'far', 'near'];

const WOODLAND = [
  {
    id: 'meadow',
    name: 'The Meadow',
    tasks: [
      { name: 'Clear the sky', cost: 1, layers: ['sky'] },
      { name: 'Wake the far trees', cost: 1, layers: ['far'] },
      {
        name: 'Grow grass and flowers',
        cost: 2,
        layers: ['near'],
        objects: [{ image: 'daisy', x: 39, y: 83, width: 4 }, { image: 'roses', x: 61, y: 86, width: 4.5 }],
      },
      {
        name: 'Welcome the piglet and the hen',
        cost: 2,
        objects: [{ image: 'piglet', x: 46, y: 86, width: 6 }, { image: 'chicken', x: 54, y: 84, width: 3.5 }],
      },
    ],
  },
  {
    id: 'lookout',
    name: 'Pine Lookout',
    tasks: [
      { name: 'Bring back the morning', cost: 1, layers: ['sky'] },
      { name: 'Raise the distant pines', cost: 1, layers: ['far'] },
      {
        name: 'Green the hilltop',
        cost: 2,
        layers: ['near'],
        objects: [{ image: 'birdhouse', x: 61, y: 86, width: 3 }],
      },
      {
        name: 'Invite the fox and the frog',
        cost: 2,
        objects: [{ image: 'fox', x: 44, y: 87, width: 10 }, { image: 'yoga_frog', x: 54.5, y: 86, width: 4 }],
      },
    ],
  },
  {
    id: 'grove',
    name: 'Mushroom Grove',
    tasks: [
      { name: 'Warm the evening light', cost: 1, layers: ['sky'] },
      { name: 'Fill in the hedges', cost: 1, layers: ['far'] },
      {
        name: 'Plant the grove',
        cost: 2,
        layers: ['near'],
        objects: [{ image: 'blue_mushroom', x: 38.5, y: 86, width: 3.5 }, { image: 'gnome', x: 61, y: 87, width: 4 }],
      },
      {
        name: 'Open the market cart',
        cost: 2,
        objects: [{ image: 'cooking_vendor', x: 53, y: 88, width: 9 }, { image: 'caterpillar', x: 44, y: 87, width: 4.5 }],
      },
    ],
  },
  {
    id: 'forest',
    name: 'Deep Forest',
    tasks: [
      { name: 'Let the light in', cost: 1, layers: ['sky'] },
      { name: 'Thicken the woods', cost: 1, layers: ['far'] },
      {
        name: 'Clear the path',
        cost: 2,
        layers: ['near'],
        objects: [{ image: 'fern', x: 39, y: 87, width: 6 }, { image: 'stonemonument', x: 60.5, y: 86, width: 5 }],
      },
      {
        name: 'Wake the root spirit and the sloth',
        cost: 2,
        objects: [{ image: 'root_spirit', x: 48, y: 87, width: 5.5 }, { image: 'sloth', x: 55, y: 42, width: 6 }],
      },
    ],
  },
  {
    id: 'arch',
    name: 'Snowy Arch',
    tasks: [
      { name: 'Turn the sky blue', cost: 1, layers: ['sky'] },
      { name: 'Uncover the peaks', cost: 1, layers: ['far'] },
      {
        name: 'Warm the rocks',
        cost: 2,
        layers: ['near'],
        objects: [{ image: 'pampas', x: 38.5, y: 79, width: 4 }, { image: 'birdbath', x: 61, y: 79, width: 4 }],
      },
      {
        name: 'Meet the explorer and the snow bear',
        cost: 2,
        objects: [{ image: 'piggy_explorer', x: 44, y: 79, width: 7.5 }, { image: 'snow_bear', x: 53.5, y: 79, width: 8 }],
      },
    ],
  },
];

const BEYOND = [
  {
    id: 'quarry',
    name: 'Quarry Edge',
    tasks: [
      { name: 'Light the evening sky', cost: 1, layers: ['sky'] },
      { name: 'Plant the tree line', cost: 1, layers: ['far'] },
      {
        name: 'Freshen the clearing',
        cost: 2,
        layers: ['near'],
        objects: [{ image: 'tulips', x: 39.5, y: 87, width: 6 }, { image: 'lantern', x: 61, y: 87, width: 3.5 }],
      },
      {
        name: 'Greet the scarecrow and the flamingos',
        cost: 2,
        objects: [{ image: 'gardening_vendor', x: 54, y: 88, width: 7.5 }, { image: 'flamingo', x: 46, y: 88, width: 7 }],
      },
    ],
  },
  {
    id: 'pines',
    name: 'Sunset Pines',
    tasks: [
      { name: 'Set the sun', cost: 1, layers: ['sky'] },
      { name: 'Fill the deep woods', cost: 1, layers: ['far'] },
      {
        name: 'Warm the old pines',
        cost: 2,
        layers: ['near'],
        objects: [{ image: 'firefly_hive', x: 40.5, y: 87, width: 8 }],
      },
      {
        name: 'Call the frog and the winged boar',
        cost: 2,
        objects: [{ image: 'myopic_frog', x: 54, y: 87, width: 6.5 }, { image: 'batterfly', x: 47, y: 48, width: 8 }],
      },
    ],
  },
  {
    id: 'burrow',
    name: 'The Burrow',
    tasks: [
      { name: 'Open the skylight', cost: 1, layers: ['sky'] },
      { name: 'Dig out the hollows', cost: 1, layers: ['far'] },
      {
        name: 'Tidy the burrow',
        cost: 2,
        layers: ['near'],
        objects: [{ image: 'lantern', x: 38.5, y: 87, width: 3.5 }, { image: 'metal_rock', x: 60.5, y: 88, width: 6.5 }],
      },
      {
        name: 'Welcome the bandit and the dust bunny',
        cost: 2,
        objects: [{ image: 'bandit', x: 53, y: 88, width: 7 }, { image: 'dustbunny', x: 45, y: 88, width: 5.5 }],
      },
    ],
  },
  {
    id: 'cliffs',
    name: 'Misty Cliffs',
    tasks: [
      { name: 'Lift the darkness', cost: 1, layers: ['sky'] },
      { name: 'Carve the far walls', cost: 1, layers: ['far'] },
      {
        name: 'Clear the ledges',
        cost: 2,
        layers: ['near'],
        objects: [{ image: 'beryl_rock', x: 60.5, y: 85, width: 5 }],
      },
      {
        name: 'Wake the old robots',
        cost: 2,
        objects: [{ image: 'fox_ranger', x: 45, y: 88, width: 5.5 }, { image: 'widget', x: 53, y: 87, width: 6.5 }],
      },
    ],
  },
  {
    id: 'cavern',
    name: 'Crystal Cavern',
    tasks: [
      { name: 'Light the cavern roof', cost: 1, layers: ['sky'] },
      { name: 'Reveal the pillars', cost: 1, layers: ['far'] },
      {
        name: 'Polish the crystals',
        cost: 2,
        layers: ['near'],
        objects: [{ image: 'sparkly_rock', x: 39.5, y: 87, width: 6 }, { image: 'beryl_rock', x: 61, y: 86, width: 4.5 }],
      },
      {
        name: 'Meet the coral spirit and the crab',
        cost: 2,
        objects: [{ image: 'coral_spirit', x: 53.5, y: 88, width: 6.5 }, { image: 'crab', x: 46, y: 88, width: 6.5 }],
      },
    ],
  },
];

export const ALBUMS = [
  { name: 'The Faded Woodland', scenes: WOODLAND },
  { name: 'Beyond the Woods', scenes: BEYOND },
];

/** All scenes, in the order they are restored. */
export const SCENES = ALBUMS.flatMap(({ scenes }) => scenes);

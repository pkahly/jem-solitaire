/**
 * The scenes of the album. Each has pictures of its sky, far and near parts, which start out faded.
 *
 * A task costs stars. It restores the color of some layers and adds objects, placed in percent of
 * the scene: `x` is their middle, `y` their lower edge.
 */
export const LAYERS = ['sky', 'far', 'near'];

export const SCENES = [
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

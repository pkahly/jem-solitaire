/**
 * The scenes of the albums. Each has pictures of its sky, far and near parts, which start out faded.
 *
 * A task costs stars, which depend on its album. It restores the color of some layers and adds objects, placed in percent of
 * the scene: `x` is their middle, `y` their lower edge.
 */
export const LAYERS = ['sky', 'far', 'near'];

const WOODLAND = [
  {
    id: 'meadow',
    name: 'The Meadow',
    tasks: [
      { name: 'Clear the sky', layers: ['sky'] },
      { name: 'Wake the far trees', layers: ['far'] },
      {
        name: 'Grow grass and flowers',
        layers: ['near'],
        objects: [{ image: 'daisy', x: 39, y: 83, width: 4 }, { image: 'roses', x: 61, y: 86, width: 4.5 }],
      },
      {
        name: 'Welcome the piglet and the hen',
        objects: [{ image: 'piglet', x: 46, y: 86, width: 6 }, { image: 'chicken', x: 54, y: 84, width: 3.5 }],
      },
    ],
  },
  {
    id: 'lookout',
    name: 'Pine Lookout',
    tasks: [
      { name: 'Bring back the morning', layers: ['sky'] },
      { name: 'Raise the distant pines', layers: ['far'] },
      {
        name: 'Green the hilltop',
        layers: ['near'],
        objects: [{ image: 'birdhouse', x: 61, y: 86, width: 3 }],
      },
      {
        name: 'Invite the fox and the frog',
        objects: [{ image: 'fox', x: 44, y: 87, width: 10 }, { image: 'yoga_frog', x: 54.5, y: 86, width: 4 }],
      },
    ],
  },
  {
    id: 'grove',
    name: 'Mushroom Grove',
    tasks: [
      { name: 'Warm the evening light', layers: ['sky'] },
      { name: 'Fill in the hedges', layers: ['far'] },
      {
        name: 'Plant the grove',
        layers: ['near'],
        objects: [{ image: 'blue_mushroom', x: 38.5, y: 86, width: 3.5 }, { image: 'gnome', x: 61, y: 87, width: 4 }],
      },
      {
        name: 'Open the market cart',
        objects: [{ image: 'cooking_vendor', x: 53, y: 88, width: 9 }, { image: 'caterpillar', x: 44, y: 87, width: 4.5 }],
      },
    ],
  },
  {
    id: 'forest',
    name: 'Deep Forest',
    tasks: [
      { name: 'Let the light in', layers: ['sky'] },
      { name: 'Thicken the woods', layers: ['far'] },
      {
        name: 'Clear the path',
        layers: ['near'],
        objects: [{ image: 'fern', x: 39, y: 87, width: 6 }, { image: 'stonemonument', x: 60.5, y: 86, width: 5 }],
      },
      {
        name: 'Wake the root spirit and the sloth',
        objects: [{ image: 'root_spirit', x: 48, y: 87, width: 5.5 }, { image: 'sloth', x: 55, y: 42, width: 6 }],
      },
    ],
  },
  {
    id: 'arch',
    name: 'Snowy Arch',
    tasks: [
      { name: 'Turn the sky blue', layers: ['sky'] },
      { name: 'Uncover the peaks', layers: ['far'] },
      {
        name: 'Warm the rocks',
        layers: ['near'],
        objects: [{ image: 'pampas', x: 38.5, y: 79, width: 4 }, { image: 'birdbath', x: 61, y: 79, width: 4 }],
      },
      {
        name: 'Meet the explorer and the snow bear',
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
      { name: 'Light the evening sky', layers: ['sky'] },
      { name: 'Plant the tree line', layers: ['far'] },
      {
        name: 'Freshen the clearing',
        layers: ['near'],
        objects: [{ image: 'tulips', x: 39.5, y: 87, width: 6 }, { image: 'lantern', x: 61, y: 87, width: 3.5 }],
      },
      {
        name: 'Greet the scarecrow and the flamingos',
        objects: [{ image: 'gardening_vendor', x: 54, y: 88, width: 7.5 }, { image: 'flamingo', x: 46, y: 88, width: 7 }],
      },
    ],
  },
  {
    id: 'pines',
    name: 'Sunset Pines',
    tasks: [
      { name: 'Set the sun', layers: ['sky'] },
      { name: 'Fill the deep woods', layers: ['far'] },
      {
        name: 'Warm the old pines',
        layers: ['near'],
        objects: [{ image: 'firefly_hive', x: 40.5, y: 87, width: 8 }],
      },
      {
        name: 'Call the frog and the winged boar',
        objects: [{ image: 'myopic_frog', x: 54, y: 87, width: 6.5 }, { image: 'batterfly', x: 47, y: 48, width: 8 }],
      },
    ],
  },
  {
    id: 'burrow',
    name: 'The Burrow',
    tasks: [
      { name: 'Open the skylight', layers: ['sky'] },
      { name: 'Dig out the hollows', layers: ['far'] },
      {
        name: 'Tidy the burrow',
        layers: ['near'],
        objects: [{ image: 'lantern', x: 38.5, y: 87, width: 3.5 }, { image: 'metal_rock', x: 60.5, y: 88, width: 6.5 }],
      },
      {
        name: 'Welcome the bandit and the dust bunny',
        objects: [{ image: 'bandit', x: 53, y: 88, width: 7 }, { image: 'dustbunny', x: 45, y: 88, width: 5.5 }],
      },
    ],
  },
  {
    id: 'cliffs',
    name: 'Misty Cliffs',
    tasks: [
      { name: 'Lift the darkness', layers: ['sky'] },
      { name: 'Carve the far walls', layers: ['far'] },
      {
        name: 'Clear the ledges',
        layers: ['near'],
        objects: [{ image: 'beryl_rock', x: 60.5, y: 85, width: 5 }],
      },
      {
        name: 'Wake the old robots',
        objects: [{ image: 'fox_ranger', x: 45, y: 88, width: 5.5 }, { image: 'widget', x: 53, y: 87, width: 6.5 }],
      },
    ],
  },
  {
    id: 'cavern',
    name: 'Crystal Cavern',
    tasks: [
      { name: 'Light the cavern roof', layers: ['sky'] },
      { name: 'Reveal the pillars', layers: ['far'] },
      {
        name: 'Polish the crystals',
        layers: ['near'],
        objects: [{ image: 'sparkly_rock', x: 39.5, y: 87, width: 6 }, { image: 'beryl_rock', x: 61, y: 86, width: 4.5 }],
      },
      {
        name: 'Meet the coral spirit and the crab',
        objects: [{ image: 'coral_spirit', x: 53.5, y: 88, width: 6.5 }, { image: 'crab', x: 46, y: 88, width: 6.5 }],
      },
    ],
  },
];

const ENCHANTED = [
  {
    id: 'lagoon',
    name: 'Palm Lagoon',
    tasks: [
      { name: 'Brighten the sky', layers: ['sky'] },
      { name: 'Fill the lagoon', layers: ['far'] },
      {
        name: 'Tend the palm village',
        layers: ['near'],
        objects: [{ image: 'starfruit', x: 39.5, y: 88, width: 4 }],
      },
      {
        name: 'Meet the tool seller and the caterpillar',
        objects: [{ image: 'tool_vendor', x: 54, y: 88, width: 5 }, { image: 'caterpillar', x: 45.5, y: 88, width: 5 }],
      },
    ],
  },
  {
    id: 'violet',
    name: 'Violet Wood',
    tasks: [
      { name: 'Tint the dusk', layers: ['sky'] },
      { name: 'Raise the shadowy trees', layers: ['far'] },
      {
        name: 'Light the dancing trees',
        layers: ['near'],
        objects: [{ image: 'firefly_hive', x: 40.5, y: 88, width: 7 }],
      },
      {
        name: 'Greet the ghost and the butterfly',
        objects: [{ image: 'ghost', x: 54, y: 86, width: 4.5 }, { image: 'butterfly', x: 47, y: 56, width: 5 }],
      },
    ],
  },
  {
    id: 'swamp',
    name: 'Tangled Swamp',
    tasks: [
      { name: 'Clear the fog', layers: ['sky'] },
      { name: 'Straighten the old trunks', layers: ['far'] },
      {
        name: 'Freshen the water',
        layers: ['near'],
        objects: [{ image: 'sign', x: 39.5, y: 88, width: 4.5 }],
      },
      {
        name: 'Visit the knitter and her hen',
        objects: [{ image: 'grandmother', x: 53, y: 88, width: 7 }, { image: 'chicken', x: 45.5, y: 88, width: 4 }],
      },
    ],
  },
  {
    id: 'hollow',
    name: 'Toadstool Hollow',
    tasks: [
      { name: 'Let the light in', layers: ['sky'] },
      { name: 'Grow the tall trees', layers: ['far'] },
      {
        name: 'Paint the toadstools',
        layers: ['near'],
        objects: [{ image: 'daisy', x: 39, y: 88, width: 3.5 }, { image: 'fern', x: 61, y: 88, width: 5 }],
      },
      {
        name: 'Welcome the lizard and the frog',
        objects: [{ image: 'lizard', x: 54, y: 88, width: 8 }, { image: 'myopic_frog', x: 45.5, y: 88, width: 6 }],
      },
    ],
  },
  {
    id: 'falls',
    name: 'Twilight Falls',
    tasks: [
      { name: 'Hang the stars', layers: ['sky'] },
      { name: 'Start the waterfalls', layers: ['far'] },
      {
        name: 'Color the shores',
        layers: ['near'],
      },
      {
        name: 'Call the salmon and the squid',
        objects: [{ image: 'salmon', x: 44.5, y: 74, width: 8 }, { image: 'squid', x: 54.5, y: 80, width: 5 }],
      },
    ],
  },
];

const SANDS = [
  {
    id: 'canyon',
    name: 'Painted Canyon',
    tasks: [
      { name: 'Warm the sunset', layers: ['sky'] },
      { name: 'Carve the canyon', layers: ['far'] },
      {
        name: 'Make the desert bloom',
        layers: ['near'],
        objects: [{ image: 'sign', x: 39.5, y: 88, width: 4.5 }],
      },
      {
        name: 'Meet the cactus and the smuggler',
        objects: [{ image: 'cactus', x: 46, y: 88, width: 8 }, { image: 'smuggler', x: 54.5, y: 88, width: 7 }],
      },
    ],
  },
  {
    id: 'dunes',
    name: 'Blooming Dunes',
    tasks: [
      { name: 'Cool the sky', layers: ['sky'] },
      { name: 'Shape the great dune', layers: ['far'] },
      {
        name: 'Water the cactus field',
        layers: ['near'],
        objects: [{ image: 'hay', x: 61, y: 88, width: 5 }],
      },
      {
        name: 'Welcome the robot and the horse',
        objects: [{ image: 'robot', x: 45, y: 88, width: 6.5 }, { image: 'horse', x: 54, y: 88, width: 7 }],
      },
    ],
  },
  {
    id: 'ruins',
    name: 'Buried Ruins',
    tasks: [
      { name: 'Calm the storm', layers: ['sky'] },
      { name: 'Smooth the sand', layers: ['far'] },
      {
        name: 'Uncover the ruins',
        layers: ['near'],
        objects: [{ image: 'crystal', x: 39.5, y: 88, width: 4 }, { image: 'carved_cube', x: 61, y: 88, width: 4 }],
      },
      {
        name: 'Greet the trader and the pig',
        objects: [{ image: 'trader', x: 53.5, y: 88, width: 7 }, { image: 'piggy', x: 46, y: 88, width: 7.5 }],
      },
    ],
  },
  {
    id: 'sands',
    name: 'Sunny Sands',
    tasks: [
      { name: 'Clear the noon sky', layers: ['sky'] },
      { name: 'Polish the white rocks', layers: ['far'] },
      {
        name: 'Rake the golden sand',
        layers: ['near'],
        objects: [{ image: 'conch', x: 39.5, y: 86, width: 4 }, { image: 'beachball', x: 60.5, y: 86, width: 4.5 }],
      },
      {
        name: 'Invite the crab and the chick',
        objects: [{ image: 'crab', x: 46, y: 88, width: 7 }, { image: 'chick', x: 54, y: 87, width: 5 }],
      },
    ],
  },
  {
    id: 'lake',
    name: 'Mirror Lake',
    tasks: [
      { name: 'Gather the clouds', layers: ['sky'] },
      { name: 'Raise the far peaks', layers: ['far'] },
      {
        name: 'Fill the lake',
        layers: ['near'],
      },
      {
        name: 'Welcome the flamingos and the butterfly',
        objects: [{ image: 'flamingo', x: 46, y: 88, width: 7.5 }, { image: 'butterfly', x: 54, y: 60, width: 4.5 }],
      },
    ],
  },
];

const SHORES = [
  {
    id: 'beach',
    name: 'Umbrella Beach',
    tasks: [
      { name: 'Chase off the rain clouds', layers: ['sky'] },
      { name: 'Fill the bay', layers: ['far'] },
      {
        name: 'Rake the beach',
        layers: ['near'],
        objects: [{ image: 'starfruit', x: 61, y: 88, width: 4 }],
      },
      {
        name: 'Invite the crab and the chick',
        objects: [{ image: 'crab', x: 54, y: 87, width: 6.5 }, { image: 'chick', x: 42, y: 74, width: 4 }],
      },
    ],
  },
  {
    id: 'island',
    name: 'Shell Island',
    tasks: [
      { name: 'Clear the horizon', layers: ['sky'] },
      { name: 'Raise the island', layers: ['far'] },
      {
        name: 'Scatter the shells',
        layers: ['near'],
        objects: [{ image: 'conch', x: 61.5, y: 88, width: 4 }],
      },
      {
        name: 'Welcome the flamingos and the squid',
        objects: [{ image: 'flamingo', x: 46, y: 87, width: 7.5 }, { image: 'squid', x: 56, y: 68, width: 5 }],
      },
    ],
  },
  {
    id: 'boardwalk',
    name: 'Beach Bar',
    tasks: [
      { name: 'Let the breeze in', layers: ['sky'] },
      { name: 'Smooth the waves', layers: ['far'] },
      {
        name: 'Open the beach bar',
        layers: ['near'],
        objects: [{ image: 'beachball', x: 61, y: 87, width: 4.5 }],
      },
      {
        name: 'Meet the bartender and the frog',
        objects: [{ image: 'bartender', x: 44, y: 87, width: 7.5 }, { image: 'yoga_frog', x: 55, y: 86, width: 4.5 }],
      },
    ],
  },
  {
    id: 'sunset',
    name: 'Sunset Bay',
    tasks: [
      { name: 'Set the evening sun', layers: ['sky'] },
      { name: 'Calm the bay', layers: ['far'] },
      {
        name: 'Sweep the dark sand',
        layers: ['near'],
        objects: [{ image: 'lantern', x: 39, y: 88, width: 3.5 }],
      },
      {
        name: 'Wake the robot and the butterfly',
        objects: [{ image: 'robot', x: 47, y: 88, width: 6 }, { image: 'butterfly', x: 56, y: 58, width: 4.5 }],
      },
    ],
  },
  {
    id: 'sunken',
    name: 'Sunken Arena',
    tasks: [
      { name: 'Let light into the water', layers: ['sky'] },
      { name: 'Raise the old arena', layers: ['far'] },
      {
        name: 'Clean the sea floor',
        layers: ['near'],
        objects: [{ image: 'barnacles', x: 39.5, y: 88, width: 5 }],
      },
      {
        name: 'Call the salmon and the crab',
        objects: [{ image: 'salmon', x: 47, y: 62, width: 8 }, { image: 'crab', x: 57, y: 88, width: 6.5 }],
      },
    ],
  },
];

const DEEP = [
  {
    id: 'reef',
    name: 'Coral Reef',
    tasks: [
      { name: 'Clear the shallows', layers: ['sky'] },
      { name: 'Grow back the reef', layers: ['far'] },
      {
        name: 'Plant the corals',
        layers: ['near'],
        objects: [{ image: 'beryl_rock', x: 61, y: 88, width: 4.5 }],
      },
      {
        name: 'Meet the coral spirit and the squid',
        objects: [{ image: 'coral_spirit', x: 45, y: 87, width: 6.5 }, { image: 'squid', x: 55, y: 62, width: 5 }],
      },
    ],
  },
  {
    id: 'bones',
    name: 'Bone Cave',
    tasks: [
      { name: 'Light the cave', layers: ['sky'] },
      { name: 'Carve the walls', layers: ['far'] },
      {
        name: 'Dust off the old bones',
        layers: ['near'],
        objects: [{ image: 'sparkly_rock', x: 39, y: 88, width: 5 }],
      },
      {
        name: 'Greet the trader and the pet rock',
        objects: [{ image: 'trader', x: 47, y: 88, width: 6.5 }, { image: 'pet_rock', x: 56.5, y: 88, width: 4 }],
      },
    ],
  },
  {
    id: 'abyss',
    name: 'Blue Abyss',
    tasks: [
      { name: 'Catch the sunbeams', layers: ['sky'] },
      { name: 'Part the seaweed', layers: ['far'] },
      {
        name: 'Lay the pebble path',
        layers: ['near'],
        objects: [{ image: 'metal_rock', x: 39.5, y: 87, width: 5 }],
      },
      {
        name: 'Call the fish and the smuggler',
        objects: [{ image: 'salmon', x: 47, y: 50, width: 9 }, { image: 'smuggler', x: 56.5, y: 87, width: 6.5 }],
      },
    ],
  },
  {
    id: 'strange',
    name: 'Ember Valley',
    tasks: [
      { name: 'Cool the red sky', layers: ['sky'] },
      { name: 'Raise the glowing peaks', layers: ['far'] },
      {
        name: 'Grow the strange plants',
        layers: ['near'],
        objects: [{ image: 'obelisk', x: 39.5, y: 86, width: 4 }],
      },
      {
        name: 'Meet the lizard and the robot',
        objects: [{ image: 'widget', x: 46, y: 87, width: 6.5 }, { image: 'officer', x: 56, y: 87, width: 7.5 }],
      },
    ],
  },
  {
    id: 'ridge',
    name: 'Windy Ridge',
    tasks: [
      { name: 'Gather the great cloud', layers: ['sky'] },
      { name: 'Raise the ridge', layers: ['far'] },
      {
        name: 'Plant the mountain pines',
        layers: ['near'],
        objects: [{ image: 'mailbox', x: 61.5, y: 88, width: 3 }],
      },
      {
        name: 'Welcome the winged boar and the ranger',
        objects: [{ image: 'batterfly', x: 46, y: 52, width: 7.5 }, { image: 'fox_ranger', x: 54, y: 88, width: 5.5 }],
      },
    ],
  },
];

const WINTER = [
  {
    id: 'snowfield',
    name: 'Snowy Pines',
    tasks: [
      { name: 'Bring the first snow', layers: ['sky'] },
      { name: 'Frost the far hills', layers: ['far'] },
      {
        name: 'Dress the pines in snow',
        layers: ['near'],
        objects: [{ image: 'sparkly_rock', x: 39.5, y: 88, width: 5.5 }],
      },
      {
        name: 'Meet the snow bear and the fox',
        objects: [{ image: 'snow_bear', x: 55, y: 88, width: 7.5 }, { image: 'fox', x: 45.5, y: 88, width: 8 }],
      },
    ],
  },
  {
    id: 'cabins',
    name: 'Quiet Cabins',
    tasks: [
      { name: 'Brighten the winter sky', layers: ['sky'] },
      { name: 'Fill in the frosty woods', layers: ['far'] },
      {
        name: 'Light the cabin fires',
        layers: ['near'],
        objects: [{ image: 'mailbox', x: 61.5, y: 88, width: 3 }],
      },
      {
        name: 'Welcome the knitter and her kitten',
        objects: [{ image: 'grandmother', x: 46.5, y: 88, width: 6.5 }, { image: 'kitten', x: 55.5, y: 88, width: 4 }],
      },
    ],
  },
  {
    id: 'village',
    name: 'Smoky Village',
    tasks: [
      { name: 'Paint the evening sky', layers: ['sky'] },
      { name: 'Raise the snowy peaks', layers: ['far'] },
      {
        name: 'Warm the village',
        layers: ['near'],
        objects: [{ image: 'lantern', x: 39, y: 88, width: 3.5 }],
      },
      {
        name: 'Open the hot pancake stand',
        objects: [{ image: 'robot_waiter', x: 47, y: 88, width: 5 }, { image: 'pancakes', x: 56, y: 88, width: 5.5 }],
      },
    ],
  },
  {
    id: 'lights',
    name: 'Festival of Lights',
    tasks: [
      { name: 'Hang the moon', layers: ['sky'] },
      { name: 'Fill the night woods', layers: ['far'] },
      {
        name: 'Light the festival trees',
        layers: ['near'],
        objects: [{ image: 'present', x: 39.5, y: 88, width: 4.5 }, { image: 'blue_present', x: 61.5, y: 88, width: 4 }],
      },
      {
        name: 'Greet the yeti and the piglet',
        objects: [{ image: 'winter_yeti', x: 47, y: 88, width: 6 }, { image: 'piglet', x: 55.5, y: 88, width: 5 }],
      },
    ],
  },
  {
    id: 'starlit',
    name: 'Starlit Pines',
    tasks: [
      { name: 'Scatter the stars', layers: ['sky'] },
      { name: 'Bring back the mountain', layers: ['far'] },
      {
        name: 'Tend the night woods',
        layers: ['near'],
        objects: [{ image: 'fir_tree', x: 61, y: 88, width: 5 }],
      },
      {
        name: 'Call the ghost and the sloth',
        objects: [{ image: 'ghost', x: 46.5, y: 84, width: 4.5 }, { image: 'sloth', x: 55, y: 44, width: 5.5 }],
      },
    ],
  },
];

const STORY = [
  {
    id: 'cake',
    name: 'Cake Mountain',
    tasks: [
      { name: 'Sweeten the sky', layers: ['sky'] },
      { name: 'Grow the lollipop trees', layers: ['far'] },
      {
        name: 'Ice the great cake',
        layers: ['near'],
        objects: [{ image: 'berry_ice', x: 39.5, y: 85, width: 3.5 }],
      },
      {
        name: 'Invite the pig and the horse',
        objects: [{ image: 'piggy', x: 46, y: 85, width: 7 }, { image: 'horse', x: 55.5, y: 85, width: 6.5 }],
      },
    ],
  },
  {
    id: 'clouds',
    name: 'Castle in the Clouds',
    tasks: [
      { name: 'Light the pink stars', layers: ['sky'] },
      { name: 'Lift the castle', layers: ['far'] },
      {
        name: 'Fluff the clouds',
        layers: ['near'],
        objects: [{ image: 'rainbow_star', x: 61, y: 86, width: 5.5 }],
      },
      {
        name: 'Meet the star butterfly and the ghost',
        objects: [{ image: 'butterfly', x: 46.5, y: 54, width: 5 }, { image: 'ghost', x: 54.5, y: 84, width: 4.5 }],
      },
    ],
  },
  {
    id: 'bluewood',
    name: 'Bluewood',
    tasks: [
      { name: 'Freshen the air', layers: ['sky'] },
      { name: 'Roll out the hills', layers: ['far'] },
      {
        name: 'Wake the blue trees',
        layers: ['near'],
        objects: [{ image: 'blue_mushroom', x: 39, y: 85, width: 4 }],
      },
      {
        name: 'Welcome the root spirit and the caterpillar',
        objects: [{ image: 'root_spirit', x: 55, y: 85, width: 5.5 }, { image: 'caterpillar', x: 46, y: 85, width: 5 }],
      },
    ],
  },
  {
    id: 'castle',
    name: 'The Old Castle',
    tasks: [
      { name: 'Call the clouds back', layers: ['sky'] },
      { name: 'Raise the green hills', layers: ['far'] },
      {
        name: 'Rebuild the castle',
        layers: ['near'],
        objects: [{ image: 'sign', x: 39.5, y: 86, width: 4 }],
      },
      {
        name: 'Greet the gnome and the hen',
        objects: [{ image: 'gnome', x: 46, y: 86, width: 4 }, { image: 'chicken', x: 55, y: 86, width: 4 }],
      },
    ],
  },
  {
    id: 'mill',
    name: 'Harvest Mill',
    tasks: [
      { name: 'Open the autumn sky', layers: ['sky'] },
      { name: 'Gild the mountains', layers: ['far'] },
      {
        name: 'Mend the windmill',
        layers: ['near'],
        objects: [{ image: 'pumpkin', x: 61.5, y: 88, width: 5 }],
      },
      {
        name: 'Meet the scarecrow and the piglet',
        objects: [{ image: 'gardening_vendor', x: 46, y: 88, width: 7 }, { image: 'piglet', x: 55.5, y: 88, width: 5 }],
      },
    ],
  },
];

/** The albums. `costs` has the stars for each task of their scenes, in order. */
export const ALBUMS = [
  { name: 'The Faded Woodland', costs: [1, 1, 2, 2], scenes: WOODLAND },
  { name: 'Beyond the Woods', costs: [1, 1, 2, 2], scenes: BEYOND },
  { name: 'The Enchanted Forest', costs: [1, 1, 2, 2], scenes: ENCHANTED },
  { name: 'Sands and Summits', costs: [1, 1, 2, 2], scenes: SANDS },
  { name: 'Sunlit Shores', costs: [2, 2, 3, 3], scenes: SHORES },
  { name: 'Depths and Heights', costs: [3, 3, 4, 4], scenes: DEEP },
  { name: 'Winter Lights', costs: [3, 4, 5, 5], scenes: WINTER },
  { name: 'The Storybook', costs: [4, 4, 6, 6], scenes: STORY },
].map(({ name, costs, scenes }) => ({
  name, scenes: scenes.map((scene) => ({ ...scene, tasks: scene.tasks.map((task, i) => ({ ...task, cost: costs[i] })) })),
}));

/** All scenes, in the order they are restored. */
export const SCENES = ALBUMS.flatMap(({ scenes }) => scenes);

export interface HandDrawnIcon {
  name: string;
  src: string;
}

const createPack = (folder: string, files: string[], prefix = ''): HandDrawnIcon[] =>
  files.map((file) => ({
    name: file
      .replace(/\.png$/i, '')
      .replace(prefix, '')
      .replace(/_/g, ' '),
    src: `/${folder}/${file}`,
  }));

export const HAND_DRAWN_ICON_PACKS = [
  {
    name: 'Coffee icons',
    icons: createPack('coffee-icons', [
      'Cafe_Bag.png',
      'Cafe_Cezve.png',
      'Cafe_Cinnamon_roll.png',
      'Cafe_Coffee.png',
      'Cafe_Coffee_plant_01.png',
      'Cafe_Croissant.png',
      'Cafe_Cupcake_01.png',
      'Cafe_Disposable_Cup_02.png',
      'Cafe_Open_signage.png',
      'Cafe_Sandwich_board.png',
      'Cafe_Umbrella.png',
      'Cafe_chair.png',
      'Cafe_coffee_disposable_cup_01.png',
      'Cafe_coffee_plant_02.png',
      'Cafe_cupcake_02.png',
      'Cafe_french_press.png',
      'Cafe_glaze.png',
      'Cafe_latte.png',
      'Cafe_menu.png',
      'Cafe_mocha.png',
      'Cafe_moka_pot.png',
      'Cafe_pastry.png',
      'Cafe_pastry_02.png',
      'Cafe_tea_bag.png',
      'Cafe_tier_cake.png',
      'Cafe_vintage_cup.png',
    ], 'Cafe_'),
  },
  {
    name: 'Slow home icons',
    icons: createPack('slow-home-icon-art', [
      'Arch_Mirror_20260220000101.png',
      'Books.png',
      'Bottle.png',
      'Candle_Green.png',
      'Candle_Orange.png',
      'Candleholder.png',
      'CenterTable.png',
      'ChairWhite02.png',
      'Chair_white01.png',
      'ConsoleDark.png',
      'ConsoleLight.png',
      'Couch.png',
      'Cushion01.png',
      'Cushion02.png',
      'Light.png',
      'Mirror_round.png',
      'Plant01.png',
      'Plant02.png',
      'Plant03.png',
      'Plant04.png',
      'Pouf01.png',
      'Pouf02.png',
      'Pouf_Square01.png',
      'Pouf_square02.png',
      'Shelf.png',
      'Shelf_Empty.png',
      'Snakeplant.png',
      'Sofa_Orange.png',
      'Stringofpearls.png',
      'Table02.png',
      'Vase01.png',
      'Vase03.png',
    ]),
  },
];

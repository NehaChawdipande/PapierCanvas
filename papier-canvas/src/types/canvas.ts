export interface BaseElement {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  isLocked?: boolean;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  aspectRatio: number;
}

export interface StickerElement extends BaseElement {
  type: 'sticker';
  label: string;
  src: string;
}

export type TapeStyle = 'daisy' | 'dots' | 'stripes' | 'gingham' | 'stars';

export interface TapeElement extends BaseElement {
  type: 'tape';
  tapeStyle: TapeStyle;
  color: string;
  opacity: number;
}

export interface TextAttributes {
  text: string;
  fontSize: number;
  fontFamily: string;
  fill: string;
}

export interface TextElement extends BaseElement, TextAttributes {
  type: 'text';
}

export interface NoteElement extends BaseElement, TextAttributes {
  type: 'note';
}

export interface StickyElement extends BaseElement, TextAttributes {
  type: 'sticky';
}

export interface CalendarElement extends BaseElement {
  type: 'calendar';
  title: string;
  startAt: string;
  endAt: string;
  details: string;
  timeZone: string;
}

export type TextCanvasElement = TextElement | NoteElement | StickyElement;
export type CanvasElement =
  | ImageElement
  | StickerElement
  | TapeElement
  | TextElement
  | NoteElement
  | StickyElement
  | CalendarElement;
export type NewCanvasElement<T extends CanvasElement = CanvasElement> = T extends BaseElement
  ? Omit<T, 'id' | 'zIndex'>
  : never;
export type ElementTransform = Partial<
  Pick<BaseElement, 'x' | 'y' | 'width' | 'height' | 'rotation' | 'isLocked'>
> & Partial<Pick<TapeElement, 'opacity'>>;

export type PresetDimension =
  | 'A4_PORTRAIT'
  | 'A4_LANDSCAPE'
  | 'POSTCARD'
  | 'POSTCARD_4X6'
  | 'POSTCARD_6X4'
  | 'POSTCARD_5X7'
  | 'POSTCARD_7X5'
  | 'SQUARE';

export const CANVAS_DIMENSIONS: Record<
  PresetDimension,
  { width: number; height: number; label: string; printWidthIn?: number; printHeightIn?: number }
> = {
  A4_PORTRAIT: { width: 794, height: 1123, label: 'A4 Portrait' },
  A4_LANDSCAPE: { width: 1123, height: 794, label: 'A4 Landscape' },
  POSTCARD: { width: 600, height: 400, label: 'Postcard' },
  POSTCARD_4X6: {
    width: 1200,
    height: 1800,
    label: 'Postcard · 4 × 6 in · 300 DPI',
    printWidthIn: 4,
    printHeightIn: 6,
  },
  POSTCARD_6X4: {
    width: 1800,
    height: 1200,
    label: 'Postcard · 6 × 4 in · 300 DPI',
    printWidthIn: 6,
    printHeightIn: 4,
  },
  POSTCARD_5X7: {
    width: 1500,
    height: 2100,
    label: 'Postcard · 5 × 7 in · 300 DPI',
    printWidthIn: 5,
    printHeightIn: 7,
  },
  POSTCARD_7X5: {
    width: 2100,
    height: 1500,
    label: 'Postcard · 7 × 5 in · 300 DPI',
    printWidthIn: 7,
    printHeightIn: 5,
  },
  SQUARE: { width: 800, height: 800, label: 'Square' },
};

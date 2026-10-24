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
  emoji: string;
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

export type TextCanvasElement = TextElement | NoteElement | StickyElement;
export type CanvasElement =
  | ImageElement
  | StickerElement
  | TextElement
  | NoteElement
  | StickyElement;
export type NewCanvasElement<T extends CanvasElement = CanvasElement> = T extends BaseElement
  ? Omit<T, 'id' | 'zIndex'>
  : never;
export type ElementTransform = Partial<
  Pick<BaseElement, 'x' | 'y' | 'width' | 'height' | 'rotation' | 'isLocked'>
>;

export type PresetDimension = 'A4_PORTRAIT' | 'A4_LANDSCAPE' | 'POSTCARD' | 'SQUARE';

export const CANVAS_DIMENSIONS: Record<
  PresetDimension,
  { width: number; height: number; label: string }
> = {
  A4_PORTRAIT: { width: 794, height: 1123, label: 'A4 Portrait' },
  A4_LANDSCAPE: { width: 1123, height: 794, label: 'A4 Landscape' },
  POSTCARD: { width: 600, height: 400, label: 'Postcard' },
  SQUARE: { width: 800, height: 800, label: 'Square' },
};

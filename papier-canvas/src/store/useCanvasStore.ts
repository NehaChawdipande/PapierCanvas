import { create } from 'zustand';
import type {
  CanvasElement,
  ElementTransform,
  NewCanvasElement,
  PresetDimension,
  TextAttributes,
} from '@/types/canvas';

interface CanvasStore {
  preset: PresetDimension;
  elements: CanvasElement[];
  selectedId: string | null;
  selectedIds: string[];
  setPreset: (preset: PresetDimension) => void;
  selectElement: (id: string | null) => void;
  selectElements: (ids: string[]) => void;
  addElement: (element: NewCanvasElement) => string;
  updateElement: (id: string, attrs: ElementTransform) => void;
  updateTextElement: (id: string, attrs: Partial<TextAttributes>) => void;
  deleteElement: (id: string) => void;
  deleteElements: (ids: string[]) => void;
  moveElements: (ids: string[], dx: number, dy: number) => void;
  clearCanvas: () => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
}

const reorderElement = (elements: CanvasElement[], id: string, toFront: boolean) => {
  const ordered = [...elements].sort((a, b) => a.zIndex - b.zIndex);
  const targetIndex = ordered.findIndex((element) => element.id === id);
  if (targetIndex === -1) return elements;

  const [target] = ordered.splice(targetIndex, 1);
  if (toFront) ordered.push(target);
  else ordered.unshift(target);

  return ordered.map((element, zIndex) => ({ ...element, zIndex }));
};

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  preset: 'A4_PORTRAIT',
  elements: [],
  selectedId: null,
  selectedIds: [],

  setPreset: (preset) => set({ preset }),
  selectElement: (id) => set({ selectedId: id, selectedIds: id ? [id] : [] }),
  selectElements: (ids) => set({ selectedId: ids[ids.length - 1] ?? null, selectedIds: ids }),

  addElement: (newElement) => {
    const elements = get().elements;
    const maxZ = elements.reduce((highest, element) => Math.max(highest, element.zIndex), 0);
    const metadata = {
      id: `el_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      zIndex: maxZ + 1,
    };
    const element: CanvasElement = { ...newElement, ...metadata };

    set({ elements: [...elements, element], selectedId: element.id, selectedIds: [element.id] });
    return element.id;
  },

  updateElement: (id, attrs) => {
    set((state) => ({
      elements: state.elements.map((element): CanvasElement =>
        element.id === id ? { ...element, ...attrs } : element,
      ),
    }));
  },

  updateTextElement: (id, attrs) => {
    set((state) => ({
      elements: state.elements.map((element): CanvasElement => {
        if (
          element.id !== id ||
          (element.type !== 'text' && element.type !== 'note' && element.type !== 'sticky')
        ) {
          return element;
        }
        return { ...element, ...attrs };
      }),
    }));
  },

  deleteElement: (id) => {
    set((state) => {
      const selectedIds = state.selectedIds.filter((selectedId) => selectedId !== id);
      return {
        elements: state.elements.filter((element) => element.id !== id),
        selectedIds,
        selectedId:
          state.selectedId === id
            ? selectedIds[selectedIds.length - 1] ?? null
            : state.selectedId,
      };
    });
  },

  deleteElements: (ids) => {
    const removedIds = new Set(ids);
    set((state) => {
      const selectedIds = state.selectedIds.filter((id) => !removedIds.has(id));
      return {
        elements: state.elements.filter((element) => !removedIds.has(element.id)),
        selectedIds,
        selectedId:
          state.selectedId && !removedIds.has(state.selectedId)
            ? state.selectedId
            : selectedIds[selectedIds.length - 1] ?? null,
      };
    });
  },

  moveElements: (ids, dx, dy) => {
    const movingIds = new Set(ids);
    set((state) => ({
      elements: state.elements.map((element) =>
        movingIds.has(element.id) && !element.isLocked
          ? { ...element, x: element.x + dx, y: element.y + dy }
          : element,
      ),
    }));
  },

  clearCanvas: () => set({ elements: [], selectedId: null, selectedIds: [] }),

  bringToFront: (id) => {
    set((state) => ({ elements: reorderElement(state.elements, id, true) }));
  },

  sendToBack: (id) => {
    set((state) => ({ elements: reorderElement(state.elements, id, false) }));
  },
}));

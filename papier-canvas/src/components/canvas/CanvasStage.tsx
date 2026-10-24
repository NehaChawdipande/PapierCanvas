'use client';

import {
  ArrowDownToLine,
  ArrowUpToLine,
  FileImage,
  ImagePlus,
  Lock,
  LockKeyholeOpen,
  Printer,
  RotateCw,
  Sparkles,
  StickyNote,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import Konva from 'konva';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, PointerEvent as ReactPointerEvent } from 'react';
import { Group, Image as KonvaImage, Layer, Rect, Stage, Text as KonvaText, Transformer } from 'react-konva';
import useImage from 'use-image';
import { useCanvasStore } from '@/store/useCanvasStore';
import {
  CANVAS_DIMENSIONS,
  CanvasElement,
  ElementTransform,
  NewCanvasElement,
  PresetDimension,
  TextCanvasElement,
} from '@/types/canvas';

const EMOJIS = ['✨', '💖', '🌷', '🦋', '🌙', '☀️', '🍓', '🍋', '🌈', '☁️', '🪩', '🧿', '🕯️', '📚', '🧸', '💌', '🌿', '⭐'];
const STICKY_COLORS = ['#FFE7A3', '#FFD8D2', '#D9EBDD', '#DDE8FF', '#E9DDF7', '#FFF1C8'];
const PAPER_COLOR = '#fffefa';

function isTextElement(element: CanvasElement): element is TextCanvasElement {
  return element.type === 'text' || element.type === 'note' || element.type === 'sticky';
}

function EmojiSticker({
  element,
  selected,
  scale,
  onSelect,
  onChange,
}: {
  element: Extract<CanvasElement, { type: 'sticker' }>;
  selected: boolean;
  scale: number;
  onSelect: () => void;
  onChange: (attrs: ElementTransform) => void;
}) {
  const stickerRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<{
    pointerId: number;
    mode: 'drag' | 'resize';
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
  } | null>(null);

  const startGesture = (event: ReactPointerEvent<HTMLElement>, mode: 'drag' | 'resize') => {
    event.preventDefault();
    event.stopPropagation();
    onSelect();
    if (element.isLocked) return;
    gestureRef.current = {
      pointerId: event.pointerId,
      mode,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: element.x,
      startY: element.y,
      startWidth: element.width,
      startHeight: element.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const gesture = gestureRef.current;
    const sticker = stickerRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId || !sticker) return;
    const dx = (event.clientX - gesture.startClientX) / scale;
    const dy = (event.clientY - gesture.startClientY) / scale;
    if (gesture.mode === 'drag') {
      sticker.style.left = `${(gesture.startX + dx) * scale}px`;
      sticker.style.top = `${(gesture.startY + dy) * scale}px`;
    } else {
      sticker.style.width = `${Math.max(36, gesture.startWidth + dx) * scale}px`;
      sticker.style.height = `${Math.max(36, gesture.startHeight + dy) * scale}px`;
    }
  };

  const finishGesture = (event: ReactPointerEvent<HTMLElement>) => {
    const gesture = gestureRef.current;
    const sticker = stickerRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId || !sticker) return;
    if (gesture.mode === 'drag') {
      onChange({
        x: gesture.startX + (event.clientX - gesture.startClientX) / scale,
        y: gesture.startY + (event.clientY - gesture.startClientY) / scale,
      });
    } else {
      onChange({
        width: Math.max(36, gesture.startWidth + (event.clientX - gesture.startClientX) / scale),
        height: Math.max(36, gesture.startHeight + (event.clientY - gesture.startClientY) / scale),
      });
    }
    sticker.style.left = '';
    sticker.style.top = '';
    sticker.style.width = '';
    sticker.style.height = '';
    gestureRef.current = null;
  };

  return (
    <div
      ref={stickerRef}
      className={`emoji-sticker${selected ? ' is-selected' : ''}${element.isLocked ? ' is-locked' : ''}`}
      style={{
        left: element.x * scale,
        top: element.y * scale,
        width: element.width * scale,
        height: element.height * scale,
        fontSize: Math.min(element.width, element.height) * 0.78 * scale,
        transform: `rotate(${element.rotation}deg)`,
      }}
      role="group"
      tabIndex={0}
      aria-label={`${element.emoji} sticker${element.isLocked ? ', locked' : ''}`}
      onPointerDown={(event) => startGesture(event, 'drag')}
      onPointerMove={handlePointerMove}
      onPointerUp={finishGesture}
      onPointerCancel={finishGesture}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
    >
      <span>{element.emoji}</span>
      {selected && !element.isLocked && (
        <button
          className="sticker-resize-handle"
          type="button"
          aria-label="Resize sticker"
          onPointerDown={(event) => startGesture(event, 'resize')}
        />
      )}
    </div>
  );
}

function CanvasItem({
  element,
  selected,
  onSelect,
  onChange,
}: {
  element: CanvasElement;
  selected: boolean;
  onSelect: () => void;
  onChange: (attrs: ElementTransform) => void;
}) {
  const [image] = useImage(element.type === 'image' ? element.src : '');
  const nodeRef = useRef<Konva.Node>(null);
  const transformerRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (!selected || !nodeRef.current || !transformerRef.current) return;
    transformerRef.current.nodes([nodeRef.current]);
    transformerRef.current.getLayer()?.batchDraw();
  }, [selected]);

  const handleTransformEnd = () => {
    const node = nodeRef.current;
    if (!node) return;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    node.scaleX(1);
    node.scaleY(1);
    onChange({
      x: node.x(),
      y: node.y(),
      width: Math.max(24, node.width() * scaleX),
      height: Math.max(24, node.height() * scaleY),
      rotation: node.rotation(),
    });
  };

  const handleDragEnd = (event: Konva.KonvaEventObject<DragEvent>) => {
    onChange({ x: event.target.x(), y: event.target.y() });
  };

  return (
    <>
      {element.type === 'image' && (
        <KonvaImage
          ref={(node) => { nodeRef.current = node; }}
          image={image}
          x={element.x}
          y={element.y}
          width={element.width}
          height={element.height}
          rotation={element.rotation}
          draggable={!element.isLocked}
          onClick={onSelect}
          onTap={onSelect}
          onDragEnd={handleDragEnd}
          onTransformEnd={handleTransformEnd}
        />
      )}
      {isTextElement(element) && element.type !== 'sticky' && (
        <KonvaText
          ref={(node) => { nodeRef.current = node; }}
          x={element.x}
          y={element.y}
          width={element.width}
          height={element.height}
          text={element.text}
          fontSize={element.fontSize}
          fontFamily={element.fontFamily}
          fill={element.fill}
          lineHeight={1.25}
          wrap="word"
          rotation={element.rotation}
          draggable={!element.isLocked}
          onClick={onSelect}
          onTap={onSelect}
          onDragEnd={handleDragEnd}
          onTransformEnd={handleTransformEnd}
        />
      )}
      {element.type === 'sticky' && (
        <Group
          ref={(node) => { nodeRef.current = node; }}
          x={element.x}
          y={element.y}
          width={element.width}
          height={element.height}
          rotation={element.rotation}
          draggable={!element.isLocked}
          onClick={onSelect}
          onTap={onSelect}
          onDragEnd={handleDragEnd}
          onTransformEnd={handleTransformEnd}
        >
          <Rect
            width={element.width}
            height={element.height}
            fill={element.fill}
            cornerRadius={4}
            shadowColor="#534b3d"
            shadowBlur={8}
            shadowOpacity={0.12}
            shadowOffsetY={3}
          />
          <KonvaText
            x={16}
            y={16}
            width={element.width - 32}
            height={element.height - 32}
            text={element.text}
            fontSize={element.fontSize}
            fontFamily={element.fontFamily}
            fill="#51483d"
            lineHeight={1.3}
            wrap="word"
          />
        </Group>
      )}
      {selected && (
        <Transformer
          ref={transformerRef}
          name="selection-transformer"
          keepRatio={element.type === 'image'}
          rotateEnabled={!element.isLocked}
          resizeEnabled={!element.isLocked}
          boundBoxFunc={(oldBox, newBox) =>
            newBox.width < 24 || newBox.height < 24 ? oldBox : newBox
          }
        />
      )}
    </>
  );
}

function createBaseElement(
  type: 'text' | 'note' | 'sticky',
  x: number,
  y: number,
  text: string,
  fill: string,
): NewCanvasElement {
  const base = {
    x,
    y,
    width: type === 'text' ? 270 : 230,
    height: type === 'text' ? 100 : 190,
    rotation: 0,
    fontSize: type === 'text' ? 28 : 19,
    fontFamily: type === 'text' ? 'Georgia, serif' : 'Arial, sans-serif',
    text,
    fill,
  };
  if (type === 'text') return { ...base, type };
  if (type === 'note') return { ...base, type };
  return { ...base, type };
}

export default function CanvasStage() {
  const preset = useCanvasStore((state) => state.preset);
  const elements = useCanvasStore((state) => state.elements);
  const selectedId = useCanvasStore((state) => state.selectedId);
  const selectElement = useCanvasStore((state) => state.selectElement);
  const addElement = useCanvasStore((state) => state.addElement);
  const updateElement = useCanvasStore((state) => state.updateElement);
  const updateTextElement = useCanvasStore((state) => state.updateTextElement);
  const deleteElement = useCanvasStore((state) => state.deleteElement);
  const clearCanvas = useCanvasStore((state) => state.clearCanvas);
  const bringToFront = useCanvasStore((state) => state.bringToFront);
  const sendToBack = useCanvasStore((state) => state.sendToBack);
  const dimension = CANVAS_DIMENSIONS[preset];
  const canvasAreaRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const [scale, setScale] = useState(1);
  const [notice, setNotice] = useState('');

  const selectedElement = elements.find((element) => element.id === selectedId);
  const sortedElements = [...elements].sort((a, b) => a.zIndex - b.zIndex);

  useEffect(() => {
    const container = canvasAreaRef.current;
    if (!container) return;
    const resize = () => {
      const availableWidth = Math.max(1, container.clientWidth - 48);
      const availableHeight = Math.max(1, container.clientHeight - 90);
      setScale(Math.min(1, availableWidth / dimension.width, availableHeight / dimension.height));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    return () => observer.disconnect();
  }, [dimension.height, dimension.width]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      ) {
        return;
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId) {
        event.preventDefault();
        deleteElement(selectedId);
      } else if (event.key === 'Escape') {
        selectElement(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteElement, selectElement, selectedId]);

  const handleStagePointerDown = (
    event: Konva.KonvaEventObject<MouseEvent | TouchEvent>,
  ) => {
    if (
      event.target === event.target.getStage() ||
      event.target.name() === 'bg-paper'
    ) {
      selectElement(null);
    }
  };

  const addText = (type: 'text' | 'note' | 'sticky') => {
    const stagger = (elements.length % 5) * 18;
    const text = type === 'text' ? 'A little reminder...' : type === 'note' ? 'Write a note...' : 'Dream it. Plan it. Do it.';
    addElement(
      createBaseElement(
        type,
        (dimension.width - 230) / 2 + stagger,
        (dimension.height - 170) / 2 + stagger,
        text,
        type === 'sticky' ? STICKY_COLORS[elements.length % STICKY_COLORS.length] : '#51483d',
      ),
    );
  };

  const addEmoji = (emoji: string) => {
    const stagger = (elements.length % 6) * 22;
    addElement({
      type: 'sticker',
      emoji,
      x: dimension.width / 2 - 38 + stagger,
      y: dimension.height / 2 - 38 + stagger,
      width: 76,
      height: 76,
      rotation: 0,
    });
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNotice('Choose an image file to add it to your canvas.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setNotice('That image is over 15 MB. Choose a smaller file.');
      return;
    }

    try {
      const src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === 'string'
            ? resolve(reader.result)
            : reject(new Error('Could not read the selected image.'));
        reader.onerror = () => reject(reader.error ?? new Error('Could not read the selected image.'));
        reader.readAsDataURL(file);
      });
      const dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
        const image = new window.Image();
        image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
        image.onerror = () => reject(new Error('The selected file is not a supported image.'));
        image.src = src;
      });
      const ratio = dimensions.width / dimensions.height;
      const width = Math.min(320, dimension.width * 0.46, dimensions.width);
      const height = width / ratio;
      addElement({
        type: 'image',
        src,
        aspectRatio: ratio,
        x: (dimension.width - width) / 2,
        y: (dimension.height - height) / 2,
        width,
        height,
        rotation: 0,
      });
      setNotice('');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not add that image.');
    }
  };

  const handlePrint = () => {
    const stage = stageRef.current;
    if (!stage) {
      setNotice('The canvas is still loading. Try printing again in a moment.');
      return;
    }
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      setNotice('Allow pop-ups for this site to print your canvas.');
      return;
    }
    const printBoard = printWindow.document.createElement('div');
    printBoard.style.position = 'relative';
    printBoard.style.width = `${dimension.width}px`;
    printBoard.style.height = `${dimension.height}px`;
    const image = printWindow.document.createElement('img');
    image.alt = 'Printable vision board';
    image.style.width = '100%';
    image.style.height = '100%';
    image.style.display = 'block';
    printBoard.append(image);
    for (const sticker of sortedElements) {
      if (sticker.type !== 'sticker') continue;
      const stickerNode = printWindow.document.createElement('div');
      stickerNode.textContent = sticker.emoji;
      stickerNode.setAttribute('aria-label', `${sticker.emoji} sticker`);
      Object.assign(stickerNode.style, {
        position: 'absolute',
        left: `${sticker.x}px`,
        top: `${sticker.y}px`,
        width: `${sticker.width}px`,
        height: `${sticker.height}px`,
        display: 'grid',
        placeItems: 'center',
        fontFamily: '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif',
        fontSize: `${Math.min(sticker.width, sticker.height) * 0.78}px`,
        lineHeight: '1',
        transform: `rotate(${sticker.rotation}deg)`,
        pointerEvents: 'none',
      });
      printBoard.append(stickerNode);
    }
    image.onload = () => printWindow.requestAnimationFrame(() => printWindow.print());
    image.onerror = () => {
      printWindow.close();
      setNotice('Could not prepare the canvas for printing.');
    };
    const style = printWindow.document.createElement('style');
    style.textContent = `@page { size: ${dimension.width}px ${dimension.height}px; margin: 0; } html, body { margin: 0; padding: 0; width: ${dimension.width}px; height: ${dimension.height}px; overflow: hidden; }`;
    printWindow.document.head.append(style);
    printWindow.document.body.replaceChildren(printBoard);
    const selectionTransformer = stage.findOne('.selection-transformer');
    try {
      selectionTransformer?.hide();
      image.src = stage.toDataURL({ pixelRatio: 3, mimeType: 'image/png' });
      selectionTransformer?.show();
      stage.batchDraw();
      setNotice('');
    } catch {
      selectionTransformer?.show();
      stage.batchDraw();
      printWindow.close();
      setNotice('Could not prepare the canvas for printing.');
    }
  };

  const selectedText = selectedElement && isTextElement(selectedElement) ? selectedElement : null;

  return (
    <main className="editor-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Papier Canvas home">
          <span className="brand-mark">p.</span>
          <span>Papier <span className="brand-light">Canvas</span></span>
        </Link>
        <div className="document-title">
          <span className="document-dot" />
          <span>My vision board</span>
          <span className="saved-label">Canvas is ready</span>
        </div>
        <div className="topbar-actions">
          <label className="page-size-label" htmlFor="page-size">Page</label>
          <select
            id="page-size"
            className="page-size-select"
            value={preset}
            onChange={(event) => useCanvasStore.getState().setPreset(event.target.value as PresetDimension)}
          >
            {Object.entries(CANVAS_DIMENSIONS).map(([key, value]) => (
              <option key={key} value={key}>{value.label}</option>
            ))}
          </select>
          <button className="print-button" type="button" onClick={handlePrint}>
            <Printer size={16} />
            <span>Print board</span>
          </button>
        </div>
      </header>

      <div className="editor-body">
        <aside className="tool-sidebar" aria-label="Canvas tools">
          <div className="sidebar-heading">CREATE</div>
          <button className="tool-button tool-primary" type="button" onClick={() => imageInputRef.current?.click()}>
            <ImagePlus size={18} />
            <span>Add a photo</span>
            <span className="tool-shortcut">+</span>
          </button>
          <input
            ref={imageInputRef}
            className="visually-hidden"
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            aria-label="Choose an image to add"
          />
          <button className="tool-button" type="button" onClick={() => addText('note')}>
            <FileImage size={18} />
            <span>Add a note</span>
          </button>
          <button className="tool-button" type="button" onClick={() => addText('sticky')}>
            <StickyNote size={18} />
            <span>Sticky note</span>
          </button>
          <button className="tool-button" type="button" onClick={() => addText('text')}>
            <Type size={18} />
            <span>Add a quote</span>
          </button>
          <div className="sidebar-rule" />
          <div className="sidebar-heading">STICKERS</div>
          <div className="emoji-grid" aria-label="Emoji stickers">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                className="emoji-button"
                type="button"
                onClick={() => addEmoji(emoji)}
                aria-label={`Add ${emoji} sticker`}
                title={`Add ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
          <div className="sidebar-tip">
            <Sparkles size={15} />
            <span>Little things, big dreams.</span>
          </div>
        </aside>

        <section className="workspace" aria-label="Vision board workspace">
          <div className="workspace-heading">
            <div>
              <p className="eyebrow">YOUR CREATIVE SPACE</p>
              <h1>Make room for what matters.</h1>
            </div>
            <div className="canvas-dimensions">
              {dimension.width} × {dimension.height} px
            </div>
          </div>
          <div className="canvas-area" ref={canvasAreaRef}>
            <div
              className="canvas-frame"
              style={{ width: dimension.width * scale, height: dimension.height * scale }}
            >
              <Stage
                ref={stageRef}
                width={dimension.width}
                height={dimension.height}
                style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}
                onMouseDown={handleStagePointerDown}
                onTouchStart={handleStagePointerDown}
              >
                <Layer>
                  <Rect
                    name="bg-paper"
                    x={0}
                    y={0}
                    width={dimension.width}
                    height={dimension.height}
                    fill={PAPER_COLOR}
                  />
                </Layer>
                <Layer>
                  {sortedElements.filter((element) => element.type !== 'sticker').map((element) => (
                    <CanvasItem
                      key={element.id}
                      element={element}
                      selected={element.id === selectedId}
                      onSelect={() => selectElement(element.id)}
                      onChange={(attrs) => updateElement(element.id, attrs)}
                    />
                  ))}
                </Layer>
              </Stage>
              <div
                className="emoji-sticker-layer"
                style={{
                  width: dimension.width * scale,
                  height: dimension.height * scale,
                }}
              >
                {sortedElements.map((element) =>
                  element.type === 'sticker' ? (
                    <EmojiSticker
                      key={element.id}
                      element={element}
                      selected={element.id === selectedId}
                      scale={scale}
                      onSelect={() => selectElement(element.id)}
                      onChange={(attrs) => updateElement(element.id, attrs)}
                    />
                  ) : null,
                )}
              </div>
            </div>
            {elements.length === 0 && (
              <div className="empty-hint" aria-hidden="true">
                <span className="empty-sparkle"><Sparkles size={20} /></span>
                <span>Your next chapter starts here</span>
                <span className="empty-subtitle">Add a photo, a note, or a little bit of magic.</span>
              </div>
            )}
          </div>
          <div className="workspace-footer">
            <span><span className="footer-key">Click</span> an item to edit</span>
            <span><span className="footer-key">Drag</span> to move</span>
            <span><span className="footer-key">Delete</span> to remove</span>
            <span className="item-count">{elements.length} {elements.length === 1 ? 'element' : 'elements'}</span>
          </div>
          {notice && (
            <div className="notice" role="status">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice('')} aria-label="Dismiss message"><X size={15} /></button>
            </div>
          )}
        </section>

        <aside className={`inspector${selectedElement ? ' is-active' : ''}`} aria-label="Selected item settings">
          {selectedElement ? (
            <>
              <div className="inspector-heading">
                <div>
                  <p className="eyebrow">SELECTED ITEM</p>
                  <h2>{selectedElement.type === 'sticky' ? 'Sticky note' : selectedElement.type === 'sticker' ? 'Emoji sticker' : selectedElement.type === 'image' ? 'Photo' : selectedElement.type === 'note' ? 'Note' : 'Text'}</h2>
                </div>
                <button className="icon-button" type="button" onClick={() => selectElement(null)} aria-label="Close settings">
                  <X size={17} />
                </button>
              </div>

              {selectedText && (
                <>
                  <label className="field-label" htmlFor="item-text">YOUR WORDS</label>
                  <textarea
                    id="item-text"
                    className="text-editor"
                    value={selectedText.text}
                    onChange={(event) => updateTextElement(selectedText.id, { text: event.target.value })}
                    rows={4}
                  />
                  <label className="field-label" htmlFor="font-size">SIZE</label>
                  <div className="size-control">
                    <input
                      id="font-size"
                      type="range"
                      min="14"
                      max="64"
                      value={selectedText.fontSize}
                      onChange={(event) => updateTextElement(selectedText.id, { fontSize: Number(event.target.value) })}
                    />
                    <span>{selectedText.fontSize}px</span>
                  </div>
                  {selectedText.type === 'sticky' && (
                    <>
                      <label className="field-label">PAPER COLOR</label>
                      <div className="color-row">
                        {STICKY_COLORS.map((color) => (
                          <button
                            key={color}
                            className={`color-swatch${selectedText.fill === color ? ' active' : ''}`}
                            style={{ backgroundColor: color }}
                            type="button"
                            onClick={() => updateTextElement(selectedText.id, { fill: color })}
                            aria-label={`Set sticky note color to ${color}`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}

              {selectedElement.type === 'image' && (
                <p className="inspector-copy">Your photo is ready to move, resize, and rotate on the page.</p>
              )}
              {selectedElement.type === 'sticker' && (
                <p className="inspector-copy">A little reminder to keep dreaming. Drag it anywhere on your board.</p>
              )}

              <div className="inspector-rule" />
              <div className="layer-actions">
                <button type="button" onClick={() => bringToFront(selectedElement.id)}>
                  <ArrowUpToLine size={16} /> Bring forward
                </button>
                <button type="button" onClick={() => sendToBack(selectedElement.id)}>
                  <ArrowDownToLine size={16} /> Send backward
                </button>
                <button
                  type="button"
                  onClick={() => updateElement(selectedElement.id, { isLocked: !selectedElement.isLocked })}
                >
                  {selectedElement.isLocked ? <LockKeyholeOpen size={16} /> : <Lock size={16} />}
                  {selectedElement.isLocked ? 'Unlock item' : 'Lock item'}
                </button>
                <button
                  type="button"
                  onClick={() => updateElement(selectedElement.id, { rotation: selectedElement.rotation + 15 })}
                >
                  <RotateCw size={16} /> Rotate 15°
                </button>
              </div>
              <button className="delete-button" type="button" onClick={() => deleteElement(selectedElement.id)}>
                <Trash2 size={16} /> Delete item
              </button>
            </>
          ) : (
            <div className="inspector-empty">
              <div className="inspector-empty-icon"><Sparkles size={20} /></div>
              <h2>A little space for details</h2>
              <p>Select anything on your board to edit its words, color, and layers.</p>
              <div className="inspector-separator" />
              <div className="quick-add-title">QUICK ADD</div>
              <button className="quick-add-button" type="button" onClick={() => addText('sticky')}>
                <span className="quick-add-sticky">✎</span>
                <span><strong>Dream note</strong><small>A place for your intentions</small></span>
              </button>
              <button className="quick-add-button" type="button" onClick={() => addEmoji('✨')}>
                <span className="quick-add-emoji">✨</span>
                <span><strong>A little sparkle</strong><small>Because your board needs magic</small></span>
              </button>
              {elements.length > 0 && (
                <button className="clear-button" type="button" onClick={clearCanvas}>
                  <Trash2 size={14} /> Clear the whole canvas
                </button>
              )}
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

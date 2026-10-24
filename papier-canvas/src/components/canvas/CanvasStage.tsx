'use client';

import {
  ArrowDownToLine,
  ArrowUpToLine,
  CalendarDays,
  FileImage,
  ImagePlus,
  Lock,
  LockKeyholeOpen,
  MousePointer2,
  Printer,
  RotateCw,
  Sparkles,
  StickyNote,
  Trash2,
  Type,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import Konva from 'konva';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type {
  ChangeEvent,
  FormEvent,
  PointerEvent as ReactPointerEvent,
  WheelEvent as ReactWheelEvent,
} from 'react';
import { Circle, Group, Image as KonvaImage, Layer, Line as KonvaLine, Rect, Stage, Text as KonvaText, Transformer } from 'react-konva';
import useImage from 'use-image';
import { useCanvasStore } from '@/store/useCanvasStore';
import {
  CANVAS_DIMENSIONS,
  CanvasElement,
  CalendarElement,
  ElementTransform,
  NewCanvasElement,
  PresetDimension,
  TapeStyle,
  TextCanvasElement,
} from '@/types/canvas';

const EMOJIS = ['✨', '💖', '🌷', '🦋', '🌙', '☀️', '🍓', '🍋', '🌈', '☁️', '🪩', '🧿', '🕯️', '📚', '🧸', '💌', '🌿', '⭐'];
const TWEMOJI_BASE_URL = 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg';
const STICKY_COLORS = [
  { color: '#FFE7A3', name: 'Butter yellow' },
  { color: '#FFD8D2', name: 'Petal pink' },
  { color: '#D9EBDD', name: 'Sage green' },
  { color: '#DDE8FF', name: 'Powder blue' },
  { color: '#E9DDF7', name: 'Lavender' },
  { color: '#FFF1C8', name: 'Vanilla cream' },
  { color: '#F5C6D6', name: 'Rose' },
  { color: '#CDEBE7', name: 'Sea glass' },
  { color: '#F7D7AE', name: 'Peach' },
  { color: '#D8D0F0', name: 'Lilac' },
  { color: '#E5E7B7', name: 'Pistachio' },
  { color: '#F5F0E8', name: 'Warm paper' },
];
const TAPE_OPTIONS: { style: TapeStyle; label: string; color: string }[] = [
  { style: 'daisy', label: 'Daisy garden', color: '#F7D98C' },
  { style: 'dots', label: 'Berry dots', color: '#E99BB3' },
  { style: 'stripes', label: 'Candy stripes', color: '#B5C6E8' },
  { style: 'gingham', label: 'Picnic check', color: '#A9C9A4' },
  { style: 'stars', label: 'Golden stars', color: '#D9B66F' },
];
const PAPER_COLOR = '#fffefa';

function getTapeSvg(style: TapeStyle, color: string) {
  const motifs: Record<TapeStyle, string> = {
    daisy: `<g fill="#fff9e9"><circle cx="10" cy="5" r="3"/><circle cx="17" cy="12" r="3"/><circle cx="10" cy="19" r="3"/><circle cx="3" cy="12" r="3"/><circle cx="34" cy="5" r="3"/><circle cx="41" cy="12" r="3"/><circle cx="34" cy="19" r="3"/><circle cx="27" cy="12" r="3"/></g><g fill="#d9955c"><circle cx="10" cy="12" r="2.2"/><circle cx="34" cy="12" r="2.2"/></g>`,
    dots: `<g fill="#fff8ef"><circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><circle cx="30" cy="6" r="2"/><circle cx="42" cy="18" r="2"/></g>`,
    stripes: `<path d="M-8 0h7L-15 24h-7zm16 0h7L0 24h-7zm16 0h7L16 24h-7zm16 0h7L32 24h-7zm16 0h7L48 24h-7z" fill="#fff8ef" fill-opacity=".9"/>`,
    gingham: `<path d="M0 0h12v12H0zm24 0h12v12H24zM12 12h12v12H12zm36 0h12v12H48z" fill="#fff8ef" fill-opacity=".65"/><path d="M0 8h48M8 0v24M32 0v24" stroke="#fff8ef" stroke-opacity=".72" stroke-width="3"/>`,
    stars: `<path d="m8 3 2.2 5 5.3.4-4 3.5 1.2 5.1L8 14.2 3.3 17l1.2-5.1-4-3.5L5.8 8 8 3zm27 4 1.6 3.5 3.7.3-2.8 2.4.9 3.6-3.4-1.9-3.3 1.9.8-3.6-2.8-2.4 3.8-.3L35 7z" fill="#fff8ef"/>`,
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="24" viewBox="0 0 48 24"><defs><pattern id="t" width="48" height="24" patternUnits="userSpaceOnUse"><rect width="48" height="24" fill="${color}"/>${motifs[style]}</pattern></defs><rect width="48" height="24" fill="url(#t)"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function getTwemojiUrl(emoji: string) {
  const codePoints = Array.from(emoji)
    .map((character) => character.codePointAt(0)?.toString(16))
    .filter((codePoint) => codePoint && codePoint !== 'fe0f');
  return `${TWEMOJI_BASE_URL}/${codePoints.join('-')}.svg`;
}

function googleCalendarUrl(event: Pick<CalendarElement, 'title' | 'startAt' | 'endAt' | 'details' | 'timeZone'>) {
  const toGoogleDate = (value: string) => {
    const date = new Date(value);
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: event.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const part = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((datePart) => datePart.type === type)?.value ?? '00';
    return `${part('year')}${part('month')}${part('day')}T${part('hour')}${part('minute')}${part('second')}`;
  };
  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', event.title);
  url.searchParams.set('dates', `${toGoogleDate(event.startAt)}/${toGoogleDate(event.endAt)}`);
  url.searchParams.set('details', event.details);
  url.searchParams.set('ctz', event.timeZone);
  return url.toString();
}

function toLocalDateTimeInput(date: Date) {
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function angleDifference(current: number, start: number) {
  let difference = current - start;
  if (difference > Math.PI) difference -= Math.PI * 2;
  if (difference < -Math.PI) difference += Math.PI * 2;
  return difference;
}

function isTextElement(element: CanvasElement): element is TextCanvasElement {
  return element.type === 'text' || element.type === 'note' || element.type === 'sticky';
}

function EmojiSticker({
  element,
  selected,
  selectedIds,
  scale,
  onSelect,
  onChange,
  onMoveSelection,
}: {
  element: Extract<CanvasElement, { type: 'sticker' }>;
  selected: boolean;
  selectedIds: string[];
  scale: number;
  onSelect: () => void;
  onChange: (attrs: ElementTransform) => void;
  onMoveSelection: (ids: string[], dx: number, dy: number) => void;
}) {
  const stickerRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<{
    pointerId: number;
    mode: 'drag' | 'resize' | 'rotate';
    startClientX: number;
    startClientY: number;
    lastClientX: number;
    lastClientY: number;
    startWidth: number;
    startHeight: number;
    startRotation: number;
    startAngle: number;
    centerClientX: number;
    centerClientY: number;
  } | null>(null);

  const startGesture = (
    event: ReactPointerEvent<HTMLElement>,
    mode: 'drag' | 'resize' | 'rotate',
  ) => {
    event.preventDefault();
    event.stopPropagation();
    onSelect();
    if (element.isLocked) return;
    const bounds = stickerRef.current?.getBoundingClientRect();
    const centerClientX = bounds ? bounds.left + bounds.width / 2 : event.clientX;
    const centerClientY = bounds ? bounds.top + bounds.height / 2 : event.clientY;
    gestureRef.current = {
      pointerId: event.pointerId,
      mode,
      startClientX: event.clientX,
      startClientY: event.clientY,
      lastClientX: event.clientX,
      lastClientY: event.clientY,
      startWidth: element.width,
      startHeight: element.height,
      startRotation: element.rotation,
      startAngle: Math.atan2(event.clientY - centerClientY, event.clientX - centerClientX),
      centerClientX,
      centerClientY,
    };
    stickerRef.current?.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    if (gesture.mode === 'drag') {
      const dx = (event.clientX - gesture.lastClientX) / scale;
      const dy = (event.clientY - gesture.lastClientY) / scale;
      if (selectedIds.length > 1 && selectedIds.includes(element.id)) {
        onMoveSelection(selectedIds, dx, dy);
      } else {
        onChange({ x: element.x + dx, y: element.y + dy });
      }
      gesture.lastClientX = event.clientX;
      gesture.lastClientY = event.clientY;
    } else if (gesture.mode === 'resize') {
      onChange({
        width: Math.max(36, gesture.startWidth + (event.clientX - gesture.startClientX) / scale),
        height: Math.max(36, gesture.startHeight + (event.clientY - gesture.startClientY) / scale),
      });
    } else {
      const angle = Math.atan2(
        event.clientY - gesture.centerClientY,
        event.clientX - gesture.centerClientX,
      );
      onChange({
        rotation: gesture.startRotation + (angleDifference(angle, gesture.startAngle) * 180) / Math.PI,
      });
    }
  };

  const finishGesture = (event: ReactPointerEvent<HTMLElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="twemoji-sticker-image"
        src={element.src}
        alt=""
        draggable={false}
      />
      {selected && !element.isLocked && (
        <button
          className="sticker-rotate-handle"
          type="button"
          aria-label="Rotate sticker"
          onPointerDown={(event) => startGesture(event, 'rotate')}
        >
          <RotateCw size={11} />
        </button>
      )}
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
  selectedIds,
  onSelect,
  onChange,
  onMoveSelection,
}: {
  element: CanvasElement;
  selected: boolean;
  selectedIds: string[];
  onSelect: () => void;
  onChange: (attrs: ElementTransform) => void;
  onMoveSelection: (ids: string[], dx: number, dy: number) => void;
}) {
  const imageSource =
    element.type === 'image'
      ? element.src
      : element.type === 'tape'
        ? getTapeSvg(element.tapeStyle, element.color)
        : '';
  const [image] = useImage(imageSource);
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
    const dx = event.target.x() - element.x;
    const dy = event.target.y() - element.y;
    if (selectedIds.length > 1 && selectedIds.includes(element.id)) {
      onMoveSelection(selectedIds, dx, dy);
    } else {
      onChange({ x: event.target.x(), y: event.target.y() });
    }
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
      {element.type === 'tape' && (
        <Rect
          ref={(node) => { nodeRef.current = node; }}
          x={element.x}
          y={element.y}
          width={element.width}
          height={element.height}
          fillPatternImage={image}
          fillPatternRepeat="repeat"
          fillPatternScaleX={1}
          fillPatternScaleY={1}
          opacity={element.opacity}
          rotation={element.rotation}
          draggable={!element.isLocked}
          onClick={onSelect}
          onTap={onSelect}
          onDragEnd={handleDragEnd}
          onTransformEnd={handleTransformEnd}
        />
      )}
      {element.type === 'note' && (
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
            fill="#fffdf8"
            stroke="#e8e0d4"
            strokeWidth={1}
            cornerRadius={3}
            shadowColor="#534b3d"
            shadowBlur={8}
            shadowOpacity={0.13}
            shadowOffsetY={3}
          />
          {Array.from({ length: Math.floor((element.height - 30) / 25) }, (_, index) => (
            <KonvaLine
              key={index}
              points={[12, 38 + index * 25, element.width - 10, 38 + index * 25]}
              stroke="#dce5e8"
              strokeWidth={1}
              listening={false}
            />
          ))}
          <KonvaLine
            points={[31, 8, 31, element.height - 8]}
            stroke="#e8b8ae"
            strokeWidth={1}
            listening={false}
          />
          <KonvaText
            x={42}
            y={12}
            width={element.width - 54}
            height={element.height - 24}
            text={element.text}
            fontSize={element.fontSize}
            fontFamily={element.fontFamily}
            fill={element.fill}
            lineHeight={1.3}
            wrap="word"
          />
        </Group>
      )}
      {element.type === 'text' && (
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
            stroke="#ffffff"
            strokeWidth={1}
            shadowColor="#534b3d"
            shadowBlur={8}
            shadowOpacity={0.16}
            shadowOffsetY={4}
          />
          <Rect
            x={5}
            y={5}
            width={element.width - 10}
            height={element.height - 10}
            cornerRadius={2}
            stroke="#ffffff"
            strokeWidth={1}
            opacity={0.55}
            listening={false}
          />
          <Circle
            x={element.width / 2}
            y={11}
            radius={5}
            fill="#b87059"
            shadowColor="#534b3d"
            shadowBlur={2}
            shadowOpacity={0.2}
            shadowOffsetY={1}
            listening={false}
          />
          <Circle
            x={element.width / 2 - 1.5}
            y={9.5}
            radius={1.5}
            fill="#fffefa"
            opacity={0.8}
            listening={false}
          />
          <KonvaText
            x={16}
            y={25}
            width={element.width - 32}
            height={element.height - 41}
            text={element.text}
            fontSize={element.fontSize}
            fontFamily={element.fontFamily}
            fill="#51483d"
            lineHeight={1.3}
            wrap="word"
          />
          <KonvaLine
            points={[
              element.width - 22, element.height,
              element.width, element.height - 22,
              element.width, element.height,
            ]}
            closed
            fill="#ffffff"
            opacity={0.38}
            stroke="#ffffff"
            strokeWidth={1}
            listening={false}
          />
        </Group>
      )}
      {element.type === 'calendar' && (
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
            fill="#fffefa"
            stroke="#e7d8cc"
            strokeWidth={1}
            cornerRadius={8}
            shadowColor="#534b3d"
            shadowBlur={9}
            shadowOpacity={0.12}
            shadowOffsetY={3}
          />
          <Rect width={element.width} height={32} fill="#f4e9e3" cornerRadius={[8, 8, 0, 0]} />
          <KonvaText
            x={14}
            y={10}
            width={element.width - 28}
            text="DATE TO REMEMBER"
            fontSize={9}
            fontFamily="Arial, sans-serif"
            fill="#9b6752"
            letterSpacing={1}
          />
          <KonvaText
            x={14}
            y={48}
            width={element.width - 28}
            height={42}
            text={element.title}
            fontSize={18}
            fontFamily="Georgia, serif"
            fill="#403a34"
            wrap="word"
          />
          <KonvaText
            x={14}
            y={98}
            width={element.width - 28}
            height={34}
            text={new Intl.DateTimeFormat(undefined, {
              dateStyle: 'medium',
              timeStyle: 'short',
              timeZone: element.timeZone,
            }).format(new Date(element.startAt))}
            fontSize={11}
            fontFamily="Arial, sans-serif"
            fill="#8d8176"
            wrap="word"
          />
        </Group>
      )}
      {selected && (
        <Transformer
          ref={transformerRef}
          name="selection-transformer"
          keepRatio={element.type === 'image' || element.type === 'tape'}
          rotateEnabled={!element.isLocked}
          rotateAnchorOffset={36}
          rotateLineVisible
          anchorSize={10}
          anchorStroke="#2787d8"
          anchorFill="#fffefa"
          anchorStrokeWidth={1.5}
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
    width: type === 'text' ? 270 : type === 'note' ? 250 : 230,
    height: type === 'text' ? 100 : type === 'note' ? 200 : 190,
    rotation: 0,
    fontSize: type === 'text' ? 28 : type === 'note' ? 16 : 19,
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
  const selectedIds = useCanvasStore((state) => state.selectedIds);
  const selectElement = useCanvasStore((state) => state.selectElement);
  const selectElements = useCanvasStore((state) => state.selectElements);
  const addElement = useCanvasStore((state) => state.addElement);
  const updateElement = useCanvasStore((state) => state.updateElement);
  const updateTextElement = useCanvasStore((state) => state.updateTextElement);
  const deleteElement = useCanvasStore((state) => state.deleteElement);
  const deleteElements = useCanvasStore((state) => state.deleteElements);
  const moveElements = useCanvasStore((state) => state.moveElements);
  const clearCanvas = useCanvasStore((state) => state.clearCanvas);
  const bringToFront = useCanvasStore((state) => state.bringToFront);
  const sendToBack = useCanvasStore((state) => state.sendToBack);
  const dimension = CANVAS_DIMENSIONS[preset];
  const canvasAreaRef = useRef<HTMLDivElement>(null);
  const canvasFrameRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const marqueeStartRef = useRef<{ x: number; y: number } | null>(null);
  const wheelZoomAnchorRef = useRef<{
    pointerX: number;
    pointerY: number;
    canvasX: number;
    canvasY: number;
  } | null>(null);
  const [fitScale, setFitScale] = useState(1);
  const [zoom, setZoom] = useState(1);
  const scale = fitScale * zoom;
  const [notice, setNotice] = useState('');
  const [selectionToolActive, setSelectionToolActive] = useState(true);
  const [marquee, setMarquee] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [calendarDialogOpen, setCalendarDialogOpen] = useState(false);
  const [calendarTitle, setCalendarTitle] = useState('');
  const [calendarStart, setCalendarStart] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    date.setHours(9, 0, 0, 0);
    return toLocalDateTimeInput(date);
  });
  const [calendarDetails, setCalendarDetails] = useState('');

  const selectedElement = elements.find((element) => element.id === selectedId);
  const sortedElements = [...elements].sort((a, b) => a.zIndex - b.zIndex);

  useEffect(() => {
    const container = canvasAreaRef.current;
    if (!container) return;
    const resize = () => {
      const bounds = container.getBoundingClientRect();
      const availableWidth = Math.max(1, bounds.width - 48);
      const availableHeight = Math.max(1, bounds.height - 90);
      setFitScale(Math.min(1, availableWidth / dimension.width, availableHeight / dimension.height));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    return () => observer.disconnect();
  }, [dimension.height, dimension.width]);

  useEffect(() => {
    const anchor = wheelZoomAnchorRef.current;
    const area = canvasAreaRef.current;
    const frame = canvasFrameRef.current;
    if (!anchor || !area || !frame) return;

    wheelZoomAnchorRef.current = null;
    const frameRect = frame.getBoundingClientRect();
    const areaRect = area.getBoundingClientRect();
    area.scrollLeft =
      frameRect.left - areaRect.left - area.clientLeft + area.scrollLeft + anchor.canvasX * scale - anchor.pointerX;
    area.scrollTop =
      frameRect.top - areaRect.top - area.clientTop + area.scrollTop + anchor.canvasY * scale - anchor.pointerY;
  }, [scale]);

  const handleCanvasWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const area = canvasAreaRef.current;
    const frame = canvasFrameRef.current;
    if (!area || !frame || scale <= 0) return;

    const areaRect = area.getBoundingClientRect();
    const frameRect = frame.getBoundingClientRect();
    const pointerX = event.clientX - areaRect.left - area.clientLeft;
    const pointerY = event.clientY - areaRect.top - area.clientTop;
    const nextZoom = Math.min(5, Math.max(0.25, zoom * (event.deltaY < 0 ? 1.1 : 1 / 1.1)));
    if (nextZoom === zoom) return;

    wheelZoomAnchorRef.current = {
      pointerX,
      pointerY,
      canvasX: (event.clientX - frameRect.left) / scale,
      canvasY: (event.clientY - frameRect.top) / scale,
    };
    setZoom(nextZoom);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      ) {
        return;
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedIds.length > 0) {
        event.preventDefault();
        if (selectedIds.length > 1) deleteElements(selectedIds);
        else if (selectedId) deleteElement(selectedId);
      } else if (event.key === 'Escape') {
        selectElement(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteElement, deleteElements, selectElement, selectedId, selectedIds]);

  const handleStagePointerDown = (
    event: Konva.KonvaEventObject<MouseEvent | TouchEvent>,
  ) => {
    const stage = event.target.getStage();
    if (!stage || (event.target !== stage && event.target.name() !== 'bg-paper')) return;
    const position = stage.getPointerPosition();
    if (!position || !selectionToolActive) {
      selectElement(null);
      return;
    }
    marqueeStartRef.current = position;
    setMarquee({ x: position.x, y: position.y, width: 0, height: 0 });
  };

  const handleStagePointerMove = (event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    const start = marqueeStartRef.current;
    const position = event.target.getStage()?.getPointerPosition();
    if (!start || !position) return;
    setMarquee({
      x: Math.min(start.x, position.x),
      y: Math.min(start.y, position.y),
      width: Math.abs(position.x - start.x),
      height: Math.abs(position.y - start.y),
    });
  };

  const handleStagePointerUp = (event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    const start = marqueeStartRef.current;
    const position = event.target.getStage()?.getPointerPosition();
    if (!start || !position) return;
    marqueeStartRef.current = null;
    setMarquee(null);
    const x = Math.min(start.x, position.x);
    const y = Math.min(start.y, position.y);
    const width = Math.abs(position.x - start.x);
    const height = Math.abs(position.y - start.y);
    if (width < 5 && height < 5) {
      selectElement(null);
      return;
    }
    const selected = elements
      .filter((element) =>
        element.x <= x + width &&
        element.x + element.width >= x &&
        element.y <= y + height &&
        element.y + element.height >= y,
      )
      .map((element) => element.id);
    selectElements(selected);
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
        type === 'sticky' ? STICKY_COLORS[elements.length % STICKY_COLORS.length].color : '#51483d',
      ),
    );
  };

  const addEmoji = (emoji: string) => {
    const stagger = (elements.length % 6) * 22;
    addElement({
      type: 'sticker',
      emoji,
      src: getTwemojiUrl(emoji),
      x: dimension.width / 2 - 38 + stagger,
      y: dimension.height / 2 - 38 + stagger,
      width: 76,
      height: 76,
      rotation: 0,
    });
  };

  const addTape = (style: TapeStyle, color: string) => {
    const stagger = (elements.length % 5) * 14;
    addElement({
      type: 'tape',
      tapeStyle: style,
      color,
      x: Math.max(0, dimension.width / 2 - 70 + stagger),
      y: Math.max(0, dimension.height / 2 - 14 + stagger),
      width: 140,
      height: 28,
      rotation: -4,
      opacity: 0.72,
    });
  };

  const handleCalendarSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const start = new Date(calendarStart);
    if (!calendarTitle.trim() || Number.isNaN(start.getTime())) {
      setNotice('Enter an event title and a valid date and time.');
      return;
    }
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const stagger = (elements.length % 5) * 18;
    addElement({
      type: 'calendar',
      title: calendarTitle.trim(),
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      details: calendarDetails.trim(),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      x: (dimension.width - 270) / 2 + stagger,
      y: (dimension.height - 150) / 2 + stagger,
      width: 270,
      height: 150,
      rotation: 0,
    });
    setCalendarDialogOpen(false);
    setCalendarTitle('');
    setCalendarDetails('');
  };

  const addSelectedDateToCalendar = () => {
    if (!selectedElement || selectedElement.type !== 'calendar') return;
    const popup = window.open(googleCalendarUrl(selectedElement), '_blank');
    if (!popup) setNotice('Allow pop-ups for this site to open Google Calendar.');
    else popup.opener = null;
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
    const printStickerImages: HTMLImageElement[] = [];
    const image = printWindow.document.createElement('img');
    image.alt = 'Printable vision board';
    image.style.width = '100%';
    image.style.height = '100%';
    image.style.display = 'block';
    printBoard.append(image);
    for (const sticker of sortedElements) {
      if (sticker.type !== 'sticker') continue;
      const stickerNode = printWindow.document.createElement('div');
      Object.assign(stickerNode.style, {
        position: 'absolute',
        left: `${sticker.x}px`,
        top: `${sticker.y}px`,
        width: `${sticker.width}px`,
        height: `${sticker.height}px`,
        transform: `rotate(${sticker.rotation}deg)`,
        pointerEvents: 'none',
      });
      const stickerImage = printWindow.document.createElement('img');
      stickerImage.src = sticker.src;
      stickerImage.alt = sticker.emoji;
      Object.assign(stickerImage.style, {
        width: '100%',
        height: '100%',
        objectFit: 'contain',
      });
      printStickerImages.push(stickerImage);
      stickerNode.append(stickerImage);
      printBoard.append(stickerNode);
    }
    image.onload = async () => {
      await Promise.all(printStickerImages.map((stickerImage) => stickerImage.decode().catch(() => undefined)));
      printWindow.requestAnimationFrame(() => printWindow.print());
    };
    image.onerror = () => {
      printWindow.close();
      setNotice('Could not prepare the canvas for printing.');
    };
    const style = printWindow.document.createElement('style');
    const pageWidth = dimension.printWidthIn ? `${dimension.printWidthIn}in` : `${dimension.width}px`;
    const pageHeight = dimension.printHeightIn ? `${dimension.printHeightIn}in` : `${dimension.height}px`;
    style.textContent = `@page { size: ${pageWidth} ${pageHeight}; margin: 0; } html, body { margin: 0; padding: 0; width: ${pageWidth}; height: ${pageHeight}; overflow: hidden; }`;
    printWindow.document.head.append(style);
    printWindow.document.body.replaceChildren(printBoard);
    const selectionTransformers = stage.find('.selection-transformer');
    try {
      selectionTransformers.forEach((transformer) => transformer.hide());
      image.src = stage.toDataURL({
        pixelRatio: dimension.printWidthIn ? 1 : 3,
        mimeType: 'image/png',
      });
      selectionTransformers.forEach((transformer) => transformer.show());
      stage.batchDraw();
      setNotice('');
    } catch {
      selectionTransformers.forEach((transformer) => transformer.show());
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
          <button
            className={`tool-button${selectionToolActive ? ' tool-active' : ''}`}
            type="button"
            onClick={() => setSelectionToolActive(true)}
            aria-pressed={selectionToolActive}
            title="Drag across the canvas to select multiple items"
          >
            <MousePointer2 size={18} />
            <span>Select area</span>
          </button>
          <button className="tool-button" type="button" onClick={() => imageInputRef.current?.click()}>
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
          <button className="tool-button" type="button" onClick={() => setCalendarDialogOpen(true)}>
            <CalendarDays size={18} />
            <span>Add a date</span>
          </button>
          <div className="sidebar-rule" />
          <div className="sidebar-heading">STICKERS</div>
          <div className="emoji-grid" aria-label="Twemoji stickers">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                className="emoji-button"
                type="button"
                onClick={() => addEmoji(emoji)}
                aria-label={`Add ${emoji} sticker`}
                title={`Add ${emoji}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="emoji-option-image" src={getTwemojiUrl(emoji)} alt="" />
              </button>
            ))}
          </div>
          <a
            className="sticker-attribution"
            href="https://github.com/twitter/twemoji/blob/master/LICENSE-GRAPHICS"
            target="_blank"
            rel="noreferrer"
          >
            Sticker artwork by Twemoji
          </a>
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
          <div className="canvas-area" ref={canvasAreaRef} onWheel={handleCanvasWheel}>
            <div
              ref={canvasFrameRef}
              className={`canvas-frame${selectionToolActive ? ' selection-tool-active' : ''}`}
              style={{ width: dimension.width * scale, height: dimension.height * scale }}
            >
              <div className="canvas-stage-viewport">
                <Stage
                  ref={stageRef}
                  width={dimension.width}
                  height={dimension.height}
                  style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}
                  onMouseDown={handleStagePointerDown}
                  onMouseMove={handleStagePointerMove}
                  onMouseUp={handleStagePointerUp}
                  onTouchStart={handleStagePointerDown}
                  onTouchMove={handleStagePointerMove}
                  onTouchEnd={handleStagePointerUp}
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
                        selected={selectedIds.includes(element.id)}
                        selectedIds={selectedIds}
                        onSelect={() => selectElement(element.id)}
                        onChange={(attrs) => updateElement(element.id, attrs)}
                        onMoveSelection={moveElements}
                      />
                    ))}
                    {marquee && (
                      <Rect
                        name="selection-marquee"
                        x={marquee.x}
                        y={marquee.y}
                        width={marquee.width}
                        height={marquee.height}
                        fill="#78bafa30"
                        stroke="#2787d8"
                        strokeWidth={1}
                        dash={[5, 4]}
                        listening={false}
                      />
                    )}
                  </Layer>
                </Stage>
              </div>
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
                      selected={selectedIds.includes(element.id)}
                      selectedIds={selectedIds}
                      scale={scale}
                      onSelect={() => selectElement(element.id)}
                      onChange={(attrs) => updateElement(element.id, attrs)}
                      onMoveSelection={moveElements}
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
            <div className="zoom-controls" aria-label="Canvas zoom controls">
              <button
                className="zoom-button"
                type="button"
                onClick={() => setZoom((current) => Math.max(0.25, current / 1.2))}
                aria-label="Zoom out"
                title="Zoom out"
                disabled={zoom <= 0.25}
              >
                <ZoomOut size={14} />
              </button>
              <input
                className="zoom-slider"
                type="range"
                min="25"
                max="500"
                step="25"
                value={Math.round(zoom * 100)}
                onChange={(event) => setZoom(Number(event.currentTarget.value) / 100)}
                aria-label="Canvas zoom"
              />
              <span className="zoom-value">{Math.round(zoom * 100)}%</span>
              <button
                className="zoom-button"
                type="button"
                onClick={() => setZoom((current) => Math.min(5, current * 1.2))}
                aria-label="Zoom in"
                title="Zoom in"
                disabled={zoom >= 5}
              >
                <ZoomIn size={14} />
              </button>
              <button
                className="zoom-fit-button"
                type="button"
                onClick={() => setZoom(1)}
                disabled={zoom === 1}
                title="Fit canvas to workspace"
              >
                Fit
              </button>
            </div>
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
                  <h2>{selectedIds.length > 1 ? `${selectedIds.length} items selected` : selectedElement.type === 'calendar' ? 'Date reminder' : selectedElement.type === 'sticky' ? 'Sticky note' : selectedElement.type === 'sticker' ? 'Emoji sticker' : selectedElement.type === 'image' ? 'Photo' : selectedElement.type === 'note' ? 'Note' : selectedElement.type === 'tape' ? 'Washi tape' : 'Text'}</h2>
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
                              key={color.color}
                              className={`color-swatch${selectedText.fill === color.color ? ' active' : ''}`}
                              style={{ backgroundColor: color.color }}
                            type="button"
                              onClick={() => updateTextElement(selectedText.id, { fill: color.color })}
                              aria-label={`Set sticky note color to ${color.name}`}
                              aria-pressed={selectedText.fill === color.color}
                            />
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}

              {selectedElement.type === 'tape' && (
                <>
                  <label className="field-label" htmlFor="tape-opacity">TAPE OPACITY</label>
                  <div className="size-control">
                    <input
                      id="tape-opacity"
                      type="range"
                      min="20"
                      max="100"
                      value={Math.round(selectedElement.opacity * 100)}
                      onChange={(event) =>
                        updateElement(selectedElement.id, { opacity: Number(event.target.value) / 100 })
                      }
                    />
                    <span>{Math.round(selectedElement.opacity * 100)}%</span>
                  </div>
                  <p className="inspector-copy">Resize the tape sideways to repeat its pattern.</p>
                </>
              )}

              {selectedElement.type === 'image' && (
                <p className="inspector-copy">Your photo is ready to move, resize, and rotate on the page.</p>
              )}
              {selectedElement.type === 'sticker' && (
                <p className="inspector-copy">A little reminder to keep dreaming. Drag it anywhere on your board.</p>
              )}
              {selectedElement.type === 'calendar' && (
                <>
                  <p className="inspector-copy">
                    {new Intl.DateTimeFormat(undefined, {
                      dateStyle: 'full',
                      timeStyle: 'short',
                      timeZone: selectedElement.timeZone,
                    }).format(new Date(selectedElement.startAt))}
                    {selectedElement.details ? ` · ${selectedElement.details}` : ''}
                  </p>
                  <button className="calendar-link-button" type="button" onClick={addSelectedDateToCalendar}>
                    <CalendarDays size={16} /> Add to Google Calendar
                  </button>
                </>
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
              {selectedIds.length > 1 ? (
                <button className="delete-button" type="button" onClick={() => deleteElements(selectedIds)}>
                  <Trash2 size={16} /> Delete selected items
                </button>
              ) : (
                <button className="delete-button" type="button" onClick={() => deleteElement(selectedElement.id)}>
                  <Trash2 size={16} /> Delete item
                </button>
              )}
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
              <div className="inspector-separator tape-separator" />
              <div className="quick-add-title">WASHI TAPE</div>
              <div className="tape-options" aria-label="Decorative washi tape">
                {TAPE_OPTIONS.map((tape) => (
                  <button
                    key={tape.style}
                    className="tape-option"
                    type="button"
                    onClick={() => addTape(tape.style, tape.color)}
                    aria-label={`Add ${tape.label} washi tape`}
                    title={`Add ${tape.label}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="tape-option-preview" src={getTapeSvg(tape.style, tape.color)} alt="" />
                    <span>{tape.label}</span>
                  </button>
                ))}
              </div>
              {elements.length > 0 && (
                <button className="clear-button" type="button" onClick={clearCanvas}>
                  <Trash2 size={14} /> Clear the whole canvas
                </button>
              )}
            </div>
          )}
        </aside>
      </div>
      {calendarDialogOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setCalendarDialogOpen(false);
        }}>
          <form className="calendar-modal" onSubmit={handleCalendarSubmit}>
            <div className="calendar-modal-heading">
              <div className="inspector-empty-icon"><CalendarDays size={20} /></div>
              <button className="icon-button" type="button" onClick={() => setCalendarDialogOpen(false)} aria-label="Close date dialog">
                <X size={17} />
              </button>
            </div>
            <p className="eyebrow">MAKE A LITTLE PLAN</p>
            <h2>Add a date to remember</h2>
            <label className="field-label" htmlFor="calendar-title">EVENT</label>
            <input
              id="calendar-title"
              className="calendar-input"
              value={calendarTitle}
              onChange={(event) => setCalendarTitle(event.target.value)}
              placeholder="Coffee with a friend"
              required
              maxLength={120}
            />
            <label className="field-label" htmlFor="calendar-start">DATE & TIME</label>
            <input
              id="calendar-start"
              className="calendar-input"
              type="datetime-local"
              value={calendarStart}
              onChange={(event) => setCalendarStart(event.target.value)}
              required
            />
            <label className="field-label" htmlFor="calendar-details">A NOTE (OPTIONAL)</label>
            <textarea
              id="calendar-details"
              className="text-editor"
              value={calendarDetails}
              onChange={(event) => setCalendarDetails(event.target.value)}
              placeholder="Add a reminder or a little context"
              rows={3}
              maxLength={500}
            />
            <div className="calendar-modal-actions">
              <button className="calendar-cancel-button" type="button" onClick={() => setCalendarDialogOpen(false)}>Cancel</button>
              <button className="print-button" type="submit"><CalendarDays size={15} /> Add date</button>
            </div>
            <p className="calendar-modal-footnote">You can add this reminder to Google Calendar from its canvas settings.</p>
          </form>
        </div>
      )}
    </main>
  );
}

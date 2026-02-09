'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Point2D, Cluster } from '@/lib/types';

const CLUSTER_COLORS = [
  '#3b82f6', // blue
  '#ef4444', // red
  '#22c55e', // green
  '#f59e0b', // amber
  '#a855f7', // purple
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#f97316', // orange
  '#84cc16', // lime
  '#6366f1', // indigo
  '#14b8a6', // teal
  '#e11d48', // rose
];

interface ClusterMapProps {
  points: Point2D[];
  clusters: Cluster[];
  onDocumentClick: (id: string) => void;
  documentTitles?: Record<string, string>;
}

export default function ClusterMap({
  points,
  clusters,
  onDocumentClick,
  documentTitles = {},
}: ClusterMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredPoint, setHoveredPoint] = useState<Point2D | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const isDragging = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });

  // Normalize points to canvas coordinates
  const normalizePoints = useCallback(
    (width: number, height: number) => {
      if (points.length === 0) return [];

      let minX = Infinity,
        maxX = -Infinity,
        minY = Infinity,
        maxY = -Infinity;

      for (let i = 0; i < points.length; i++) {
        if (points[i].x < minX) minX = points[i].x;
        if (points[i].x > maxX) maxX = points[i].x;
        if (points[i].y < minY) minY = points[i].y;
        if (points[i].y > maxY) maxY = points[i].y;
      }

      const rangeX = maxX - minX || 1;
      const rangeY = maxY - minY || 1;
      const padding = 40;

      return points.map((p) => ({
        ...p,
        canvasX: padding + ((p.x - minX) / rangeX) * (width - 2 * padding),
        canvasY: padding + ((p.y - minY) / rangeY) * (height - 2 * padding),
      }));
    },
    [points]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    // Clear
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, width, height);

    // Draw grid
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 0.5;
    const gridSize = 40 * transform.scale;
    const offsetX = transform.x % gridSize;
    const offsetY = transform.y % gridSize;

    for (let x = offsetX; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = offsetY; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    if (points.length === 0) {
      ctx.fillStyle = '#6b7280';
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No data points to display', width / 2, height / 2);
      ctx.fillText('Add documents and run clustering', width / 2, height / 2 + 24);
      return;
    }

    const normalized = normalizePoints(width, height);

    // Draw points
    for (let i = 0; i < normalized.length; i++) {
      const p = normalized[i];
      const cx = p.canvasX * transform.scale + transform.x;
      const cy = p.canvasY * transform.scale + transform.y;
      const color = CLUSTER_COLORS[p.clusterId % CLUSTER_COLORS.length];
      const radius = hoveredPoint?.documentId === p.documentId ? 8 : 5;

      // Glow
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
      ctx.fillStyle = color + '30';
      ctx.fill();

      // Point
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = color + '80';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }, [points, normalizePoints, transform, hoveredPoint]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const handleResize = () => draw();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  const getPointAtPosition = useCallback(
    (clientX: number, clientY: number): Point2D | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;

      const rect = canvas.getBoundingClientRect();
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      const width = rect.width;
      const height = rect.height;

      const normalized = normalizePoints(width, height);

      for (let i = 0; i < normalized.length; i++) {
        const p = normalized[i];
        const cx = p.canvasX * transform.scale + transform.x;
        const cy = p.canvasY * transform.scale + transform.y;
        const dx = mx - cx;
        const dy = my - cy;
        if (dx * dx + dy * dy < 100) {
          return points[i];
        }
      }
      return null;
    },
    [normalizePoints, transform, points]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (isDragging.current) {
        const dx = e.clientX - lastMouse.current.x;
        const dy = e.clientY - lastMouse.current.y;
        lastMouse.current = { x: e.clientX, y: e.clientY };
        setTransform((prev) => ({
          ...prev,
          x: prev.x + dx,
          y: prev.y + dy,
        }));
        return;
      }

      const point = getPointAtPosition(e.clientX, e.clientY);
      setHoveredPoint(point);

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        setTooltipPos({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
        canvas.style.cursor = point ? 'pointer' : 'grab';
      }
    },
    [getPointAtPosition]
  );

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    isDragging.current = true;
    lastMouse.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleMouseUp = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDragging.current) return;
      isDragging.current = false;

      // Check if it was a click (not a drag)
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      if (Math.abs(dx) < 3 && Math.abs(dy) < 3) {
        const point = getPointAtPosition(e.clientX, e.clientY);
        if (point) {
          onDocumentClick(point.documentId);
        }
      }
    },
    [getPointAtPosition, onDocumentClick]
  );

  const handleWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const scaleFactor = e.deltaY > 0 ? 0.9 : 1.1;
    setTransform((prev) => ({
      ...prev,
      scale: Math.max(0.2, Math.min(5, prev.scale * scaleFactor)),
    }));
  }, []);

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[300px]">
      <canvas
        ref={canvasRef}
        className="w-full h-full rounded-xl"
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          isDragging.current = false;
          setHoveredPoint(null);
        }}
        onWheel={handleWheel}
      />

      {/* Tooltip */}
      {hoveredPoint && (
        <div
          className="absolute pointer-events-none z-10 px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg shadow-lg text-sm text-gray-200 max-w-[200px] truncate"
          style={{
            left: tooltipPos.x + 12,
            top: tooltipPos.y - 30,
          }}
        >
          {documentTitles[hoveredPoint.documentId] || hoveredPoint.documentId}
        </div>
      )}

      {/* Legend */}
      {clusters.length > 0 && (
        <div className="absolute bottom-3 left-3 bg-gray-900/90 border border-gray-700 rounded-lg p-2 max-h-[150px] overflow-y-auto">
          <div className="text-xs text-gray-400 font-semibold mb-1">Clusters</div>
          {clusters.map((cluster) => (
            <div key={cluster.id} className="flex items-center gap-2 text-xs py-0.5">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{
                  backgroundColor: CLUSTER_COLORS[cluster.id % CLUSTER_COLORS.length],
                }}
              />
              <span className="text-gray-300 truncate">
                {cluster.label}
              </span>
              <span className="text-gray-500 ml-auto flex-shrink-0">
                ({cluster.documentIds.length})
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Controls hint */}
      <div className="absolute top-3 right-3 text-xs text-gray-500">
        Scroll to zoom, drag to pan
      </div>
    </div>
  );
}

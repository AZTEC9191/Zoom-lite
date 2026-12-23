import React, { useRef, useState, useEffect } from 'react';
import { Download, Eraser, Pencil, RotateCcw, Trash2 } from 'lucide-react';

const COLORS = ['#1D2433', '#0B5CFF', '#E02828', '#0D9448', '#F26D21', '#7C3AED'];

export function WhiteboardView({ notify }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const historyRef = useRef([]);

  const [color, setColor] = useState('#0B5CFF');
  const [size, setSize] = useState(3);
  const [isEraser, setIsEraser] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.max(600, rect.width);
    canvas.height = Math.max(420, rect.height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    historyRef.current = [canvas.toDataURL()];
  }, []);

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (e) => {
    drawingRef.current = true;
    const ctx = canvasRef.current.getContext('2d');
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const moveDraw = (e) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    const { x, y } = getCoords(e);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = isEraser ? '#FFFFFF' : color;
    ctx.lineWidth = isEraser ? size * 5 : size;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    historyRef.current.push(canvasRef.current.toDataURL());
    if (historyRef.current.length > 25) historyRef.current.shift();
  };

  const handleUndo = () => {
    if (historyRef.current.length <= 1) return;
    historyRef.current.pop();
    const img = new Image();
    img.onload = () => {
      const ctx = canvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = historyRef.current[historyRef.current.length - 1];
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    historyRef.current = [canvas.toDataURL()];
  };

  const handleDownload = () => {
    const anchor = document.createElement('a');
    anchor.download = `zoom-lite-whiteboard-${new Date().toISOString().slice(0, 10)}.png`;
    anchor.href = canvasRef.current.toDataURL('image/png');
    anchor.click();
    notify?.('Downloaded whiteboard PNG!', 'success');
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F4F6FA] overflow-hidden">
      {/* Toolbar */}
      <div className="px-5 py-3 bg-white border-b border-[#EAECF0] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-[16px] font-bold text-[#1D2433]">Whiteboard</h2>
          <div className="flex items-center gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setColor(c);
                  setIsEraser(false);
                }}
                className={`w-6 h-6 rounded-full border-2 transition-transform ${
                  !isEraser && color === c ? 'border-[#0B5CFF] scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
          <input
            type="range"
            min="2"
            max="10"
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            className="w-20 accent-[#0B5CFF]"
            title="Brush size"
          />
          <button
            type="button"
            onClick={() => setIsEraser(false)}
            className={`p-1.5 rounded-lg border ${
              !isEraser ? 'bg-blue-50 border-[#0B5CFF] text-[#0B5CFF]' : 'border-[#D0D5DD] text-[#475467]'
            }`}
            title="Pen"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsEraser(true)}
            className={`p-1.5 rounded-lg border ${
              isEraser ? 'bg-blue-50 border-[#0B5CFF] text-[#0B5CFF]' : 'border-[#D0D5DD] text-[#475467]'
            }`}
            title="Eraser"
          >
            <Eraser className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            className="px-3 py-1.5 rounded-lg border border-[#D0D5DD] hover:bg-gray-50 text-xs font-semibold text-[#344054] inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Undo
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="px-3 py-1.5 rounded-lg border border-[#D0D5DD] hover:bg-red-50 hover:text-red-600 text-xs font-semibold text-[#344054] inline-flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-3.5 py-1.5 rounded-lg bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Save PNG
          </button>
        </div>
      </div>

      {/* Drawing Canvas */}
      <div className="flex-1 p-4 overflow-hidden">
        <div className="w-full h-full rounded-2xl border border-[#D0D5DD] bg-white shadow-sm overflow-hidden">
          <canvas
            ref={canvasRef}
            onMouseDown={startDraw}
            onMouseMove={moveDraw}
            onMouseUp={endDraw}
            onMouseLeave={endDraw}
            onTouchStart={startDraw}
            onTouchMove={moveDraw}
            onTouchEnd={endDraw}
            className="w-full h-full cursor-crosshair touch-none block"
          />
        </div>
      </div>
    </div>
  );
}

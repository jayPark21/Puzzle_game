import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { Camera, RefreshCw, Eye, Trophy, Clock, Hash, Upload, Trash2 } from 'lucide-react';
import _ from 'lodash';
import confetti from 'canvas-confetti';

const GRID_OPTIONS = [3, 4, 5];

function App() {
  const [image, setImage] = useState(null);
  const [gridSize, setGridSize] = useState(3);
  const [tiles, setTiles] = useState([]);
  const [moves, setMoves] = useState(0);
  const [timer, setTimer] = useState(0);
  const [isGameActive, setIsGameActive] = useState(false);
  const [isWon, setIsWon] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const timerRef = useRef(null);

  // Initialize/Shuffle game
  const initGame = useCallback((img = image, size = gridSize) => {
    if (!img) return;

    // Create tiles: 0 to size*size - 1
    // Last tile (size*size - 1) is the empty one
    const initialTiles = Array.from({ length: size * size }, (_, i) => i);

    let shuffled = _.shuffle(initialTiles);

    // Ensure solvability
    while (!isSolvable(shuffled, size) || isCorrect(shuffled)) {
      shuffled = _.shuffle(initialTiles);
    }

    setTiles(shuffled);
    setMoves(0);
    setTimer(0);
    setIsGameActive(true);
    setIsWon(false);

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer(prev => prev + 1);
    }, 1000);
  }, [image, gridSize]);

  // Auto-init game when gridSize changes
  useEffect(() => {
    if (image) {
      initGame(image, gridSize);
    }
  }, [gridSize, image, initGame]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const onDrop = useCallback((acceptedFiles) => {
    console.log('Files dropped:', acceptedFiles);
    const file = acceptedFiles[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        console.log('File read success');
        setImage(reader.result);
        // Tiles will be initialized by the useEffect above
      };
      reader.onerror = (error) => {
        console.error('File reading error:', error);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false
  });

  const isSolvable = (arr, size) => {
    let inversions = 0;
    const blankIdx = arr.indexOf(size * size - 1);
    const blankRowFromBottom = size - Math.floor(blankIdx / size);

    const flatArr = arr.filter(t => t !== size * size - 1);
    for (let i = 0; i < flatArr.length; i++) {
      for (let j = i + 1; j < flatArr.length; j++) {
        if (flatArr[i] > flatArr[j]) inversions++;
      }
    }

    if (size % 2 !== 0) {
      return inversions % 2 === 0;
    } else {
      if (blankRowFromBottom % 2 === 0) {
        return inversions % 2 !== 0;
      } else {
        return inversions % 2 === 0;
      }
    }
  };

  const isCorrect = (arr) => {
    return arr.every((tile, i) => tile === i);
  };

  const handleTileClick = (index) => {
    if (!isGameActive || isWon) return;

    const emptyIndex = tiles.indexOf(gridSize * gridSize - 1);
    const row = Math.floor(index / gridSize);
    const col = index % gridSize;
    const emptyRow = Math.floor(emptyIndex / gridSize);
    const emptyCol = emptyIndex % gridSize;

    const isAdjacent =
      (Math.abs(row - emptyRow) === 1 && col === emptyCol) ||
      (Math.abs(col - emptyCol) === 1 && row === emptyRow);

    if (isAdjacent) {
      const newTiles = [...tiles];
      [newTiles[index], newTiles[emptyIndex]] = [newTiles[emptyIndex], newTiles[index]];
      setTiles(newTiles);
      setMoves(prev => prev + 1);

      if (isCorrect(newTiles)) {
        setIsWon(true);
        setIsGameActive(false);
        clearInterval(timerRef.current);
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#22c55e', '#ffffff', '#16a34a']
        });
      }
    }
  };

  const formatTime = (s) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-4xl mx-auto p-6 min-h-screen flex flex-col items-center justify-center">
      <header className="text-center mb-8">
        <h1 className="text-5xl font-extrabold tracking-tight mb-2 flex items-center justify-center gap-3">
          <span className="text-puzzle-primary bg-clip-text">ROBOT</span>
          <span className="text-white">PUZZLE</span>
        </h1>
        <p className="text-neutral-400">대표님만의 로봇 이미지를 올려서 퍼즐을 완성하세요! 😎</p>
      </header>

      {!image ? (
        <div
          {...getRootProps()}
          className={`w-full max-w-xl aspect-video border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all ${isDragActive ? 'border-puzzle-primary bg-puzzle-primary/10' : 'border-neutral-700 hover:border-neutral-500 hover:bg-neutral-800/50'
            }`}
        >
          <input {...getInputProps()} />
          <div className="p-4 rounded-full bg-neutral-800 mb-4">
            <Upload className="w-8 h-8 text-puzzle-primary" />
          </div>
          <p className="text-lg font-medium">이미지를 이리로 던져주세요!</p>
          <p className="text-sm text-neutral-500 mt-2">클릭해서 파일을 선택하셔도 됩니다 (충성!)</p>
        </div>
      ) : (
        <div className="w-full flex flex-col items-center gap-8">
          {/* Controls */}
          <div className="w-full glass rounded-2xl p-6 flex flex-wrap items-center justify-between gap-6 shadow-2xl">
            <div className="flex items-center gap-6">
              <div className="flex flex-col">
                <span className="text-xs text-neutral-500 uppercase tracking-widest font-bold mb-1">Grid Size</span>
                <div className="flex gap-2">
                  {[3, 4, 5].map(size => (
                    <button
                      key={size}
                      onClick={() => setGridSize(size)}
                      className={`px-4 py-2 rounded-lg font-bold transition-all border-2 ${gridSize === size
                          ? 'bg-puzzle-primary border-puzzle-primary text-black shadow-[0_0_15px_rgba(34,197,94,0.4)]'
                          : 'bg-neutral-800 border-transparent text-neutral-400 hover:border-neutral-700'
                        }`}
                    >
                      {size}x{size}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-8">
              <div className="flex flex-col items-center">
                <span className="text-xs text-neutral-500 uppercase tracking-widest font-bold mb-1 flex items-center gap-1">
                  <Hash className="w-3 h-3" /> Moves
                </span>
                <span className="text-2xl font-mono text-puzzle-primary">{moves}</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs text-neutral-500 uppercase tracking-widest font-bold mb-1 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Time
                </span>
                <span className="text-2xl font-mono text-puzzle-primary">{formatTime(timer)}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onMouseEnter={() => setShowHint(true)}
                onMouseLeave={() => setShowHint(false)}
                className="p-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors relative"
                title="Hint"
              >
                <Eye className="w-6 h-6" />
              </button>
              <button
                onClick={() => initGame()}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-puzzle-primary text-black font-bold hover:bg-puzzle-secondary transition-all transform active:scale-95"
              >
                <RefreshCw className={`w-5 h-5 ${isGameActive ? 'animate-spin-slow' : ''}`} />
                {isGameActive ? 'Restart' : 'Start Game'}
              </button>
              <button
                onClick={() => setImage(null)}
                className="p-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 transition-colors"
                title="Remove Image"
              >
                <Trash2 className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Puzzle Area */}
          <div className="relative group">
            {isWon && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm rounded-lg animate-in fade-in zoom-in duration-500">
                <Trophy className="w-20 h-20 text-yellow-400 mb-4 animate-bounce" />
                <h2 className="text-4xl font-black text-white mb-2">MISSION COMPLETE!</h2>
                <p className="text-neutral-300 mb-6 font-medium">역시 대표님은 천재십니다! 😎</p>
                <button
                  onClick={() => initGame()}
                  className="px-8 py-3 bg-puzzle-primary text-black font-bold rounded-xl hover:scale-105 transition-transform"
                >
                  Play Again
                </button>
              </div>
            )}

            <div
              className="puzzle-grid"
              style={{
                gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
                gridTemplateRows: `repeat(${gridSize}, 1fr)`,
                width: 'min(90vw, 500px)',
                height: 'min(90vw, 500px)',
                '--img-size': 'min(90vw, 500px)'
              }}
            >
              {tiles.length > 0 ? (
                tiles.map((tileValue, index) => {
                  const isEmpty = tileValue === gridSize * gridSize - 1;
                  const row = Math.floor(tileValue / gridSize);
                  const col = tileValue % gridSize;

                  return (
                    <div
                      key={index}
                      onClick={() => handleTileClick(index)}
                      className={`puzzle-tile aspect-square ${isEmpty ? 'empty' : ''}`}
                      style={{
                        backgroundImage: isEmpty ? 'none' : `url(${image})`,
                        backgroundPosition: `${(col / (gridSize - 1)) * 100}% ${(row / (gridSize - 1)) * 100}%`,
                      }}
                    />
                  );
                })
              ) : (
                <div
                  className="col-span-full row-span-full bg-cover bg-center opacity-50 flex items-center justify-center"
                  style={{ backgroundImage: `url(${image})` }}
                >
                  <p className="text-2xl font-black text-white drop-shadow-lg">READY? PRESS START!</p>
                </div>
              )}
            </div>

            {/* Hint Overlay */}
            {showHint && (
              <div className="absolute inset-0 z-30 pointer-events-none p-4 animate-in fade-in duration-200">
                <img
                  src={image}
                  alt="Hint"
                  className="w-full h-full object-cover rounded-lg ring-4 ring-puzzle-primary"
                />
              </div>
            )}
          </div>
        </div>
      )}

      <footer className="mt-12 text-neutral-600 text-sm flex items-center gap-4">
        <span>Connect AI LAB 제이 - 땡칠이 자동화 개발부장 🫡</span>
        <span>•</span>
        <span>Powered by React + Vite + Tailwind</span>
      </footer>

      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 3s linear infinite;
        }
      `}} />
    </div>
  );
}

export default App;

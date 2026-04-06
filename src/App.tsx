/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Star, Trophy, Play, RotateCcw, MousePointer2 } from 'lucide-react';

// Constants
const GAME_WIDTH = 400;
const GAME_HEIGHT = 600;
const PADDLE_WIDTH = 80;
const PADDLE_HEIGHT = 20;
const STAR_SIZE = 30;
const INITIAL_FALL_SPEED = 3;
const SPEED_INCREMENT = 0.1;
const SPAWN_INTERVAL = 1000;

type GameState = 'START' | 'PLAYING' | 'GAMEOVER';

interface StarData {
  id: number;
  x: number;
  y: number;
  speed: number;
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('START');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [paddleX, setPaddleX] = useState(GAME_WIDTH / 2);
  const [stars, setStars] = useState<StarData[]>([]);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(null);
  const lastSpawnTime = useRef<number>(0);
  const starIdCounter = useRef<number>(0);
  const currentFallSpeed = useRef<number>(INITIAL_FALL_SPEED);

  const startGame = () => {
    setGameState('PLAYING');
    setScore(0);
    setStars([]);
    setPaddleX(GAME_WIDTH / 2);
    currentFallSpeed.current = INITIAL_FALL_SPEED;
    starIdCounter.current = 0;
    lastSpawnTime.current = performance.now();
  };

  const endGame = useCallback(() => {
    setGameState('GAMEOVER');
    if (score > highScore) {
      setHighScore(score);
    }
  }, [score, highScore]);

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (gameState !== 'PLAYING' || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    let clientX: number;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
    } else {
      clientX = (e as React.MouseEvent).clientX;
    }

    const relativeX = clientX - rect.left;
    const clampedX = Math.max(PADDLE_WIDTH / 2, Math.min(GAME_WIDTH - PADDLE_WIDTH / 2, relativeX));
    setPaddleX(clampedX);
  };

  const gameLoop = useCallback((time: number) => {
    if (gameState !== 'PLAYING') return;

    // Spawn stars
    if (time - lastSpawnTime.current > SPAWN_INTERVAL - (score * 5)) {
      const newStar: StarData = {
        id: starIdCounter.current++,
        x: Math.random() * (GAME_WIDTH - STAR_SIZE),
        y: -STAR_SIZE,
        speed: currentFallSpeed.current + (Math.random() * 2),
      };
      setStars(prev => [...prev, newStar]);
      lastSpawnTime.current = time;
      currentFallSpeed.current += SPEED_INCREMENT;
    }

    // Update stars
    setStars(prev => {
      const updatedStars: StarData[] = [];
      let isGameOver = false;

      for (const star of prev) {
        const nextY = star.y + star.speed;

        // Collision detection with paddle
        const paddleTop = GAME_HEIGHT - 40;
        const paddleLeft = paddleX - PADDLE_WIDTH / 2;
        const paddleRight = paddleX + PADDLE_WIDTH / 2;

        if (
          nextY + STAR_SIZE >= paddleTop &&
          nextY <= paddleTop + PADDLE_HEIGHT &&
          star.x + STAR_SIZE >= paddleLeft &&
          star.x <= paddleRight
        ) {
          setScore(s => s + 1);
          continue; // Star caught, remove from list
        }

        // Check if star hit the bottom
        if (nextY > GAME_HEIGHT) {
          isGameOver = true;
          break;
        }

        updatedStars.push({ ...star, y: nextY });
      }

      if (isGameOver) {
        endGame();
        return [];
      }

      return updatedStars;
    });

    requestRef.current = requestAnimationFrame(gameLoop);
  }, [gameState, paddleX, score, endGame]);

  useEffect(() => {
    if (gameState === 'PLAYING') {
      requestRef.current = requestAnimationFrame(gameLoop);
    } else if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState, gameLoop]);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 font-sans text-white overflow-hidden select-none">
      <div className="mb-6 text-center">
        <h1 className="text-4xl font-bold tracking-tighter bg-gradient-to-r from-yellow-200 via-yellow-400 to-yellow-600 bg-clip-text text-transparent drop-shadow-sm">
          CATCH THE STAR
        </h1>
        <div className="flex items-center justify-center gap-4 mt-2 text-slate-400 font-medium">
          <span className="flex items-center gap-1">
            <Trophy className="w-4 h-4 text-yellow-500" />
            Best: {highScore}
          </span>
          <span className="flex items-center gap-1">
            <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
            Score: {score}
          </span>
        </div>
      </div>

      <div 
        ref={containerRef}
        className="relative bg-gradient-to-b from-indigo-950 via-purple-950 to-slate-950 border-4 border-slate-800 rounded-2xl shadow-2xl overflow-hidden cursor-none touch-none"
        style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
        onMouseMove={handleMouseMove}
        onTouchMove={handleMouseMove}
      >
        {/* Background Stars Decoration */}
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          {[...Array(20)].map((_, i) => (
            <div 
              key={i}
              className="absolute bg-white rounded-full"
              style={{
                width: Math.random() * 3,
                height: Math.random() * 3,
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
              }}
            />
          ))}
        </div>

        {/* Game Elements */}
        {gameState === 'PLAYING' && (
          <>
            {/* Paddle */}
            <motion.div 
              className="absolute bottom-10 h-5 bg-gradient-to-r from-slate-200 to-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.5)]"
              style={{ 
                width: PADDLE_WIDTH,
                left: paddleX - PADDLE_WIDTH / 2,
              }}
              animate={{ x: 0 }}
              transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            />

            {/* Stars */}
            {stars.map(star => (
              <div 
                key={star.id}
                className="absolute text-yellow-400 drop-shadow-[0_0_8px_rgba(234,179,8,0.8)]"
                style={{ 
                  left: star.x, 
                  top: star.y,
                  width: STAR_SIZE,
                  height: STAR_SIZE
                }}
              >
                <Star className="w-full h-full fill-current" />
              </div>
            ))}
          </>
        )}

        {/* Overlays */}
        <AnimatePresence>
          {gameState === 'START' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm p-8 text-center"
            >
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: 4 }}
                className="mb-6"
              >
                <Star className="w-20 h-20 text-yellow-400 fill-yellow-400 drop-shadow-[0_0_20px_rgba(234,179,8,0.6)]" />
              </motion.div>
              <h2 className="text-3xl font-bold mb-4">Ready to Catch?</h2>
              <p className="text-slate-400 mb-8 max-w-[250px]">
                Move your paddle to catch falling stars. Don't let any hit the ground!
              </p>
              <button 
                onClick={startGame}
                className="group relative flex items-center gap-2 bg-yellow-500 hover:bg-yellow-400 text-slate-950 px-8 py-4 rounded-full font-bold text-lg transition-all hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(234,179,8,0.3)]"
              >
                <Play className="w-5 h-5 fill-current" />
                START GAME
              </button>
              <div className="mt-8 flex items-center gap-2 text-slate-500 text-sm">
                <MousePointer2 className="w-4 h-4" />
                Use mouse or touch to move
              </div>
            </motion.div>
          )}

          {gameState === 'GAMEOVER' && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-red-950/90 backdrop-blur-md p-8 text-center"
            >
              <h2 className="text-5xl font-black mb-2 text-white tracking-tighter">GAME OVER</h2>
              <p className="text-red-200 text-lg mb-8">The sky has fallen...</p>
              
              <div className="bg-white/10 rounded-2xl p-6 mb-8 w-full max-w-[200px]">
                <div className="text-slate-300 text-sm uppercase tracking-widest mb-1">Final Score</div>
                <div className="text-4xl font-bold text-yellow-400">{score}</div>
              </div>

              <button 
                onClick={startGame}
                className="flex items-center gap-2 bg-white text-slate-950 px-8 py-4 rounded-full font-bold text-lg transition-all hover:scale-105 active:scale-95 shadow-xl"
              >
                <RotateCcw className="w-5 h-5" />
                TRY AGAIN
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="mt-8 text-slate-500 text-sm font-medium uppercase tracking-[0.2em]">
        Precision Arcade Experience
      </p>
    </div>
  );
}


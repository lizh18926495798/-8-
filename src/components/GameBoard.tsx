import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { Card as CardComp } from './Card';
import { Card as CardType, GameState, Suit, Turn } from '../types';
import { Heart, Diamond, Club, Spade as SpadeIcon } from 'lucide-react';
import { createDeck, shuffle, isValidMove, SUITS } from '../constants';
import { RefreshCw, Info, Trophy, User, Cpu } from 'lucide-react';

const SuitIcon = ({ suit, size = 24 }: { suit: Suit; size?: number }) => {
  switch (suit) {
    case 'hearts': return <Heart size={size} className="fill-red-500 text-red-500" />;
    case 'diamonds': return <Diamond size={size} className="fill-red-500 text-red-500" />;
    case 'clubs': return <Club size={size} className="fill-slate-800 text-slate-800" />;
    case 'spades': return <SpadeIcon size={size} className="fill-slate-800 text-slate-800" />;
  }
};

export const GameBoard: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    playerHand: [],
    aiHand: [],
    drawPile: [],
    discardPile: [],
    currentTurn: 'player',
    currentSuit: null,
    status: 'waiting',
    winner: null,
    lastAction: '欢迎来到祢豆子疯狂8点！'
  });

  const [showSuitPicker, setShowSuitPicker] = useState(false);
  const [pendingEightCard, setPendingEightCard] = useState<CardType | null>(null);

  const initGame = useCallback(() => {
    const fullDeck = shuffle(createDeck());
    const playerHand = fullDeck.slice(0, 8);
    const aiHand = fullDeck.slice(8, 16);
    const discardPile = [fullDeck[16]];
    const drawPile = fullDeck.slice(17);

    setGameState({
      playerHand,
      aiHand,
      drawPile,
      discardPile,
      currentTurn: 'player',
      currentSuit: null,
      status: 'playing',
      winner: null,
      lastAction: '游戏开始！轮到你了。'
    });
  }, []);

  const checkWinner = useCallback((state: GameState) => {
    if (state.playerHand.length === 0) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 }
      });
      return 'player';
    }
    if (state.aiHand.length === 0) return 'ai';
    return null;
  }, []);

  const handleDraw = () => {
    if (gameState.status !== 'playing' || gameState.currentTurn !== 'player') return;

    if (gameState.drawPile.length === 0) {
      setGameState(prev => ({
        ...prev,
        currentTurn: 'ai',
        lastAction: '摸牌堆已空！跳过回合。'
      }));
      return;
    }

    const newCard = gameState.drawPile[0];
    setGameState(prev => ({
      ...prev,
      playerHand: [...prev.playerHand, newCard],
      drawPile: prev.drawPile.slice(1),
      currentTurn: 'ai',
      lastAction: '你摸了一张牌。'
    }));
  };

  const playCard = (card: CardType, turn: Turn, chosenSuit?: Suit) => {
    setGameState(prev => {
      const isPlayer = turn === 'player';
      const hand = isPlayer ? prev.playerHand : prev.aiHand;
      const newHand = hand.filter(c => c.id !== card.id);
      
      const newState: GameState = {
        ...prev,
        [isPlayer ? 'playerHand' : 'aiHand']: newHand,
        discardPile: [card, ...prev.discardPile],
        currentSuit: card.rank === '8' ? (chosenSuit || null) : null,
        currentTurn: isPlayer ? 'ai' : 'player',
        lastAction: `${isPlayer ? '你' : 'AI'} 打出了 ${card.rank} (${card.suit})${card.rank === '8' ? ` 并选择了花色 ${chosenSuit}` : ''}。`
      };

      const winner = checkWinner(newState);
      if (winner) {
        newState.status = 'gameOver';
        newState.winner = winner;
        newState.lastAction = winner === 'player' ? '恭喜！你赢了！' : 'AI 赢了！下次努力。';
      }

      return newState;
    });
  };

  const handlePlayerPlay = (card: CardType) => {
    if (gameState.status !== 'playing' || gameState.currentTurn !== 'player') return;

    const topCard = gameState.discardPile[0];
    if (!isValidMove(card, topCard, gameState.currentSuit)) return;

    if (card.rank === '8') {
      setPendingEightCard(card);
      setShowSuitPicker(true);
    } else {
      playCard(card, 'player');
    }
  };

  const handleSuitChoice = (suit: Suit) => {
    if (pendingEightCard) {
      playCard(pendingEightCard, 'player', suit);
      setPendingEightCard(null);
      setShowSuitPicker(false);
    }
  };

  // AI Logic
  useEffect(() => {
    if (gameState.status === 'playing' && gameState.currentTurn === 'ai') {
      const timer = setTimeout(() => {
        const topCard = gameState.discardPile[0];
        const playableCards = gameState.aiHand.filter(c => isValidMove(c, topCard, gameState.currentSuit));

        // AI "Dumb" logic: 30% chance to skip playing even if it has a card
        const shouldSkip = Math.random() < 0.3;

        if (playableCards.length > 0 && !shouldSkip) {
          // AI strategy: play an 8 if it's the only option or randomly
          const eight = playableCards.find(c => c.rank === '8');
          const others = playableCards.filter(c => c.rank !== '8');
          
          const cardToPlay = others.length > 0 ? others[Math.floor(Math.random() * others.length)] : eight!;
          
          if (cardToPlay.rank === '8') {
            // AI picks its most frequent suit
            const suitCounts = gameState.aiHand.reduce((acc, c) => {
              acc[c.suit] = (acc[c.suit] || 0) + 1;
              return acc;
            }, {} as Record<Suit, number>);
            const bestSuit = (Object.keys(suitCounts) as Suit[]).sort((a, b) => suitCounts[b] - suitCounts[a])[0] || 'hearts';
            playCard(cardToPlay, 'ai', bestSuit);
          } else {
            playCard(cardToPlay, 'ai');
          }
        } else {
          // AI must draw
          if (gameState.drawPile.length > 0) {
            const newCard = gameState.drawPile[0];
            setGameState(prev => ({
              ...prev,
              aiHand: [...prev.aiHand, newCard],
              drawPile: prev.drawPile.slice(1),
              currentTurn: 'player',
              lastAction: 'AI 摸了一张牌。'
            }));
          } else {
            setGameState(prev => ({
              ...prev,
              currentTurn: 'player',
              lastAction: 'AI 跳过回合（无牌可摸）。'
            }));
          }
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [gameState.currentTurn, gameState.status, gameState.aiHand, gameState.discardPile, gameState.currentSuit, gameState.drawPile]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-between p-4 sm:p-8 relative overflow-hidden">
      {/* Background Decorative Elements */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-5">
        <div className="absolute top-1/4 left-1/4 transform -rotate-12"><CardComp card={{id:'1', suit:'spades', rank:'A'}} /></div>
        <div className="absolute bottom-1/4 right-1/4 transform rotate-12"><CardComp card={{id:'2', suit:'hearts', rank:'K'}} /></div>
      </div>

      {/* Header */}
      <header className="w-full max-w-5xl flex justify-between items-center z-10">
        <div className="flex flex-col">
          <h1 className="text-3xl sm:text-4xl font-display italic font-bold text-yellow-400 drop-shadow-lg">
            祢豆子疯狂8点
          </h1>
          <p className="text-xs text-white/60 uppercase tracking-widest font-mono">Professional Edition v1.0</p>
        </div>
        
        <div className="flex gap-4">
          <button 
            onClick={initGame}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors border border-white/10"
            title="Restart Game"
          >
            <RefreshCw size={20} />
          </button>
        </div>
      </header>

      {/* Game Area */}
      <main className="flex-1 w-full max-w-6xl flex flex-col justify-center gap-8 py-8 z-10">
        
        {/* AI Hand */}
        <section className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 text-white/60 text-sm font-mono uppercase tracking-tighter">
            <Cpu size={14} />
            <span>AI 对手 ({gameState.aiHand.length})</span>
            {gameState.currentTurn === 'ai' && <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1 }} className="w-2 h-2 bg-yellow-400 rounded-full ml-1" />}
          </div>
          <div className="flex -space-x-12 sm:-space-x-16 hover:space-x-2 transition-all duration-300">
            {gameState.aiHand.map((card, i) => (
              <motion.div
                key={card.id}
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: i * 0.05 }}
              >
                <CardComp card={card} isFaceUp={false} className="scale-90 sm:scale-100" />
              </motion.div>
            ))}
          </div>
        </section>

        {/* Center Table */}
        <section className="flex flex-col sm:flex-row items-center justify-center gap-12 sm:gap-24">
          {/* Draw Pile */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative group cursor-pointer" onClick={handleDraw}>
              {gameState.drawPile.length > 0 ? (
                <>
                  <div className="absolute top-1 left-1 w-20 h-28 sm:w-24 sm:h-36 bg-blue-900 rounded-lg border-2 border-white/10" />
                  <CardComp 
                    card={gameState.drawPile[0]} 
                    isFaceUp={false} 
                    className="relative z-10 group-hover:-translate-y-1 transition-transform"
                  />
                </>
              ) : (
                <div className="w-20 h-28 sm:w-24 sm:h-36 border-2 border-dashed border-white/20 rounded-lg flex items-center justify-center">
                  <span className="text-white/20 text-xs font-mono">EMPTY</span>
                </div>
              )}
            </div>
            <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest">摸牌堆 ({gameState.drawPile.length})</span>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <AnimatePresence mode="popLayout">
                {gameState.discardPile.length > 0 && (
                  <motion.div
                    key={gameState.discardPile[0].id}
                    initial={{ scale: 0.8, opacity: 0, rotate: 15 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 1.2, opacity: 0 }}
                  >
                    <CardComp card={gameState.discardPile[0]} />
                  </motion.div>
                )}
              </AnimatePresence>
              {gameState.currentSuit && (
                <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-yellow-400 text-slate-900 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap shadow-lg">
                  SUIT: {gameState.currentSuit.toUpperCase()}
                </div>
              )}
            </div>
            <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest">弃牌堆</span>
          </div>
        </section>

        {/* Player Hand */}
        <section className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 text-white/60 text-sm font-mono uppercase tracking-tighter">
            <User size={14} />
            <span>你的手牌 ({gameState.playerHand.length})</span>
            {gameState.currentTurn === 'player' && <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1 }} className="w-2 h-2 bg-green-400 rounded-full ml-1" />}
          </div>
          <div className="flex flex-wrap justify-center gap-2 sm:gap-4 max-w-4xl">
            {gameState.playerHand.map((card, i) => {
              const playable = gameState.currentTurn === 'player' && isValidMove(card, gameState.discardPile[0], gameState.currentSuit);
              return (
                <motion.div
                  key={card.id}
                  initial={{ y: 50, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <CardComp 
                    card={card} 
                    onClick={() => handlePlayerPlay(card)}
                    disabled={!playable}
                    className={playable ? 'ring-2 ring-green-400/50' : ''}
                  />
                </motion.div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer Status Bar */}
      <footer className="w-full max-w-5xl flex justify-between items-center py-4 border-t border-white/10 z-10">
        <div className="flex items-center gap-2 text-white/70">
          <Info size={16} className="text-yellow-400" />
          <span className="text-sm font-medium">{gameState.lastAction}</span>
        </div>
        <div className="hidden sm:flex gap-6 text-[10px] font-mono text-white/40 uppercase tracking-widest">
          <span>匹配花色或点数</span>
          <span>8 是万能牌</span>
          <span>无牌可出时摸牌</span>
        </div>
      </footer>

      {/* Modals */}
      <AnimatePresence>
        {gameState.status === 'waiting' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-[#1a2e1a] border-2 border-yellow-400/30 p-8 rounded-3xl max-w-md w-full text-center shadow-2xl"
            >
              <h2 className="text-4xl font-display italic font-bold text-yellow-400 mb-4">祢豆子疯狂8点</h2>
              <p className="text-white/70 mb-8 leading-relaxed">
                经典的策略与运气纸牌游戏。最先清空手牌的一方获胜！
              </p>
              <button 
                onClick={initGame}
                className="w-full py-4 bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold rounded-xl transition-all shadow-lg hover:shadow-yellow-400/20 active:scale-95"
              >
                开始新游戏
              </button>
            </motion.div>
          </motion.div>
        )}

        {showSuitPicker && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="bg-white p-8 rounded-3xl shadow-2xl text-center"
            >
              <h3 className="text-slate-900 font-bold text-xl mb-6">选择一个花色</h3>
              <div className="grid grid-cols-2 gap-4">
                {SUITS.map(suit => (
                  <button
                    key={suit}
                    onClick={() => handleSuitChoice(suit)}
                    className="flex flex-col items-center gap-3 p-6 hover:bg-slate-50 rounded-2xl border border-slate-200 transition-all hover:scale-105 active:scale-95"
                  >
                    <SuitIcon suit={suit} size={40} />
                    <span className="text-sm font-bold capitalize text-slate-700">{suit}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}

        {gameState.status === 'gameOver' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-[#1a2e1a] border-2 border-yellow-400/30 p-8 rounded-3xl max-w-md w-full text-center shadow-2xl"
            >
              <Trophy size={64} className={`mx-auto mb-4 ${gameState.winner === 'player' ? 'text-yellow-400' : 'text-slate-400'}`} />
              <h2 className="text-3xl font-bold text-white mb-2">
                {gameState.winner === 'player' ? '胜利！' : '失败'}
              </h2>
              <p className="text-white/70 mb-8">
                {gameState.winner === 'player' ? '你打得太棒了！' : 'AI 这次更胜一筹。'}
              </p>
              <button 
                onClick={() => setGameState(prev => ({ ...prev, status: 'waiting' }))}
                className="w-full py-4 bg-white text-slate-900 font-bold rounded-xl transition-all shadow-lg active:scale-95"
              >
                回到主菜单
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

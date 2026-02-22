import React from 'react';
import { motion } from 'motion/react';
import { Heart, Diamond, Club, Spade } from 'lucide-react';
import { Card as CardType, Suit } from '../types';

interface CardProps {
  card: CardType;
  isFaceUp?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

const SuitIcon = ({ suit, size = 20 }: { suit: Suit; size?: number }) => {
  switch (suit) {
    case 'hearts': return <Heart size={size} className="fill-red-500 text-red-500" />;
    case 'diamonds': return <Diamond size={size} className="fill-red-500 text-red-500" />;
    case 'clubs': return <Club size={size} className="fill-slate-800 text-slate-800" />;
    case 'spades': return <Spade size={size} className="fill-slate-800 text-slate-800" />;
  }
};

export const Card: React.FC<CardProps> = ({ card, isFaceUp = true, onClick, disabled, className = "" }) => {
  if (!isFaceUp) {
    return (
      <div 
        className={`w-20 h-28 sm:w-24 sm:h-36 rounded-lg border-2 border-white/40 card-shadow flex items-center justify-center relative overflow-hidden bg-[#ff99cc] ${className}`}
      >
        {/* Nezuko's Kimono Pattern (Asanoha) - Stylized with CSS */}
        <div className="absolute inset-0 opacity-30" style={{ 
          backgroundImage: `url("https://images.unsplash.com/photo-1618335829737-22287339b4bc?q=80&w=200&auto=format&fit=crop")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'hue-rotate(320deg) brightness(1.2)'
        }} />
        
        <div className="absolute inset-0 opacity-20" style={{ 
          backgroundImage: 'linear-gradient(30deg, #ff66aa 12%, transparent 12.5%, transparent 87%, #ff66aa 87.5%, #ff66aa), linear-gradient(150deg, #ff66aa 12%, transparent 12.5%, transparent 87%, #ff66aa 87.5%, #ff66aa), linear-gradient(30deg, #ff66aa 12%, transparent 12.5%, transparent 87%, #ff66aa 87.5%, #ff66aa), linear-gradient(150deg, #ff66aa 12%, transparent 12.5%, transparent 87%, #ff66aa 87.5%, #ff66aa), linear-gradient(60deg, #ff3388 25%, transparent 25.5%, transparent 75%, #ff3388 75%, #ff3388), linear-gradient(60deg, #ff3388 25%, transparent 25.5%, transparent 75%, #ff3388 75%, #ff3388)',
          backgroundSize: '20px 35px',
          backgroundPosition: '0 0, 0 0, 10px 18px, 10px 18px, 0 0, 10px 18px'
        }} />

        <div className="z-10 w-14 h-20 sm:w-18 sm:h-26 border-2 border-white/50 rounded-lg flex flex-col items-center justify-center bg-white/10 backdrop-blur-sm">
          <div className="w-8 h-2 bg-[#442211] rounded-full mb-1 shadow-sm" title="Bamboo muzzle hint" />
          <span className="text-white font-display text-xl sm:text-2xl font-bold drop-shadow-md tracking-tighter">NEZUKO</span>
        </div>
        
        {/* Decorative bamboo-like green accents */}
        <div className="absolute bottom-0 left-0 w-full h-1 bg-green-800 opacity-50" />
      </div>
    );
  }

  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';

  return (
    <motion.div
      whileHover={!disabled && onClick ? { y: -10, scale: 1.05 } : {}}
      whileTap={!disabled && onClick ? { scale: 0.95 } : {}}
      onClick={!disabled ? onClick : undefined}
      className={`
        w-20 h-28 sm:w-24 sm:h-36 bg-white rounded-lg border border-slate-200 card-shadow 
        flex flex-col p-2 select-none relative
        ${onClick && !disabled ? 'cursor-pointer' : 'cursor-default'}
        ${disabled ? 'opacity-80 grayscale-[0.2]' : ''}
        ${className}
      `}
    >
      <div className={`flex flex-col items-start leading-none ${isRed ? 'text-red-500' : 'text-slate-800'}`}>
        <span className="text-lg sm:text-xl font-bold">{card.rank}</span>
        <SuitIcon suit={card.suit} size={14} />
      </div>
      
      <div className="flex-1 flex items-center justify-center">
        <SuitIcon suit={card.suit} size={32} />
      </div>

      <div className={`flex flex-col items-end leading-none rotate-180 ${isRed ? 'text-red-500' : 'text-slate-800'}`}>
        <span className="text-lg sm:text-xl font-bold">{card.rank}</span>
        <SuitIcon suit={card.suit} size={14} />
      </div>

      {card.rank === '8' && (
        <div className="absolute -top-1 -right-1 bg-yellow-400 text-[10px] font-bold px-1 rounded border border-yellow-600 text-slate-900">
          WILD
        </div>
      )}
    </motion.div>
  );
};

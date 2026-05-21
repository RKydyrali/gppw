import { useState, useEffect } from 'react';
import { Save, RotateCcw, GripVertical } from 'lucide-react';
import { useGuestAuth } from '../hooks/useGuestAuth';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  arrayMove,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface CardItem {
  _id: Id<'cards'>;
  name: string;
  src: string;
  mana: number;
  type: string;
  description: string;
  level: string;
  rarity?: string;
}

const CARD_EMOJIS: Record<string, string> = {
  grammar: '📚', verbs: '🏃', adjectives: '✨', nouns: '📦',
  grammar2: '📝', nouns2: '📋', default: '🃏', articles: '📰',
  prepositions: '📍', questions: '❓', food: '🍕', family: '👨‍👩‍👧',
  colors: '🎨', continuous: '⏳', future: '🔮', comparatives: '📊',
  travel: '✈️', weather: '🌤️', emotions: '😊', grammar3: '📖',
  conditionals: '🔀', passives: '🔇', phrasals: '🔗', idioms: '💡',
  collocations: '🧩', legendary_g: '👑', legendary_v: '💎',
};

const CARD_COLORS: Record<string, string> = {
  Grammar: 'from-purple-600 to-purple-800',
  Vocabulary: 'from-blue-600 to-blue-800',
  General: 'from-green-600 to-green-800',
};

const RARITY_BORDERS: Record<string, string> = {
  Common: 'border-gray-500',
  Rare: 'border-blue-400',
  Epic: 'border-purple-400',
  Legendary: 'border-[#ffd700]',
};

function SortableCard({ card, inDeck = false }: { card: CardItem; inDeck?: boolean }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative aspect-[3/4] rounded-xl border-2 ${RARITY_BORDERS[card.rarity || 'Common']} ${
        inDeck ? '' : 'cursor-grab active:cursor-grabbing'
      } transition-all hover:scale-105`}
    >
      <div className={`w-full h-full rounded-xl bg-gradient-to-br ${CARD_COLORS[card.type] || CARD_COLORS.General} flex flex-col items-center justify-center p-1`}>
        <span className="text-2xl">{CARD_EMOJIS[card.src] || CARD_EMOJIS.default}</span>
        <span className="text-[8px] text-white/80 font-bold mt-1 text-center leading-tight">{card.name}</span>
        <span className="text-[7px] text-white/50 mt-0.5">{card.level}</span>
      </div>
      <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#00bfff] flex items-center justify-center border-2 border-[#1a0f2e]">
        <span className="text-[10px] font-bold text-white">{card.mana}</span>
      </div>
      {inDeck && (
        <div
          {...attributes}
          {...listeners}
          className="absolute top-0 left-0 w-full h-6 flex items-center justify-center cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-3 h-3 text-white/50" />
        </div>
      )}
    </div>
  );
}

export default function DecksPage() {
  const { userId, isReady } = useGuestAuth();
  const cards = useQuery(api.cards.list);
  const existingDeck = useQuery(api.users.getOrCreateDeck, userId ? { userId } : 'skip');
  const saveDeck = useMutation(api.users.saveDeck);

  const [deckSlots, setDeckSlots] = useState<(CardItem | null)[]>([null, null, null, null]);
  const [saved, setSaved] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [collectionFilter, setCollectionFilter] = useState('All');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  useEffect(() => {
    if (existingDeck && cards) {
      const slots = [
        existingDeck.slot1 ? cards.find((c: CardItem) => c._id === existingDeck.slot1) : null,
        existingDeck.slot2 ? cards.find((c: CardItem) => c._id === existingDeck.slot2) : null,
        existingDeck.slot3 ? cards.find((c: CardItem) => c._id === existingDeck.slot3) : null,
        existingDeck.slot4 ? cards.find((c: CardItem) => c._id === existingDeck.slot4) : null,
      ];
      setDeckSlots(slots as CardItem[]);
    }
  }, [existingDeck, cards]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const activeCard = cards?.find((c: CardItem) => c._id === active.id);
    if (!activeCard) return;

    // If dropped over a deck slot
    if (over.id.toString().startsWith('slot-')) {
      const slotIndex = parseInt(over.id.toString().replace('slot-', ''));
      const newDeck = [...deckSlots];
      newDeck[slotIndex] = activeCard;
      setDeckSlots(newDeck);
    }
    // If reordering within deck
    else if (active.id !== over.id && deckSlots.some((s) => s?._id === active.id) && deckSlots.some((s) => s?._id === over.id)) {
      const oldIndex = deckSlots.findIndex((s) => s?._id === active.id);
      const newIndex = deckSlots.findIndex((s) => s?._id === over.id);
      setDeckSlots(arrayMove(deckSlots, oldIndex, newIndex));
    }
  };

  const handleRemoveFromSlot = (index: number) => {
    const newDeck = [...deckSlots];
    newDeck[index] = null;
    setDeckSlots(newDeck);
  };

  const handleSave = async () => {
    if (!userId) return;
    await saveDeck({
      userId,
      slot1: deckSlots[0]?._id,
      slot2: deckSlots[1]?._id,
      slot3: deckSlots[2]?._id,
      slot4: deckSlots[3]?._id,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    setDeckSlots([null, null, null, null]);
  };

  const filteredCards = cards?.filter((c: CardItem) => {
    if (collectionFilter === 'All') return true;
    if (collectionFilter === 'Grammar') return c.type === 'Grammar';
    if (collectionFilter === 'Vocabulary') return c.type === 'Vocabulary';
    return true;
  });

  const activeCard = activeId ? cards?.find((c: CardItem) => c._id === activeId) : null;

  if (!isReady) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-[#ffd700] text-xl animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex flex-col h-full p-4">
        <div className="text-center mb-4">
          <h1 className="text-2xl font-bold text-[#ffd700]">Deck Builder</h1>
          <p className="text-[#a080c0] text-sm">Drag cards to build your 4-card battle deck</p>
        </div>

        {/* Deck Slots */}
        <div className="bg-[#1a0f2e] rounded-xl border border-[#4a3060] p-4 mb-4">
          <div className="text-[#a080c0] text-xs font-bold mb-2 tracking-wider">YOUR DECK (Drag to reorder)</div>
          <SortableContext
            items={deckSlots.map((s, i) => s?._id || `empty-${i}`)}
            strategy={rectSortingStrategy}
          >
            <div className="grid grid-cols-4 gap-2">
              {deckSlots.map((slot, i) => (
                <div
                  key={i}
                  id={`slot-${i}`}
                  className={`aspect-[3/4] rounded-xl border-2 flex flex-col items-center justify-center transition-all relative ${
                    slot ? 'border-[#ffd700]/50' : 'border-dashed border-[#4a3060] bg-[#0d0618]/50'
                  }`}
                >
                  {slot ? (
                    <>
                      <SortableCard card={slot} inDeck />
                      <button
                        onClick={() => handleRemoveFromSlot(i)}
                        className="absolute -bottom-1 -left-1 w-5 h-5 rounded-full bg-[#ff4444] flex items-center justify-center text-white text-xs hover:bg-[#ff6666] z-10"
                      >
                        ×
                      </button>
                    </>
                  ) : (
                    <span className="text-[#4a3060] text-2xl">+</span>
                  )}
                </div>
              ))}
            </div>
          </SortableContext>

          {/* Deck info */}
          <div className="flex items-center justify-between mt-3">
            <div className="text-[#a080c0] text-xs">
              Avg Mana: {deckSlots.filter(Boolean).length > 0
                ? (deckSlots.reduce((sum, s) => sum + (s?.mana || 0), 0) / deckSlots.filter(Boolean).length).toFixed(1)
                : '0'}
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#ff8c00] text-[#1a0f2e] font-bold text-sm flex items-center gap-1"
              >
                <Save className="w-4 h-4" />
                {saved ? 'Saved!' : 'Save'}
              </button>
              <button
                onClick={handleReset}
                className="px-3 py-2 rounded-xl bg-[#2d1b4e] border border-[#4a3060] text-[#a080c0] hover:text-white text-sm"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Collection Filter */}
        <div className="flex gap-2 mb-3">
          {['All', 'Grammar', 'Vocabulary'].map((filter) => (
            <button
              key={filter}
              onClick={() => setCollectionFilter(filter)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                collectionFilter === filter
                  ? 'bg-[#ffd700] text-[#1a0f2e]'
                  : 'bg-[#2d1b4e] text-[#a080c0] border border-[#4a3060]'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Collection */}
        <div className="flex-1 overflow-y-auto">
          <div className="text-[#a080c0] text-xs font-bold mb-2 tracking-wider">
            COLLECTION ({filteredCards?.length || 0} cards)
          </div>
          <div className="grid grid-cols-3 gap-2">
            {filteredCards?.map((card: CardItem) => {
              const inDeck = deckSlots.some((s) => s?._id === card._id);
              return (
                <div
                  key={card._id}
                  id={card._id}
                  className={`aspect-[3/4] rounded-xl border-2 flex flex-col items-center justify-center transition-all relative cursor-grab active:cursor-grabbing ${
                    inDeck
                      ? 'border-[#4a3060] opacity-30 cursor-not-allowed'
                      : RARITY_BORDERS[card.rarity || 'Common']
                  }`}
                >
                  <div className={`w-full h-full rounded-xl bg-gradient-to-br ${CARD_COLORS[card.type] || CARD_COLORS.General} flex flex-col items-center justify-center p-1`}>
                    <span className="text-2xl">{CARD_EMOJIS[card.src] || CARD_EMOJIS.default}</span>
                    <span className="text-[8px] text-white/80 font-bold mt-1 text-center leading-tight">{card.name}</span>
                    <span className="text-[7px] text-white/50 mt-0.5">{card.level}</span>
                    <span className={`text-[6px] mt-0.5 px-1 rounded ${
                      card.rarity === 'Legendary' ? 'bg-[#ffd700] text-[#1a0f2e]' :
                      card.rarity === 'Epic' ? 'bg-purple-400 text-white' :
                      card.rarity === 'Rare' ? 'bg-blue-400 text-white' :
                      'bg-gray-500 text-white'
                    }`}>{card.rarity}</span>
                  </div>
                  <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#00bfff] flex items-center justify-center border-2 border-[#1a0f2e]">
                    <span className="text-[10px] font-bold text-white">{card.mana}</span>
                  </div>
                  {inDeck && (
                    <div className="absolute inset-0 bg-[#0d0618]/60 rounded-xl flex items-center justify-center">
                      <span className="text-[#a080c0] text-xs font-bold">IN DECK</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <DragOverlay>
          {activeCard ? (
            <div className="w-20 aspect-[3/4] rounded-xl border-2 border-[#ffd700] shadow-2xl">
              <div className={`w-full h-full rounded-xl bg-gradient-to-br ${CARD_COLORS[activeCard.type] || CARD_COLORS.General} flex flex-col items-center justify-center p-1`}>
                <span className="text-3xl">{CARD_EMOJIS[activeCard.src] || CARD_EMOJIS.default}</span>
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </div>
    </DndContext>
  );
}

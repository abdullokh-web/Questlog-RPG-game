import React, { useState, useEffect, useCallback } from 'react';
import { 
  Sword, 
  Shield, 
  Heart, 
  Coins, 
  Trophy, 
  Backpack, 
  Skull, 
  Zap,
  RefreshCw,
  ChevronRight,
  Sparkles,
  Package,
  Flame
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Stats {
  level: number;
  experience: number;
  gold: number;
  health: number;
  max_health: number;
  mana: number;
  max_mana: number;
  prestige: number;
  attack: number;
  defense: number;
  equipped_weapon: string | null;
  equipped_armor: string | null;
}

interface InventoryItem {
  id: number;
  item_name: string;
  item_type: 'weapon' | 'armor' | 'consumable';
  quantity: number;
  bonus_value: number;
}

interface ShopItem {
  name: string;
  type: 'weapon' | 'armor' | 'consumable';
  price: number;
  bonus: number;
  description: string;
}

const SHOP_ITEMS: ShopItem[] = [
  { name: "Rusty Dagger", type: 'weapon', price: 50, bonus: 5, description: "+5 Attack" },
  { name: "Iron Sword", type: 'weapon', price: 200, bonus: 15, description: "+15 Attack" },
  { name: "Hero's Blade", type: 'weapon', price: 1000, bonus: 50, description: "+50 Attack" },
  { name: "Leather Tunic", type: 'armor', price: 50, bonus: 3, description: "+3 Defense" },
  { name: "Chainmail", type: 'armor', price: 250, bonus: 10, description: "+10 Defense" },
  { name: "Plate Armor", type: 'armor', price: 1200, bonus: 30, description: "+30 Defense" },
  { name: "Health Potion", type: 'consumable', price: 30, bonus: 50, description: "Heals 50 HP" },
  { name: "Strength Potion", type: 'consumable', price: 100, bonus: 2, description: "+2 Base Attack" },
  { name: "Defense Potion", type: 'consumable', price: 100, bonus: 1, description: "+1 Base Defense" },
];

interface Monster {
  name: string;
  health: number;
  maxHealth: number;
  attack: number;
  rewardGold: number;
  rewardExp: number;
  image: string;
}

const MONSTERS: Monster[] = [
  { name: "Slime", health: 30, maxHealth: 30, attack: 5, rewardGold: 10, rewardExp: 20, image: "https://picsum.photos/seed/slime/200/200" },
  { name: "Goblin", health: 50, maxHealth: 50, attack: 8, rewardGold: 25, rewardExp: 45, image: "https://picsum.photos/seed/goblin/200/200" },
  { name: "Skeleton", health: 80, maxHealth: 80, attack: 12, rewardGold: 50, rewardExp: 100, image: "https://picsum.photos/seed/skeleton/200/200" },
  { name: "Orc", health: 150, maxHealth: 150, attack: 20, rewardGold: 120, rewardExp: 250, image: "https://picsum.photos/seed/orc/200/200" },
  { name: "Dragon", health: 500, maxHealth: 500, attack: 45, rewardGold: 1000, rewardExp: 2000, image: "https://picsum.photos/seed/dragon/200/200" },
];

interface Skill {
  name: string;
  cost: number;
  damageMultiplier: number;
  healAmount?: number;
  description: string;
  icon: React.ReactNode;
}

const SKILLS: Skill[] = [
  { name: "Power Strike", cost: 15, damageMultiplier: 2.5, description: "Heavy blow dealing 250% damage", icon: <Sword className="w-4 h-4" /> },
  { name: "Holy Light", cost: 20, damageMultiplier: 0, healAmount: 40, description: "Restores 40 HP", icon: <Heart className="w-4 h-4" /> },
  { name: "Fireball", cost: 30, damageMultiplier: 4, description: "Explosive magic dealing 400% damage", icon: <Flame className="w-4 h-4" /> },
];

export default function App() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [currentMonster, setCurrentMonster] = useState<Monster | null>(null);
  const [logs, setLogs] = useState<string[]>(["Welcome to QuestLog!"]);
  const [isFighting, setIsFighting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showShop, setShowShop] = useState(false);
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'weapon' | 'armor' | 'consumable'>('all');
  const [inventorySort, setInventorySort] = useState<'name' | 'bonus'>('name');

  const effectiveStats = React.useMemo(() => {
    if (!stats) return { attack: 0, defense: 0, bonusAttack: 0, bonusDefense: 0 };
    
    let bonusAttack = stats.prestige * 5;
    let bonusDefense = stats.prestige * 2;

    if (stats.equipped_weapon) {
      const weapon = inventory.find(i => i.item_name === stats.equipped_weapon);
      if (weapon) bonusAttack = weapon.bonus_value;
    }

    if (stats.equipped_armor) {
      const armor = inventory.find(i => i.item_name === stats.equipped_armor);
      if (armor) bonusDefense = armor.bonus_value;
    }

    return {
      attack: stats.attack + bonusAttack,
      defense: stats.defense + bonusDefense,
      bonusAttack,
      bonusDefense
    };
  }, [stats, inventory]);

  const fetchGameData = useCallback(async () => {
    try {
      const [statsRes, invRes] = await Promise.all([
        fetch('/api/stats'),
        fetch('/api/inventory')
      ]);
      const statsData = await statsRes.json();
      const invData = await invRes.json();
      setStats(statsData);
      setInventory(invData);
    } catch (error) {
      console.error("Failed to fetch game data", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGameData();
  }, [fetchGameData]);

  const saveStats = async (newStats: Stats) => {
    try {
      await fetch('/api/stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newStats)
      });
    } catch (error) {
      console.error("Failed to save stats", error);
    }
  };

  const addLog = (msg: string) => {
    setLogs(prev => [msg, ...prev].slice(0, 5));
  };

  const spawnMonster = () => {
    if (!stats) return;
    const availableMonsters = MONSTERS.filter(m => m.rewardExp <= stats.level * 1000);
    const monster = { ...availableMonsters[Math.floor(Math.random() * availableMonsters.length)] };
    setCurrentMonster(monster);
    setIsFighting(true);
    addLog(`A wild ${monster.name} appeared!`);
  };

  const attackMonster = async (skill?: Skill) => {
    if (!stats || !currentMonster || !isFighting) return;

    const { attack, defense } = effectiveStats;

    if (skill && stats.mana < skill.cost) {
      addLog("Not enough mana!");
      return;
    }

    let damageToMonster = 0;
    let healAmount = 0;

    if (skill) {
      if (skill.healAmount) {
        healAmount = skill.healAmount;
        addLog(`Cast ${skill.name}! Healed for ${healAmount} HP.`);
      } else {
        damageToMonster = Math.max(1, Math.floor(attack * skill.damageMultiplier));
        addLog(`Cast ${skill.name}! Dealt ${damageToMonster} skill damage.`);
      }
    } else {
      // Critical Hit check
      const isCrit = Math.random() < 0.15;
      damageToMonster = Math.max(1, Math.floor(attack * (0.8 + Math.random() * 0.4)));
      if (isCrit) {
        damageToMonster = Math.floor(damageToMonster * 2);
        addLog(`CRITICAL HIT! Dealt ${damageToMonster} damage.`);
      } else {
        addLog(`You hit ${currentMonster.name} for ${damageToMonster} damage!`);
      }
    }

    const newMonsterHealth = Math.max(0, currentMonster.health - damageToMonster);
    const newPlayerMana = skill ? stats.mana - skill.cost : Math.min(stats.max_mana, stats.mana + 5);
    const newPlayerHealth = Math.min(stats.max_health, stats.health + healAmount);

    if (newMonsterHealth === 0) {
      // Monster defeated
      addLog(`Defeated ${currentMonster.name}! Gained ${currentMonster.rewardGold} gold and ${currentMonster.rewardExp} exp.`);
      
      // Loot Drop
      if (Math.random() < 0.3) {
        const loot = Math.random() < 0.5 ? "Health Potion" : "Strength Potion";
        addLog(`Monster dropped a ${loot}!`);
        await fetch('/api/inventory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ item_name: loot, item_type: 'consumable', quantity: 1, bonus_value: loot === "Health Potion" ? 50 : 2 })
        });
      }

      const newExp = stats.experience + currentMonster.rewardExp;
      let newLevel = stats.level;
      let newAttack = stats.attack;
      let newMaxHealth = stats.max_health;
      let newMaxMana = stats.max_mana;
      let newDefense = stats.defense;

      if (newExp >= stats.level * 100) {
        newLevel++;
        newAttack += 5;
        newDefense += 2;
        newMaxHealth += 20;
        newMaxMana += 10;
        addLog(`LEVEL UP! You are now level ${newLevel}!`);
      }

      const updatedStats = {
        ...stats,
        experience: newExp,
        gold: stats.gold + currentMonster.rewardGold,
        level: newLevel,
        attack: newAttack,
        defense: newDefense,
        max_health: newMaxHealth,
        max_mana: newMaxMana,
        health: Math.min(newPlayerHealth + 10, newMaxHealth), // Small heal after victory
        mana: newPlayerMana
      };

      setStats(updatedStats);
      saveStats(updatedStats);
      setIsFighting(false);
      setCurrentMonster(null);
      await fetchGameData();
    } else {
      // Monster attacks back
      // Dodge check
      const isDodge = Math.random() < 0.15;
      let damageToPlayer = 0;
      
      if (isDodge) {
        addLog(`You DODGED the ${currentMonster.name}'s attack!`);
      } else {
        damageToPlayer = Math.max(1, Math.floor(currentMonster.attack * (0.8 + Math.random() * 0.4)) - defense);
        addLog(`${currentMonster.name} hits you for ${damageToPlayer} damage!`);
      }

      const finalPlayerHealth = Math.max(0, newPlayerHealth - damageToPlayer);
      
      if (finalPlayerHealth === 0) {
        addLog("You have been defeated! Respawning...");
        const respawnStats = { ...stats, health: stats.max_health, gold: Math.floor(stats.gold * 0.8), mana: stats.max_mana };
        setStats(respawnStats);
        saveStats(respawnStats);
        setIsFighting(false);
        setCurrentMonster(null);
      } else {
        const updatedStats = { ...stats, health: finalPlayerHealth, mana: newPlayerMana };
        setStats(updatedStats);
        setCurrentMonster({ ...currentMonster, health: newMonsterHealth });
      }
    }
  };

  const heal = async () => {
    if (!stats || stats.gold < 20 || stats.health === stats.max_health) return;
    
    const updatedStats = {
      ...stats,
      gold: stats.gold - 20,
      health: Math.min(stats.health + 50, stats.max_health)
    };
    setStats(updatedStats);
    saveStats(updatedStats);
    addLog("Used 20 gold to heal 50 HP.");
  };

  const buyItem = async (item: ShopItem) => {
    if (!stats || stats.gold < item.price) return;

    try {
      await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_name: item.name,
          item_type: item.type,
          quantity: 1,
          bonus_value: item.bonus
        })
      });

      const updatedStats = { ...stats, gold: stats.gold - item.price };
      setStats(updatedStats);
      saveStats(updatedStats);
      await fetchGameData();
      addLog(`Bought ${item.name} for ${item.price} gold.`);
    } catch (error) {
      console.error("Failed to buy item", error);
    }
  };

  const equipItem = async (item: InventoryItem) => {
    if (!stats) return;

    let updatedStats = { ...stats };
    if (item.item_type === 'weapon') {
      updatedStats.equipped_weapon = item.item_name;
      addLog(`Equipped ${item.item_name}.`);
    } else if (item.item_type === 'armor') {
      updatedStats.equipped_armor = item.item_name;
      addLog(`Equipped ${item.item_name}.`);
    }

    setStats(updatedStats);
    saveStats(updatedStats);
  };

  const unequipItem = async (type: 'weapon' | 'armor') => {
    if (!stats) return;

    let updatedStats = { ...stats };
    if (type === 'weapon') {
      addLog(`Unequipped ${stats.equipped_weapon}.`);
      updatedStats.equipped_weapon = null;
    } else {
      addLog(`Unequipped ${stats.equipped_armor}.`);
      updatedStats.equipped_armor = null;
    }

    setStats(updatedStats);
    saveStats(updatedStats);
  };

  const performPrestige = async () => {
    if (!stats || stats.level < 10) return;

    if (window.confirm("Prestige will reset your Level, Gold, and Inventory, but you will gain permanent stat bonuses (+5 ATK, +2 DEF per prestige). Proceed?")) {
      const newPrestige = stats.prestige + 1;
      const resetStats: Stats = {
        level: 1,
        experience: 0,
        gold: 0,
        health: 100,
        max_health: 100,
        mana: 50,
        max_mana: 50,
        prestige: newPrestige,
        attack: 10,
        defense: 5,
        equipped_weapon: null,
        equipped_armor: null
      };

      try {
        // Clear inventory on server
        await fetch('/api/inventory/clear', { method: 'POST' });
        
        setStats(resetStats);
        saveStats(resetStats);
        setInventory([]);
        addLog(`ASCENDED! You are now Prestige Level ${newPrestige}!`);
        await fetchGameData();
      } catch (error) {
        console.error("Prestige failed", error);
      }
    }
  };

  const useItem = async (item: InventoryItem) => {
    if (!stats) return;

    try {
      let updatedStats = { ...stats };
      let effectApplied = false;

      if (item.item_name === "Health Potion") {
        updatedStats.health = Math.min(stats.health + item.bonus_value, stats.max_health);
        addLog(`Used ${item.item_name}. Healed for ${item.bonus_value} HP.`);
        effectApplied = true;
      } else if (item.item_name === "Strength Potion") {
        updatedStats.attack += item.bonus_value;
        addLog(`Used ${item.item_name}. Base Attack increased by ${item.bonus_value}.`);
        effectApplied = true;
      } else if (item.item_name === "Defense Potion") {
        updatedStats.defense += item.bonus_value;
        addLog(`Used ${item.item_name}. Base Defense increased by ${item.bonus_value}.`);
        effectApplied = true;
      }

      if (effectApplied) {
        const response = await fetch('/api/inventory/consume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ item_name: item.item_name })
        });

        if (response.ok) {
          setStats(updatedStats);
          saveStats(updatedStats);
          await fetchGameData();
        } else {
          addLog(`Failed to use ${item.item_name}.`);
        }
      } else {
        addLog(`Item ${item.item_name} has no defined effect.`);
      }
    } catch (error) {
      console.error("Failed to use item", error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-900 flex items-center justify-center text-stone-100">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-8 h-8 animate-spin text-emerald-500" />
          <p className="font-mono text-sm tracking-widest uppercase opacity-50">Loading QuestLog...</p>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const filteredInventory = inventory
    .filter(item => inventoryFilter === 'all' || item.item_type === inventoryFilter)
    .sort((a, b) => {
      if (inventorySort === 'name') {
        return a.item_name.localeCompare(b.item_name);
      } else {
        return b.bonus_value - a.bonus_value;
      }
    });

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 font-sans selection:bg-emerald-500/30">
      {/* Header / Stats Bar */}
      <header className="border-b border-stone-800 bg-stone-900/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-900/20">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold uppercase tracking-tighter">QuestLog</h1>
              <div className="flex items-center gap-2">
                <p className="text-[10px] text-stone-500 font-mono">LVL {stats.level} ADVENTURER</p>
                {stats.prestige > 0 && (
                  <span className="text-[8px] px-1.5 py-0.5 bg-amber-500/20 text-amber-400 rounded-full font-black uppercase tracking-tighter border border-amber-500/30">
                    Prestige {stats.prestige}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="font-mono font-bold text-amber-200">{stats.gold}</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-blue-400" />
              <span className="font-mono font-bold text-blue-200">{stats.experience}</span>
            </div>
            <button 
              onClick={() => setShowShop(!showShop)}
              className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${showShop ? 'bg-amber-500 text-stone-950' : 'bg-stone-800 text-stone-400 hover:bg-stone-700'}`}
            >
              {showShop ? 'Back to Adventure' : 'Visit Shop'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Column: Player Info */}
        <div className="space-y-6">
          <section className="bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-xl">
            <h2 className="text-xs font-bold text-stone-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Shield className="w-3 h-3" /> Character Vitals
            </h2>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5 font-mono">
                  <span className="text-stone-400 uppercase tracking-widest">Vitality</span>
                  <span className="text-rose-400 font-bold">{Math.round(stats.health)} / {stats.max_health}</span>
                </div>
                <div className="h-2 bg-stone-800 rounded-full overflow-hidden border border-stone-700/30">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(stats.health / stats.max_health) * 100}%` }}
                    className="h-full bg-gradient-to-r from-rose-600 to-rose-400 shadow-[0_0_10px_rgba(225,29,72,0.3)]"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5 font-mono">
                  <span className="text-stone-400 uppercase tracking-widest">Mana</span>
                  <span className="text-blue-400 font-bold">{Math.round(stats.mana)} / {stats.max_mana}</span>
                </div>
                <div className="h-2 bg-stone-800 rounded-full overflow-hidden border border-stone-700/30">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(stats.mana / stats.max_mana) * 100}%` }}
                    className="h-full bg-gradient-to-r from-blue-600 to-blue-400 shadow-[0_0_10px_rgba(37,99,235,0.3)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-stone-800/50 p-3 rounded-xl border border-stone-700/50">
                  <p className="text-[10px] text-stone-500 uppercase font-bold mb-1">Attack</p>
                  <div className="flex items-center gap-2">
                    <Sword className="w-4 h-4 text-rose-400" />
                    <span className="font-mono font-bold">{effectiveStats.attack}</span>
                    {effectiveStats.attack > stats.attack && (
                      <span className="text-[10px] text-emerald-500">+{effectiveStats.attack - stats.attack}</span>
                    )}
                  </div>
                </div>
                <div className="bg-stone-800/50 p-3 rounded-xl border border-stone-700/50">
                  <p className="text-[10px] text-stone-500 uppercase font-bold mb-1">Defense</p>
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-400" />
                    <span className="font-mono font-bold">{effectiveStats.defense}</span>
                    {effectiveStats.defense > stats.defense && (
                      <span className="text-[10px] text-emerald-500">+{effectiveStats.defense - stats.defense}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="relative group">
                  <div className="flex items-center justify-between p-2.5 bg-stone-800/40 rounded-xl border border-stone-800/60 group-hover:border-rose-500/30 transition-all overflow-hidden">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-1.5 rounded-lg ${stats.equipped_weapon ? 'bg-rose-500/20 text-rose-400' : 'bg-stone-800 text-stone-600'}`}>
                        <Sword className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] text-stone-500 uppercase font-black tracking-widest">Weapon Slot</span>
                        <AnimatePresence mode="wait">
                          <motion.span 
                            key={stats.equipped_weapon || 'none'}
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            className={`text-xs font-bold ${stats.equipped_weapon ? 'text-rose-200' : 'text-stone-600 italic'}`}
                          >
                            {stats.equipped_weapon || 'Empty Slot'}
                          </motion.span>
                        </AnimatePresence>
                      </div>
                    </div>
                    {stats.equipped_weapon && (
                      <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="bg-rose-500/10 p-1 rounded-full"
                      >
                        <Sparkles className="w-2.5 h-2.5 text-rose-400 animate-pulse" />
                      </motion.div>
                    )}
                  </div>
                </div>

                <div className="relative group">
                  <div className="flex items-center justify-between p-2.5 bg-stone-800/40 rounded-xl border border-stone-800/60 group-hover:border-blue-500/30 transition-all overflow-hidden">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-1.5 rounded-lg ${stats.equipped_armor ? 'bg-blue-500/20 text-blue-400' : 'bg-stone-800 text-stone-600'}`}>
                        <Shield className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] text-stone-500 uppercase font-black tracking-widest">Armor Slot</span>
                        <AnimatePresence mode="wait">
                          <motion.span 
                            key={stats.equipped_armor || 'none'}
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            className={`text-xs font-bold ${stats.equipped_armor ? 'text-blue-200' : 'text-stone-600 italic'}`}
                          >
                            {stats.equipped_armor || 'Empty Slot'}
                          </motion.span>
                        </AnimatePresence>
                      </div>
                    </div>
                    {stats.equipped_armor && (
                      <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="bg-blue-500/10 p-1 rounded-full"
                      >
                        <Sparkles className="w-2.5 h-2.5 text-blue-400 animate-pulse" />
                      </motion.div>
                    )}
                  </div>
                </div>
              </div>

              <button 
                onClick={heal}
                disabled={stats.gold < 20 || stats.health === stats.max_health}
                className="w-full py-3 bg-stone-800 hover:bg-stone-700 disabled:opacity-30 disabled:cursor-not-allowed rounded-xl transition-all flex items-center justify-center gap-2 border border-stone-700 group"
              >
                <Heart className="w-4 h-4 text-rose-500 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-bold">Heal (20 Gold)</span>
              </button>

              {stats.level >= 10 && (
                <button 
                  onClick={performPrestige}
                  className="w-full py-3 bg-gradient-to-r from-amber-600 to-amber-400 text-stone-950 rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-amber-900/20 hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                >
                  <Trophy className="w-4 h-4" />
                  Ascend (Prestige)
                </button>
              )}
            </div>
          </section>

          <section className="bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-bold text-stone-500 uppercase tracking-widest flex items-center gap-2">
                <Backpack className="w-3 h-3" /> Inventory
              </h2>
              <div className="flex items-center gap-2">
                <select 
                  value={inventorySort}
                  onChange={(e) => setInventorySort(e.target.value as 'name' | 'bonus')}
                  className="bg-stone-800 text-[10px] text-stone-400 border border-stone-700 rounded px-1 py-0.5 outline-none"
                >
                  <option value="name">Name</option>
                  <option value="bonus">Bonus</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-1 mb-4">
              {['all', 'weapon', 'armor', 'consumable'].map((type) => (
                <button
                  key={type}
                  onClick={() => setInventoryFilter(type as any)}
                  className={`text-[9px] px-2 py-1 rounded-md uppercase font-bold transition-all ${inventoryFilter === type ? 'bg-emerald-500 text-stone-950' : 'bg-stone-800 text-stone-500 hover:bg-stone-700'}`}
                >
                  {type}
                </button>
              ))}
            </div>

            {filteredInventory.length === 0 ? (
              <p className="text-xs text-stone-600 italic text-center py-4">No items found...</p>
            ) : (
              <div className="space-y-2">
                {filteredInventory.map(item => (
                  <div key={item.id} className="group flex justify-between items-center bg-stone-800/30 p-2.5 rounded-xl border border-stone-800 hover:border-stone-600 transition-all">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        item.item_type === 'weapon' ? 'bg-rose-500/10 text-rose-400' : 
                        item.item_type === 'armor' ? 'bg-blue-500/10 text-blue-400' : 
                        'bg-emerald-500/10 text-emerald-400'
                      }`}>
                        {item.item_type === 'weapon' ? <Sword className="w-4 h-4" /> : 
                         item.item_type === 'armor' ? <Shield className="w-4 h-4" /> : 
                         <Package className="w-4 h-4" />}
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold">{item.item_name}</span>
                          {(stats.equipped_weapon === item.item_name || stats.equipped_armor === item.item_name) && (
                            <span className="text-[8px] px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full font-black uppercase tracking-tighter">Equipped</span>
                          )}
                        </div>
                        <span className="text-[10px] text-stone-500 uppercase font-black tracking-widest leading-none">
                          {item.item_type} <span className="text-stone-700 mx-1">•</span> {item.item_type === 'consumable' ? `x${item.quantity}` : `+${item.bonus_value}`} {item.item_type === 'weapon' ? 'ATK' : item.item_type === 'armor' ? 'DEF' : 'Effect'}
                        </span>
                      </div>
                    </div>
                    {item.item_type === 'consumable' ? (
                      <button 
                        onClick={() => useItem(item)}
                        className="text-[10px] px-3 py-1 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 rounded-md transition-all font-bold"
                      >
                        Use
                      </button>
                    ) : (
                      <button 
                        onClick={() => {
                          if (stats.equipped_weapon === item.item_name || stats.equipped_armor === item.item_name) {
                            unequipItem(item.item_type as 'weapon' | 'armor');
                          } else {
                            equipItem(item);
                          }
                        }}
                        className={`text-[10px] px-2 py-1 rounded-md transition-all ${
                          stats.equipped_weapon === item.item_name || stats.equipped_armor === item.item_name 
                            ? 'bg-rose-500/20 text-rose-400 hover:bg-rose-500/30' 
                            : 'bg-stone-700 hover:bg-stone-600'
                        }`}
                      >
                        {stats.equipped_weapon === item.item_name || stats.equipped_armor === item.item_name ? 'Unequip' : 'Equip'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Center Column: Combat Area or Shop */}
        <div className="md:col-span-2 space-y-6">
          <AnimatePresence mode="wait">
            {showShop ? (
              <motion.section 
                key="shop"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-stone-900 border border-stone-800 rounded-3xl p-8 shadow-2xl min-h-[400px]"
              >
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-black uppercase italic tracking-tight flex items-center gap-3">
                    <Coins className="w-8 h-8 text-amber-400" /> Merchant's Stall
                  </h2>
                  <div className="text-right">
                    <p className="text-[10px] text-stone-500 uppercase font-bold">Your Gold</p>
                    <p className="text-xl font-mono font-bold text-amber-200">{stats.gold}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {SHOP_ITEMS.map(item => (
                    <div key={item.name} className="bg-stone-800/50 border border-stone-700 p-4 rounded-2xl flex flex-col justify-between group hover:border-amber-500/50 transition-colors">
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-bold text-stone-100">{item.name}</h3>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-bold ${item.type === 'weapon' ? 'bg-rose-500/20 text-rose-400' : 'bg-blue-500/20 text-blue-400'}`}>
                            {item.type}
                          </span>
                        </div>
                        <p className="text-xs text-stone-400 mb-4">{item.description}</p>
                      </div>
                      <button 
                        onClick={() => buyItem(item)}
                        disabled={stats.gold < item.price}
                        className="w-full py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-30 disabled:cursor-not-allowed rounded-xl text-stone-950 text-xs font-black uppercase tracking-widest transition-all"
                      >
                        Buy for {item.price} Gold
                      </button>
                    </div>
                  ))}
                </div>
              </motion.section>
            ) : (
              <motion.section 
                key="combat"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-stone-900 border border-stone-800 rounded-3xl overflow-hidden shadow-2xl relative min-h-[400px] flex flex-col"
              >
                <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 to-transparent pointer-events-none" />
                
                <div className="flex-1 flex flex-col items-center justify-center p-8">
                  <AnimatePresence mode="wait">
                    {isFighting && currentMonster ? (
                      <motion.div 
                        key={currentMonster.name}
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 1.1, y: -20 }}
                        className="flex flex-col items-center gap-6 w-full max-w-xs"
                      >
                        <div className="relative">
                          <div className="absolute -inset-4 bg-rose-500/20 blur-2xl rounded-full animate-pulse" />
                          <img 
                            src={currentMonster.image} 
                            alt={currentMonster.name}
                            className="w-48 h-48 rounded-3xl object-cover border-4 border-stone-800 shadow-2xl relative z-10"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                                               <div className="text-center space-y-2 w-full">
                          <h3 className="text-2xl font-black uppercase tracking-tighter italic">{currentMonster.name}</h3>
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px] font-mono text-stone-500 uppercase">
                              <span>Monster HP</span>
                              <span>{currentMonster.health} / {currentMonster.maxHealth}</span>
                            </div>
                            <div className="h-1.5 bg-stone-800 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: "100%" }}
                                animate={{ width: `${(currentMonster.health / currentMonster.maxHealth) * 100}%` }}
                                className="h-full bg-rose-500"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="w-full grid grid-cols-1 gap-3">
                          <button 
                            onClick={() => attackMonster()}
                            className="w-full py-4 bg-rose-600 hover:bg-rose-500 active:scale-95 rounded-2xl transition-all flex items-center justify-center gap-3 shadow-lg shadow-rose-900/40 group"
                          >
                            <Sword className="w-6 h-6 text-white group-hover:rotate-12 transition-transform" />
                            <span className="text-lg font-black uppercase italic tracking-tight">Attack!</span>
                          </button>
                          
                          <div className="grid grid-cols-2 gap-2">
                            {SKILLS.map(skill => (
                              <button
                                key={skill.name}
                                onClick={() => attackMonster(skill)}
                                disabled={stats.mana < skill.cost}
                                title={skill.description}
                                className={`flex items-center justify-between px-3 py-2 rounded-xl text-[10px] font-bold transition-all border ${
                                  stats.mana >= skill.cost 
                                    ? 'bg-blue-600/20 border-blue-500/30 text-blue-300 hover:bg-blue-600/30' 
                                    : 'bg-stone-800 border-stone-700 text-stone-500 cursor-not-allowed'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  {skill.icon}
                                  <span>{skill.name}</span>
                                </div>
                                <span className="font-mono">{skill.cost} MP</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4 w-full">
                        {MONSTERS.map(monster => {
                          // Scale monster stats based on player level
                          const scaledMonster = {
                            ...monster,
                            health: Math.floor(monster.health * (1 + (stats.level - 1) * 0.2)),
                            maxHealth: Math.floor(monster.maxHealth * (1 + (stats.level - 1) * 0.2)),
                            attack: Math.floor(monster.attack * (1 + (stats.level - 1) * 0.15)),
                            rewardGold: Math.floor(monster.rewardGold * (1 + (stats.level - 1) * 0.1)),
                            rewardExp: Math.floor(monster.rewardExp * (1 + (stats.level - 1) * 0.1)),
                          };
                          return (
                            <button
                              key={monster.name}
                              onClick={() => {
                                setCurrentMonster(scaledMonster);
                                setIsFighting(true);
                                addLog(`A wild ${monster.name} appeared!`);
                              }}
                              className="group relative overflow-hidden bg-stone-800/40 border border-stone-800 hover:border-emerald-500/50 p-4 rounded-2xl transition-all text-left"
                            >
                              <div className="flex flex-col gap-3">
                                <img 
                                  src={monster.image} 
                                  alt={monster.name} 
                                  className="w-full h-24 object-cover rounded-xl opacity-80 group-hover:opacity-100 transition-opacity"
                                  referrerPolicy="no-referrer"
                                />
                                <div>
                                  <h3 className="text-sm font-bold text-stone-100">{monster.name}</h3>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Heart className="w-3 h-3 text-rose-500" />
                                    <span className="text-[10px] text-stone-400 font-mono">{scaledMonster.maxHealth} HP</span>
                                  </div>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Sword className="w-3 h-3 text-rose-400" />
                                    <span className="text-[10px] text-stone-400 font-mono">{scaledMonster.attack} ATK</span>
                                  </div>
                                </div>
                              </div>
                              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <ChevronRight className="w-4 h-4 text-emerald-500" />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Battle Log */}
                <div className="bg-stone-950/80 border-t border-stone-800 p-4 font-mono">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] text-stone-500 uppercase font-bold tracking-widest">Battle Log</span>
                  </div>
                  <div className="space-y-1">
                    {logs.map((log, i) => (
                      <motion.p 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1 - i * 0.2, x: 0 }}
                        key={i} 
                        className="text-xs text-stone-300"
                      >
                        <span className="text-stone-600 mr-2">[{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}]</span>
                        {log}
                      </motion.p>
                    ))}
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </main>

      <footer className="max-w-4xl mx-auto p-8 text-center">
        <p className="text-[10px] text-stone-700 uppercase tracking-[0.3em] font-bold">
          Progress is automatically saved to local SQLite database
        </p>
      </footer>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import {
  CATALOG,
  INITIAL_POINTS,
  INITIAL_STATS,
  MAX_DRAFT_TURNS,
  PLAYER_COLORS,
} from './data/catalog';
import {
  BattleLogEntry,
  DraftSelection,
  FloatingFeedback,
  GamePhase,
  MarketItemState,
  PlayerState,
  TeamId,
} from './types/game';
import {
  buildRoundTurnOrder,
  executeSkillAction,
  processTurnStart,
} from './utils/battleEngine';
import {
  decideCpuBattleAction,
  decideCpuDraftSelection,
  pickCpuArchetypes,
} from './utils/cpuBrain';
import { soundFX } from './utils/sound';
import { createInitialMarket, fluctuateMarket } from './utils/volatility';
import { SetupScreen } from './components/SetupScreen';
import { DraftScreen } from './components/DraftScreen';
import { BattleScreen } from './components/BattleScreen';
import { ResultScreen } from './components/ResultScreen';

function createInitialPlayers(
  count: number,
  names: string[],
  isCpuFlags: boolean[],
  startingPoints: number,
  isTeamBattle: boolean,
  teams: TeamId[]
): PlayerState[] {
  const assignedTeams = isTeamBattle ? teams.slice(0, count) : undefined;
  const archetypes = pickCpuArchetypes(count, assignedTeams);
  return Array.from({ length: count }).map((_, idx) => {
    const isCpu = Boolean(isCpuFlags[idx]);
    const fallbackName = isCpu ? `CPU ${idx + 1}` : `Player ${idx + 1}`;
    return {
      id: idx + 1,
      name: names[idx]?.trim() || fallbackName,
      isCpu,
      team: isTeamBattle ? teams[idx] : undefined,
      cpuArchetype: isCpu ? archetypes[idx] : undefined,
      color: PLAYER_COLORS[idx],
      points: startingPoints,
      maxHp: INITIAL_STATS.HP,
      hp: INITIAL_STATS.HP,
    stats: {
      ATK: INITIAL_STATS.ATK,
      MAG: INITIAL_STATS.MAG,
      DEF: INITIAL_STATS.DEF,
      AVD: INITIAL_STATS.AVD,
      SPD: INITIAL_STATS.SPD,
    },
    statPurchases: {
      HP: 0,
      ATK: 0,
      MAG: 0,
      DEF: 0,
      AVD: 0,
      SPD: 0,
    },
    activeSkills: [],
    passiveSkills: [],
    alive: true,
    poisonTurns: 0,
    poisonDamage: 0,
    defReduction: 0,
    ironGuardTurns: 0,
    ironGuardDef: 0,
    warCryTurns: 0,
    warCryPct: 0,
    accelTurns: 0,
    accelSpd: 0,
    accelAvd: 0,
    reflectBarrierTurns: 0,
    reflectBarrierPct: 0,
    echoStanceTurns: 0,
    echoStancePct: 0,
    rallyTurns: 0,
    rallyPct: 0,
    rallyDef: 0,
    guardianCoverTurns: 0,
    guardianCoverPct: 0,
    healPenaltyTurns: 0,
    healBlock: 0,
    recklessTurns: 0,
    weakenTurns: 0,
    slowTurns: 0,
    slowSpd: 0,
    vulnerableTurns: 0,
    vulnerablePct: 0,
    reactiveArmorTurns: 0,
    reactiveArmorDef: 0,
    retaliationSpdTurns: 0,
    retaliationSpdVal: 0,
    battleAtkBonus: 0,
    battleMagBonus: 0,
    evadeBoostReady: false,
    manaCycleUsedThisTurn: false,
      totalDamageDealt: 0,
      kills: 0,
    };
  });
}

function buildTurnSelectionsWithCpu(
  currentPlayers: PlayerState[],
  currentMarket: Record<string, MarketItemState>,
  turn: number,
  maxTurns: number
): {
  playersWithArchetypes: PlayerState[];
  selections: Record<number, DraftSelection>;
} {
  const selections: Record<number, DraftSelection> = {};
  const pickedThisTurn = new Set<string>();
  const workingPlayers = currentPlayers.map((p) => ({ ...p }));

  for (let i = 0; i < workingPlayers.length; i++) {
    const p = workingPlayers[i];
    if (!p.isCpu) {
      selections[p.id] = null;
      continue;
    }
    const decision = decideCpuDraftSelection(
      p,
      workingPlayers,
      currentMarket,
      turn,
      maxTurns,
      pickedThisTurn
    );
    selections[p.id] = decision.selection;
    workingPlayers[i] = { ...p, cpuArchetype: decision.nextArchetype };
    if (decision.selection?.type === 'item') {
      pickedThisTurn.add(decision.selection.itemId);
    }
  }

  return { playersWithArchetypes: workingPlayers, selections };
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('SETUP');
  const [playerCount, setPlayerCount] = useState<number>(2);
  const [playerNames, setPlayerNames] = useState<string[]>([
    'Player 1',
    'Player 2',
    'Player 3',
    'Player 4',
  ]);
  const [playerIsCpu, setPlayerIsCpu] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);
  const [teamMode, setTeamMode] = useState<boolean>(false);
  const [playerTeams, setPlayerTeams] = useState<TeamId[]>(['A', 'A', 'B', 'B']);
  const [maxDraftTurns, setMaxDraftTurns] = useState<number>(MAX_DRAFT_TURNS);
  const [initialPoints, setInitialPoints] = useState<number>(INITIAL_POINTS);
  const [muted, setMuted] = useState<boolean>(false);

  // Draft state
  const [players, setPlayers] = useState<PlayerState[]>([]);
  const [draftTurn, setDraftTurn] = useState<number>(1);
  const [market, setMarket] = useState<Record<string, MarketItemState>>(() =>
    createInitialMarket()
  );
  const [selections, setSelections] = useState<Record<number, DraftSelection>>(
    {}
  );

  // Battle state
  const [battleRound, setBattleRound] = useState<number>(1);
  const [turnOrder, setTurnOrder] = useState<number[]>([]);
  const [turnPointer, setTurnPointer] = useState<number>(0);
  const [logs, setLogs] = useState<BattleLogEntry[]>([]);
  const [feedbacks, setFeedbacks] = useState<FloatingFeedback[]>([]);
  const [endedEarly, setEndedEarly] = useState<boolean>(false);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.muted = next;
      return next;
    });
  }, []);

  const pushFeedbacks = useCallback((newFbs: FloatingFeedback[]) => {
    if (newFbs.length === 0) return;
    setFeedbacks((prev) => [...prev, ...newFbs]);
    setTimeout(() => {
      const ids = new Set(newFbs.map((f) => f.id));
      setFeedbacks((prev) => prev.filter((f) => !ids.has(f.id)));
    }, 1350);
  }, []);

  const startDraftPhase = useCallback(() => {
    const isTeamBattle = playerCount === 4 && teamMode;
    const initialPlayers = createInitialPlayers(
      playerCount,
      playerNames,
      playerIsCpu,
      initialPoints,
      isTeamBattle,
      playerTeams
    );
    const freshMarket = createInitialMarket();
    const { playersWithArchetypes, selections: turn1Selections } =
      buildTurnSelectionsWithCpu(initialPlayers, freshMarket, 1, maxDraftTurns);

    setPlayers(playersWithArchetypes);
    setDraftTurn(1);
    setMarket(freshMarket);
    setSelections(turn1Selections);
    setLogs([]);
    setFeedbacks([]);
    setEndedEarly(false);
    soundFX.playMarketShift();
    setPhase('DRAFT');
  }, [
    playerCount,
    playerNames,
    playerIsCpu,
    initialPoints,
    teamMode,
    playerTeams,
    maxDraftTurns,
  ]);

  const handleSelectCard = useCallback(
    (playerId: number, itemId: string) => {
      const player = players.find((p) => p.id === playerId);
      const item = CATALOG.find((c) => c.id === itemId);
      if (!player || player.isCpu || !item) return;

      // Toggle off if already selected on this turn
      const existing = selections[playerId];
      if (existing?.type === 'item' && existing.itemId === itemId) {
        soundFX.playSelect();
        setSelections((prev) => ({ ...prev, [playerId]: null }));
        return;
      }

      // Check already owned skill
      if (
        item.category === 'active' &&
        player.activeSkills.some((s) => s.itemId === itemId)
      ) {
        return;
      }
      if (
        item.category === 'passive' &&
        player.passiveSkills.some((s) => s.itemId === itemId)
      ) {
        return;
      }
      if (player.points < item.cost) return;

      soundFX.playSelect();
      setSelections((prev) => ({
        ...prev,
        [playerId]: { type: 'item', itemId },
      }));
    },
    [players, selections]
  );

  const handleSelectPass = useCallback(
    (playerId: number) => {
      const player = players.find((p) => p.id === playerId);
      if (!player || player.isCpu) return;
      soundFX.playSelect();
      setSelections((prev) => ({
        ...prev,
        [playerId]:
          prev[playerId]?.type === 'pass' ? null : { type: 'pass' },
      }));
    },
    [players]
  );

  const handleAllPass = useCallback(() => {
    soundFX.playSelect();
    setSelections((prev) => {
      const next = { ...prev };
      for (const p of players) {
        if (next[p.id] === null) {
          next[p.id] = { type: 'pass' };
        }
      }
      return next;
    });
  }, [players]);

  const beginBattle = useCallback(
    (finalPlayers: PlayerState[]) => {
      const order = buildRoundTurnOrder(finalPlayers);
      const firstActorId = order[0];
      const startRes = processTurnStart(finalPlayers, firstActorId, 1);

      const isTeamBattle = finalPlayers.some((p) => Boolean(p.team));
      setPlayers(startRes.players);
      setBattleRound(1);
      setTurnOrder(order);
      setTurnPointer(0);
      setEndedEarly(false);
      setLogs([
        {
          id: `sys_start_${Date.now()}`,
          round: 1,
          message: `${
            isTeamBattle ? '2vs2 チームバトル開始！' : 'バトルフェーズ開始！'
          } SPD順にターンが進行します。`,
          tone: 'system',
        },
        ...startRes.logs.reverse(),
      ]);
      pushFeedbacks(startRes.feedbacks);
      soundFX.playMarketShift();
      setPhase('BATTLE');
    },
    [pushFeedbacks]
  );

  const handleAdvanceDraftTurn = useCallback(() => {
    // Commit current turn purchases using current market values
    const updatedPlayers = players.map((p) => {
      const sel = selections[p.id];
      if (!sel || sel.type !== 'item') return p;

      const item = CATALOG.find((c) => c.id === sel.itemId);
      if (!item || p.points < item.cost) return p;

      const m = market[item.id];
      const val = m.currentValue;
      const next: PlayerState = {
        ...p,
        points: p.points - item.cost,
        stats: { ...p.stats },
        statPurchases: { ...p.statPurchases },
        activeSkills: [...p.activeSkills],
        passiveSkills: [...p.passiveSkills],
      };

      if (item.category === 'stat' && item.statKey) {
        next.statPurchases[item.statKey] += 1;
        if (item.statKey === 'HP') {
          next.maxHp += val;
          next.hp += val;
        } else {
          next.stats[item.statKey] += val;
        }
      } else if (item.category === 'active' && item.skillCategory && item.targetType) {
        next.activeSkills.push({
          itemId: item.id,
          name: item.name,
          skillCategory: item.skillCategory,
          scalingStat: item.scalingStat,
          acquiredValue: val,
          acquiredSecondaryValue: m.secondaryCurrentValue,
          cooldown: item.cooldown ?? 0,
          remainingCooldown: 0,
          maxEnergy: item.maxEnergy,
          currentEnergy: item.maxEnergy ? 0 : undefined,
          energyChargePct: item.energyChargePct,
          targetType: item.targetType,
          hitCount: item.hitCount ?? 1,
          sureHit: item.sureHit,
          ignoreDef: item.ignoreDef,
          armorPiercePct: item.armorPiercePct,
          statScale: item.statScale,
          flatBonus: item.flatBonus,
          varianceRange: item.varianceRange,
          executeScaling: item.executeScaling,
          effectTag: item.effectTag,
          traitLabel: item.traitLabel,
          description: item.description,
        });
      } else if (item.category === 'passive' && item.passiveId) {
        next.passiveSkills.push({
          itemId: item.id,
          passiveId: item.passiveId,
          name: item.name,
          acquiredValue: val,
          valueDecimals: item.valueDecimals,
          traitLabel: item.traitLabel,
          description: item.description,
        });
      }

      return next;
    });

    if (draftTurn >= maxDraftTurns) {
      beginBattle(updatedPlayers);
      return;
    }

    const nextTurn = draftTurn + 1;
    const nextMarket = fluctuateMarket(market);
    const { playersWithArchetypes, selections: nextSelections } =
      buildTurnSelectionsWithCpu(
        updatedPlayers,
        nextMarket,
        nextTurn,
        maxDraftTurns
      );

    setPlayers(playersWithArchetypes);
    setDraftTurn(nextTurn);
    setMarket(nextMarket);
    setSelections(nextSelections);
    soundFX.playMarketShift();
  }, [players, selections, market, draftTurn, maxDraftTurns, beginBattle]);

  const advanceToNextAliveTurn = useCallback(
    (
      currentPlayers: PlayerState[],
      currentRound: number,
      currentOrder: number[],
      currentPointer: number,
      accumulatedLogs: BattleLogEntry[],
      accumulatedFeedbacks: FloatingFeedback[]
    ) => {
      let workingPlayers = currentPlayers;
      let workingRound = currentRound;
      let workingOrder = currentOrder;
      let ptr = currentPointer;
      const extraLogs: BattleLogEntry[] = [...accumulatedLogs];
      const extraFeedbacks: FloatingFeedback[] = [...accumulatedFeedbacks];

      // Safety loop to find next living actor (or end if match decided)
      const isTeamBattle = workingPlayers.some((p) => Boolean(p.team));
      for (let guard = 0; guard < 16; guard++) {
        const matchDone = isTeamBattle
          ? new Set(
              workingPlayers
                .filter((p) => p.alive && p.team)
                .map((p) => p.team!)
            ).size <= 1
          : workingPlayers.filter((p) => p.alive).length <= 1;
        if (matchDone) {
          setPlayers(workingPlayers);
          setLogs((prev) => [...extraLogs.reverse(), ...prev]);
          pushFeedbacks(extraFeedbacks);
          soundFX.playVictory();
          setPhase('RESULT');
          return;
        }

        ptr += 1;
        if (ptr >= workingOrder.length) {
          workingRound += 1;
          workingOrder = buildRoundTurnOrder(workingPlayers);
          ptr = 0;
          extraLogs.push({
            id: `sys_r_${workingRound}_${Date.now()}`,
            round: workingRound,
            message: `ラウンド ${workingRound} 開始（SPD順再決定）`,
            tone: 'system',
          });
        }

        const nextActorId = workingOrder[ptr];
        const nextActor = workingPlayers.find((p) => p.id === nextActorId);
        if (!nextActor || !nextActor.alive) continue;

        const startRes = processTurnStart(
          workingPlayers,
          nextActorId,
          workingRound
        );
        workingPlayers = startRes.players;
        extraLogs.push(...startRes.logs);
        extraFeedbacks.push(...startRes.feedbacks);

        if (startRes.actorStillAlive) {
          setPlayers(workingPlayers);
          setBattleRound(workingRound);
          setTurnOrder(workingOrder);
          setTurnPointer(ptr);
          setLogs((prev) => [...extraLogs.reverse(), ...prev]);
          pushFeedbacks(extraFeedbacks);
          return;
        }
      }

      // Fallback if loop ends with <=1 survivor
      setPlayers(workingPlayers);
      setLogs((prev) => [...extraLogs.reverse(), ...prev]);
      pushFeedbacks(extraFeedbacks);
      setPhase('RESULT');
    },
    [pushFeedbacks]
  );

  const handleExecuteSkill = useCallback(
    (skillId: string | null, targetId: number | null) => {
      const actorId = turnOrder[turnPointer];
      if (!actorId) return;

      const res = executeSkillAction(
        players,
        actorId,
        skillId,
        targetId,
        battleRound
      );

      if (res.hitOccurred) soundFX.playHit();
      else if (res.healOccurred) soundFX.playHeal();
      else if (res.buffOccurred) soundFX.playBuff();
      else if (res.missOccurred) soundFX.playMiss();
      else soundFX.playSelect();

      advanceToNextAliveTurn(
        res.players,
        battleRound,
        turnOrder,
        turnPointer,
        res.logs,
        res.feedbacks
      );
    },
    [players, turnOrder, turnPointer, battleRound, advanceToNextAliveTurn]
  );

  const handleEndMatchEarly = useCallback(() => {
    setEndedEarly(true);
    setPhase('RESULT');
  }, []);

  useEffect(() => {
    if (phase !== 'BATTLE') return;
    const currentId = turnOrder[turnPointer];
    const currentActor = players.find((p) => p.id === currentId);
    if (!currentActor || !currentActor.alive || !currentActor.isCpu) return;

    const timer = window.setTimeout(() => {
      const decision = decideCpuBattleAction(
        currentActor,
        players,
        battleRound
      );
      handleExecuteSkill(decision.skillId, decision.targetId);
    }, 650);

    return () => window.clearTimeout(timer);
  }, [phase, turnOrder, turnPointer, players, battleRound, handleExecuteSkill]);

  const handleTogglePlayerCpu = useCallback((idx: number) => {
    setPlayerIsCpu((prev) => {
      const next = [...prev];
      const becomingCpu = !next[idx];
      next[idx] = becomingCpu;

      setPlayerNames((namesPrev) => {
        const namesCopy = [...namesPrev];
        const cur = namesCopy[idx]?.trim() ?? '';
        if (becomingCpu && (cur === `Player ${idx + 1}` || cur === '')) {
          namesCopy[idx] = `CPU ${idx + 1}`;
        } else if (!becomingCpu && (cur === `CPU ${idx + 1}` || cur === '')) {
          namesCopy[idx] = `Player ${idx + 1}`;
        }
        return namesCopy;
      });

      return next;
    });
  }, []);

  const handleApplySoloCpuPreset = useCallback(() => {
    setPlayerIsCpu([false, true, true, true]);
    setPlayerNames((prev) =>
      prev.map((name, idx) => {
        const trimmed = name.trim();
        if (idx === 0) {
          return trimmed === 'CPU 1' || trimmed === '' ? 'Player 1' : name;
        }
        return trimmed === `Player ${idx + 1}` || trimmed === ''
          ? `CPU ${idx + 1}`
          : name;
      })
    );
  }, []);

  const handleApplyLocalPvpPreset = useCallback(() => {
    setPlayerIsCpu([false, false, false, false]);
    setPlayerNames((prev) =>
      prev.map((name, idx) => {
        const trimmed = name.trim();
        return trimmed === `CPU ${idx + 1}` || trimmed === ''
          ? `Player ${idx + 1}`
          : name;
      })
    );
  }, []);

  const handleTogglePlayerTeam = useCallback((idx: number) => {
    setPlayerTeams((prev) => {
      const next = [...prev];
      next[idx] = next[idx] === 'A' ? 'B' : 'A';
      return next;
    });
  }, []);

  const handleRandomizeTeams = useCallback(() => {
    const pool: TeamId[] = ['A', 'A', 'B', 'B'];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setPlayerTeams(pool);
  }, []);

  const renderPhaseScreen = () => {
    if (phase === 'SETUP') {
      return (
        <SetupScreen
          playerCount={playerCount}
          playerNames={playerNames}
          playerIsCpu={playerIsCpu}
          teamMode={teamMode}
          playerTeams={playerTeams}
          draftTurns={maxDraftTurns}
          initialPoints={initialPoints}
          muted={muted}
          onChangePlayerCount={setPlayerCount}
          onChangePlayerName={(idx, name) =>
            setPlayerNames((prev) => {
              const copy = [...prev];
              copy[idx] = name;
              return copy;
            })
          }
          onTogglePlayerCpu={handleTogglePlayerCpu}
          onChangeTeamMode={setTeamMode}
          onTogglePlayerTeam={handleTogglePlayerTeam}
          onRandomizeTeams={handleRandomizeTeams}
          onApplySoloCpuPreset={handleApplySoloCpuPreset}
          onApplyLocalPvpPreset={handleApplyLocalPvpPreset}
          onChangeDraftTurns={setMaxDraftTurns}
          onChangeInitialPoints={setInitialPoints}
          onToggleMute={toggleMute}
          onStartGame={startDraftPhase}
        />
      );
    }

    if (phase === 'DRAFT') {
      return (
        <DraftScreen
          players={players}
          turn={draftTurn}
          maxTurns={maxDraftTurns}
          market={market}
          selections={selections}
          muted={muted}
          onSelectCard={handleSelectCard}
          onSelectPass={handleSelectPass}
          onAllPass={handleAllPass}
          onAdvanceTurn={handleAdvanceDraftTurn}
          onToggleMute={toggleMute}
          onEndMatchEarly={handleEndMatchEarly}
        />
      );
    }

    if (phase === 'BATTLE') {
      return (
        <BattleScreen
          players={players}
          round={battleRound}
          turnOrder={turnOrder}
          currentActorId={turnOrder[turnPointer]}
          logs={logs}
          feedbacks={feedbacks}
          muted={muted}
          onExecuteSkill={handleExecuteSkill}
          onToggleMute={toggleMute}
          onEndMatchEarly={handleEndMatchEarly}
        />
      );
    }

    return (
      <ResultScreen
        players={players}
        round={battleRound}
        endedEarly={endedEarly}
        logs={logs}
        onRematchSamePlayers={startDraftPhase}
        onBackToSetup={() => setPhase('SETUP')}
      />
    );
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 h-[env(safe-area-inset-top)] bg-slate-950 z-50 pointer-events-none"
      />
      {renderPhaseScreen()}
    </>
  );
}

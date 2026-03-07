"""Fight engine: HP, damage, combo logic.

Pure game logic - no network, no AI. Takes actions as input, outputs state and events.
"""

import time
from dataclasses import dataclass, field
from enum import Enum
from typing import Optional


class Action(str, Enum):
    PUNCH = "PUNCH"
    BLOCK = "BLOCK"
    DODGE = "DODGE"
    IDLE = "IDLE"


class EventType(str, Enum):
    HIT = "hit"
    BLOCKED = "blocked"
    DODGED = "dodged"
    CLASH = "clash"


@dataclass
class PlayerState:
    name: str
    hp: int = 100
    max_hp: int = 100
    current_action: Action = Action.IDLE
    combo_count: int = 0
    last_action_time: float = 0.0
    cooldown_until: float = 0.0

    def is_on_cooldown(self, now: float) -> bool:
        return now < self.cooldown_until

    def set_action(self, action: Action, now: float, cooldown: float = 0.5):
        self.current_action = action
        self.last_action_time = now
        self.cooldown_until = now + cooldown

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "hp": self.hp,
            "maxHp": self.max_hp,
            "action": self.current_action.value,
            "combo": self.combo_count,
        }


@dataclass
class DamageEvent:
    event_type: EventType
    attacker: str
    defender: str
    damage_dealt: int
    is_combo: bool
    combo_count: int
    is_ko: bool
    timestamp: float

    def to_dict(self) -> dict:
        return {
            "type": self.event_type.value,
            "attacker": self.attacker,
            "defender": self.defender,
            "damage": self.damage_dealt,
            "isCombo": self.is_combo,
            "comboCount": self.combo_count,
            "isKo": self.is_ko,
        }


@dataclass
class ActionLogEntry:
    t: float
    player: str
    action: str
    result: Optional[str] = None
    damage: int = 0


@dataclass
class GameState:
    player1: PlayerState
    player2: PlayerState
    round_timer: float = 60.0
    status: str = "fighting"  # "fighting" or "finished"
    winner: Optional[str] = None
    win_reason: Optional[str] = None  # "ko" or "timeout"
    action_log: list[ActionLogEntry] = field(default_factory=list)
    start_time: float = field(default_factory=time.time)

    # Damage constants
    PUNCH_DAMAGE: int = 15
    CLASH_DAMAGE: int = 8
    COMBO_THRESHOLD_3: int = 3
    COMBO_THRESHOLD_5: int = 5
    COMBO_MULTIPLIER_3: float = 1.5
    COMBO_MULTIPLIER_5: float = 2.0


class FightEngine:
    """Resolves combat between two players."""

    def __init__(self, player1_name: str, player2_name: str):
        self.state = GameState(
            player1=PlayerState(name=player1_name),
            player2=PlayerState(name=player2_name),
        )
        self._last_resolution_time = 0.0
        self._resolution_window = 0.3  # seconds to collect both actions

    @property
    def is_finished(self) -> bool:
        return self.state.status == "finished"

    def get_player(self, player_name: str) -> Optional[PlayerState]:
        if self.state.player1.name == player_name:
            return self.state.player1
        if self.state.player2.name == player_name:
            return self.state.player2
        return None

    def get_opponent(self, player_name: str) -> Optional[PlayerState]:
        if self.state.player1.name == player_name:
            return self.state.player2
        if self.state.player2.name == player_name:
            return self.state.player1
        return None

    def register_action(self, player_name: str, action: Action, confidence: float = 1.0) -> Optional[DamageEvent]:
        """Register an action for a player and attempt resolution.

        Returns a DamageEvent if combat was resolved, None otherwise.
        """
        if self.is_finished:
            return None

        now = time.time()
        player = self.get_player(player_name)
        if not player:
            return None

        # Apply cooldown check
        if player.is_on_cooldown(now):
            return None

        # Confidence filter
        if confidence < 0.6:
            return None

        # Set the action
        player.set_action(action, now)

        # Log it
        self.state.action_log.append(
            ActionLogEntry(
                t=round(now - self.state.start_time, 2),
                player=player_name,
                action=action.value,
            )
        )

        # Attempt resolution
        return self._try_resolve(now)

    def _try_resolve(self, now: float) -> Optional[DamageEvent]:
        """Try to resolve combat between both players."""
        p1 = self.state.player1
        p2 = self.state.player2

        # Only resolve if both have recent actions (within resolution window)
        # OR if one is punching and the other hasn't acted (treat as IDLE)
        p1_active = (now - p1.last_action_time) < self._resolution_window
        p2_active = (now - p2.last_action_time) < self._resolution_window

        # Prevent resolving the same pair of actions twice
        if now - self._last_resolution_time < self._resolution_window:
            return None

        # Need at least one active action to resolve
        if not p1_active and not p2_active:
            return None

        # If only one is active and it's a punch, resolve against opponent's current state
        if not p1_active:
            p1.current_action = Action.IDLE
        if not p2_active:
            p2.current_action = Action.IDLE

        # Both IDLE - nothing to resolve
        if p1.current_action == Action.IDLE and p2.current_action == Action.IDLE:
            return None

        self._last_resolution_time = now

        # Handle clash (both punching) as a single event to avoid double-counting damage
        if p1.current_action == Action.PUNCH and p2.current_action == Action.PUNCH:
            event = self._resolve_clash(p1, p2, now)
            self._check_win_conditions()
            return event

        events = []

        # Resolve P1 attacking P2
        if p1.current_action == Action.PUNCH:
            event = self._resolve_attack(p1, p2, now)
            if event:
                events.append(event)

        # Resolve P2 attacking P1
        if p2.current_action == Action.PUNCH:
            event = self._resolve_attack(p2, p1, now)
            if event:
                events.append(event)

        # Check win conditions
        self._check_win_conditions()

        # Return the most impactful event
        return events[0] if events else None

    def _resolve_clash(self, p1: PlayerState, p2: PlayerState, now: float) -> DamageEvent:
        """Resolve a clash where both players punch simultaneously."""
        t = round(now - self.state.start_time, 2)
        damage = self.state.CLASH_DAMAGE
        p1.hp = max(0, p1.hp - damage)
        p2.hp = max(0, p2.hp - damage)
        p1.combo_count = 0
        p2.combo_count = 0
        entry = ActionLogEntry(t=t, player=f"{p1.name} vs {p2.name}", action="PUNCH", result="clash", damage=damage)
        self.state.action_log.append(entry)
        return DamageEvent(
            event_type=EventType.CLASH,
            attacker=p1.name,
            defender=p2.name,
            damage_dealt=damage,
            is_combo=False,
            combo_count=0,
            is_ko=p1.hp <= 0 or p2.hp <= 0,
            timestamp=t,
        )

    def _resolve_attack(self, attacker: PlayerState, defender: PlayerState, now: float) -> Optional[DamageEvent]:
        """Resolve a single attack."""
        t = round(now - self.state.start_time, 2)

        if defender.current_action == Action.BLOCK:
            attacker.combo_count = 0
            entry = ActionLogEntry(t=t, player=attacker.name, action="PUNCH", result="blocked", damage=0)
            self.state.action_log.append(entry)
            return DamageEvent(
                event_type=EventType.BLOCKED,
                attacker=attacker.name,
                defender=defender.name,
                damage_dealt=0,
                is_combo=False,
                combo_count=0,
                is_ko=False,
                timestamp=t,
            )

        if defender.current_action == Action.DODGE:
            attacker.combo_count = 0
            entry = ActionLogEntry(t=t, player=attacker.name, action="PUNCH", result="dodged", damage=0)
            self.state.action_log.append(entry)
            return DamageEvent(
                event_type=EventType.DODGED,
                attacker=attacker.name,
                defender=defender.name,
                damage_dealt=0,
                is_combo=False,
                combo_count=0,
                is_ko=False,
                timestamp=t,
            )

        # Note: PUNCH vs PUNCH (clash) is handled in _resolve_clash, not here

        # Hit - defender is IDLE
        attacker.combo_count += 1
        damage = self._calculate_damage(attacker.combo_count)
        defender.hp = max(0, defender.hp - damage)
        is_combo = attacker.combo_count >= self.state.COMBO_THRESHOLD_3
        is_ko = defender.hp <= 0

        entry = ActionLogEntry(t=t, player=attacker.name, action="PUNCH", result="hit", damage=damage)
        self.state.action_log.append(entry)

        return DamageEvent(
            event_type=EventType.HIT,
            attacker=attacker.name,
            defender=defender.name,
            damage_dealt=damage,
            is_combo=is_combo,
            combo_count=attacker.combo_count,
            is_ko=is_ko,
            timestamp=t,
        )

    def _calculate_damage(self, combo_count: int) -> int:
        """Calculate damage with combo multiplier."""
        base = self.state.PUNCH_DAMAGE
        if combo_count >= self.state.COMBO_THRESHOLD_5:
            return int(base * self.state.COMBO_MULTIPLIER_5)
        if combo_count >= self.state.COMBO_THRESHOLD_3:
            return int(base * self.state.COMBO_MULTIPLIER_3)
        return base

    def update_timer(self, delta: float) -> bool:
        """Update the round timer. Returns True if time expired."""
        if self.is_finished:
            return True
        self.state.round_timer = max(0, self.state.round_timer - delta)
        if self.state.round_timer <= 0:
            self._check_win_conditions()
            return True
        return False

    def _check_win_conditions(self):
        """Check if the match should end."""
        if self.is_finished:
            return

        p1 = self.state.player1
        p2 = self.state.player2

        # KO check
        if p1.hp <= 0 or p2.hp <= 0:
            self.state.status = "finished"
            self.state.win_reason = "ko"
            if p1.hp <= 0 and p2.hp <= 0:
                self.state.winner = "DRAW"
            elif p1.hp <= 0:
                self.state.winner = p2.name
            else:
                self.state.winner = p1.name
            return

        # Timer check
        if self.state.round_timer <= 0:
            self.state.status = "finished"
            self.state.win_reason = "timeout"
            if p1.hp > p2.hp:
                self.state.winner = p1.name
            elif p2.hp > p1.hp:
                self.state.winner = p2.name
            else:
                self.state.winner = "DRAW"

    def get_state_dict(self) -> dict:
        """Get the current game state as a dict for data channel broadcasting."""
        return {
            "type": "GAME_STATE",
            "player1": self.state.player1.to_dict(),
            "player2": self.state.player2.to_dict(),
            "timeLeft": int(self.state.round_timer),
            "status": self.state.status,
            "winner": self.state.winner,
        }

    def get_fight_end_dict(self) -> dict:
        """Get the fight end summary."""
        duration = round(time.time() - self.state.start_time, 1)
        p1 = self.state.player1
        p2 = self.state.player2

        # Count actions from log
        p1_punches = sum(1 for e in self.state.action_log if e.player == p1.name and e.action == "PUNCH")
        p2_punches = sum(1 for e in self.state.action_log if e.player == p2.name and e.action == "PUNCH")
        p1_blocks = sum(1 for e in self.state.action_log if e.player == p1.name and e.action == "BLOCK")
        p2_blocks = sum(1 for e in self.state.action_log if e.player == p2.name and e.action == "BLOCK")

        return {
            "type": "FIGHT_END",
            "winner": self.state.winner,
            "reason": self.state.win_reason,
            "finalHp": {"player1": p1.hp, "player2": p2.hp},
            "duration": duration,
            "stats": {
                "player1": {"punches": p1_punches, "blocks": p1_blocks, "name": p1.name},
                "player2": {"punches": p2_punches, "blocks": p2_blocks, "name": p2.name},
            },
        }

    def get_action_log(self) -> list[dict]:
        """Get the full action log for post-match analysis."""
        return [
            {"t": e.t, "player": e.player, "action": e.action, "result": e.result, "damage": e.damage}
            for e in self.state.action_log
        ]

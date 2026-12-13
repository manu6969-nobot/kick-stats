export type TeamId = string;
export type PlayerId = string;
export type MatchId = string;

export type Position = "GB" | "DEF" | "MIL" | "ATT";

export interface ChampionshipMeta {
  name: string;
  shortName: string;
  season: string;
  tagline: string;
  country: string;
}

export interface Team {
  id: TeamId;
  name: string;
  shortName: string;
  city: string;
  stadium: string;
  founded: number;
  colors: { primary: string; secondary: string };
  coach: string;
}

export interface Player {
  id: PlayerId;
  teamId: TeamId;
  number: number;
  firstName: string;
  lastName: string;
  position: Position;
  nationality: string;
  age: number;
}

export type MatchEventType =
  | "goal"
  | "own_goal"
  | "yellow"
  | "second_yellow"
  | "red"
  | "sub"
  | "sub_in"
  | "sub_out";

export interface MatchEvent {
  id?: string;
  minute: number;
  type: MatchEventType;
  teamId: TeamId;
  playerId?: PlayerId;
  assistId?: PlayerId;
  detail?: string;
}

export type OfficialRole =
  | "referee"
  | "firstAssistantReferee"
  | "secondAssistantReferee"
  | string;

export interface MatchOfficial {
  firstName: string;
  lastName: string;
  role: OfficialRole;
}

/** Temps de jeu d’un joueur sur un match (compositions RBFA). */
export interface MatchAppearance {
  playerId: PlayerId;
  teamId: TeamId;
  started: boolean;
  minutes: number;
}

/** Résultat saisi (admin) — superpose le calendrier de base. */
export interface LiveMatchResult {
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
  events: MatchEvent[];
  officials?: MatchOfficial[];
  appearances?: MatchAppearance[];
}

export interface LiveResultsFile {
  updatedAt: string;
  matches: Record<MatchId, LiveMatchResult>;
}

export interface MatchStats {
  possession: [number, number];
  shots: [number, number];
  shotsOnTarget: [number, number];
  corners: [number, number];
  fouls: [number, number];
  yellowCards: [number, number];
  redCards: [number, number];
  passes: [number, number];
  passAccuracy: [number, number];
}

export type MatchStatus = "scheduled" | "live" | "finished" | "postponed";

export interface Match {
  id: MatchId;
  matchday: number;
  date: string;
  kickoff: string;
  status: MatchStatus;
  homeTeamId: TeamId;
  awayTeamId: TeamId;
  homeScore?: number;
  awayScore?: number;
  stadium: string;
  attendance?: number;
  events: MatchEvent[];
  officials?: MatchOfficial[];
  appearances?: MatchAppearance[];
  stats?: MatchStats;
}

export interface StandingRow {
  teamId: TeamId;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  form: ("W" | "D" | "L")[];
  home: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
  };
  away: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
  };
}

export interface PlayerSeasonStats {
  playerId: PlayerId;
  appearances: number;
  /** Titularisations (onze de départ). */
  starts: number;
  /** Entrées en cours de match (remplaçant). */
  subsIn: number;
  /** Sorties en cours de match. */
  subsOut: number;
  goals: number;
  /** Buts inscrits sur penalty (les penaltys manqués ne sont pas dans les feuilles). */
  penalties: number;
  assists: number;
  yellowCards: number;
  /** 2e jaunes (expulsion). */
  secondYellows: number;
  redCards: number;
  minutes: number;
  /** Minutes jouées / but (un but toutes les X′), arrondi. */
  minutesPerGoal?: number;
}

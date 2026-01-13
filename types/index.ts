export interface UserStats {
  walletAddress: string;
  totalEntries: number;
  tournamentsAssigned: number;
  lastThreeDrawIds: string[];
  currentStreak: number;
}

export interface Winner {
  walletAddress: string;
  position: 1 | 2 | 3 | 4 | 5 | 6;
  assignedTournament: string;
  basePercentage: number;
  sharingBonus: number;
  streakMultiplier: number;
  finalPercentage: number;
  tournamentResult: 'pending' | 'cashed' | 'busted';
  payout: number;
}

export interface DrawResult {
  drawId: string;
  timestamp: number;
  winners: Winner[];
}

export interface RaffleEntry {
  walletAddress: string;
  platform: 'world';
  timestamp: number;
  ticketCount: number;
  worldIdVerified: boolean;
}

import { Redis } from '@upstash/redis';
import { readFileSync } from 'fs';
import { join } from 'path';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export interface TournamentsData {
  sessionId: string;
  streamStartTime: string;
  streamUrl?: string;
  tournaments: Array<{ name: string; buyIn: string }>;
}

export async function getTournamentsData(): Promise<TournamentsData | null> {
  try {
    // Try Redis first
    const redisData = await redis.get('tournaments_data');
    if (redisData) {
      return typeof redisData === 'string' ? JSON.parse(redisData) : redisData as TournamentsData;
    }

    // Fallback to file (local development)
    try {
      const tournamentsPath = join(process.cwd(), 'public', 'tournaments.json');
      const tournamentsFile = readFileSync(tournamentsPath, 'utf-8');
      const data = JSON.parse(tournamentsFile);

      // Sync to Redis
      await redis.set('tournaments_data', JSON.stringify(data));
      return data;
    } catch (fileError) {
      console.warn('Could not read tournaments.json:', fileError);
      return null;
    }
  } catch (error) {
    console.error('Error loading tournaments data:', error);
    return null;
  }
}

export async function saveTournamentsData(data: TournamentsData): Promise<void> {
  await redis.set('tournaments_data', JSON.stringify(data));
  console.log('✅ Tournaments data saved to Redis');

  // Try to save to file as well (for local dev)
  try {
    const { writeFile } = await import('fs/promises');
    const tournamentsPath = join(process.cwd(), 'public', 'tournaments.json');
    await writeFile(tournamentsPath, JSON.stringify(data, null, 2));
    console.log('✅ Tournaments data saved to file');
  } catch (fileError) {
    console.log('ℹ️ Could not write to file (expected in production)');
  }
}

export async function checkAndResetSession(): Promise<void> {
  try {
    const tournamentsData = await getTournamentsData();
    if (!tournamentsData) {
      console.warn('No tournaments data found');
      return;
    }

    const currentSessionId = tournamentsData.sessionId;
    if (!currentSessionId) {
      console.warn('No sessionId found in tournaments data');
      return;
    }

    const storedSessionId = await redis.get('current_session_id');

    if (storedSessionId && storedSessionId !== currentSessionId) {
      console.log(`🔄 Session changed from ${storedSessionId} to ${currentSessionId} - auto-resetting draw`);

      // Clear current draw data
      await redis.del('raffle_entries');
      await redis.del('raffle_winners');
      await redis.set('current_session_id', currentSessionId);

      console.log('✅ Draw auto-reset complete');
    } else if (!storedSessionId) {
      await redis.set('current_session_id', currentSessionId);
      console.log(`📝 Initialized session tracking: ${currentSessionId}`);
    }
  } catch (error) {
    console.error('Session check error:', error);
  }
}

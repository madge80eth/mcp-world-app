import { Redis } from '@upstash/redis'

export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
})

export interface UserStats {
  walletAddress: string
  totalEntries: number
  tournamentsAssigned: number
  lastThreeDrawIds: string[]
  currentStreak: number
}

export async function getUserStats(walletAddress: string): Promise<UserStats> {
  const data = await redis.hgetall(`user:${walletAddress}`);

  let lastThreeDrawIds: string[] = [];
  try {
    const rawValue = data?.lastThreeDrawIds as string;
    if (rawValue && rawValue.trim() !== '') {
      lastThreeDrawIds = JSON.parse(rawValue);
    }
  } catch (err) {
    console.warn(`Failed to parse lastThreeDrawIds for ${walletAddress}:`, err);
    lastThreeDrawIds = [];
  }

  return {
    walletAddress,
    totalEntries: parseInt((data?.totalEntries as string) || '0'),
    tournamentsAssigned: parseInt((data?.tournamentsAssigned as string) || '0'),
    lastThreeDrawIds,
    currentStreak: parseInt((data?.currentStreak as string) || '0')
  };
}

export async function updateUserStats(
  walletAddress: string,
  drawId: string
): Promise<void> {
  const stats = await getUserStats(walletAddress);

  const lastThree = [...stats.lastThreeDrawIds, drawId].slice(-3);
  const currentStreak = lastThree.length === 3 ? 3 : lastThree.length;

  const newStats = {
    totalEntries: stats.totalEntries + 1,
    tournamentsAssigned: stats.tournamentsAssigned,
    lastThreeDrawIds: JSON.stringify(lastThree),
    currentStreak
  };

  console.log(`📊 Updating user stats for ${walletAddress}:`, newStats);
  await redis.hset(`user:${walletAddress}`, newStats);
  console.log(`✅ User stats updated successfully for ${walletAddress}`);
}

export async function incrementTournamentsAssigned(
  walletAddress: string
): Promise<void> {
  await redis.hincrby(`user:${walletAddress}`, 'tournamentsAssigned', 1);
}

// World ID verification tracking
export async function storeWorldIDVerification(
  nullifierHash: string,
  walletAddress?: string
): Promise<void> {
  await redis.hset('verified_users', {
    [nullifierHash]: JSON.stringify({
      verified: true,
      timestamp: Date.now(),
      walletAddress: walletAddress || null
    })
  });
  console.log(`✅ World ID verification stored for nullifier: ${nullifierHash}`);
}

export async function isWorldIDVerified(nullifierHash: string): Promise<boolean> {
  const data = await redis.hget('verified_users', nullifierHash);
  return !!data;
}

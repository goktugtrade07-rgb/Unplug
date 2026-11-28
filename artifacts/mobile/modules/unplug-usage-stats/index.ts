import { NativeModule, requireNativeModule } from 'expo';

export interface UsageStat {
  packageName: string;
  totalTimeMs: number;
  lastTimeUsed: number;
}

declare class UnplugUsageStatsModule extends NativeModule {
  isUsageAccessGranted(): boolean;
  openUsageAccessSettings(): void;
  getUsageStatsAsync(startMs: number, endMs: number): Promise<UsageStat[]>;
}

export default requireNativeModule<UnplugUsageStatsModule>('UnplugUsageStats');

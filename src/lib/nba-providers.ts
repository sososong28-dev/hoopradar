export type ExternalNbaTeam = {
  abbreviation: string;
  name: string;
  city: string;
  conference?: string;
  division?: string;
};

export type ExternalNbaPlayer = {
  externalId: string;
  name: string;
  englishName: string;
  teamAbbreviation?: string;
  position?: string;
  jerseyNumber?: string;
};

export type ExternalNbaGame = {
  externalId: string;
  gameDate: string;
  homeTeamAbbreviation: string;
  awayTeamAbbreviation: string;
  homeScore?: number;
  awayScore?: number;
  status: "SCHEDULED" | "LIVE" | "FINAL";
};

export interface NbaDataProvider {
  name: "BALLDONTLIE" | "nba_api" | "SportsDataIO" | "Sportradar";
  listTeams(): Promise<ExternalNbaTeam[]>;
  listPlayers(teamAbbreviation?: string): Promise<ExternalNbaPlayer[]>;
  listGames(date?: string): Promise<ExternalNbaGame[]>;
}

export function getProviderSetupHint(provider: NbaDataProvider["name"]) {
  const hints: Record<NbaDataProvider["name"], string> = {
    BALLDONTLIE: "适合轻量球队、球员、比赛数据同步，后续在服务端 Route Handler 中接入 API key。",
    nba_api: "适合 Python 侧批量同步，建议通过脚本写入 SQLite 或暴露本地同步接口。",
    SportsDataIO: "适合较稳定商业数据源，需要配置 API key、限流和缓存。",
    Sportradar: "适合更完整商业数据源，需要较严格的 provider mapping 和数据合规配置。"
  };
  return hints[provider];
}

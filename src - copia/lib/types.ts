export type TrackDTO = {
  id: number;
  externalId: string;
  title: string;
  artist: string;
  album: string;
  albumId: string;
  albumArtist: string;
  mood: string;
  durationSec: number;
  audioUrl: string;
  coverUrl: string;
  license: string;
  licenseUrl: string;
  source: string;
  year: string;
};

export type AlbumDTO = {
  albumId: string;
  album: string;
  artist: string;
  coverUrl: string;
  mood: string;
  year: string;
  trackCount: number;
};

export type PlaylistDTO = {
  id: number;
  name: string;
  description: string;
  coverMood: string;
  trackCount: number;
  coverUrl: string | null;
  createdAt: string;
};

export type HistoryItem = {
  track: TrackDTO;
  playedAt: string;
  seconds: number;
};

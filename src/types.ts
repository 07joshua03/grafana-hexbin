type SeriesSize = 'sm' | 'md' | 'lg';

export interface SimpleOptions {
  longitude: string;
  latitude: string;
  value: string;
  showSeriesCount: boolean;
  seriesCountSize: SeriesSize;
}

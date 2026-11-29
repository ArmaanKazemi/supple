const paths: Record<string, string> = {
  arrow: 'M5 12h14M13 6l6 6-6 6',
  close: 'M6 6l12 12M18 6L6 18',
  play: 'M8 5.5v13l11-6.5z',
  pause: 'M8 5v14M16 5v14',
  next: 'M6 5.5v13l9-6.5zM18 5v14',
  prev: 'M18 5.5v13l-9-6.5zM6 5v14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
  today: 'M12 3a9 9 0 1 0 9 9',
  library: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  tests: 'M5 20V10M12 20V4M19 20v-7',
  trends: 'M3 17l6-6 4 4 8-8',
  plus: 'M12 5v14M5 12h14',
};

export function Icon({ name, size = 20, stroke = 1.6, fill }: { name: keyof typeof paths | string; size?: number; stroke?: number; fill?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor"
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={paths[name]} />
    </svg>
  );
}

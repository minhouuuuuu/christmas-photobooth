/** Rounded tile of a grid of choices. No visible label: the drawing is enough, the name stays for screen readers and the tooltip. */
export function Tile({ name, active, onClick, dark = false, children }: { name: string; active?: boolean; onClick: () => void; dark?: boolean; children: React.ReactNode }) {
  return <button type="button" aria-label={name} title={name} aria-pressed={active} onClick={onClick} className={`tile ${dark ? 'tile-dark' : ''}`}>{children}</button>;
}

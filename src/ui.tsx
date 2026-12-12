import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, TriangleAlert } from 'lucide-react';
import type { Status } from './data';

export const symbols = { healthy: '✓', degraded: '!', critical: '×' };
export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge ${status}`}><span aria-hidden="true">{status === 'critical' ? <TriangleAlert size={13} /> : symbols[status]}</span>{status[0].toUpperCase() + status.slice(1)}</span>;
}
export interface MenuOption { value: string; label: string; disabled?: boolean }
interface MenuProps {
  variant?: 'default' | 'text'; iconOnly?: boolean; label: string; title: string; icon?: ReactNode; options: MenuOption[];
  selected: string[]; onChange: (value: string) => void; multiple?: boolean;
  align?: 'left' | 'right'; footer?: { label: string; onClick: () => void };
}
/** A menu button with roving keyboard focus, outside dismissal, and radio/checkbox items. */
export function Menu({ label, title, icon, options, selected, onChange, multiple, align = 'left', footer, iconOnly, variant = 'default' }: MenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = (restore = true) => { setOpen(false); if (restore) trigger.current?.focus(); };
  useEffect(() => {
    if (!open) return;
    const items = panel.current?.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]:not(:disabled)');
    const active = panel.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]:not(:disabled)');
    (active || items?.[0])?.focus();
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  return <div className={`menu-root ${align}`} ref={root} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }}>
    <button ref={trigger} className={`menu-trigger ${variant === 'text' ? 'menu-text' : ''} ${open ? 'is-open' : ''}`} title={title} aria-label={title} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); } }}>{icon}{!iconOnly && <><span>{label}</span><ChevronDown size={15} /></>}</button>
    {open && <div id={id} ref={panel} role="menu" aria-label={title} className="menu-panel" onKeyDown={e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]:not(:disabled)')];
      const index = items.indexOf(document.activeElement as HTMLButtonElement);
      let next = index;
      if (e.key === 'ArrowDown') next = (index + 1) % items.length;
      else if (e.key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = items.length - 1;
      else return;
      e.preventDefault(); items[next]?.focus();
    }}>
      <div className="menu-caption">{title}</div>
      {options.map(option => <button key={option.value} role={multiple ? 'menuitemcheckbox' : 'menuitemradio'} aria-checked={selected.includes(option.value)} disabled={option.disabled} tabIndex={-1} className="menu-option" onClick={() => { onChange(option.value); if (!multiple) close(); }}><span className={`menu-check ${multiple ? 'square' : ''}`}>{selected.includes(option.value) && <Check size={14} />}</span><span>{option.label}</span>{option.disabled && <small>Required</small>}</button>)}
      {footer && <button role="menuitem" tabIndex={-1} className="menu-footer" onClick={() => { footer.onClick(); close(); }}>{footer.label}</button>}
    </div>}
  </div>;
}
export function useSavedState<T>(key: string, initial: T, validate: (value: unknown) => value is T) {
  const [value, setValue] = useState<T>(() => { try { const saved: unknown = JSON.parse(localStorage.getItem(key) || 'null'); return validate(saved) ? saved : initial; } catch { return initial; } });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage is optional. */ } }, [key, value]);
  return [value, setValue] as const;
}

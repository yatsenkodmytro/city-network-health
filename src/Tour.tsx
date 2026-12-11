import { useEffect, useRef, useState } from 'react';
const steps = [
  { target: 'tour-map', title: 'Locate the issue', text: 'Select a map marker to inspect subscriber impact, performance trends, and the next checks for that node.' },
  { target: 'tour-filters', title: 'Find the right node', text: 'Search by node ID or location, combine filters, and sort column headings. Critical incidents with the greatest impact appear first.' },
  { target: 'tour-columns', title: 'Make the table yours', text: 'Choose your columns here. Scroll the table sideways to see more metrics; the node stays pinned. Use rows per page below the table.' },
];
export function Tour({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = document.getElementById(steps[step].target);
    target?.scrollIntoView({ block: 'center', behavior: 'instant' });
    const update = () => setRect(target?.getBoundingClientRect() || null);
    update(); panel.current?.focus({ preventScroll: true });
    window.addEventListener('scroll', update, true); window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update, true); window.removeEventListener('resize', update); };
  }, [step]);
  return <>{rect && <div className="tour-highlight" style={{ top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: rect.height + 8 }} />}<div ref={panel} tabIndex={-1} className="tour-panel" style={rect && window.innerWidth >= 768 ? { bottom: 'auto', top: Math.max(16, Math.min(rect.bottom + 16, window.innerHeight - 260)), right: 'auto', left: Math.max(16, Math.min(rect.left, window.innerWidth - 384)) } : undefined} role="dialog" aria-modal="false" aria-labelledby="tour-title" onKeyDown={e => { if (e.key === 'Escape') onClose(); }}><span className="eyebrow">QUICK TOUR · {step + 1} OF 3</span><h2 id="tour-title">{steps[step].title}</h2><p>{steps[step].text}</p><div><button className="text-button" onClick={onClose}>Skip tour</button><button className="primary-button" onClick={() => step === 2 ? onClose() : setStep(step + 1)}>{step === 2 ? 'Done' : 'Next'}</button></div></div></>;
}

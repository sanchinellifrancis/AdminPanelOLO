import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import './olo-select.css';

type Props = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'multiple' | 'size'>;
type Item = { value: string; label: string; disabled: boolean };

/** Shared accessible select for OLO admin. Keeps a real select for form semantics. */
export default function OloSelect({children, value, defaultValue, onChange, disabled, required, className='', id, name, 'aria-label': ariaLabel, ...rest}: Props) {
 const generatedId = useId();
 const selectId = id || generatedId;
 const root = useRef<HTMLDivElement>(null);
 const realSelect = useRef<HTMLSelectElement>(null);
 const [open, setOpen] = useState(false);
 const [internal, setInternal] = useState(String(defaultValue ?? ''));
 const [active, setActive] = useState(0);
 const optionText = (content: React.ReactNode): string => {
  if (content === null || content === undefined || typeof content === 'boolean') return '';
  if (typeof content === 'string' || typeof content === 'number') return String(content);
  if (Array.isArray(content)) return content.map(optionText).join('');
  if (React.isValidElement(content)) return optionText((content.props as {children?:React.ReactNode}).children);
  return '';
 };
 const options = useMemo(() => {
  const found: Item[] = [];
  const visit = (nodes: React.ReactNode) => React.Children.forEach(nodes, node => {
   if (!React.isValidElement(node)) return;
   if (node.type === 'option') {
    const props = node.props as React.OptionHTMLAttributes<HTMLOptionElement>;
    const label = String(props.label ?? optionText(props.children)).trim();
    found.push({ value: String(props.value ?? label), label, disabled: !!props.disabled });
   } else if (node.type === React.Fragment) visit((node.props as {children?:React.ReactNode}).children);
  });
  visit(children);
  return found;
 }, [children]);
 const current = String(value ?? internal);
 const chosen = options.find(o => o.value === current);
 const choose = (next: string) => {
  if (disabled) return;
  if (value === undefined) setInternal(next);
  if (realSelect.current) {
   realSelect.current.value = next;
   onChange?.({ target: realSelect.current, currentTarget: realSelect.current } as React.ChangeEvent<HTMLSelectElement>);
  }
  setOpen(false);
 };
 useEffect(() => {
  if (!open) return;
  const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
  const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
  document.addEventListener('pointerdown', close);
  document.addEventListener('keydown', escape);
  return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
 }, [open]);
 useEffect(() => { if (!open) return; const index = options.findIndex(o => o.value === current); setActive(Math.max(0,index)); }, [open]);
 const move = (direction:number) => {
  if (!options.length) return;
  let index = active;
  for (let i=0; i<options.length; i++) { index = (index+direction+options.length)%options.length; if (!options[index].disabled) {setActive(index);return;} }
 };
 return <div ref={root} className={`olo-select ${className}`}>
  <select ref={realSelect} id={selectId} name={name} disabled={disabled} required={required} value={current} onChange={e=>{setInternal(e.target.value);onChange?.(e);}} tabIndex={-1} aria-hidden="true" className="olo-select-native" {...rest}>{children}</select>
  <button type="button" className="olo-select-trigger" disabled={disabled} aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${selectId}-options`} onClick={()=>setOpen(v=>!v)} onKeyDown={e=>{
   if (e.key==='ArrowDown'||e.key==='ArrowUp') {e.preventDefault(); if(!open)setOpen(true);else move(e.key==='ArrowDown'?1:-1);}
   if(e.key==='Enter'||e.key===' ') {e.preventDefault(); if(open && options[active] && !options[active].disabled)choose(options[active].value);else setOpen(true);}
   if(e.key==='Home'&&open){e.preventDefault();setActive(0)}
   if(e.key==='End'&&open){e.preventDefault();setActive(options.length-1)}
  }}><span className={!chosen?'olo-select-placeholder':''}>{chosen?.label || 'Seleccioná una opción'}</span><ChevronDown size={18} className={open?'olo-select-chevron open':'olo-select-chevron'}/></button>
  {open && <div className="olo-select-options" id={`${selectId}-options`} role="listbox" aria-label={ariaLabel || 'Opciones'}>
   {options.map((option,index)=><button type="button" key={`${option.value}-${index}`} role="option" aria-selected={option.value===current} className={`olo-select-option ${active===index?'active':''} ${option.value===current?'selected':''}`} disabled={option.disabled} onMouseEnter={()=>setActive(index)} onClick={()=>choose(option.value)}><span>{option.label}</span>{option.value===current&&<Check size={16}/>}</button>)}
  </div>}
 </div>;
}

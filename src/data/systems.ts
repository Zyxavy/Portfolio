import selectory from './selectory';
import eatseetira from './eatseetira';
import betterpalo from './betterpalo';
import auloud from './auloud';

// Routes end at the shape outline.
// Each connection also supplies the text alternative for small screens.
type Shape = 'screen' | 'api' | 'queue' | 'worker' | 'workers' | 'db' | 'ai' | 'logs' | 'file' | 'check' | 'search' | 'audio' | 'phone' | 'cloud' | 'decision' | 'outcome' | 'table' | 'bundle';
type Node = [label: string, caption: string, shape: Shape, x: number, y: number, detail: string];
type Link = [from: number, action: string, to: number, path: string, kind?: 'async' | 'optional', label?: [text: string, x: number, y: number], timing?: 'parallel'];
type Route = [title: string, description: string, links: Link[], scenario?: 'recovery'];
export interface System {
  id: string;
  name: string;
  summary: string;
  height: number;
  zones: [name: string, x: number, y: number, width: number, height: number][];
  nodes: Node[];
  routes: Route[];
  decisions?: [choice: string, tradeoff: string][];
  priority?: string[];
  views?: System[];
}

export const systems: System[] = [selectory, eatseetira, betterpalo, auloud];

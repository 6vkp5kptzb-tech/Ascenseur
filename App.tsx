
import React, { useState, useEffect, useCallback } from 'react';
import { ElevatorState, FloorCall, Direction, FLOORS, NUM_ELEVATORS, DOOR_WAIT_TIME } from './types';
import ElevatorCar from './components/ElevatorCar';

const App: React.FC = () => {
  const [elevators, setElevators] = useState<ElevatorState[]>(
    Array.from({ length: NUM_ELEVATORS }, (_, i) => ({
      id: i,
      currentFloor: 0,
      targetFloors: [],
      // Use as Direction to avoid inference as string
      direction: 'IDLE' as Direction,
      doorOpen: false,
      status: 'IDLE' as const
    }))
  );

  const [activeCalls, setActiveCalls] = useState<FloorCall[]>([]);
  // Stocke l'ID de la cabine assignée par étage : { [floor]: cabId }
  const [floorAssignments, setFloorAssignments] = useState<Record<number, number | null>>({});

  const calculateCost = (elevator: ElevatorState, from: number, to: number) => {
    let cost = Math.abs(elevator.currentFloor - from);
    const directionOfTravel: Direction = to > from ? 'UP' : 'DOWN';

    if (elevator.status === 'IDLE') return cost;

    const isSameDirection = elevator.direction === directionOfTravel;
    const hasNotPassed = elevator.direction === 'UP' 
      ? elevator.currentFloor <= from 
      : elevator.currentFloor >= from;

    if (isSameDirection && hasNotPassed) {
      return cost;
    }

    return cost + 15;
  };

  const handleDestinationCall = (from: number, to: number) => {
    if (from === to) return;

    let bestId = 0;
    let minCost = Infinity;

    elevators.forEach(el => {
      const cost = calculateCost(el, from, to);
      if (cost < minCost) {
        minCost = cost;
        bestId = el.id;
      }
    });

    const callId = Math.random().toString(36).substr(2, 9);
    const newCall: FloorCall = { id: callId, from, to, assignedTo: bestId, timestamp: Date.now() };

    setActiveCalls(prev => [...prev, newCall]);
    
    // On enregistre que cet étage attend cette cabine spécifique
    setFloorAssignments(prev => ({ ...prev, [from]: bestId }));

    setElevators(prev => prev.map((el): ElevatorState => {
      if (el.id === bestId) {
        const newTargets = [...new Set([...el.targetFloors, from, to])];
        newTargets.sort((a, b) => {
          if (el.direction === 'UP' || (el.direction === 'IDLE' && to > from)) return a - b;
          return b - a;
        });
        
        return {
          ...el,
          targetFloors: newTargets,
          status: 'MOVING' as const
        };
      }
      return el;
    }));
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setElevators(prev => {
        // Fix: Explicitly type return of map to ElevatorState[]
        const nextElevators: ElevatorState[] = prev.map((el): ElevatorState => {
          if (el.doorOpen) return el;

          if (el.targetFloors.length > 0) {
            const target = el.targetFloors[0];
            
            if (el.currentFloor === target) {
              return { 
                ...el, 
                doorOpen: true, 
                status: 'WAITING' as const,
                targetFloors: el.targetFloors.slice(1)
              };
            }

            // Fix: Explicitly type newDir as Direction to avoid string inference
            const newDir: Direction = target > el.currentFloor ? 'UP' : 'DOWN';
            const newFloor = newDir === 'UP' ? el.currentFloor + 1 : el.currentFloor - 1;
            
            return {
              ...el,
              currentFloor: newFloor,
              direction: newDir,
              status: 'MOVING' as const
            };
          }

          return { ...el, status: 'IDLE' as const, direction: 'IDLE' as const };
        });

        // Nettoyage des assignations d'étage si une cabine assignée arrive
        nextElevators.forEach(el => {
          if (el.doorOpen && floorAssignments[el.currentFloor] === el.id) {
            setFloorAssignments(prevAssignments => {
              const newAssignments = { ...prevAssignments };
              delete newAssignments[el.currentFloor];
              return newAssignments;
            });
          }
        });

        return nextElevators;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [floorAssignments]);

  useEffect(() => {
    elevators.forEach(el => {
      if (el.doorOpen) {
        setTimeout(() => {
          setElevators(prev => prev.map((e): ElevatorState => 
            e.id === el.id ? { ...e, doorOpen: false, status: (e.targetFloors.length > 0 ? 'MOVING' : 'IDLE') as 'MOVING' | 'IDLE' } : e
          ));
        }, DOOR_WAIT_TIME);
      }
    });
  }, [elevators.map(e => e.doorOpen).join(',')]);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      <header className="bg-slate-900 text-white p-6 shadow-2xl flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black tracking-tighter flex items-center">
            <span className="bg-indigo-600 px-2 py-1 rounded mr-2">DCS</span>
            ELEVATOR CONTROL
          </h1>
          <p className="text-slate-400 text-xs mt-1 uppercase tracking-widest font-bold">Système à contrôle de destination</p>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-8 grid grid-cols-1 xl:grid-cols-4 gap-8">
        
        {/* Panneaux de palier avec indicateur intégré */}
        <div className="xl:col-span-1 space-y-4 max-h-[85vh] overflow-y-auto pr-2 custom-scrollbar">
          <h2 className="text-slate-800 font-bold flex items-center mb-4 sticky top-0 bg-slate-100 py-2 z-10">
            <i className="fas fa-keyboard mr-2 text-indigo-500"></i>
            PANNEAUX DE PALIER
          </h2>
          {FLOORS.map(f => (
            <div key={f} className={`p-4 rounded-xl shadow-sm border transition-all duration-500 ${
              floorAssignments[f] !== undefined ? 'bg-indigo-50 border-indigo-200 ring-2 ring-indigo-500/20' : 'bg-white border-slate-200'
            }`}>
              <div className="flex justify-between items-start mb-3">
                <div className="flex flex-col">
                  <span className="text-lg font-black text-slate-700">ÉTAGE {f === 0 ? 'RDC' : f}</span>
                  {floorAssignments[f] !== undefined && (
                    <div className="mt-1 inline-flex items-center bg-indigo-600 text-white px-2 py-1 rounded text-[10px] font-black animate-in fade-in zoom-in duration-300">
                      <i className="fas fa-arrow-right mr-1.5 text-[8px]"></i>
                      CABINE {String.fromCharCode(65 + (floorAssignments[f] ?? 0))}
                    </div>
                  )}
                </div>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">Sélecteur</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {FLOORS.slice().reverse().map(dest => (
                  <button
                    key={dest}
                    disabled={dest === f}
                    onClick={() => handleDestinationCall(f, dest)}
                    className={`h-9 rounded-lg text-xs font-bold transition-all border ${
                      dest === f 
                        ? 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed' 
                        : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-500 hover:text-indigo-600 active:scale-90 shadow-sm'
                    }`}
                  >
                    {dest === 0 ? 'R' : dest}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Visualisation des gaines */}
        <div className="xl:col-span-2 bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200 flex flex-col">
          <div className="flex flex-1">
            <div className="w-16 bg-slate-50 border-r border-slate-200 flex flex-col">
              {FLOORS.map(f => (
                <div key={f} className={`h-24 flex items-center justify-center border-b border-slate-100 font-bold text-sm transition-colors ${floorAssignments[f] !== undefined ? 'text-indigo-600 bg-indigo-50/50' : 'text-slate-400'}`}>
                  {f === 0 ? 'RDC' : f}
                </div>
              ))}
            </div>
            
            <div className="flex-1 flex justify-around p-4 relative bg-slate-50/30">
              <div className="absolute inset-0 flex flex-col pointer-events-none">
                {FLOORS.map(f => (
                  <div key={f} className={`h-24 border-b w-full last:border-0 transition-colors ${floorAssignments[f] !== undefined ? 'border-indigo-200/50 bg-indigo-50/20' : 'border-slate-200/50'}`}></div>
                ))}
              </div>
              {elevators.map(el => (
                <div key={el.id} className="w-20 md:w-32 bg-slate-200/20 border-x border-slate-200/40 relative h-[672px]">
                   <div className="absolute -top-8 left-0 right-0 text-center font-black text-slate-400">
                     CABINE {String.fromCharCode(65 + el.id)}
                   </div>
                   <ElevatorCar elevator={el} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* État du trafic */}
        <div className="xl:col-span-1 space-y-4">
          <h2 className="text-slate-800 font-bold flex items-center mb-4">
            <i className="fas fa-chart-line mr-2 text-indigo-500"></i>
            FLUX TEMPS RÉEL
          </h2>
          {elevators.map(el => (
            <div key={el.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm font-black text-slate-800">CABINE {String.fromCharCode(65 + el.id)}</span>
                <div className="flex items-center">
                  {el.status === 'MOVING' && <div className="w-2 h-2 bg-indigo-500 rounded-full mr-2 animate-ping"></div>}
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    el.status === 'MOVING' ? 'bg-indigo-100 text-indigo-700' : 
                    el.status === 'WAITING' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {el.status === 'IDLE' ? 'Repos' : el.status === 'MOVING' ? 'Mouvement' : 'Portes'}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400 font-bold">Position</span>
                  <span className="text-slate-800 font-mono font-bold">Niveau {el.currentFloor}</span>
                </div>
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Plan de route</p>
                  <div className="flex flex-wrap gap-1">
                    {el.targetFloors.length > 0 ? el.targetFloors.map((t, i) => (
                      <span key={i} className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold ${i === 0 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                        {t}
                      </span>
                    )) : <span className="text-slate-300 italic text-[10px]">Stationnaire</span>}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

      </main>

      <footer className="p-4 text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest bg-white border-t border-slate-200">
        Engineered for efficiency • Multi-cab dynamic dispatch v2.1
      </footer>
    </div>
  );
};

export default App;

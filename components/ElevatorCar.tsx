import React from 'react';
import { ElevatorState, FLOORS } from '../types';

interface Props {
  elevator: ElevatorState;
}

const ElevatorCar: React.FC<Props> = ({ elevator }) => {
  const totalFloors = FLOORS.length;

  // Position de la cabine : on cherche l'index de l'étage courant dans FLOORS (trié du haut vers le bas)
  const floorIndex = FLOORS.indexOf(elevator.currentFloor);
  const topPercent = floorIndex === -1 ? 0 : (floorIndex / (totalFloors - 1)) * 100;

  return (
    <div className="absolute inset-0">
      {/* Cabine */}
      <div
        className="absolute left-1 right-1 transition-all duration-700 ease-in-out"
        style={{
          top: `calc(${topPercent}% - 40px + ${topPercent === 0 ? 40 : 0}px)`,
          height: '80px',
        }}
      >
        <div
          className={`w-full h-full rounded-lg border-2 flex flex-col items-center justify-center shadow-md transition-colors duration-300 ${
            elevator.doorOpen
              ? 'bg-green-100 border-green-400'
              : elevator.status === 'MOVING'
              ? 'bg-indigo-100 border-indigo-400'
              : 'bg-white border-slate-300'
          }`}
        >
          {/* Portes */}
          <div className="w-full flex justify-center gap-0.5 px-2 mb-1">
            <div
              className={`h-8 bg-slate-400 rounded transition-all duration-500 ${
                elevator.doorOpen ? 'w-1' : 'w-5'
              }`}
            />
            <div
              className={`h-8 bg-slate-400 rounded transition-all duration-500 ${
                elevator.doorOpen ? 'w-1' : 'w-5'
              }`}
            />
          </div>
          {/* Direction */}
          <span className="text-[10px] font-bold text-slate-500">
            {elevator.direction === 'UP' ? '▲' : elevator.direction === 'DOWN' ? '▼' : '●'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ElevatorCar;


export type Direction = 'UP' | 'DOWN' | 'IDLE';

export interface ElevatorState {
  id: number;
  currentFloor: number;
  targetFloors: number[]; // Liste triée des arrêts (pickups et drop-offs)
  direction: Direction;
  doorOpen: boolean;
  status: 'MOVING' | 'WAITING' | 'IDLE';
}

export interface FloorCall {
  id: string;
  from: number;
  to: number;
  assignedTo: number | null;
  timestamp: number;
}

export const FLOORS = [5, 4, 3, 2, 1, 0, -1];
export const NUM_ELEVATORS = 3;
export const DOOR_WAIT_TIME = 3000; // ms
export const FLOOR_TRAVEL_TIME = 1000; // ms per floor

import React, { createContext, useContext } from 'react';
import { SimulatorId } from '../types/curriculum';

const SimulatorTelemetryContext = createContext<SimulatorId | null>(null);

export const SimulatorTelemetryProvider: React.FC<{
  simulatorId: SimulatorId;
  children: React.ReactNode;
}> = ({ simulatorId, children }) => (
  <SimulatorTelemetryContext.Provider value={simulatorId}>
    {children}
  </SimulatorTelemetryContext.Provider>
);

export function useSimulatorId(): SimulatorId | null {
  return useContext(SimulatorTelemetryContext);
}

import React, { createContext, useContext, ReactNode } from 'react';

export type MaintenanceMode = 'NORMAL' | 'READ_ONLY';

interface MaintenanceContextType {
  maintenanceMode: MaintenanceMode;
  setMaintenanceMode?: (mode: MaintenanceMode) => void;
}

export const MaintenanceContext = createContext<MaintenanceContextType>({
  maintenanceMode: 'NORMAL',
});

export const useMaintenance = () => useContext(MaintenanceContext);

export const MaintenanceProvider = ({ children }: { children: ReactNode }) => (
  <MaintenanceContext.Provider value={{ maintenanceMode: 'NORMAL' }}>
    {children}
  </MaintenanceContext.Provider>
);

export default MaintenanceContext;

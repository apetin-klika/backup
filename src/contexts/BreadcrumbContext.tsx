import React, { createContext, useContext, useState, useCallback } from 'react';
import type { ReactNode } from 'react';

export interface EntityInfo {
  id: string;
  name: string;
  type: 'dashboard' | 'customer' | 'device' | 'tenant';
  params?: Record<string, string>;
}

interface BreadcrumbContextType {
  entities: EntityInfo[];
  setEntity: (entity: EntityInfo, enabled?: boolean) => void;
  removeEntity: (id: string) => void;
  clearEntities: () => void;
}

const BreadcrumbContext = createContext<BreadcrumbContextType | undefined>(undefined);

export const BreadcrumbProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [entities, setEntities] = useState<EntityInfo[]>([]);

  const setEntity = useCallback((entity: EntityInfo, enabled: boolean = true) => {
    if (!enabled) return;

    setEntities((prev) => {
      const filtered = prev.filter((e) => e.id !== entity.id);
      return [...filtered, entity];
    });
  }, []);

  const removeEntity = useCallback((id: string) => {
    setEntities((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const clearEntities = useCallback(() => {
    setEntities([]);
  }, []);

  return (
    <BreadcrumbContext.Provider value={{ entities, setEntity, removeEntity, clearEntities }}>
      {children}
    </BreadcrumbContext.Provider>
  );
};

export const useBreadcrumb = () => {
  const context = useContext(BreadcrumbContext);
  return context; // Return undefined if not within provider instead of throwing
};

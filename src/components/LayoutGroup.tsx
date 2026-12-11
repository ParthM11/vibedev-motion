import React, { createContext, useContext, useMemo, ReactNode } from 'react';

interface LayoutGroupContextProps {
  id: string;
}

const LayoutGroupContext = createContext<LayoutGroupContextProps | undefined>(undefined);

/**
 * LayoutGroup: namespaces layout/shared-element animations.
 * Items inside share the group's layoutId scope — mirrors Framer
 * Motion's LayoutGroup semantics. Works with or without providers.
 */
export const LayoutGroup: React.FC<{ children: ReactNode; id?: string }> = ({ children, id = 'default' }) => {
  const value = useMemo(() => ({ id }), [id]);

  return (
    <LayoutGroupContext.Provider value={value}>
      {children}
    </LayoutGroupContext.Provider>
  );
};

export const useLayoutGroup = () => useContext(LayoutGroupContext);

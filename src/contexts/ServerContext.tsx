import React, { createContext, useContext, useState, ReactNode } from "react";

export interface Ad {
  id: number;
  tag: string;
  title: string;
  desc: string;
  image: string;
  link: string;
}

interface ServerState {
  serverLocked: boolean;
  whitelistEnforced: boolean;
  globalChatMute: boolean;
}

interface ServerContextType {
  ads: Ad[];
  setAds: React.Dispatch<React.SetStateAction<Ad[]>>;
  serverState: ServerState;
  setServerState: React.Dispatch<React.SetStateAction<ServerState>>;
}

const ServerContext = createContext<ServerContextType | undefined>(undefined);

export const ServerProvider = ({ children }: { children: ReactNode }) => {
  const [ads, setAds] = useState<Ad[]>([
    {
      id: 1,
      tag: "Event",
      title: "Shiganshina Defense Briefing",
      desc: "Regiment training drills and roleplay coordination schedules are published in the official XPR Studio Discord.",
      image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop",
      link: "#"
    },
    {
      id: 2,
      tag: "Community",
      title: "Regiment Recruitment Open",
      desc: "Apply for Survey Corps, Garrison, or Military Police divisions after completing Cadet orientation.",
      image: "https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=2071&auto=format&fit=crop",
      link: "#"
    },
    {
      id: 3,
      tag: "Update",
      title: "ODM Gear & Wall Physics Devlog",
      desc: "Ongoing improvements to ODM grappling responsiveness, titan pathing, and server stability.",
      image: "https://images.unsplash.com/photo-1552820728-8b83bb6b773f?q=80&w=2070&auto=format&fit=crop",
      link: "#"
    }
  ]);

  const [serverState, setServerState] = useState<ServerState>({
    serverLocked: false,
    whitelistEnforced: true,
    globalChatMute: false,
  });

  return (
    <ServerContext.Provider value={{ ads, setAds, serverState, setServerState }}>
      {children}
    </ServerContext.Provider>
  );
};

export const useServer = () => {
  const context = useContext(ServerContext);
  if (context === undefined) {
    throw new Error("useServer must be used within a ServerProvider");
  }
  return context;
};

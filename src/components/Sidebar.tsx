import { useState } from "react";

import { Book, Code2, Heart, Terminal } from "lucide-react";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import { AboutModal } from "./AboutModal";

interface SidebarProps {
  activeTab: "editor" | "terminal" | "manual";
  onTabChange: (tab: "editor" | "terminal" | "manual") => void;
}

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const [isAboutOpen, setIsAboutOpen] = useState(false);

  return (
    <>
      <aside className="border-primary/10 z-20 flex w-16 flex-col items-center gap-4 border-r bg-black/40 py-4 backdrop-blur-sm">
        {/* Logo */}
        <div className="text-primary flex h-10 w-full items-center justify-center font-mono text-xl font-bold tracking-tighter drop-shadow-[0_0_8px_rgba(74,222,128,0.5)] select-none">
          f-16
        </div>

        <TooltipProvider delayDuration={0}>
          <div className="flex w-full flex-col items-center gap-3">
            <NavButton
              icon={<Code2 size={20} />}
              label="workbench"
              isActive={activeTab === "editor"}
              onClick={() => onTabChange("editor")}
            />

            <NavButton
              icon={<Terminal size={20} />}
              label="terminal"
              isActive={activeTab === "terminal"}
              onClick={() => onTabChange("terminal")}
            />

            <div className="bg-border my-1 h-px w-8" />

            <NavButton
              icon={<Book size={20} />}
              label="manual"
              isActive={activeTab === "manual"}
              onClick={() => onTabChange("manual")}
              color="amber"
            />
          </div>

          <div className="mt-auto flex flex-col items-center gap-2">
            <NavButton
              icon={<Heart size={20} />}
              label="about"
              isActive={false}
              onClick={() => setIsAboutOpen(true)}
              color="red"
            />
          </div>
        </TooltipProvider>
      </aside>

      <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
    </>
  );
}

// Internal Helper for the buttons
interface NavButtonProps {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
  color?: "green" | "amber" | "red" | "blue";
}

function NavButton({ icon, label, isActive, onClick, color = "green" }: NavButtonProps) {
  const colorStyles = {
    green: {
      active: "bg-primary text-primary-foreground",
      activeShadow: "shadow-[0_0_12px_rgba(74,222,128,0.7)]",
      hover: "hover:bg-primary/10 hover:text-primary hover:shadow-[0_0_8px_rgba(74,222,128,0.3)]",
    },
    amber: {
      active: "bg-amber-500 text-black",
      activeShadow: "shadow-[0_0_12px_rgba(245,158,11,0.7)]",
      hover:
        "hover:bg-amber-500/10 hover:text-amber-500 hover:shadow-[0_0_8px_rgba(245,158,11,0.3)]",
    },
    red: {
      active: "bg-red-500 text-white",
      activeShadow: "shadow-[0_0_12px_rgba(239,68,68,0.7)]",
      hover: "hover:bg-red-500/10 hover:text-red-500 hover:shadow-[0_0_8px_rgba(239,68,68,0.3)]",
    },
    blue: {
      active: "bg-cyan-500 text-black",
      activeShadow: "shadow-[0_0_12px_rgba(6,182,212,0.7)]",
      hover: "hover:bg-cyan-500/10 hover:text-cyan-500 hover:shadow-[0_0_8px_rgba(6,182,212,0.3)]",
    },
  };

  const colors = colorStyles[color];

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={onClick}
          className={`flex h-10 w-10 items-center justify-center rounded-lg transition-all duration-300 ease-out ${
            isActive
              ? `${colors.active} ${colors.activeShadow} scale-105`
              : `text-muted-foreground ${colors.hover} scale-100`
          } `}
        >
          {icon}
        </button>
      </TooltipTrigger>
      <TooltipContent
        side="right"
        sideOffset={10}
        className="border-border bg-popover text-primary rounded-md border font-mono text-xs shadow-[0_4px_20px_rgba(0,0,0,0.5)]"
      >
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

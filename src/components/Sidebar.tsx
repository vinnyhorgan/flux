import { useState } from "react";

import { Book, Code2, Heart, Palette, Terminal } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import { useTheme } from "@/hooks/useTheme";

import { AboutModal } from "./AboutModal";

interface SidebarProps {
  activeTab: "editor" | "terminal" | "manual";
  onTabChange: (tab: "editor" | "terminal" | "manual") => void;
}

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const { currentTheme, setTheme, themeList } = useTheme();

  return (
    <>
      <aside className="border-primary/10 z-20 flex w-16 flex-col items-center gap-4 border-r bg-black/40 py-4 backdrop-blur-sm">
        {/* logo */}
        <div className="text-primary flex h-10 w-full items-center justify-center font-mono text-xl font-bold tracking-tighter select-none">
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
            {/* theme selector dropdown */}
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <button
                      className="text-muted-foreground hover:text-primary flex h-10 w-10 items-center justify-center rounded-md transition-colors hover:bg-white/5"
                      aria-label="select theme"
                    >
                      <Palette size={20} />
                    </button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent side="right">
                  <p className="lowercase">themes</p>
                </TooltipContent>
              </Tooltip>

              <DropdownMenuContent side="right" align="end" className="w-48">
                <DropdownMenuLabel className="text-xs font-normal lowercase">
                  choose theme
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {themeList.map((theme) => (
                  <DropdownMenuItem
                    key={theme.id}
                    onClick={() => setTheme(theme.id)}
                    className="flex cursor-pointer items-center gap-3 lowercase"
                  >
                    <div
                      className="border-border/50 h-4 w-4 rounded-full border"
                      style={{ backgroundColor: theme.preview }}
                    />
                    <span className={currentTheme === theme.id ? "text-primary font-medium" : ""}>
                      {theme.name}
                    </span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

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

// internal helper for the buttons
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
      active: "text-primary bg-primary/20",
      hover: "hover:bg-primary/10 hover:text-primary",
    },
    amber: {
      active: "text-amber-400 bg-amber-400/20",
      hover: "hover:bg-amber-400/10 hover:text-amber-400",
    },
    red: {
      active: "text-red-400 bg-red-400/20",
      hover: "hover:bg-red-400/10 hover:text-red-400",
    },
    blue: {
      active: "text-blue-400 bg-blue-400/20",
      hover: "hover:bg-blue-400/10 hover:text-blue-400",
    },
  };

  const styles = colorStyles[color];

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={onClick}
          className={`flex h-10 w-10 items-center justify-center rounded-md transition-all ${
            isActive ? styles.active : `text-muted-foreground ${styles.hover}`
          }`}
          aria-label={label}
        >
          {icon}
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">
        <p className="lowercase">{label}</p>
      </TooltipContent>
    </Tooltip>
  );
}

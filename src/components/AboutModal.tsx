import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="border-primary/20 max-w-2xl bg-black/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-primary font-mono text-4xl font-bold tracking-tighter">f-16</div>
              <div className="text-primary/60 font-mono text-sm">v0.0.1</div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 font-mono text-sm">
          {/* philosophy */}
          <div className="space-y-2">
            <p className="text-foreground leading-relaxed">
              a minimal 16-bit risc workstation born from the spirit of the 70s.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              experience computing the way ken thompson and dennis ritchie did—direct, elegant,
              uncompromising. every instruction matters. every register tells a story.
            </p>
          </div>

          {/* architecture specs */}
          <div className="border-primary/10 bg-primary/5 space-y-3 rounded-lg border p-4">
            <h3 className="text-primary text-xs tracking-wider uppercase">architecture</h3>
            <div className="text-muted-foreground grid grid-cols-2 gap-2 text-xs">
              <div>• 16-bit word size</div>
              <div>• little-endian byte order</div>
              <div>• 64k words address space</div>
              <div>• 16 general-purpose registers</div>
              <div>• memory-mapped uart i/o</div>
              <div>• vectored interrupt system</div>
              <div>• orthogonal instruction set</div>
              <div>• deterministic execution</div>
            </div>
          </div>

          {/* philosophy quote */}
          <div className="border-primary/10 border-l-2 pl-4">
            <p className="text-primary/80 leading-relaxed italic">
              "what i cannot create, i do not understand"
            </p>
            <p className="text-muted-foreground text-xs">— richard feynman</p>
          </div>

          {/* footer */}
          <div className="text-muted-foreground flex flex-col items-center gap-2 border-t border-white/5 pt-4 text-sm">
            <span>built with react + typescript + vite</span>
            <span className="flex items-center gap-2">
              made with <span className="text-2xl text-red-500">♥</span> for the world
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

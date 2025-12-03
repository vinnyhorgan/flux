import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="text-primary font-mono text-3xl font-bold tracking-tighter select-none">
              f-16
            </div>
            <div className="text-muted-foreground text-sm">v0.0.0</div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-muted-foreground text-sm leading-relaxed">
            A 16-bit RISC architecture emulator designed for educational value. Features orthogonal
            instruction set, memory-mapped I/O, and interrupt handling.
          </p>

          <div className="border-border space-y-2 border-t pt-4">
            <h3 className="text-foreground text-sm font-semibold">Architecture</h3>
            <ul className="text-muted-foreground space-y-1 text-xs">
              <li>• 16-bit word size, little-endian</li>
              <li>• 64K words (128KB) address space</li>
              <li>• 16 general-purpose registers</li>
              <li>• Memory-mapped UART for I/O</li>
              <li>• Vectored interrupt system</li>
            </ul>
          </div>

          <div className="text-muted-foreground flex items-center justify-center pt-2 text-xs">
            Made with <span className="mx-1 text-red-500">♥</span> for learning
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

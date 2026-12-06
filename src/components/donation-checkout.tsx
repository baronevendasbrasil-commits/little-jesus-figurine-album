import type { ReactElement } from "react";
import { Heart, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatMoney } from "@/lib/campaign";

type Props = { amount: number; open: boolean; onOpenChange: (open: boolean) => void };

export function DonationDialog({ amount, open, onOpenChange }: Props): ReactElement {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-[calc(100%-24px)] max-h-[90dvh] overflow-y-auto rounded-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="text-primary" size={20} /> O seu gesto faz a diferença
          </DialogTitle>
          <DialogDescription>Um donativo para apoiar o Guilherme.</DialogDescription>
        </DialogHeader>
        <p className="text-3xl font-bold text-primary">{formatMoney(amount)}</p>
        <p role="status" className="text-sm text-muted-foreground leading-relaxed">
          Os pagamentos ainda não estão disponíveis. Não foi efetuada qualquer cobrança nem
          registado um donativo.
        </p>
        <Button variant="donate" disabled>
          <ArrowRight /> Prosseguir para o pagamento
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            onOpenChange(false);
          }}
        >
          Voltar à campanha
        </Button>
      </DialogContent>
    </Dialog>
  );
}

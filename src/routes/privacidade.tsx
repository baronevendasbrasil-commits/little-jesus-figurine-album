import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { refuseAdvertising } from "@/lib/consent";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Privacidade · Todos pelo Guilherme" },
      {
        name: "description",
        content:
          "Uso dos dados de doação e das informações de origem de anúncios na campanha Todos pelo Guilherme.",
      },
      { property: "og:title", content: "Privacidade · Todos pelo Guilherme" },
      {
        property: "og:description",
        content: "Saiba como a campanha trata dados de pagamento, entrega e origem de anúncios.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <main className="container-campaign py-12 max-w-3xl space-y-6">
      <Link to="/" className="text-primary underline">
        Voltar à campanha
      </Link>
      <h1 className="text-3xl font-bold">Privacidade</h1>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Doações e entrega</h2>
        <p>
          Nome, e-mail, celular e, quando necessário, endereço são usados para processar sua doação
          e entregar a lembrança. O CPF é enviado à KoalaPag para o pagamento e não é armazenado nos
          pedidos da campanha. Seus dados de contato e endereço não aparecem no mural público.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Origem dos anúncios</h2>
        <p>
          Usamos o script da Utmify para conservar parâmetros de origem de anúncios, como campanha,
          conteúdo e identificadores de clique, no armazenamento do navegador por até sete dias e
          acrescentá-los aos links e formulários. Isso permite relacionar visitas à publicidade. O
          script não confirma pagamentos nem registra vendas por si só.
        </p>
        <p>
          O rastreamento publicitário fica desativado na União Europeia e no Espaço Econômico
          Europeu, Reino Unido, Suíça, Canadá e quando não conseguimos confirmar sua localização.
          Também respeitamos o sinal Global Privacy Control do navegador e recusas anteriores. Não
          exibimos um aviso para pedir autorização nessas regiões.
        </p>
        <p>
          Você pode desativar o rastreamento publicitário neste navegador abaixo. A página será
          recarregada para interromper o script; isso não interfere no pagamento. A hospedagem
          também utiliza um cookie necessário para manter a versão da página durante a visita.
        </p>
        <Button variant="outline" onClick={refuseAdvertising}>
          Desativar rastreamento publicitário
        </Button>
      </section>
    </main>
  );
}

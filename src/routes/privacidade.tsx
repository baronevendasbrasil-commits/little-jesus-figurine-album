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
          "Privacidade dos donativos e das informações de origem dos anúncios na campanha Todos pelo Guilherme.",
      },
      { property: "og:title", content: "Privacidade · Todos pelo Guilherme" },
      {
        property: "og:description",
        content: "Saiba como a campanha protege a privacidade e trata a origem dos anúncios.",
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
        <h2 className="text-xl font-semibold">Donativos</h2>
        <p>
          O nome e o endereço de e-mail são utilizados para criar e registar o seu donativo. Para MB
          WAY, o número de telemóvel é enviado à Broski para iniciar o pagamento. Não solicitamos
          NIF nem morada. Os dados de pagamento são tratados pela Broski e os pedidos ficam
          guardados de forma privada. O nome e o e-mail não são publicados no mural. Um donativo só
          é confirmado após a confirmação segura do pagamento.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Origem dos anúncios</h2>
        <p>
          Utilizamos a Utmify para conservar parâmetros de origem de anúncios, como campanha,
          conteúdo e identificadores de clique, no armazenamento do navegador por até sete dias e
          acrescentá-los às ligações e formulários. Isto permite relacionar visitas à publicidade. O
          script não confirma pagamentos nem regista vendas por si só. Quando este rastreio está
          ativo, os cinco parâmetros UTM também ficam associados ao pedido nos registos privados da
          campanha, para sabermos que divulgação trouxe o donativo. O Pixel da Meta pode registar
          PageView, ViewContent e InitiateCheckout. O evento Purchase só é enviado depois de a
          confirmação do pagamento chegar pelo webhook assinado da Broski e inclui o montante e a
          moeda; esta implementação não envia o nome, o e-mail ou o telefone do doador nesse evento.
          O Pixel também pode tratar dados técnicos da visita, como o endereço da página e
          identificadores/cookies do navegador, de acordo com o funcionamento da Meta e da UTMify.
        </p>
        <p>
          O rastreio publicitário fica desativado na União Europeia e no Espaço Económico Europeu,
          Reino Unido, Suíça, Canadá e quando não conseguimos confirmar a sua localização. Também
          respeitamos o sinal Global Privacy Control do navegador e recusas anteriores. Não
          apresentamos um aviso para pedir autorização nessas regiões.
        </p>
        <p>
          Pode desativar o rastreio publicitário neste navegador abaixo. A página será carregada
          novamente para interromper o script; isto não interfere na escolha do montante. O
          alojamento também utiliza um cookie necessário para manter a versão da página durante a
          visita.
        </p>
        <Button variant="outline" onClick={refuseAdvertising}>
          Desativar rastreio publicitário
        </Button>
      </section>
    </main>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";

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
        <h2 className="text-xl font-semibold">Análise de visitas</h2>
        <p>
          Contamos as páginas visitadas sem identificar quem nos visita. Se aceitar a análise,
          também medimos cliques e outras ações para melhorar o site. Esta escolha é independente
          da publicidade e pode ser alterada em “Definições de cookies”.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Origem dos anúncios</h2>
        <p>
          Utilizamos a Utmify para conservar parâmetros de origem de anúncios, como campanha,
          conteúdo e identificadores de clique, no armazenamento do navegador por até sete dias e
          acrescentá-los às ligações e formulários. Isto permite relacionar visitas à publicidade. O
          script não confirma pagamentos nem regista vendas por si só. Quando este rastreio está
          ativo, os parâmetros UTM e os identificadores de clique também ficam associados ao pedido
          nos registos privados da campanha, para sabermos que divulgação trouxe o donativo. Depois
          de uma confirmação assinada da Broski, a Utmify recebe a venda com o nome, o e-mail, o
          montante e a origem publicitária guardada. Este envio só ocorre quando o rastreio
          publicitário estava autorizado no momento do donativo. O Pixel e a API de Conversões da
          Meta permanecem desativados: a campanha revela contexto de saúde de uma criança e o
          consentimento não torna estes dados elegíveis para envio à Meta.
        </p>
        <p>
          O site abre diretamente, sem apresentar um aviso à entrada. A Utmify, a captura de
          parâmetros de origem e os identificadores de clique ficam bloqueados até que autorize
          especificamente a publicidade nas definições. Aceitar a análise não autoriza a
          publicidade. Também respeitamos o sinal Global Privacy Control do navegador e as recusas
          anteriores.
        </p>
        <p>
          Pode aceitar, recusar ou alterar cada finalidade em “Definições de cookies”, disponível
          no rodapé de todas as páginas. Ao retirar a autorização, a página volta a carregar para
          interromper os scripts; isto não interfere na escolha do montante nem no pagamento. A
          escolha fica guardada neste navegador com a data e a versão da informação apresentada. O
          alojamento também utiliza um cookie necessário para manter a versão da página durante a
          visita.
        </p>
      </section>
    </main>
  );
}

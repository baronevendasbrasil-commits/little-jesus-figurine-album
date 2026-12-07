import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { SubmitEvent } from "react";
import { DonationDialog } from "@/components/donation-checkout";
import {
  ArrowRight,
  Heart,
  HandHeart,
  ShieldCheck,
  Share2,
  Check,
  Users,
  Pill,
  Bandage,
  Stethoscope,
  HeartHandshake,
  Leaf,
  Copy,
  MessageCircle,
  Mail,
  ListChecks,
  BadgeCheck,
} from "lucide-react";
import { FacebookMark } from "@/components/facebook-mark";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog";
import guilherme from "@/assets/guilherme.png.asset.json";
import {
  campaign,
  donationTiers,
  donorCountLabel,
  featuredDonationTier,
  formatMoney,
  progressPercent,
  remainingAmount,
  validDonationAmount,
} from "@/lib/campaign";
import { emailShareUrl, facebookShareUrl, whatsAppShareUrl } from "@/lib/share";
import { demonstrationSupporters, supporters } from "@/lib/supporters";
import { DonationNotifications, SupportFeed } from "@/components/support-feed";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Todos pelo Guilherme · Uma corrente de amor" },
      {
        name: "description",
        content:
          "Conheça a campanha solidária pelo Guilherme, de 9 anos. Juntos podemos apoiar os seus medicamentos, pensos e cuidados diários.",
      },
      { property: "og:title", content: "Todos pelo Guilherme · Uma corrente de amor" },
      {
        property: "og:description",
        content:
          "Cada gesto leva mais cuidado e esperança ao Guilherme e à sua família. Conheça a campanha solidária.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CampaignPage,
});

function CampaignPage() {
  const [amount, setAmount] = useState(featuredDonationTier().amount);
  const [customAmount, setCustomAmount] = useState("");
  const [donationOpen, setDonationOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [error, setError] = useState("");
  const raised = campaign.raised;
  const percentage = progressPercent(raised, campaign.goal);
  const missing = remainingAmount(raised, campaign.goal);

  function chosenAmount(): number {
    return customAmount === "" ? amount : Number(customAmount.replace(",", "."));
  }

  function selectAmount(value: number): void {
    setAmount(value);
    setCustomAmount("");
    setError("");
  }
  function openDonation(): void {
    const selected = chosenAmount();
    if (!validDonationAmount(selected)) {
      setError("Escolha um montante entre 0,01 € e 50 000,00 €, com até duas casas decimais.");
      return;
    }
    setAmount(selected);
    setError("");
    setDonationOpen(true);
  }
  function submitAmount(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    openDonation();
  }
  function openShare(): void {
    setShareUrl(window.location.href.split("#")[0] ?? window.location.origin);
    setCopied(false);
    setShareOpen(true);
  }
  async function copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <header className="site-header">
        <div className="container-campaign grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <a
            href="#inicio"
            className="flex min-w-0 items-center gap-3"
            aria-label="Todos pelo Guilherme, início"
          >
            <span className="brand-icon shrink-0">
              <HeartHandshake size={23} strokeWidth={1.7} />
            </span>
            <span className="min-w-0">
              <span className="brand-name block">
                Todos pelo <span className="text-primary">Guilherme</span>
              </span>
              <span className="brand-subtitle block mt-1">Uma corrente de amor</span>
            </span>
          </a>
          <div className="flex items-center gap-8">
            <nav className="hidden lg:flex gap-7" aria-label="Navegação principal">
              <a className="nav-link" href="#historia">
                A história
              </a>
              <a className="nav-link" href="#doar">
                Fazer um donativo
              </a>
              <a className="nav-link" href="#transparencia">
                Transparência
              </a>
            </nav>
            <Button onClick={openDonation} className="h-10 px-4 sm:px-5">
              <Heart size={15} /> Quero ajudar
            </Button>
          </div>
        </div>
      </header>
      <main id="inicio">
        <div className="container-campaign">
          <section className="campaign-intro">
            <div className="eyebrow">
              <span className="h-2 w-2 rounded-full bg-primary" /> Campanha solidária{" "}
              <span className="text-border mx-2">/</span>
              <span className="text-muted-foreground">Saúde e cuidado</span>
            </div>
            <h1>
              Vamos juntos ajudar o Guilherme
              <br className="hidden sm:block" /> a continuar a sua{" "}
              <span className="text-primary">luta pela vida!</span>
            </h1>
            <p className="intro-copy">
              Aos 9 anos, Guilherme enfrenta uma doença rara que causa dores e queimaduras
              constantes na pele. Precisa de medicamentos e pensos especiais para continuar o seu
              tratamento.
            </p>
          </section>
          <div className="campaign-grid">
            <div className="min-w-0">
              <div className="hope-visual">
                <img
                  src={guilherme.url}
                  alt="Guilherme a desenhar com um marcador, com as mãos ligadas"
                  fetchPriority="high"
                />
                <div className="photo-shade" />
                <span className="visual-tag">
                  <Heart size={13} /> Pequenos gestos, grandes mudanças
                </span>
                <div className="visual-caption">
                  <h2>
                    Fé que acolhe.
                    <br />
                    Amor que transforma.
                  </h2>
                  <p>Solidariedade para quem faz parte desta corrente.</p>
                </div>
              </div>
              <div className="trust-row">
                <span>
                  <HandHeart /> Toda a ajuda importa
                </span>
                <span>
                  <Heart /> Cuidado e esperança
                </span>
                <span>
                  <ShieldCheck /> Compromisso com a transparência
                </span>
              </div>
              <nav className="section-tabs" aria-label="Sobre a campanha">
                <a href="#historia">A história do Guilherme</a>
                <a href="#transparencia">Destino da sua ajuda</a>
                <a href="#perguntas">Perguntas frequentes</a>
              </nav>
              <section id="historia" className="story-copy">
                <div className="eyebrow mb-3">
                  <Leaf size={14} /> Há esperança em cada gesto
                </div>
                <h2 className="section-title">
                  Uma infância que merece
                  <br />
                  mais cuidado e menos dor.
                </h2>
                <div className="body-copy space-y-4 mt-5">
                  <p>
                    Guilherme tem 9 anos e enfrenta, todos os dias, os desafios de uma doença rara.
                    As dores e as lesões na pele tornam a rotina de cuidados especialmente delicada.
                  </p>
                  <p>
                    Para continuar o seu tratamento, precisa de medicamentos, pensos especiais e
                    materiais para os cuidados diários. É por isso que esta corrente de
                    solidariedade existe: para que a sua família possa continuar a cuidar dele.
                  </p>
                  <p>
                    <strong className="text-foreground font-semibold">
                      Pode transformar um gesto simples em mais conforto, cuidado e esperança.
                    </strong>{" "}
                    Não importa o valor: cada contribuição faz parte deste caminho.
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-3 text-xs text-muted-foreground bg-muted p-4 rounded-md">
                  <ShieldCheck className="shrink-0 text-primary" size={18} />
                  <p>
                    Fotos autorizadas e documentos do tratamento serão publicados quando
                    disponibilizados pela família.
                  </p>
                </div>
              </section>
            </div>
            <aside id="doar" className="donation-panel scroll-mt-6">
              <div className="donation-heading">
                <span className="donation-heading__icon"><HandHeart size={25} /></span>
                <div>
                  <p className="donation-heading__eyebrow">Todos pelo Guilherme</p>
                  <h2>A sua ajuda faz a diferença.</h2>
                </div>
              </div>
              <p className="donation-intro">Um gesto seu pode levar mais cuidado e esperança ao Guilherme.</p>
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-muted-foreground">
                  Juntos, podemos chegar lá
                </span>
                <Heart className="text-primary" size={18} />
              </div>
              <p className="text-[35px] font-extrabold text-primary mt-3 leading-tight">
                {formatMoney(raised)}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                angariados para um objetivo de{" "}
                <strong className="text-foreground">{formatMoney(campaign.goal)}</strong>
              </p>
              <div className="progress-track mt-5">
                <progress value={percentage} max={100} aria-label="Progresso da angariação" />
              </div>
              <div className="flex items-center justify-between mt-2 text-[11px]">
                <strong className="text-primary">{percentage}% do objetivo alcançado</strong>
                <span className="text-muted-foreground">Cada gesto conta</span>
              </div>
              <p className="text-[10px] text-muted-foreground mt-3">
                Faltam <strong className="text-foreground">{formatMoney(missing)}</strong> para
                chegar ao objetivo.
              </p>
              <p className="text-[10px] text-muted-foreground mt-2">
                Montante inicial configurado: {formatMoney(campaign.raised)}. Não corresponde a
                pagamentos confirmados em euros.
              </p>
              <div className="border-t mt-5 pt-5">
                <h3 className="font-bold text-lg">Escolha o seu gesto de amor</h3>
                <p className="text-xs text-muted-foreground mt-1.5">
                  Escolha um valor para ajudar o Guilherme.
                </p>
              </div>
              <form onSubmit={submitAmount}>
                <div className="donation-tiers mt-4">
                  {donationTiers.map((tier) => {
                    const selected = amount === tier.amount && customAmount === "";
                    return (
                      <Button
                        variant="outline"
                        className="donation-tier"
                        type="button"
                        key={tier.amount}
                        aria-pressed={selected}
                        onClick={() => {
                          selectAmount(tier.amount);
                        }}
                      >
                        <span className="donation-tier__choice" aria-hidden="true">
                          {selected ? <Check size={14} /> : null}
                        </span>
                        <span className="donation-tier__content">
                        <span className="donation-tier__top">
                          <span className="donation-tier__value">
                            {formatMoney(tier.amount)}
                          </span>
                          {tier.featured ? (
                            <span className="donation-tier__tag">
                              <Heart size={11} /> Mais escolhido
                            </span>
                          ) : null}
                        </span>
                        <span className="donation-tier__phrase">{tier.phrase}</span>
                        </span>
                      </Button>
                    );
                  })}
                </div>
                <label className="block mt-3">
                  <span className="block text-xs text-muted-foreground mb-2">Prefere contribuir com outro valor?</span>
                  <div className="flex items-center rounded-md border px-3 h-11 gap-2 focus-within:ring-1 focus-within:ring-primary">
                    <span className="text-xs text-muted-foreground">€</span>
                    <input
                      className="w-full min-w-0 bg-transparent text-xs outline-none"
                      type="text"
                      inputMode="decimal"
                      placeholder="Outro valor"
                      aria-label="Outro montante em euros"
                      value={customAmount}
                      onChange={(event) => {
                        setCustomAmount(event.target.value);
                        setError("");
                      }}
                    />
                  </div>
                </label>
                {error !== "" && (
                  <p className="text-xs text-destructive mt-2" role="alert">
                    {error}
                  </p>
                )}
                <Button type="submit" variant="donate" className="donation-submit w-full mt-4">
                  <Heart size={17} />
                  {validDonationAmount(chosenAmount())
                    ? `Ajudar com ${formatMoney(chosenAmount())}`
                    : "FAZER O MEU DONATIVO"}{" "}
                  <ArrowRight size={17} />
                </Button>
              </form>
              <p className="flex justify-center items-center gap-1.5 text-[10px] text-muted-foreground mt-3">
                <ShieldCheck size={12} /> MB WAY e Multibanco · Broski
              </p>
              <p className="text-[10px] text-muted-foreground mt-1.5 text-center">
                Pagamento processado de forma segura. Não são pedidos nem guardados dados de cartão.
              </p>
              <Button variant="outline" onClick={openShare} className="w-full mt-5 h-10 text-xs">
                <Share2 size={14} /> Partilhar a campanha
              </Button>
              <p className="text-center text-[10px] text-muted-foreground mt-2.5">
                Partilhar também é uma forma de ajudar.
              </p>
              <SupportFeed list={demonstrationSupporters} />
            </aside>
          </div>
        </div>
        <section id="transparencia" className="section-band">
          <div className="container-campaign">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1.3fr] gap-10">
              <div>
                <div className="eyebrow mb-3">
                  <ShieldCheck size={15} /> A sua ajuda tem um propósito
                </div>
                <h2 className="section-title">
                  Mais cuidado.
                  <br />
                  Mais qualidade de vida.
                </h2>
                <p className="body-copy mt-4">
                  Os recursos da campanha serão destinados às necessidades do tratamento e aos
                  cuidados do Guilherme.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-7">
                {[
                  {
                    Icon: Pill,
                    title: "Medicamentos",
                    text: "Apoio aos medicamentos necessários ao tratamento.",
                  },
                  {
                    Icon: Bandage,
                    title: "Pensos especiais",
                    text: "Cuidados delicados para proteger a pele.",
                  },
                  {
                    Icon: HandHeart,
                    title: "Cuidados diários",
                    text: "Materiais essenciais para a rotina de cuidado.",
                  },
                  {
                    Icon: Stethoscope,
                    title: "Despesas do tratamento",
                    text: "Outras necessidades comprovadas da família.",
                  },
                ].map(({ Icon, title, text }) => (
                  <div className="flex gap-3" key={title}>
                    <span className="h-10 w-10 shrink-0 rounded-md bg-secondary text-primary grid place-items-center">
                      <Icon size={20} strokeWidth={1.6} />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold">{title}</h3>
                      <p className="body-copy text-xs mt-1">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
        <section id="como-funciona" className="section-band border-t">
          <div className="container-campaign">
            <div className="eyebrow mb-3">
              <ListChecks size={15} /> Simples e seguro
            </div>
            <h2 className="section-title">Como funciona o seu donativo</h2>
            <ol className="how-steps mt-7">
              <li>
                <span className="how-steps__num">1</span>
                <div>
                  <h3>Escolha o valor</h3>
                  <p>
                    Selecione um dos montantes ou escreva o valor que quiser. Pode contribuir a
                    partir de 0,01 €.
                  </p>
                </div>
              </li>
              <li>
                <span className="how-steps__num">2</span>
                <div>
                  <h3>Pague como preferir</h3>
                  <p>
                    MB WAY no telemóvel ou Multibanco com entidade e referência. Não são pedidos
                    dados de cartão.
                  </p>
                </div>
              </li>
              <li>
                <span className="how-steps__num">3</span>
                <div>
                  <h3>Veja a confirmação</h3>
                  <p>
                    No MB WAY confirma na aplicação. No Multibanco, a confirmação chega após o
                    pagamento, dentro da validade indicada.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </section>
        <section id="perguntas" className="section-band border-t">
          <div className="container-campaign">
            <div className="eyebrow mb-3">
              <BadgeCheck size={15} /> Para tirar dúvidas
            </div>
            <h2 className="section-title">Perguntas frequentes</h2>
            <div className="faq mt-6">
              <details>
                <summary>Para onde vai o meu donativo?</summary>
                <p>
                  Para as necessidades do tratamento do Guilherme: medicamentos, pensos especiais,
                  materiais de cuidado diário e outras despesas comprovadas pela família.
                </p>
              </details>
              <details>
                <summary>Que formas de pagamento existem?</summary>
                <p>
                  MB WAY e Multibanco. O pagamento é processado de forma segura e não são guardados
                  dados de cartão.
                </p>
              </details>
              <details>
                <summary>Posso escolher qualquer valor?</summary>
                <p>
                  Sim. Pode contribuir a partir de 0,01 € e até 50 000,00 €. Não existe um montante
                  mínimo: o que puder já ajuda.
                </p>
              </details>
              <details>
                <summary>O meu nome aparece no site?</summary>
                <p>
                  Não. O nome e o e-mail servem apenas para processar o donativo e não são
                  publicados. O mural mostra apenas mensagens autorizadas.
                </p>
              </details>
              <details>
                <summary>Quando fica confirmado o donativo?</summary>
                <p>
                  No MB WAY, a confirmação aparece logo depois de aceitar na aplicação. No
                  Multibanco, o donativo é confirmado depois do pagamento, dentro da validade
                  indicada.
                </p>
              </details>
              <details>
                <summary>Posso pagar com cartão ou fazer um donativo mensal?</summary>
                <p>
                  Neste momento estão disponíveis apenas MB WAY e Multibanco, com pagamento único.
                </p>
              </details>
            </div>
            <p className="text-xs mt-5">
              <a className="text-primary underline underline-offset-4" href="/privacidade">
                Ver a política de privacidade
              </a>
            </p>
          </div>
        </section>
        <section className="section-band border-t">
          <div className="container-campaign text-center">
            <div className="eyebrow justify-center mb-3">
              <Users size={16} /> Ninguém precisa caminhar sozinho
            </div>
            <h2 className="section-title">
              Uma corrente de solidariedade pelo Guilherme{" "}
              <Heart className="inline text-primary" size={23} />
            </h2>
            <p className="body-copy mt-4">Cada pessoa que chega torna esta corrente mais forte.</p>
            <div className="py-8 mt-6 border-y max-w-2xl mx-auto">
              <HeartHandshake size={32} strokeWidth={1.3} className="text-primary mx-auto mb-3" />
              <p className="font-semibold text-sm">Um espaço para gestos de amor.</p>
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                As contribuições e mensagens aparecerão aqui após a confirmação dos donativos.
              </p>
            </div>
            <Button variant="link" className="mt-4 text-xs" onClick={openShare}>
              <Share2 size={14} /> Convide mais pessoas para esta corrente
            </Button>
          </div>
        </section>
        <section className="final-band">
          <Heart size={27} className="text-primary mx-auto mb-4" strokeWidth={1.5} />
          <h2 className="section-title">Pode fazer parte desta história.</h2>
          <p className="body-copy max-w-xl mx-auto mt-4">
            Cada contribuição representa mais esperança, mais cuidado e mais força para Guilherme e
            a sua família. Não importa o valor: toda a ajuda é importante. Vamos mostrar que ele não
            está sozinho neste caminho!
          </p>
          <Button variant="donate" className="mt-6 px-7 h-12" onClick={openDonation}>
            <Heart size={17} /> AJUDAR O GUILHERME AGORA <ArrowRight size={16} />
          </Button>
          <p className="text-xs font-bold text-primary mt-5 flex items-center justify-center gap-2">
            <Users size={14} className="shrink-0" />
            {donorCountLabel(campaign.donorCount)}
            <span className="font-normal text-muted-foreground">(informação da família)</span>
          </p>
        </section>
      </main>
      <footer className="container-campaign pt-7">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-7">
          <span className="text-sm font-bold">
            Todos pelo <span className="text-primary">Guilherme</span>
            <span className="text-muted-foreground text-[10px] block mt-1 font-normal">
              Feito de fé, cuidado e solidariedade.
            </span>
          </span>
          <p className="text-[10px] text-muted-foreground">
            © 2026 · Uma corrente de amor pelo Guilherme.
          </p>
          <span className="text-primary text-[11px] flex items-center gap-2">
            <Heart size={13} /> Juntos pela vida
          </span>
        </div>
      </footer>
      <div className="mobile-donate">
        <div className="min-w-0">
          <p className="text-xs font-bold text-primary">Cada gesto conta.</p>
          <p className="text-[10px] text-muted-foreground mt-1">Juntos pelo Guilherme</p>
        </div>
        <Button onClick={openDonation} className="h-11 px-6">
          <Heart size={15} /> Quero ajudar
        </Button>
      </div>
      <DonationNotifications list={supporters} />
      <DonationDialog amount={amount} open={donationOpen} onOpenChange={setDonationOpen} />
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-sm rounded-lg w-[calc(100%-32px)]">
          <DialogHeader>
            <DialogTitle>Espalhe esta corrente de amor.</DialogTitle>
            <DialogDescription>
              Convide mais pessoas a conhecer a história do Guilherme.
            </DialogDescription>
          </DialogHeader>
          <label className="text-xs text-muted-foreground">
            Ligação da campanha
            <input
              readOnly
              value={shareUrl}
              className="mt-2 rounded-md border bg-muted p-3 w-full text-xs text-foreground"
              onFocus={(event) => {
                event.target.select();
              }}
            />
          </label>
          <Button
            onClick={() => {
              void copyLink();
            }}
          >
            {copied ? <Check /> : <Copy />}
            {copied ? "Ligação copiada!" : "Copiar ligação da campanha"}
          </Button>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button asChild variant="outline">
              <a
                href={whatsAppShareUrl(shareUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs"
              >
                <MessageCircle /> WhatsApp
              </a>
            </Button>
            <Button asChild variant="outline">
              <a
                href={facebookShareUrl(shareUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs"
              >
                <FacebookMark /> Facebook
              </a>
            </Button>
          </div>
          <Button asChild variant="outline">
            <a href={emailShareUrl(shareUrl)} className="text-xs">
              <Mail /> Partilhar por e-mail
            </a>
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

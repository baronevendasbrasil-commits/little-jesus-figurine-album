import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { DonationCheckout } from "@/components/donation-checkout";
import { paymentSummaryOptions } from "@/lib/payment-summary";
import {
  ArrowRight,
  Heart,
  HandHeart,
  ShieldCheck,
  Share2,
  Check,
  Sparkles,
  BookOpen,
  Users,
  Pill,
  Bandage,
  Stethoscope,
  HeartHandshake,
  Leaf,
  Copy,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog";
import jesus from "@/assets/boneco-jesus.asset.json";
import duo from "@/assets/jesus-maria.asset.json";
import album from "@/assets/album-fe.asset.json";
import guilherme from "@/assets/guilherme.png.asset.json";
import { campaign, donorCountLabel, formatMoney, progressPercent, rewardFor } from "@/lib/campaign";
import { demonstrationSupporters, supporters } from "@/lib/supporters";
import { DonationNotifications, SupportFeed } from "@/components/support-feed";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(paymentSummaryOptions),
  head: () => ({
    meta: [
      { title: "Todos pelo Guilherme · Uma corrente de amor" },
      {
        name: "description",
        content:
          "Conheça a campanha solidária pelo Guilherme, de 9 anos. Juntos podemos apoiar seus medicamentos, curativos e cuidados diários.",
      },
      { property: "og:title", content: "Todos pelo Guilherme · Uma corrente de amor" },
      {
        property: "og:description",
        content:
          "Cada gesto leva mais cuidado e esperança ao Guilherme e sua família. Conheça a campanha e as lembranças de fé.",
      },
      { property: "og:image", content: guilherme.url },
      { name: "twitter:image", content: guilherme.url },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CampaignPage,
});

const rewards = [
  {
    amount: 30,
    image: jesus.url,
    title: "Uma lembrança de fé",
    subtitle: "Bonequinho de Jesus",
    description:
      "Um pequeno símbolo de fé, esperança e proteção para sua família. Com ímã na parte traseira para fixar na geladeira.",
    label: "FÉ E PROTEÇÃO",
  },
  {
    amount: 60,
    image: duo.url,
    title: "Fé em dose dupla",
    subtitle: "Bonequinhos de Jesus + Maria",
    description:
      "Duas lembranças especiais que levam uma mensagem de amor e bênçãos para o seu lar.",
    label: "UM GESTO, DUAS LEMBRANÇAS",
  },
  {
    amount: 100,
    image: album.url,
    title: "Um presente de esperança",
    subtitle: "Jesus + Maria + Álbum da Fé",
    description:
      "Os dois bonequinhos e um álbum com histórias e ensinamentos que inspiram toda a família.",
    label: "KIT COMPLETO DE FÉ",
  },
];

function CampaignPage() {
  const [amount, setAmount] = useState(30);
  const [customAmount, setCustomAmount] = useState("");
  const [donationOpen, setDonationOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [error, setError] = useState("");
  const { data: payments } = useSuspenseQuery(paymentSummaryOptions);
  const raised = campaign.raised + payments.raisedCents / 100;
  const percentage = progressPercent(raised, campaign.goal);

  function selectAmount(value: number): void {
    setAmount(value);
    setCustomAmount("");
    setError("");
  }
  function openDonation(): void {
    const selected = customAmount === "" ? amount : Number(customAmount.replace(",", "."));
    if (
      !Number.isFinite(selected) ||
      selected <= 0 ||
      selected > campaign.goal ||
      Math.abs(selected * 100 - Math.round(selected * 100)) > 0.000001
    ) {
      setError("Escolha um valor entre R$ 0,01 e R$ 50.000, com até duas casas decimais.");
      return;
    }
    setAmount(selected);
    setError("");
    setDonationOpen(true);
  }
  function chooseReward(value: number): void {
    selectAmount(value);
    setDonationOpen(true);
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
              <a className="nav-link" href="#lembrancas">
                Lembranças de fé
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
              <br className="hidden sm:block" /> a continuar sua{" "}
              <span className="text-primary">luta pela vida!</span>
            </h1>
            <p className="intro-copy">
              Aos 9 anos, Guilherme enfrenta uma doença rara que causa dores e queimaduras
              constantes na pele. Ele precisa de medicamentos e curativos especiais para continuar
              seu tratamento.
            </p>
          </section>
          <div className="campaign-grid">
            <div className="min-w-0">
              <div className="hope-visual">
                <img
                  src={guilherme.url}
                  alt="Guilherme desenhando com uma canetinha, com as mãos enfaixadas"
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
                  <p>Lembranças de fé para quem faz parte dessa corrente.</p>
                </div>
              </div>
              <div className="trust-row">
                <span>
                  <HandHeart /> Toda ajuda importa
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
                    Para continuar seu tratamento, ele precisa de medicamentos, curativos especiais
                    e materiais para os cuidados diários. É por isso que esta corrente de
                    solidariedade existe: para que sua família possa seguir cuidando dele.
                  </p>
                  <p>
                    <strong className="text-foreground font-semibold">
                      Você pode transformar um gesto simples em mais conforto, cuidado e esperança.
                    </strong>{" "}
                    Não importa o valor: cada contribuição faz parte dessa caminhada.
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
                arrecadados de uma meta de <strong className="text-foreground">R$ 50.000,00</strong>
              </p>
              <div className="progress-track mt-5">
                <progress value={percentage} max={100} aria-label="Progresso da arrecadação" />
              </div>
              <div className="flex items-center justify-between mt-2 text-[11px]">
                <strong className="text-primary">{percentage}% da meta alcançada</strong>
                <span className="text-muted-foreground">Cada gesto conta</span>
              </div>
              <p className="text-[10px] text-muted-foreground mt-3">
                R$ 8.500 iniciais informados pela família +{" "}
                {formatMoney(payments.raisedCents / 100)} confirmados por Pix nesta página.
              </p>
              <div className="border-t mt-5 pt-5">
                <h2 className="font-bold text-[15px]">Qual será o seu gesto de amor?</h2>
                <p className="text-xs text-muted-foreground mt-1.5">
                  Escolha um valor para ajudar o Guilherme.
                </p>
              </div>
              <div className="donation-values mt-4">
                {campaign.amounts.map((value) => (
                  <Button
                    key={value}
                    variant={amount === value && customAmount === "" ? "amountSelected" : "amount"}
                    aria-pressed={amount === value && customAmount === ""}
                    onClick={() => {
                      selectAmount(value);
                    }}
                  >
                    {formatMoney(value)}
                    {value === 30 && <Heart size={12} />}
                  </Button>
                ))}
              </div>
              <label className="block mt-3">
                <span className="sr-only">Outro valor em reais</span>
                <div className="flex items-center rounded-md border px-3 h-11 gap-2 focus-within:ring-1 focus-within:ring-primary">
                  <span className="text-xs text-muted-foreground">R$</span>
                  <input
                    className="w-full min-w-0 bg-transparent text-xs outline-none"
                    type="text"
                    inputMode="decimal"
                    placeholder="Outro valor"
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
              <div className="flex items-start gap-2.5 text-[11px] leading-relaxed mt-4 bg-gold-soft rounded-md p-3">
                <Sparkles size={16} className="text-gold shrink-0" />
                <p>
                  {rewardFor(customAmount === "" ? amount : Number(customAmount.replace(",", ".")))}
                </p>
              </div>
              <Button onClick={openDonation} variant="donate" className="w-full mt-4 h-12">
                <Heart size={17} /> FAZER MINHA DOAÇÃO <ArrowRight size={17} />
              </Button>
              <p className="flex justify-center items-center gap-1.5 text-[10px] text-muted-foreground mt-3">
                <ShieldCheck size={12} /> Pagamento por Pix · KoalaPag
              </p>
              <Button variant="outline" onClick={openShare} className="w-full mt-5 h-10 text-xs">
                <Share2 size={14} /> Compartilhar a campanha
              </Button>
              <p className="text-center text-[10px] text-muted-foreground mt-2.5">
                Compartilhar também é uma forma de ajudar.
              </p>
              <SupportFeed list={[...payments.supporters, ...demonstrationSupporters]} />
            </aside>
          </div>
        </div>
        <section id="lembrancas" className="section-band mt-10 bg-muted">
          <div className="container-campaign">
            <div className="text-center max-w-2xl mx-auto">
              <div className="eyebrow justify-center mb-3">
                <Sparkles size={15} /> Lembranças que carregam amor
              </div>
              <h2 className="section-title">
                Seu gesto de amor também pode levar
                <br className="hidden sm:block" /> uma mensagem de fé para sua casa.
              </h2>
              <p className="body-copy mt-4">
                Um agradecimento especial para quem escolhe fazer parte dessa história.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-9">
              {rewards.map((reward) => (
                <article className="reward-card" key={reward.amount}>
                  <div className={`reward-photo ${reward.amount === 100 ? "album" : ""}`}>
                    <img src={reward.image} alt={reward.subtitle} loading="lazy" />
                    <span className="reward-label">A partir de {formatMoney(reward.amount)}</span>
                  </div>
                  <div className="reward-body">
                    <p className="eyebrow text-[9px]">{reward.label}</p>
                    <h3 className="text-lg font-extrabold mt-2">{reward.title}</h3>
                    <p className="text-xs font-semibold mt-2">{reward.subtitle}</p>
                    <p className="body-copy text-xs mt-3 mb-5">{reward.description}</p>
                    <Button
                      variant="outline"
                      className="w-full mt-auto text-primary text-xs h-10"
                      onClick={() => {
                        chooseReward(reward.amount);
                      }}
                    >
                      Quero ajudar com {formatMoney(reward.amount)}
                      <ArrowRight size={14} />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
            <p className="text-center text-[11px] text-muted-foreground mt-5">
              Imagens ilustrativas das lembranças. Disponibilidade e condições de envio serão
              informadas antes da doação.
            </p>
          </div>
        </section>
        <section className="album-section section-band">
          <div className="container-campaign album-layout">
            <div>
              <div className="eyebrow text-gold mb-4">
                <BookOpen size={16} /> Conheça o Álbum da Fé
              </div>
              <h2 className="section-title">
                Histórias de fé que
                <br />
                inspiram gerações.
              </h2>
              <p className="body-copy mt-4">
                Um encontro com histórias, ensinamentos e mensagens que aproximam a família da fé.
                Uma experiência de catequese visual, educativa e cheia de significado.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-6">
                <div className="detail-item">
                  <BookOpen />
                  <div>
                    <h3 className="text-xs font-bold">Histórias que ensinam</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Santos, papas e doutores da Igreja.
                    </p>
                  </div>
                </div>
                <div className="detail-item">
                  <MessageCircle />
                  <div>
                    <h3 className="text-xs font-bold">Palavras que inspiram</h3>
                    <p className="text-xs text-muted-foreground mt-1">Frases e mensagens de fé.</p>
                  </div>
                </div>
                <div className="detail-item">
                  <Sparkles />
                  <div>
                    <h3 className="text-xs font-bold">Descobertas em cada página</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Curiosidades e ensinamentos.
                    </p>
                  </div>
                </div>
                <div className="detail-item">
                  <Heart />
                  <div>
                    <h3 className="text-xs font-bold">Para viver em família</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Momentos de conexão e reflexão.
                    </p>
                  </div>
                </div>
              </div>
              <Button
                variant="link"
                className="px-0 mt-5 text-primary text-xs"
                onClick={() => {
                  chooseReward(100);
                }}
              >
                Quero contribuir e receber o kit completo <ArrowRight />
              </Button>
            </div>
            <div>
              <img
                className="album-image"
                src={album.url}
                alt="Capa e páginas ilustrativas do Álbum da Fé"
                loading="lazy"
              />
              <p className="text-center text-[10px] text-muted-foreground">
                Imagem ilustrativa do álbum e de suas páginas.
              </p>
            </div>
          </div>
        </section>
        <section id="transparencia" className="section-band">
          <div className="container-campaign">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1.3fr] gap-10">
              <div>
                <div className="eyebrow mb-3">
                  <ShieldCheck size={15} /> Sua ajuda tem um propósito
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
                    title: "Curativos especiais",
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
        <section className="section-band border-t">
          <div className="container-campaign text-center">
            <div className="eyebrow justify-center mb-3">
              <Users size={16} /> Ninguém precisa caminhar sozinho
            </div>
            <h2 className="section-title">
              Uma corrente de solidariedade pelo Guilherme{" "}
              <Heart className="inline text-primary" size={23} />
            </h2>
            <p className="body-copy mt-4">Cada pessoa que chega torna essa corrente mais forte.</p>
            <div className="py-8 mt-6 border-y max-w-2xl mx-auto">
              <HeartHandshake size={32} strokeWidth={1.3} className="text-primary mx-auto mb-3" />
              <p className="font-semibold text-sm">Um espaço para gestos de amor.</p>
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                As contribuições e mensagens aparecerão aqui após a confirmação das doações.
              </p>
            </div>
            <Button variant="link" className="mt-4 text-xs" onClick={openShare}>
              <Share2 size={14} /> Convide mais pessoas para essa corrente
            </Button>
          </div>
        </section>
        <section className="final-band">
          <Heart size={27} className="text-primary mx-auto mb-4" strokeWidth={1.5} />
          <h2 className="section-title">Você pode fazer parte dessa história.</h2>
          <p className="body-copy max-w-xl mx-auto mt-4">
            Cada contribuição representa mais esperança, mais cuidado e mais força para Guilherme e
            sua família. Não importa o valor: toda ajuda é importante. Vamos mostrar que ele não
            está sozinho nessa caminhada!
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
      <DonationNotifications list={[...payments.supporters, ...supporters]} />
      <DonationCheckout amount={amount} open={donationOpen} onOpenChange={setDonationOpen} />
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-sm rounded-lg w-[calc(100%-32px)]">
          <DialogHeader>
            <DialogTitle>Espalhe essa corrente de amor.</DialogTitle>
            <DialogDescription>
              Convide mais pessoas a conhecer a história do Guilherme.
            </DialogDescription>
          </DialogHeader>
          <label className="text-xs text-muted-foreground">
            Link da campanha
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
            {copied ? "Link copiado!" : "Copiar link da campanha"}
          </Button>
          <Button asChild variant="outline">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Vamos juntos ajudar o Guilherme! Conheça essa corrente de amor: ${shareUrl}`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle /> Compartilhar no WhatsApp
            </a>
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

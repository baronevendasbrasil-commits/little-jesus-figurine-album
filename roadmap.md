# Campanha solidária

- [x] Utmify: script de origem instalado uma única vez; CDN real respondeu HTTP 200 e preservou UTMs. Bloqueios em Portugal, localização desconhecida, GPC e recusa verificados no navegador; política e opção de desativar adicionadas; lint e testes passaram.
- [x] Utmify: família confirmou que a KoalaPag já está conectada para enviar vendas; nenhum segundo envio de pagamentos foi adicionado.
- [ ] Utmify: validar recebimento de um Pix aprovado e sua atribuição no painel após publicação; depende de pagamento autorizado e acesso/evidência da Utmify. O checkout personalizado ainda não repassa UTMs na criação KoalaPag; falta documentação dos campos aceitos para associar a origem ao pedido, sem inventar parâmetros.

- [x] Corrigir geração de QR Code após mudança da adquirente Pix: aceitar validade ausente/inválida sem descartar o código; criação com e sem brinde e consulta de status verificadas, copia e cola e celular conferidos, sem efetuar pagamento.

- [x] Montar a página única com história, arrecadação, contribuição e transparência.
- [x] Aplicar as três fotos às lembranças e ao álbum.
- [x] Verificar valores, recompensas, navegação e visual em celular.
- [x] Mural de apoio: frases autorizadas para Maria Eduarda, João Pedro, Ana Carolina e Carlos Henrique.
- [x] Gabriel, Matheus, Luana e Roberta aparecem só como aviso, sem frase.
- [x] Informar no final que mais de 1.750 pessoas já doaram.
- [x] Foto autorizada do Guilherme: enviada pela família e usada na abertura da página.
- [ ] Mural de apoio: valores dos quatro nomes da família, se a família autorizar.
- [ ] Conferir os 1.750 doadores externos: aguarda comprovantes da família; o total Pix confirmado é calculado separadamente.
- [ ] Publicar a página para o domínio todosporguilherme.site abrir.
- [x] KoalaPag: conectar as chaves de API com autenticação Basic (pública como login, secreta como senha).
- [x] KoalaPag: formulário com nome, CPF, e-mail e celular com DDD, com máscara e validação.
- [x] KoalaPag: endereço de entrega somente para brindes, a partir de R$ 30 inclusive.
- [x] KoalaPag: criar cobrança Pix no servidor e mostrar QR Code, copia e cola e status; testado sem efetuar pagamento.
- [x] KoalaPag: webhook protegido e consulta autenticada confirmam o pagamento sem duplicar a arrecadação.
- [ ] Verificar aprovação real e entrega do webhook no domínio publicado: depende de publicação e pagamento de um Pix.
- [x] Corrigir a marcação indevida de Pix expirado: usar o status autenticado da KoalaPag e não a data inconsistente; novo Pix permaneceu pendente após consultas na página.
- [x] Espaçar consultas de Pix para 30 segundos: teste real sem avisos de limite de consultas da KoalaPag.
- [ ] Validar aceitação do QR Code pelo banco e pagamento aprovado: a nova adquirente retorna validade não informada (ano 0001); depende de conferência no banco e pagamento autorizado.

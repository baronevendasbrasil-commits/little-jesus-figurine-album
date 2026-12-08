# Adaptação da campanha

- [x] Adaptar todos os textos para português de Portugal.
- [x] Apresentar opções e valores em euros, sem reutilizar pagamentos históricos em reais.
- [x] Remover recompensas, produtos, entregas e o pagamento antigo.
- [x] Manter a escolha de valor e mostrar que os pagamentos ainda não estão disponíveis.
- [x] Verificar navegação, partilha e apresentação em computador e telemóvel.
- [x] Receber documentação Broski e guardar as credenciais de forma segura.

## Aprimorar a campanha
- [x] Dar mais destaque visual aos montantes, à seleção e ao botão de donativo, sem alterar pagamentos.
- [x] Mostrar quanto falta para o objetivo e repetir o valor escolhido no botão de donativo.
- [x] Explicar o processo em três passos e responder às dúvidas mais frequentes.
- [x] Acrescentar partilha por Facebook e por e-mail além do WhatsApp.
- [x] Manter o código de divulgação ligado só depois da verificação de região e privacidade.
- [x] Conservar os cinco parâmetros UTM durante a navegação e associá-los ao registo privado do donativo.
- [x] Carregar o Pixel da Meta apenas quando a verificação regional e de privacidade permitir; deixar PageView, ViewContent e InitiateCheckout a cargo do script UTMify e enviar Purchase só depois de o estado pago chegar pelo webhook assinado da Broski.
- [x] Mostrar 35, 50, 100 (mais escolhido), 200 e 300 euros, cada um com a frase escolhida pela família, e repetir a frase no donativo.
- [x] Retirar o campo de outro valor e passar a mostrar 20, 35, 50, 100 (mais escolhido), 200 e 300 euros nessa ordem.

## Pagamentos Broski
- [x] Permitir escolher outro método ao voltar ao donativo, preservando o pedido anterior e evitando abandonar pedidos de criação incerta; verificar ambas as direções no computador e no telemóvel sem cobranças reais.
- [x] Implementar formulário MB WAY e Multibanco com validação no servidor.
- [x] Guardar donativos privados e processar notificações assinadas sem duplicações.
- [x] Verificar criação Multibanco real, recuperação, cópia e repetição sem duplicações; assinatura, recusas e expiração testadas sem guardar confirmações fictícias.
- [x] Guardar BROSKI_SECRET_KEY e BROSKI_WEBHOOK_SECRET; verificar notificações assinadas e rejeitar corpo alterado.

- [ ] Enviar dados Multibanco por e-mail de todosporguilherme.site: aguarda verificação do domínio de envio.
- [ ] Testar MB WAY real: aguarda número autorizado do utilizador.
- [x] Confirmar no site publicado a receção de uma notificação Broski assinada, reutilizando um pagamento real sem criar cobrança.
- [x] Recuperar seis pagamentos aprovados na Broski que estavam pendentes no site, usando os dados reais da API e sem novas cobranças.
- [x] Validar as credenciais da Utmify e da Meta e ligar o envio automático de compras confirmadas, com deduplicação e apenas quando o rastreio foi autorizado.
- [ ] Enviar retroativamente as seis doações antigas à Utmify e à Meta: bloqueado porque esses pedidos não têm autorização de rastreio guardada.
- [ ] Confirmar a primeira compra elegível recebida pela Utmify e pela Meta depois da publicação: aguarda uma nova doação paga com rastreio autorizado.

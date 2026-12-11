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
- [x] Abrir o site diretamente, sem banner automático de cookies; manter escolhas separadas e definições discretas no rodapé de todas as páginas.
- [x] Bloquear Utmify, UTMs e identificadores antes da escolha; carregar a Utmify só após aceitação explícita e manter tudo desativado após recusa ou retirada.
- [x] Conservar os cinco parâmetros UTM durante a navegação e associá-los ao registo privado do donativo.
- [x] Manter o Pixel e a API de Conversões da Meta desativados porque a campanha revela contexto de saúde infantil; o consentimento não altera esta restrição.
- [x] Mostrar 35, 50, 100 (mais escolhido), 200 e 300 euros, cada um com a frase escolhida pela família, e repetir a frase no donativo.
- [x] Retirar o campo de outro valor e passar a mostrar 20, 35, 50, 100 (mais escolhido), 200 e 300 euros nessa ordem.

## Pagamentos Broski
- [ ] Verificar a geração atual e permitir voltar a escolher método e montante no donativo, sem recarregar nem abandonar pedidos incertos.
- [x] Permitir trocar o método após uma criação desfeita pela Broski, sem recarregar a página nem abandonar uma criação incerta; verificado nos dois sentidos, com preservação do pedido anterior e sem novas cobranças.
- [x] Diagnosticar a recusa `payment_failed`: credencial aceite e pedidos válidos, mas a Broski devolve 402 genérico; permitir repetir o mesmo pedido desfeito com a mesma chave, sem duplicações, e limpar o erro após sucesso.
- [ ] Confirmar que a Broski voltou a gerar MB WAY e Multibanco: a recusa externa 402 persistiu no teste real de recuperação; se continuar, o titular deve pedir uma verificação da conta ao suporte da Broski.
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
- [x] Verificar a credencial e o formato atual da Utmify com o modo oficial `isTest`, sem guardar uma venda; resposta HTTP 200 e `SUCCESS`.
- [ ] Enviar retroativamente as seis doações antigas à Utmify e à Meta: bloqueado porque esses pedidos não têm autorização de rastreio guardada.
- [ ] Confirmar a primeira compra elegível recebida pela Utmify depois da publicação: aguarda uma nova doação paga com consentimento publicitário explícito; a Meta continua desativada pela natureza dos dados.

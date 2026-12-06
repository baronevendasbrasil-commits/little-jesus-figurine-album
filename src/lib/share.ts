// Ligações de partilha da campanha. Só usam a endereço atual do site:
// nenhuma delas envia dados do visitante a terceiros.
export function shareMessage(url: string): string {
  return `Vamos juntos ajudar o Guilherme! Conheça esta corrente de amor: ${url}`;
}

export function whatsAppShareUrl(url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(shareMessage(url))}`;
}

export function facebookShareUrl(url: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

export function emailShareUrl(url: string): string {
  return `mailto:?subject=${encodeURIComponent("Todos pelo Guilherme")}&body=${encodeURIComponent(shareMessage(url))}`;
}

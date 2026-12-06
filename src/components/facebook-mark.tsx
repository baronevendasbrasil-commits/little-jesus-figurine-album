import type { ReactElement } from "react";

// Marca do Facebook desenhada à mão: as bibliotecas de ícones deixaram de
// fornecer logótipos de marcas, e este é preciso para o botão de partilha.
export function FacebookMark(): ReactElement {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      height={16}
      viewBox="0 0 24 24"
      width={16}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        clipRule="evenodd"
        d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 20.14 24 14.658 24 8.137 24 3.822 20.545 0 15.871 0 10.947 0 6 1.858 6 8.129c0 1.562.374 2.955 1.141 3.973H6.097v3.667h3.005Z"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  );
}

import React from "react";

// Fundo das abas: uma ilustração da biblioteca, desfocada e escurecida (como na Piscina).
// O contentor da página precisa de `relative isolate` para o fundo ficar por trás do conteúdo.
export default function PageBackdrop({ image }) {
  return (
    <div
      aria-hidden="true"
      className="piscina-backdrop"
      style={image ? { backgroundImage: `url(${image})` } : undefined}
    />
  );
}

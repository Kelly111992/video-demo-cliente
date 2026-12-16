import { grabar } from "../motor/motor.mjs";

await grabar({
  parte: "pedidos", inicio: "/", extra: { ped02: 1 },
  escena: async (h) => {
    const { p } = h, contador = p.getByText(/pedidos por entregar/);
    await h.sello("Datos de ejemplo");

    await h.frase("ped01");
    await h.hasta(h.en("ped01", "Arriba"));              // actúa justo cuando la voz lo dice
    await h.marcar(contador, 2400); await h.globo("Todo a la vista");

    await h.frase("ped02");
    const cliente = p.getByPlaceholder("Nombre del cliente"), que = p.getByPlaceholder("¿Qué pidió?");
    await h.clic(cliente); await h.escribir(cliente, "Cliente Tres", 55);
    await h.clic(que, { ms: 400 }); await h.escribir(que, "Banco alto", 55);
    await h.hasta(h.en("ped02", "Tocas") - 0.5);
    await h.clic(p.getByRole("button", { name: "Agregar pedido" }));
    await h.marcar(p.getByRole("listitem").first(), 2000);

    await h.frase("ped03");
    await h.clic(p.getByRole("button", { name: "Marcar entregado" }).first());
    await h.globo("¡Entregado!");
    await h.hasta(h.en("ped03", "y el contador"));
    await h.marcar(contador, 2000);
  },
});

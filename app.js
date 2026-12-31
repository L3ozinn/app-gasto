const $ = (id) => document.getElementById(id),
  brl = (c) =>
    (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const hoje = () => {
  const n = new Date();
  return new Date(n - n.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
let itens = [],
  mes = hoje().slice(0, 7),
  editando = null,
  apagar = null;
try {
  itens = JSON.parse(localStorage.getItem("gastos")) || [];
} catch (e) {}
function gravar() {
  try {
    localStorage.setItem("gastos", JSON.stringify(itens));
  } catch (e) {
    $("msg").textContent = "Não foi possível salvar neste aparelho.";
  }
}
function botao(t, fn) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = t;
  b.onclick = fn;
  return b;
}
function ir(t) {
  for (const x of ["home", "form", "hist", "bkp"]) $(x).hidden = x !== t;
  apagar = null;
  document
    .querySelectorAll(".abas button")
    .forEach((b) => b.toggleAttribute("aria-current", b.dataset.t === t));
  $("msg").textContent = "";
  scrollTo(0, 0);
}
function tela() {
  const [a, m] = mes.split("-");
  const nome = (y, n) =>
    new Date(y, n - 1).toLocaleDateString("pt-BR", {
      month: "long",
      year: "numeric",
    });
  const atual = hoje().slice(0, 7);
  $("mes").textContent = nome(...atual.split("-"));
  const doMes = itens.filter((i) => i.data.startsWith(atual));
  $("total").textContent = brl(doMes.reduce((s, i) => s + i.c, 0));
  $("qtd").textContent = doMes.length;
  $("maior").textContent = brl(doMes.reduce((x, i) => Math.max(x, i.c), 0));
  $("ultimos").replaceChildren(
    ...[...itens]
      .sort((x, y) => y.data.localeCompare(x.data) || y.id - x.id)
      .slice(0, 3)
      .map((i) => {
        const li = document.createElement("li"),
          d = document.createElement("div"),
          s = document.createElement("small");
        d.textContent = i.desc;
        s.textContent = i.data.split("-").reverse().join("/");
        d.append(s);
        li.append(d, brl(i.c));
        return li;
      }),
  );
  if (!itens.length) $("ultimos").textContent = "Nada anotado ainda.";
  $("hmes").textContent = nome(a, m);
  const l = itens
    .filter((i) => i.data.startsWith(mes))
    .sort((x, y) => y.data.localeCompare(x.data));
  $("htotal").textContent = "Total: " + brl(l.reduce((s, i) => s + i.c, 0));
  $("list").replaceChildren(
    ...l.map((i) => {
      const li = document.createElement("li"),
        div = document.createElement("div"),
        s = document.createElement("small");
      div.textContent = i.desc;
      s.textContent = i.data.split("-").reverse().join("/") + ", " + brl(i.c);
      div.append(s);
      li.append(
        div,
        botao("Editar", () => {
          editando = i.id;
          $("v").value = (i.c / 100).toFixed(2).replace(".", ",");
          $("d").value = i.desc;
          $("dt").value = i.data;
          ir("form");
        }),
        botao(apagar === i.id ? "Confirmar" : "Apagar", () => {
          if (apagar === i.id) {
            itens = itens.filter((x) => x.id !== i.id);
            apagar = null;
            if (editando === i.id) limpar();
            gravar();
          } else apagar = i.id;
          tela();
        }),
      );
      return li;
    }),
  );
  if (!l.length) {
    const li = document.createElement("li");
    li.textContent = "Nenhum gasto neste mês. ";
    $("list").append(li);
  }
}
function limpar() {
  editando = null;
  $("f").reset();
  $("dt").value = hoje();
}
$("f").onsubmit = (e) => {
  e.preventDefault();
  let t = $("v").value.replace(/[R$\s]/g, "");
  if (t.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(t))
    t = t.replace(/\./g, "").replace(",", ".");
  const c = Math.round(Number(t) * 100);
  if (!(c > 0)) {
    $("msg").textContent = "Digite um valor, como 200,00.";
    return;
  }
  const item = {
    id: editando || Date.now(),
    c,
    desc: $("d").value.trim(),
    data: $("dt").value,
  };
  itens = itens.filter((i) => i.id !== item.id).concat(item);
  mes = item.data.slice(0, 7);
  $("msg").textContent = "Gasto salvo.";
  limpar();
  tela();
  ir("home");
  $("msg").textContent = "Gasto salvo.";
  gravar();
};
function mudar(n) {
  const [a, m] = mes.split("-").map(Number),
    d = new Date(a, m - 1 + n);
  mes = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  apagar = null;
  tela();
}
$("prev").onclick = () => mudar(-1);
$("next").onclick = () => mudar(1);
$("novo").onclick = () => {
  limpar();
  ir("form");
};
$("exp").onclick = async () => {
  const f = new File(
    [JSON.stringify(itens)],
    "backup-gastos-" + hoje() + ".json",
    { type: "application/json" },
  );
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    try {
      await navigator.share({ files: [f] });
    } catch (e) {}
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(f);
  a.download = f.name;
  a.click();
};
$("imp").onclick = () => $("arq").click();
$("arq").onchange = async () => {
  try {
    const l = JSON.parse(await $("arq").files[0].text());
    if (
      !Array.isArray(l) ||
      !l.every(
        (i) =>
          i &&
          i.id &&
          Number.isInteger(i.c) &&
          typeof i.desc === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(i.data),
      )
    )
      throw 0;
    const ids = new Set(itens.map((i) => i.id));
    itens = itens.concat(l.filter((i) => !ids.has(i.id)));
    tela();
    $("msg").textContent = "Backup restaurado.";
    gravar();
  } catch (e) {
    $("msg").textContent = "Esse arquivo não é um backup válido.";
  }
  $("arq").value = "";
};
document.querySelectorAll(".abas button").forEach(
  (b) =>
    (b.onclick = () => {
      limpar();
      mes = hoje().slice(0, 7);
      tela();
      ir(b.dataset.t);
    }),
);
$("novo").onclick = () => {
  limpar();
  ir("form");
};
limpar();
tela();
ir("home");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");

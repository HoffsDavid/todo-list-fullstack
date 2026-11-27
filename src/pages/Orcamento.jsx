import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaWhatsapp, FaMapMarkerAlt, FaPlus, FaTrash, FaPrint } from "react-icons/fa";

// Dados fixos da loja (cabeçalho da folha)
const LOJA = {
  telefone: "(47) 99106-6944",
  endereco1: "Rod. Antônio Heil, 16122",
  endereco2: "Itaipava, Itajaí - SC",
};

const LINHAS_MIN = 11; // linhas da tabela na folha impressa
const STORAGE_KEY = "orcamento-draft-v1";

const novoItem = () => ({
  id: crypto.randomUUID(),
  qtd: "",
  produto: "",
  metros: "",
  precoMetro: "",
  unit: "",
});

const ESTADO_INICIAL = {
  data: new Date().toISOString().slice(0, 10),
  fone: "",
  fornecedor: "",
  documento: "",
  endereco: "",
  itens: [
    { ...novoItem(), qtd: "24", produto: "Telha", metros: "4,10", precoMetro: "23,00" },
    { ...novoItem(), qtd: "40", produto: "Folha", metros: "3,00", precoMetro: "23,00" },
  ],
};

// "1.234,56" | "1234.56" | "4,1" -> número
const parseNum = (v) => {
  if (v === "" || v == null) return NaN;
  let s = String(v).trim().replace(/\s|R\$/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  return Number(s);
};

const fmt = (n) =>
  Number.isFinite(n)
    ? n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : "";

const round2 = (n) => Math.round(n * 100) / 100;

// Calcula descrição, valor unitário e total de um item
const calcItem = (item) => {
  const qtd = parseNum(item.qtd);
  const metros = parseNum(item.metros);
  const precoMetro = parseNum(item.precoMetro);
  const porMetro = Number.isFinite(metros) && Number.isFinite(precoMetro);
  const unit = porMetro ? round2(metros * precoMetro) : parseNum(item.unit);
  const total = Number.isFinite(qtd) && Number.isFinite(unit) ? round2(qtd * unit) : NaN;

  let descricao = item.produto.trim();
  if (porMetro) descricao += ` ${fmt(metros)} m (R$ ${fmt(precoMetro)}/m)`;
  else if (Number.isFinite(metros)) descricao += ` ${fmt(metros)} m`;

  return { qtd, unit, total, descricao: descricao.trim(), porMetro };
};

const formatarData = (iso) => {
  if (!iso) return ["", "", ""];
  const [a, m, d] = iso.split("-");
  return [d, m, a];
};

const carregar = () => {
  try {
    const salvo = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (salvo && Array.isArray(salvo.itens)) return salvo;
  } catch {
    /* sem rascunho salvo */
  }
  return ESTADO_INICIAL;
};

const inputCls =
  "w-full rounded-md border border-neutral-300 bg-white px-2.5 py-2 text-sm text-neutral-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/20";

export default function Orcamento() {
  const [orc, setOrc] = useState(carregar);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orc));
    } catch {
      /* armazenamento indisponível */
    }
  }, [orc]);

  const set = (campo) => (e) => setOrc((o) => ({ ...o, [campo]: e.target.value }));

  const setItem = (id, campo, valor) =>
    setOrc((o) => ({
      ...o,
      itens: o.itens.map((it) => (it.id === id ? { ...it, [campo]: valor } : it)),
    }));

  const addItem = () => setOrc((o) => ({ ...o, itens: [...o.itens, novoItem()] }));
  const removeItem = (id) =>
    setOrc((o) => ({ ...o, itens: o.itens.filter((it) => it.id !== id) }));

  const limpar = () => {
    if (!confirm("Limpar todo o orçamento?")) return;
    setOrc({ ...ESTADO_INICIAL, itens: [novoItem()] });
  };

  const calculados = orc.itens.map((it) => ({ ...it, ...calcItem(it) }));
  const totalGeral = round2(
    calculados.reduce((s, it) => s + (Number.isFinite(it.total) ? it.total : 0), 0)
  );

  return (
    <div className="orcamento-page min-h-dvh bg-neutral-200 text-neutral-900">
      <header className="no-print sticky top-0 z-10 border-b border-neutral-300 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-lg font-bold leading-tight">Gerador de Orçamento</h1>
            <Link to="/" className="text-xs text-blue-800 hover:underline">
              ← Voltar para tarefas
            </Link>
          </div>
          <div className="flex gap-2">
            <button
              onClick={limpar}
              className="rounded-md border border-neutral-300 px-3 py-2 text-sm hover:bg-neutral-100"
            >
              Limpar
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 rounded-md bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900"
            >
              <FaPrint /> Imprimir / PDF
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* ---------- Formulário ---------- */}
        <section className="no-print space-y-5">
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <h2 className="mb-3 font-semibold">Dados do fornecedor</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm">
                Data
                <input type="date" value={orc.data} onChange={set("data")} className={inputCls} />
              </label>
              <label className="text-sm">
                Fone
                <input value={orc.fone} onChange={set("fone")} className={inputCls} inputMode="tel" />
              </label>
              <label className="text-sm sm:col-span-2">
                Fornecedor
                <input value={orc.fornecedor} onChange={set("fornecedor")} className={inputCls} />
              </label>
              <label className="text-sm sm:col-span-2">
                CPF/CNPJ
                <input value={orc.documento} onChange={set("documento")} className={inputCls} />
              </label>
              <label className="text-sm sm:col-span-2">
                Endereço
                <input value={orc.endereco} onChange={set("endereco")} className={inputCls} />
              </label>
            </div>
          </div>

          <div className="rounded-xl bg-white p-4 shadow-sm">
            <h2 className="mb-1 font-semibold">Itens</h2>
            <p className="mb-3 text-xs text-neutral-500">
              Preencha metros e R$/m para calcular o valor unitário automaticamente, ou deixe em
              branco e digite o valor unitário direto.
            </p>

            <div className="space-y-3">
              {calculados.map((it, i) => (
                <div key={it.id} className="rounded-lg border border-neutral-200 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-500">Item {i + 1}</span>
                    <button
                      onClick={() => removeItem(it.id)}
                      className="rounded p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                      aria-label="Remover item"
                    >
                      <FaTrash size={12} />
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-2">
                    <label className="col-span-2 text-xs sm:col-span-1">
                      Qtd.
                      <input
                        value={it.qtd}
                        onChange={(e) => setItem(it.id, "qtd", e.target.value)}
                        className={inputCls}
                        inputMode="decimal"
                      />
                    </label>
                    <label className="col-span-4 text-xs sm:col-span-5">
                      Produto
                      <input
                        value={it.produto}
                        onChange={(e) => setItem(it.id, "produto", e.target.value)}
                        className={inputCls}
                        placeholder="Ex.: Telha"
                      />
                    </label>
                    <label className="col-span-2 text-xs">
                      Metros
                      <input
                        value={it.metros}
                        onChange={(e) => setItem(it.id, "metros", e.target.value)}
                        className={inputCls}
                        inputMode="decimal"
                        placeholder="4,10"
                      />
                    </label>
                    <label className="col-span-2 text-xs">
                      R$/m
                      <input
                        value={it.precoMetro}
                        onChange={(e) => setItem(it.id, "precoMetro", e.target.value)}
                        className={inputCls}
                        inputMode="decimal"
                        placeholder="23,00"
                      />
                    </label>
                    <label className="col-span-2 text-xs">
                      Unit. (R$)
                      <input
                        value={it.porMetro ? fmt(it.unit) : it.unit}
                        onChange={(e) => setItem(it.id, "unit", e.target.value)}
                        disabled={it.porMetro}
                        className={`${inputCls} disabled:bg-neutral-100 disabled:text-neutral-500`}
                        inputMode="decimal"
                      />
                    </label>
                  </div>
                  <div className="mt-2 text-right text-sm">
                    Total: <strong>R$ {fmt(it.total) || "0,00"}</strong>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={addItem}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-neutral-300 py-2.5 text-sm font-medium text-neutral-600 hover:border-blue-800 hover:text-blue-800"
            >
              <FaPlus size={12} /> Adicionar item
            </button>

            <div className="mt-4 flex items-center justify-between border-t pt-3 text-lg">
              <span className="font-semibold">Total geral</span>
              <span className="font-bold text-blue-900">R$ {fmt(totalGeral)}</span>
            </div>
          </div>
        </section>

        {/* ---------- Pré-visualização / folha impressa ---------- */}
        <section className="lg:sticky lg:top-20 lg:self-start">
          <FolhaEscalada>
            <Folha orc={orc} itens={calculados} total={totalGeral} />
          </FolhaEscalada>
        </section>
      </main>
    </div>
  );
}

// Reduz a folha A4 para caber na largura disponível da tela
function FolhaEscalada({ children }) {
  const wrapRef = useRef(null);
  const folhaRef = useRef(null);
  const [escala, setEscala] = useState(1);
  const [altura, setAltura] = useState(0);

  useLayoutEffect(() => {
    const atualizar = () => {
      if (!wrapRef.current || !folhaRef.current) return;
      const largura = folhaRef.current.offsetWidth;
      const s = Math.min(1, wrapRef.current.clientWidth / largura);
      setEscala(s);
      setAltura(folhaRef.current.offsetHeight * s);
    };
    atualizar();
    const ro = new ResizeObserver(atualizar);
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="folha-wrap w-full overflow-hidden" style={{ height: altura || undefined }}>
      <div
        ref={folhaRef}
        className="folha-escala w-max"
        style={{ transform: `scale(${escala})`, transformOrigin: "top left" }}
      >
        {children}
      </div>
    </div>
  );
}

function Linha({ rotulo, children, className = "" }) {
  return (
    <div className={`flex items-end gap-[2mm] ${className}`}>
      <span className="whitespace-nowrap">{rotulo}</span>
      <span className="folha-linha flex-1 truncate px-[1mm] text-[#1f2f8f]">{children}</span>
    </div>
  );
}

function Folha({ orc, itens, total }) {
  const [d, m, a] = formatarData(orc.data);
  const preenchidos = itens.filter(
    (it) => it.descricao || Number.isFinite(it.qtd) || Number.isFinite(it.total)
  );
  const vazias = Math.max(0, LINHAS_MIN - preenchidos.length);
  const azul = "text-[#1f2f8f]";

  return (
    <div className="folha bg-white text-black shadow-xl">
      <div className="folha-borda">
        {/* Cabeçalho */}
        <div className="flex items-center gap-[7mm]">
          <div className="flex h-[34mm] w-[88mm] shrink-0 items-center justify-center border-[1.1mm] border-black">
            <span className="logo-dr-aco">Dr. Aço</span>
          </div>
          <div className="space-y-[5mm]">
            <div className="flex items-center gap-[3mm]">
              <FaWhatsapp className="h-[8mm] w-[8mm]" />
              <span className="text-[8.2mm] font-bold leading-none tracking-tight">
                {LOJA.telefone}
              </span>
            </div>
            <div className="flex items-start gap-[3.5mm]">
              <FaMapMarkerAlt className="mt-[1mm] h-[7mm] w-[6mm]" />
              <div className="text-[4.6mm] font-bold leading-snug">
                <div>{LOJA.endereco1}</div>
                <div>{LOJA.endereco2}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Dados */}
        <div className="mt-[6mm] space-y-[4.3mm] border-[0.4mm] border-black px-[3mm] pb-[3mm] pt-[5mm] text-[4.8mm]">
          <div className="flex gap-[10mm]">
            <div className="flex items-end gap-[2mm]">
              <span>Data:</span>
              <span className={`folha-linha w-[10mm] text-center ${azul}`}>{d}</span>/
              <span className={`folha-linha w-[10mm] text-center ${azul}`}>{m}</span>/
              <span className={`folha-linha w-[15mm] text-center ${azul}`}>{a}</span>
            </div>
            <Linha rotulo="Fone:" className="flex-1">
              {orc.fone}
            </Linha>
          </div>
          <Linha rotulo="Fornecedor:">{orc.fornecedor}</Linha>
          <Linha rotulo="CPF/CNPJ:">{orc.documento}</Linha>
          <Linha rotulo="End:">{orc.endereco}</Linha>
        </div>

        <h2 className="my-[4mm] text-center text-[7.6mm] font-bold leading-none">ORÇAMENTO</h2>

        {/* Tabela */}
        <table className="folha-tabela w-full table-fixed border-collapse text-[4.3mm]">
          <colgroup>
            <col style={{ width: "9.3%" }} />
            <col style={{ width: "55%" }} />
            <col style={{ width: "17%" }} />
            <col style={{ width: "18.7%" }} />
          </colgroup>
          <thead>
            <tr className="font-bold">
              <th>Qtd.</th>
              <th>Descrição</th>
              <th>Unit.</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody className={azul}>
            {preenchidos.map((it) => (
              <tr key={it.id}>
                <td className="text-center">
                  {Number.isFinite(it.qtd) ? it.qtd.toLocaleString("pt-BR") : ""}
                </td>
                <td className="truncate text-left">{it.descricao}</td>
                <td className="text-right">{fmt(it.unit)}</td>
                <td className="text-right">{fmt(it.total)}</td>
              </tr>
            ))}
            {Array.from({ length: vazias }, (_, i) => (
              <tr key={`v${i}`}>
                <td />
                <td />
                <td />
                <td />
              </tr>
            ))}
          </tbody>
        </table>

        {/* Total */}
        <div className="mt-[2mm] flex items-center justify-end gap-[5mm]">
          <span className="text-[9mm] font-bold">Total:</span>
          <div
            className={`flex h-[14mm] w-[40mm] items-center justify-end border-[0.5mm] border-black px-[3mm] text-[5mm] font-bold ${azul}`}
          >
            R$ {fmt(total)}
          </div>
        </div>

        {/* Assinaturas */}
        <div className="mt-auto flex justify-between gap-[12mm] px-[7mm] pb-[2mm] text-center text-[6mm] font-bold">
          <div className="flex-1 border-t-[0.4mm] border-black pt-[1mm]">Ass. Fornecedor</div>
          <div className="flex-1 border-t-[0.4mm] border-black pt-[1mm]">Assinatura Loja</div>
        </div>
      </div>
    </div>
  );
}

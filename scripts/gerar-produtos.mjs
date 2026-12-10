// Junta todas as peças de conteudo/produtos/*.json em js/produtos.js.
// O Netlify roda este script automaticamente a cada mudança feita no painel.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const pasta = "conteudo/produtos";
const pecas = [];
for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith(".json")).sort()) {
  try {
    const p = JSON.parse(readFileSync(join(pasta, arquivo), "utf8"));
    const imagens = (p.imagens || []).map((i) => (typeof i === "string" ? i : i && i.foto)).filter(Boolean);
    pecas.push({
      id: arquivo.replace(/\.json$/, ""),
      nome: p.nome || "",
      categoria: p.categoria || "",
      material: p.material || "",
      preco: Number(p.preco) || 0,
      precoAntigo: Number(p.precoAntigo) || 0,
      descricao: p.descricao || "",
      detalhes: (p.detalhes || []).map((d) => (typeof d === "string" ? d : d && d.detalhe)).filter(Boolean),
      tamanhos: (p.tamanhos || []).map((t) => (typeof t === "string" ? t : t && t.tamanho)).filter(Boolean),
      selo: p.selo || "",
      destaque: !!p.destaque,
      ativo: p.ativo !== false,
      imagens,
      ordem: Date.parse(p.data || "") || 0,
    });
  } catch (e) {
    console.error(`Ignorando ${arquivo}: ${e.message}`);
  }
}
const js = `/* Gerado automaticamente a partir do painel (/admin). Não edite à mão. */\nwindow.PRODUTOS = ${JSON.stringify(pecas, null, 1).replace(/</g, "\\u003c")};\n`;
writeFileSync("js/produtos.js", js);
console.log(`${pecas.length} peças geradas em js/produtos.js`);
